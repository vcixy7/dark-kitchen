package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.CompraDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.model.StatusCompra;
import br.com.flashfood.comanda.service.CompraService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/compras")
@PreAuthorize("hasAnyRole('ADMIN','GERENTE')")
@Tag(name = "Compras", description = "RF-024 e RF-025")
public class CompraController {

    private final CompraService service;

    public CompraController(CompraService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<CompraDTO.Response> listar(@RequestParam(required = false) StatusCompra status,
                                                   @RequestParam(required = false) Long fornecedorId,
                                                   @PageableDefault(size = 20, sort = "createdAt",
                                                           direction = Sort.Direction.DESC) Pageable pageable) {
        return service.listar(status, fornecedorId, pageable);
    }

    @GetMapping("/{id}")
    public CompraDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria pedido de compra em RASCUNHO (preço do catálogo se não informado)")
    public CompraDTO.Response criar(@Valid @RequestBody CompraDTO.Request req) {
        return service.criar(req);
    }

    @PutMapping("/{id}")
    public CompraDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody CompraDTO.Request req) {
        return service.atualizar(id, req);
    }

    @PatchMapping("/{id}/enviar")
    @Operation(summary = "RASCUNHO > ENVIADO")
    public CompraDTO.Response enviar(@PathVariable Long id) {
        return service.enviar(id);
    }

    @PostMapping("/{id}/receber")
    @Operation(summary = "ENVIADO > RECEBIDO: entrada no estoque e atualização do custo unitário (RN05)")
    public CompraDTO.Response receber(@PathVariable Long id,
                                      @Valid @RequestBody(required = false) CompraDTO.ReceberRequest req) {
        return service.receber(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Cancela a compra (exclusão lógica)")
    public void cancelar(@PathVariable Long id) {
        service.cancelar(id);
    }
}
