package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.FornecedorDTO;
import br.com.flashfood.comanda.dto.IngredienteDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.service.FornecedorService;
import br.com.flashfood.comanda.service.IngredienteService;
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
@RequestMapping("/api/admin/ingredientes")
@PreAuthorize("hasAnyRole('ADMIN','GERENTE')")
@Tag(name = "Ingredientes", description = "RF-027 (consulta: ADMIN/GERENTE · cadastro: ADMIN) e histórico de preços (RF-026)")
public class IngredienteController {

    private final IngredienteService service;
    private final FornecedorService fornecedorService;

    public IngredienteController(IngredienteService service, FornecedorService fornecedorService) {
        this.service = service;
        this.fornecedorService = fornecedorService;
    }

    @GetMapping
    public PageResponse<IngredienteDTO.Response> listar(@RequestParam(required = false) Status status,
                                                        @RequestParam(required = false) String busca,
                                                        @PageableDefault(size = 20, sort = "nome") Pageable pageable) {
        return service.listar(status, busca, pageable);
    }

    @GetMapping("/{id}")
    public IngredienteDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public IngredienteDTO.Response criar(@Valid @RequestBody IngredienteDTO.Request req) {
        return service.criar(req);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public IngredienteDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody IngredienteDTO.Request req) {
        return service.atualizar(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Desativa (exclusão lógica)")
    public void desativar(@PathVariable Long id) {
        service.desativar(id);
    }

    @GetMapping("/{id}/historico-precos")
    @Operation(summary = "Histórico de preços por fornecedor (para o gráfico de evolução)")
    public PageResponse<FornecedorDTO.PrecoHistoricoResponse> historico(@PathVariable Long id,
            @PageableDefault(size = 200, sort = "createdAt", direction = Sort.Direction.ASC) Pageable pageable) {
        return fornecedorService.historico(id, pageable);
    }
}
