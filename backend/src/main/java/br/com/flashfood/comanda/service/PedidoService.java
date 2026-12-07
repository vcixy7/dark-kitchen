package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.dto.PedidoDTO;
import br.com.flashfood.comanda.exception.BusinessException;
import br.com.flashfood.comanda.exception.ForbiddenException;
import br.com.flashfood.comanda.exception.NotFoundException;
import br.com.flashfood.comanda.model.*;
import br.com.flashfood.comanda.repository.PedidoRepository;
import br.com.flashfood.comanda.repository.PratoRepository;
import br.com.flashfood.comanda.repository.UsuarioRepository;
import br.com.flashfood.comanda.security.SecurityUtils;
import br.com.flashfood.comanda.security.UsuarioAutenticado;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Pedidos do cliente (RF-005 a RF-008) e da cozinha (RF-015 a RF-020), com RN03 e RN04. */
@Service
public class PedidoService {

    private static final Set<StatusPedido> COZINHEIRO_PODE_IR_PARA = EnumSet.of(StatusPedido.CONFIRMADO, StatusPedido.EM_PREPARO, StatusPedido.PRONTO);
    private static final Set<StatusPedido> CLIENTE_PODE_CANCELAR = EnumSet.of(StatusPedido.RECEBIDO, StatusPedido.CONFIRMADO);

    private final PedidoRepository repository;
    private final PratoRepository pratoRepository;
    private final UsuarioRepository usuarioRepository;
    private final EstoqueService estoqueService;

    public PedidoService(PedidoRepository repository, PratoRepository pratoRepository,
                         UsuarioRepository usuarioRepository, EstoqueService estoqueService) {
        this.repository = repository;
        this.pratoRepository = pratoRepository;
        this.usuarioRepository = usuarioRepository;
        this.estoqueService = estoqueService;
    }

    // ================================================================== CLIENTE

    /** RF-006 / RF-015: cria o pedido com status RECEBIDO. Preços vêm do banco; RN03 valida estoque (422). */
    @Transactional
    public PedidoDTO.Response criar(PedidoDTO.CriarRequest req) {
        UsuarioAutenticado atual = SecurityUtils.usuarioAtual();
        Usuario cliente = usuarioRepository.findById(atual.id())
                .orElseThrow(() -> new NotFoundException("Usuário", atual.id()));

        Set<Long> pratoIds = req.itens().stream().map(PedidoDTO.ItemRequest::pratoId).collect(Collectors.toSet());
        Map<Long, Prato> pratos = pratoRepository.findAllById(pratoIds).stream()
                .collect(Collectors.toMap(Prato::getId, Function.identity()));

        List<String> indisponiveis = new ArrayList<>();
        for (Long id : pratoIds) {
            Prato p = pratos.get(id);
            if (p == null || p.getStatus() != StatusPrato.ATIVO || p.getCategoria().getStatus() != Status.ATIVO) {
                indisponiveis.add(p == null ? "Prato #" + id + " não existe" : p.getNome() + " está indisponível no momento");
            }
        }
        if (!indisponiveis.isEmpty()) {
            throw new BusinessException("Alguns itens do carrinho não estão disponíveis.", indisponiveis);
        }

        Map<Long, Integer> porcoes = new HashMap<>();
        req.itens().forEach(i -> porcoes.merge(i.pratoId(), i.quantidade(), Integer::sum));
        List<String> faltas = estoqueService.verificarDisponibilidade(porcoes);
        if (!faltas.isEmpty()) {
            // RN03: não expomos ao cliente as quantidades internas do estoque, só quais pratos faltam
            List<String> pratosAfetados = pratosSemEstoque(porcoes, pratos);
            throw new BusinessException("Estoque insuficiente para atender o pedido.",
                    pratosAfetados.isEmpty() ? List.of("Reduza as quantidades e tente novamente.") : pratosAfetados);
        }

        String endereco = req.enderecoEntrega() != null && !req.enderecoEntrega().isBlank()
                ? req.enderecoEntrega().trim() : cliente.getEndereco();
        if (endereco == null || endereco.isBlank()) {
            throw new BusinessException("Informe o endereço de entrega.");
        }

        Pedido pedido = new Pedido();
        pedido.setCliente(cliente);
        pedido.setStatus(StatusPedido.RECEBIDO);
        pedido.setCanal(CanalPedido.SITE);
        pedido.setFormaPagamento(req.formaPagamento() == null ? FormaPagamento.PIX : req.formaPagamento());
        pedido.setPago(true); // pagamento simulado (RF-006)
        pedido.setEnderecoEntrega(endereco);
        pedido.setObservacoes(blankToNull(req.observacoes()));

        BigDecimal total = BigDecimal.ZERO;
        for (PedidoDTO.ItemRequest ir : req.itens()) {
            Prato p = pratos.get(ir.pratoId());
            PedidoItem item = new PedidoItem();
            item.setPedido(pedido);
            item.setPrato(p);
            item.setQuantidade(ir.quantidade());
            item.setPrecoUnitario(p.getPrecoVenda());
            item.setObservacoes(blankToNull(ir.observacoes()));
            pedido.getItens().add(item);
            total = total.add(p.getPrecoVenda().multiply(BigDecimal.valueOf(ir.quantidade())));
        }
        pedido.setValorTotal(total);
        registrarHistorico(pedido, StatusPedido.RECEBIDO, cliente);
        repository.save(pedido);
        return toResponse(pedido, atual);
    }

