package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.CategoriaDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.service.CategoriaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/categorias")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Categorias", description = "RF-009 (somente ADMIN: o cardápio é do dono — SRS §1.3)")
public class CategoriaController {

    private final CategoriaService service;

    public CategoriaController(CategoriaService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<CategoriaDTO.Response> listar(@RequestParam(required = false) Status status,
                                                      @PageableDefault(size = 20, sort = {"ordem", "nome"}) Pageable pageable) {
        return service.listar(status, pageable);
    }

    @GetMapping("/{id}")
    public CategoriaDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoriaDTO.Response criar(@Valid @RequestBody CategoriaDTO.Request req) {
        return service.criar(req);
    }

    @PutMapping("/{id}")
    public CategoriaDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody CategoriaDTO.Request req) {
        return service.atualizar(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desativa (exclusão lógica)")
    public void desativar(@PathVariable Long id) {
        service.desativar(id);
    }
}
