package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.EstoqueDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.exception.BusinessException;
import br.com.flashfood.comanda.exception.NotFoundException;
import br.com.flashfood.comanda.model.*;
import br.com.flashfood.comanda.repository.EstoqueMovimentacaoRepository;
import br.com.flashfood.comanda.repository.IngredienteRepository;
import br.com.flashfood.comanda.repository.UsuarioRepository;
import br.com.flashfood.comanda.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Controle de estoque (RF-028 a RF-033) e integração pedido/compra ↔ estoque (RF-017, RF-018, RF-025). */
@Service
public class EstoqueService {

    private static final Set<MotivoMovimentacao> MOTIVOS_PERDA = EnumSet.of(
            MotivoMovimentacao.DESPERDICIO, MotivoMovimentacao.VENCIMENTO,
            MotivoMovimentacao.QUEBRA, MotivoMovimentacao.USO_INTERNO);

    private final EstoqueMovimentacaoRepository movRepository;
    private final IngredienteRepository ingredienteRepository;
    private final UsuarioRepository usuarioRepository;
    private final FichaTecnicaService fichaService;

    public EstoqueService(EstoqueMovimentacaoRepository movRepository, IngredienteRepository ingredienteRepository,
                          UsuarioRepository usuarioRepository, FichaTecnicaService fichaService) {
        this.movRepository = movRepository;
        this.ingredienteRepository = ingredienteRepository;
        this.usuarioRepository = usuarioRepository;
        this.fichaService = fichaService;
    }

    // ------------------------------------------------------------------ saldo