    /** RF-008: histórico do cliente logado, mais recente primeiro. */
    @Transactional(readOnly = true)
    public PageResponse<PedidoDTO.ResumoResponse> meus(Pageable pageable) {
        return PageResponse.of(repository.findByClienteId(SecurityUtils.usuarioAtual().id(), pageable), this::toResumo);
    }

    @Transactional(readOnly = true)
    public PedidoDTO.Response meuPedido(Long id) {
        UsuarioAutenticado atual = SecurityUtils.usuarioAtual();
        return toResponse(doCliente(id, atual), atual);
    }

    /** RF-007: status atual + timeline. Cliente só enxerga os próprios pedidos (evita IDOR). */
    @Transactional(readOnly = true)
    public PedidoDTO.StatusResponse status(Long id) {
        Pedido p = doCliente(id, SecurityUtils.usuarioAtual());
        return new PedidoDTO.StatusResponse(p.getId(), p.getStatus(), p.getUpdatedAt(), historico(p, false));
    }

    @Transactional
    public PedidoDTO.Response cancelarPeloCliente(Long id, PedidoDTO.CancelarRequest req) {
        UsuarioAutenticado atual = SecurityUtils.usuarioAtual();
        Pedido p = doCliente(id, atual);
        if (p.getStatus() == StatusPedido.CANCELADO) {
            throw new BusinessException("Este pedido já foi cancelado.");
        }
        if (p.getStatus() == StatusPedido.FINALIZADO) {
            throw new BusinessException("Este pedido já foi entregue e não pode ser cancelado.");
        }
        if (!CLIENTE_PODE_CANCELAR.contains(p.getStatus())) {
            throw new BusinessException("O pedido já está " + rotulo(p.getStatus())
                    + " e não pode mais ser cancelado pelo site. Entre em contato com o restaurante.");
        }
        cancelarInterno(p, "Cliente: " + req.motivo().trim(), atual);
        return toResponse(p, atual);
    }

    // ================================================================== ADMIN / COZINHA

    /** RF-019: lista paginada com filtros (status, canal, período). Mais recentes primeiro por padrão. */
    @Transactional(readOnly = true)
    public PageResponse<PedidoDTO.ResumoResponse> listar(List<StatusPedido> status, CanalPedido canal,
                                                       LocalDate dataInicio, LocalDate dataFim, Pageable pageable) {
        Specification<Pedido> spec = (root, query, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            if (status != null && !status.isEmpty()) {
                ps.add(root.get("status").in(status));
            }
            if (canal != null) {
                ps.add(cb.equal(root.get("canal"), canal));
            }
            if (dataInicio != null) {
                ps.add(cb.greaterThanOrEqualTo(root.get("createdAt"), dataInicio.atStartOfDay()));
            }
            if (dataFim != null) {
                ps.add(cb.lessThan(root.get("createdAt"), dataFim.plusDays(1).atStartOfDay()));
            }
            return cb.and(ps.toArray(Predicate[]::new));
        };
        return PageResponse.of(repository.findAll(spec, pageable), this::toResumo);
    }

