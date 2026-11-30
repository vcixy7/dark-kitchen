package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.dto.PedidoDTO;
import br.com.flashfood.comanda.service.PedidoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.net.URI;

@RestController
@RequestMapping("/api/pedidos")
@PreAuthorize("hasRole('CLIENTE')")
@Tag(name = "Pedidos do cliente", description = "Checkout, acompanhamento e histórico (RF-006 a RF-008)")
public class PedidoClienteController {

    private final PedidoService service;

    public PedidoClienteController(PedidoService service) {
        this.service = service;
    }

    @PostMapping
    @Operation(summary = "Cria o pedido a partir do carrinho (pagamento simulado). 422 se faltar estoque.")
    public ResponseEntity<PedidoDTO.Response> criar(@Valid @RequestBody PedidoDTO.CriarRequest req) {
        PedidoDTO.Response r = service.criar(req);
        return ResponseEntity.created(URI.create("/api/pedidos/" + r.id())).body(r);
    }

    @GetMapping("/meus")
    @Operation(summary = "Histórico do cliente logado (mais recente primeiro)")
    public PageResponse<PedidoDTO.ResumoResponse> meus(
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return service.meus(pageable);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhe de um pedido do cliente logado")
    public PedidoDTO.Response detalhe(@PathVariable Long id) {
        return service.meuPedido(id);
    }

    @GetMapping("/{id}/status")
    @Operation(summary = "Status atual + timeline")
    public PedidoDTO.StatusResponse status(@PathVariable Long id) {
        return service.status(id);
    }

    @PatchMapping("/{id}/cancelar")
    @Operation(summary = "Cliente cancela o próprio pedido (somente RECEBIDO ou CONFIRMADO)")
    public PedidoDTO.Response cancelar(@PathVariable Long id, @Valid @RequestBody PedidoDTO.CancelarRequest req) {
        return service.cancelarPeloCliente(id, req);
    }
}