    @Transactional(readOnly = true)
    public Map<Long, BigDecimal> saldos(Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return Map.of();
        }
        Map<Long, BigDecimal> mapa = new HashMap<>();
        for (Object[] row : movRepository.saldos(ids)) {
            mapa.put(((Number) row[0]).longValue(), (BigDecimal) row[1]);
        }
        return mapa;
    }

    @Transactional(readOnly = true)
    public BigDecimal saldo(Long ingredienteId) {
        return movRepository.saldo(ingredienteId);
    }

    /** RF-031: saldo em tempo real de cada ingrediente. */
    @Transactional(readOnly = true)
    public PageResponse<EstoqueDTO.SaldoResponse> listarSaldo(String busca, Pageable pageable) {
        Page<Ingrediente> page = ingredienteRepository.buscar(Status.ATIVO,
                busca == null || busca.isBlank() ? null : busca.trim(), pageable);
        Map<Long, BigDecimal> saldos = saldos(page.map(Ingrediente::getId).getContent());
        return PageResponse.of(page, i -> toSaldo(i, saldos.getOrDefault(i.getId(), BigDecimal.ZERO)));
    }

    /** RF-032: ingredientes abaixo do estoque mínimo. */
    @Transactional(readOnly = true)
    public PageResponse<EstoqueDTO.SaldoResponse> alertas(Pageable pageable) {
        Page<Object[]> page = movRepository.alertas(PageRequest.of(pageable.getPageNumber(), pageable.getPageSize()));
        return PageResponse.of(page, r -> {
            BigDecimal saldo = (BigDecimal) r[5];
            BigDecimal custo = (BigDecimal) r[6];
            return new EstoqueDTO.SaldoResponse(((Number) r[0]).longValue(), (String) r[1], (String) r[2],
                    Unidade.valueOf((String) r[3]), saldo, (BigDecimal) r[4], custo,
                    saldo.max(BigDecimal.ZERO).multiply(custo).setScale(2, RoundingMode.HALF_UP), true);
        });
    }

    @Transactional(readOnly = true)
    public long contarAlertas() {
        return movRepository.alertas(PageRequest.of(0, 1)).getTotalElements();
    }

    // ------------------------------------------------------------------ movimentações

    @Transactional(readOnly = true)
    public PageResponse<EstoqueDTO.MovimentacaoResponse> movimentacoes(Long ingredienteId, TipoMovimentacao tipo,
                                                                     Pageable pageable) {
        return PageResponse.of(movRepository.buscar(ingredienteId, tipo, pageable),
                EstoqueDTO.MovimentacaoResponse::from);
    }

    /** RF-028 (entrada manual/ajuste) e RF-030 (saída manual com motivo obrigatório). */
    @Transactional
    public EstoqueDTO.MovimentacaoResponse registrarManual(EstoqueDTO.MovimentacaoRequest req) {
        if (req.tipo() == TipoMovimentacao.SAIDA && !MOTIVOS_PERDA.contains(req.motivo())) {
            throw new BusinessException("Saída manual exige motivo: DESPERDICIO, VENCIMENTO, QUEBRA ou USO_INTERNO.");
        }
        if (req.tipo() == TipoMovimentacao.ENTRADA && req.motivo() != MotivoMovimentacao.AJUSTE) {
            throw new BusinessException("Entrada manual deve usar o motivo AJUSTE. Entradas de compra são automáticas.");
        }
        if (req.tipo() == TipoMovimentacao.ESTORNO) {
            throw new BusinessException("Estornos são gerados automaticamente no cancelamento de pedidos.");
        }
        Ingrediente ing = ingredienteRepository.lockAllById(List.of(req.ingredienteId())).stream().findFirst()
                .orElseThrow(() -> new NotFoundException("Ingrediente", req.ingredienteId()));

        if (req.tipo() == TipoMovimentacao.SAIDA) {
            BigDecimal saldo = saldo(ing.getId());
            if (saldo.compareTo(req.quantidade()) < 0) {
                throw new BusinessException("Saldo insuficiente de " + ing.getNome() + ": disponível "
                        + fmt(saldo) + " " + ing.getUnidadePadrao() + ".");
            }
        }
        EstoqueMovimentacao m = nova(ing, req.tipo(), req.quantidade(), req.motivo());
        m.setLote(req.lote());
        m.setValidade(req.validade());
        m.setCustoUnitario(req.custoUnitario() != null ? req.custoUnitario() : ing.getCustoUnitario());
        m.setObservacao(req.observacao());
        return EstoqueDTO.MovimentacaoResponse.from(movRepository.save(m));
    }

    // ------------------------------------------------------------------ integração com pedidos

    /** Lista do que falta para atender os pratos (sem travar). Vazia = há estoque. */
    @Transactional(readOnly = true)
    public List<String> verificarDisponibilidade(Map<Long, Integer> porcoesPorPrato) {
        Map<Long, BigDecimal> necessidade = fichaService.consumo(porcoesPorPrato,
                fichaService.buscarPorPratos(porcoesPorPrato.keySet()));
        if (necessidade.isEmpty()) {
            return List.of();
        }
        Map<Long, Ingrediente> ingredientes = ingredienteRepository.findAllById(necessidade.keySet()).stream()
                .collect(Collectors.toMap(Ingrediente::getId, Function.identity()));
        return faltas(necessidade, ingredientes, saldos(necessidade.keySet()));
    }

    /**
     * RF-017 / RF-029: baixa automática ao CONFIRMAR o pedido. Executa dentro da transação do PedidoService
     * e trava os ingredientes (SELECT ... FOR UPDATE) para impedir estoque negativo em confirmações simultâneas.
     * RN03: se faltar algo, lança 422 informando o que falta.
     */
    @Transactional
    public void baixarPorPedido(Pedido pedido) {
        if (pedido.isEstoqueBaixado()) {
            return;
        }
        Map<Long, Integer> porcoes = new HashMap<>();
        pedido.getItens().forEach(i -> porcoes.merge(i.getPrato().getId(), i.getQuantidade(), Integer::sum));
        Map<Long, BigDecimal> necessidade = fichaService.consumo(porcoes, fichaService.buscarPorPratos(porcoes.keySet()));

        if (!necessidade.isEmpty()) {
            Map<Long, Ingrediente> travados = ingredienteRepository.lockAllById(necessidade.keySet()).stream()
                    .collect(Collectors.toMap(Ingrediente::getId, Function.identity()));
            List<String> faltas = faltas(necessidade, travados, saldos(necessidade.keySet()));
            if (!faltas.isEmpty()) {
                throw new BusinessException("Estoque insuficiente para confirmar o pedido #" + pedido.getId() + ".", faltas);
            }
            necessidade.forEach((id, qtd) -> {
                Ingrediente ing = travados.get(id);
                EstoqueMovimentacao m = nova(ing, TipoMovimentacao.SAIDA, qtd, MotivoMovimentacao.VENDA);
                m.setPedido(pedido);
                m.setCustoUnitario(ing.getCustoUnitario());
                m.setObservacao("Baixa automática do pedido #" + pedido.getId());
                movRepository.save(m);
            });
        }
        pedido.setEstoqueBaixado(true);
    }

    /** RF-018: cancelamento reverte o estoque criando movimentações ESTORNO. Idempotente. */
    @Transactional
    public void estornarPedido(Pedido pedido) {
        if (!pedido.isEstoqueBaixado()) {
            return;
        }
        for (EstoqueMovimentacao saida : movRepository.findByPedidoIdAndTipo(pedido.getId(), TipoMovimentacao.SAIDA)) {
            EstoqueMovimentacao m = nova(saida.getIngrediente(), TipoMovimentacao.ESTORNO, saida.getQuantidade(),
                    MotivoMovimentacao.ESTORNO);
            m.setPedido(pedido);
            m.setCustoUnitario(saida.getCustoUnitario());
            m.setObservacao("Estorno do cancelamento do pedido #" + pedido.getId());
            movRepository.save(m);
        }
        pedido.setEstoqueBaixado(false);
    }

    /** RF-025: entrada automática ao receber uma compra. */
    @Transactional
    public void entradaCompra(PedidoCompra compra, PedidoCompraItem item, String lote, LocalDate validade) {
        EstoqueMovimentacao m = nova(item.getIngrediente(), TipoMovimentacao.ENTRADA, item.getQuantidade(),
                MotivoMovimentacao.COMPRA);
        m.setPedidoCompra(compra);
        m.setLote(lote);
        m.setValidade(validade);
        m.setCustoUnitario(item.getPrecoUnitario());
        m.setObservacao("Recebimento da compra #" + compra.getId());
        movRepository.save(m);
    }

    // ------------------------------------------------------------------ helpers

    private List<String> faltas(Map<Long, BigDecimal> necessidade, Map<Long, Ingrediente> ingredientes,
                                Map<Long, BigDecimal> saldos) {
        List<String> faltas = new ArrayList<>();
        necessidade.forEach((id, qtd) -> {
            BigDecimal saldo = saldos.getOrDefault(id, BigDecimal.ZERO);
            if (saldo.compareTo(qtd) < 0) {
                Ingrediente ing = ingredientes.get(id);
                String nome = ing == null ? "Ingrediente " + id : ing.getNome();
                String un = ing == null ? "" : " " + ing.getUnidadePadrao();
                faltas.add(nome + ": necessário " + fmt(qtd) + un + ", disponível " + fmt(saldo.max(BigDecimal.ZERO)) + un);
            }
        });
        faltas.sort(Comparator.naturalOrder());
        return faltas;
    }

    private EstoqueMovimentacao nova(Ingrediente ing, TipoMovimentacao tipo, BigDecimal qtd, MotivoMovimentacao motivo) {
        EstoqueMovimentacao m = new EstoqueMovimentacao();
        m.setIngrediente(ing);
        m.setTipo(tipo);
        m.setQuantidade(qtd.setScale(3, RoundingMode.HALF_UP));
        m.setMotivo(motivo);
        m.setUsuario(usuarioLogado());
        return m;
    }

    private Usuario usuarioLogado() {
        try {
            return usuarioRepository.getReferenceById(SecurityUtils.usuarioAtual().id());
        } catch (RuntimeException e) {
            return null;
        }
    }

    private EstoqueDTO.SaldoResponse toSaldo(Ingrediente i, BigDecimal saldo) {
        return new EstoqueDTO.SaldoResponse(i.getId(), i.getNome(), i.getSku(), i.getUnidadePadrao(), saldo,
                i.getEstoqueMinimo(), i.getCustoUnitario(),
                saldo.max(BigDecimal.ZERO).multiply(i.getCustoUnitario()).setScale(2, RoundingMode.HALF_UP),
                saldo.compareTo(i.getEstoqueMinimo()) < 0);
    }

    private static String fmt(BigDecimal v) {
        return v.stripTrailingZeros().toPlainString();
    }
}