    /** RF-020: detalhe completo. */
    @Transactional(readOnly = true)
    public PedidoDTO.Response detalhe(Long id) {
        return toResponse(get(id), SecurityUtils.usuarioAtual());
    }

    /**
     * RF-016: avança o status no fluxo. Ao ir para CONFIRMADO dispara a baixa automática (RF-017), tudo na
     * mesma transação: se faltar estoque (RN03) nada é salvo e a resposta é 422.
     */
    @Transactional
    public PedidoDTO.Response alterarStatus(Long id, StatusPedido novo) {
        UsuarioAutenticado atual = SecurityUtils.usuarioAtual();
        Pedido p = get(id);
        if (novo == StatusPedido.CANCELADO) {
            throw new BusinessException("Para cancelar use o endpoint de cancelamento informando o motivo.");
        }
        if (p.getStatus().isFinal()) {
            throw new BusinessException("O pedido já está " + p.getStatus() + " e não pode mais mudar de status.");
        }
        if (p.getStatus().proximo() != novo) {
            throw new BusinessException("Transição inválida: " + p.getStatus() + " → " + novo
                    + ". O próximo status permitido é " + p.getStatus().proximo() + ".");
        }
        if (atual.perfil() == Perfil.COZINHEIRO && !COZINHEIRO_PODE_IR_PARA.contains(novo)) {
            throw new ForbiddenException("O cozinheiro só pode mover pedidos para CONFIRMADO, EM_PREPARO e PRONTO. Saída para entrega e finalização são do gerente.");
        }
        if (novo == StatusPedido.CONFIRMADO) {
            estoqueService.baixarPorPedido(p);
        }
        p.setStatus(novo);
        registrarHistorico(p, novo, usuarioRepository.getReferenceById(atual.id()));
        return toResponse(p, atual);
    }

    /** RF-018 / RN04: cancelamento com motivo e estorno do estoque. */
    @Transactional
    public PedidoDTO.Response cancelar(Long id, PedidoDTO.CancelarRequest req) {
        UsuarioAutenticado atual = SecurityUtils.usuarioAtual();
        Pedido p = get(id);
        if (!podeCancelar(p, atual)) {
            if (p.getStatus() == StatusPedido.CANCELADO) {
                throw new BusinessException("Este pedido já foi cancelado.");
            }
            if (p.getStatus() == StatusPedido.FINALIZADO) {
                throw new BusinessException("Este pedido já foi entregue e não pode ser cancelado.");
            }
            throw new ForbiddenException("Após EM_PREPARO, somente GERENTE ou ADMIN podem cancelar o pedido.");
        }
        cancelarInterno(p, req.motivo().trim(), atual);
        return toResponse(p, atual);
    }

    /**
     * Fluxo 8.2, passo 6: "Sistema (automático ou manual) → FINALIZADO". Pedidos em SAIU_ENTREGA há mais de
     * N minutos são finalizados pelo sistema. Retorna quantos foram finalizados.
     */
    @Transactional
    public int finalizarEntregasAntigas(int minutos) {
        List<Pedido> antigos = repository.findTop100ByStatusAndUpdatedAtBefore(StatusPedido.SAIU_ENTREGA,
                java.time.LocalDateTime.now().minusMinutes(minutos));
        for (Pedido p : antigos) {
            p.setStatus(StatusPedido.FINALIZADO);
            registrarHistorico(p, StatusPedido.FINALIZADO, null);
        }
        return antigos.size();
    }

    // ================================================================== helpers

    private void cancelarInterno(Pedido p, String motivo, UsuarioAutenticado atual) {
        estoqueService.estornarPedido(p);
        p.setStatus(StatusPedido.CANCELADO);
        p.setMotivoCancelamento(motivo.length() > 500 ? motivo.substring(0, 500) : motivo);
        registrarHistorico(p, StatusPedido.CANCELADO, usuarioRepository.getReferenceById(atual.id()));
    }

    private static String rotulo(StatusPedido s) {
        return switch (s) {
            case EM_PREPARO -> "em preparo";
            case PRONTO -> "pronto";
            case SAIU_ENTREGA -> "a caminho";
            default -> s.name().toLowerCase();
        };
    }

