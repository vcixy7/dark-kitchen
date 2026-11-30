package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.CompraDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.exception.BusinessException;
import br.com.flashfood.comanda.exception.NotFoundException;
import br.com.flashfood.comanda.model.*;
import br.com.flashfood.comanda.repository.PedidoCompraRepository;
import br.com.flashfood.comanda.repository.UsuarioRepository;
import br.com.flashfood.comanda.security.SecurityUtils;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** RF-024 e RF-025: pedidos de compra (RASCUNHO > ENVIADO > RECEBIDO) e recebimento com entrada no estoque. */
@Service
public class CompraService {

    private final PedidoCompraRepository repository;
    private final FornecedorService fornecedorService;
    private final IngredienteService ingredienteService;
    private final EstoqueService estoqueService;
    private final UsuarioRepository usuarioRepository;

    public CompraService(PedidoCompraRepository repository, FornecedorService fornecedorService,
                         IngredienteService ingredienteService, EstoqueService estoqueService,
                         UsuarioRepository usuarioRepository) {
        this.repository = repository;
        this.fornecedorService = fornecedorService;
        this.ingredienteService = ingredienteService;
        this.estoqueService = estoqueService;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<CompraDTO.Response> listar(StatusCompra status, Long fornecedorId, Pageable pageable) {
        return PageResponse.of(repository.buscar(status, fornecedorId, pageable), c -> toResponse(c, false));
    }

    @Transactional(readOnly = true)
    public CompraDTO.Response buscar(Long id) {
        return toResponse(get(id), true);
    }

    @Transactional
    public CompraDTO.Response criar(CompraDTO.Request req) {
        PedidoCompra c = new PedidoCompra();
        c.setUsuario(usuarioRepository.getReferenceById(SecurityUtils.usuarioAtual().id()));
        c.setStatus(StatusCompra.RASCUNHO);
        aplicar(c, req);
        return toResponse(repository.save(c), true);
    }

    @Transactional
    public CompraDTO.Response atualizar(Long id, CompraDTO.Request req) {
        PedidoCompra c = get(id);
        exigirStatus(c, StatusCompra.RASCUNHO, "Somente compras em RASCUNHO podem ser editadas.");
        aplicar(c, req);
        return toResponse(c, true);
    }

    @Transactional
    public CompraDTO.Response enviar(Long id) {
        PedidoCompra c = get(id);
        exigirStatus(c, StatusCompra.RASCUNHO, "Somente compras em RASCUNHO podem ser enviadas.");
        if (c.getItens().isEmpty()) {
            throw new BusinessException("A compra não possui itens.");
        }
        c.setStatus(StatusCompra.ENVIADO);
        return toResponse(c, true);
    }

    /**
     * RF-025 / RN05: ao receber, cria ENTRADA no estoque para cada item, atualiza o custo unitário do
     * ingrediente para o preço novo e registra o histórico de preços. O food cost dos pratos é
     * recalculado automaticamente (é derivado do custo atual dos ingredientes).
     */
    @Transactional
    public CompraDTO.Response receber(Long id, CompraDTO.ReceberRequest req) {
        PedidoCompra c = get(id);
        exigirStatus(c, StatusCompra.ENVIADO, "Somente compras ENVIADAS podem ser recebidas.");
        Map<Long, CompraDTO.ReceberItem> infos = req == null || req.itens() == null ? Map.of()
                : req.itens().stream().collect(Collectors.toMap(CompraDTO.ReceberItem::itemId, Function.identity(),
                (a, b) -> b));

        for (PedidoCompraItem item : c.getItens()) {
            CompraDTO.ReceberItem info = infos.get(item.getId());
            estoqueService.entradaCompra(c, item, info == null ? null : info.lote(), info == null ? null : info.validade());
            Ingrediente ing = item.getIngrediente();
            ing.setCustoUnitario(item.getPrecoUnitario().setScale(4, RoundingMode.HALF_UP)); // RN05
            fornecedorService.registrarHistorico(c.getFornecedor(), ing, item.getPrecoUnitario(), "COMPRA");
        }
        c.setStatus(StatusCompra.RECEBIDO);
        c.setRecebidoEm(LocalDateTime.now());
        return toResponse(c, true);
    }

    /** RN06: cancelamento lógico. */
    @Transactional
    public void cancelar(Long id) {
        PedidoCompra c = get(id);
        if (c.getStatus() == StatusCompra.RECEBIDO) {
            throw new BusinessException("Compras já recebidas não podem ser canceladas.");
        }
        c.setStatus(StatusCompra.CANCELADO);
    }

    // ------------------------------------------------------------------ helpers

    private void aplicar(PedidoCompra c, CompraDTO.Request req) {
        Fornecedor f = fornecedorService.get(req.fornecedorId());
        if (f.getStatus() != Status.ATIVO) {
            throw new BusinessException("O fornecedor '" + f.getRazaoSocial() + "' está inativo.");
        }
        Set<Long> vistos = new HashSet<>();
        c.setFornecedor(f);
        c.setObservacoes(req.observacoes());
        c.getItens().clear();
        BigDecimal total = BigDecimal.ZERO;
        for (CompraDTO.ItemRequest ir : req.itens()) {
            if (!vistos.add(ir.ingredienteId())) {
                throw new BusinessException("Ingrediente repetido na compra (id " + ir.ingredienteId() + ").");
            }
            Ingrediente ing = ingredienteService.get(ir.ingredienteId());
            BigDecimal precoCatalogo = fornecedorService.precoCatalogo(f.getId(), ing.getId());
            if (precoCatalogo == null) {
                throw new BusinessException("'" + ing.getNome() + "' não é vendido por " + f.getRazaoSocial()
                        + ". Cadastre no catálogo do fornecedor ou escolha outro fornecedor na cotação.");
            }
            // preço do catálogo, ou um valor negociado informado pelo comprador
            BigDecimal preco = ir.precoUnitario() != null ? ir.precoUnitario() : precoCatalogo;
            PedidoCompraItem item = new PedidoCompraItem();
            item.setPedidoCompra(c);
            item.setIngrediente(ing);
            item.setQuantidade(ir.quantidade());
            item.setPrecoUnitario(preco.setScale(4, RoundingMode.HALF_UP));
            item.setSubtotal(ir.quantidade().multiply(preco).setScale(2, RoundingMode.HALF_UP));
            total = total.add(item.getSubtotal());
            c.getItens().add(item);
        }
        c.setValorTotal(total);
    }

    private void exigirStatus(PedidoCompra c, StatusCompra esperado, String msg) {
        if (c.getStatus() != esperado) {
            throw new BusinessException(msg + " Status atual: " + c.getStatus() + ".");
        }
    }

    private PedidoCompra get(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Pedido de compra", id));
    }

    private CompraDTO.Response toResponse(PedidoCompra c, boolean comItens) {
        List<CompraDTO.ItemResponse> itens = !comItens ? List.of() : c.getItens().stream()
                .map(i -> new CompraDTO.ItemResponse(i.getId(), i.getIngrediente().getId(), i.getIngrediente().getNome(),
                        i.getIngrediente().getUnidadePadrao(), i.getQuantidade(), i.getPrecoUnitario(), i.getSubtotal()))
                .toList();
        return new CompraDTO.Response(c.getId(), c.getFornecedor().getId(), c.getFornecedor().getRazaoSocial(),
                c.getStatus(), c.getValorTotal(), c.getObservacoes(), c.getUsuario().getNome(), c.getRecebidoEm(),
                c.getCreatedAt(), itens);
    }
}
