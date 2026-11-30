package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.dto.PedidoDTO;
import br.com.flashfood.comanda.model.CanalPedido;
import br.com.flashfood.comanda.model.StatusPedido;
import br.com.flashfood.comanda.service.PedidoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/pedidos")
@PreAuthorize("hasAnyRole('ADMIN','GERENTE','COZINHEIRO')")
@Tag(name = "Pedidos (cozinha/admin)", description = "RF-015 a RF-020")
public class PedidoAdminController {

    private final PedidoService service;

    public PedidoAdminController(PedidoService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista paginada com filtros: status (vários), canal, período")
    public PageResponse<PedidoDTO.ResumoResponse> listar(
            @RequestParam(required = false) List<StatusPedido> status,
            @RequestParam(required = false) CanalPedido canal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return service.listar(status, canal, dataInicio, dataFim, pageable);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhe completo do pedido com timeline")
    public PedidoDTO.Response detalhe(@PathVariable Long id) {
        return service.detalhe(id);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Avança o status. CONFIRMADO dispara baixa automática no estoque (422 se faltar).")
    public PedidoDTO.Response status(@PathVariable Long id, @Valid @RequestBody PedidoDTO.AlterarStatusRequest req) {
        return service.alterarStatus(id, req.status());
    }

    @PatchMapping("/{id}/cancelar")
    @Operation(summary = "Cancela com motivo e estorna o estoque. Após EM_PREPARO só GERENTE/ADMIN.")
    public PedidoDTO.Response cancelar(@PathVariable Long id, @Valid @RequestBody PedidoDTO.CancelarRequest req) {
        return service.cancelar(id, req);
    }
}