    private boolean podeCancelar(Pedido p, UsuarioAutenticado u) {
        if (p.getStatus().isFinal()) {
            return false;
        }
        if (u.perfil() == Perfil.CLIENTE) {
            return CLIENTE_PODE_CANCELAR.contains(p.getStatus()) && p.getCliente().getId().equals(u.id());
        }
        // RN04: antes de EM_PREPARO qualquer perfil interno cancela; depois, só GERENTE/ADMIN.
        return !p.getStatus().emPreparoOuDepois() || u.is(Perfil.GERENTE, Perfil.ADMIN);
    }

    private List<StatusPedido> proximos(Pedido p, UsuarioAutenticado u) {
        StatusPedido prox = p.getStatus().proximo();
        if (prox == null || p.getStatus() == StatusPedido.CANCELADO || u.perfil() == Perfil.CLIENTE) {
            return List.of();
        }
        if (u.perfil() == Perfil.COZINHEIRO && !COZINHEIRO_PODE_IR_PARA.contains(prox)) {
            return List.of();
        }
        return List.of(prox);
    }

    private void registrarHistorico(Pedido p, StatusPedido status, Usuario usuario) {
        PedidoStatusHistorico h = new PedidoStatusHistorico();
        h.setPedido(p);
        h.setStatus(status);
        h.setUsuario(usuario);
        p.getHistorico().add(h);
    }

    private List<String> pratosSemEstoque(Map<Long, Integer> porcoes, Map<Long, Prato> pratos) {
        List<String> afetados = new ArrayList<>();
        porcoes.forEach((pratoId, qtd) -> {
            if (!estoqueService.verificarDisponibilidade(Map.of(pratoId, qtd)).isEmpty()) {
                afetados.add(pratos.get(pratoId).getNome() + " (quantidade solicitada: " + qtd + ")");
            }
        });
        return afetados;
    }

    private Pedido doCliente(Long id, UsuarioAutenticado u) {
        Pedido p = get(id);
        if (!p.getCliente().getId().equals(u.id())) {
            throw new NotFoundException("Pedido", id); // 404 em vez de 403 para não revelar existência
        }
        return p;
    }

    private Pedido get(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Pedido", id));
    }

    private List<PedidoDTO.HistoricoResponse> historico(Pedido p, boolean comResponsavel) {
        return p.getHistorico().stream()
                .map(h -> new PedidoDTO.HistoricoResponse(h.getStatus(), h.getCreatedAt(),
                        !comResponsavel ? null
                                : h.getUsuario() != null ? h.getUsuario().getNome()
                                : h.getStatus() == StatusPedido.FINALIZADO ? "Sistema (automático)" : null))
                .toList();
    }

    private PedidoDTO.Response toResponse(Pedido p, UsuarioAutenticado u) {
        boolean interno = u.perfil() != Perfil.CLIENTE;
        List<PedidoDTO.ItemResponse> itens = p.getItens().stream()
                .map(i -> new PedidoDTO.ItemResponse(i.getId(), i.getPrato().getId(), i.getPrato().getNome(),
                        i.getPrato().getFotoUrl(), i.getQuantidade(), i.getPrecoUnitario(),
                        i.getPrecoUnitario().multiply(BigDecimal.valueOf(i.getQuantidade())), i.getObservacoes()))
                .toList();
        Usuario c = p.getCliente();
        return new PedidoDTO.Response(p.getId(), p.getStatus(), p.getCanal(), p.getValorTotal(), p.getFormaPagamento(),
                p.isPago(), p.getEnderecoEntrega(), p.getObservacoes(), p.getMotivoCancelamento(), p.getCreatedAt(),
                p.getUpdatedAt(), c.getId(), c.getNome(), interno ? c.getTelefone() : null, itens,
                historico(p, interno), proximos(p, u), podeCancelar(p, u));
    }

    private PedidoDTO.ResumoResponse toResumo(Pedido p) {
        int qtd = p.getItens().stream().mapToInt(PedidoItem::getQuantidade).sum();
        String resumo = p.getItens().stream()
                .map(i -> i.getQuantidade() + "x " + i.getPrato().getNome())
                .collect(Collectors.joining(", "));
        return new PedidoDTO.ResumoResponse(p.getId(), p.getStatus(), p.getCanal(), p.getValorTotal(),
                p.getCreatedAt(), p.getUpdatedAt(), p.getCliente().getNome(), qtd, resumo);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
