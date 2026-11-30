package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.dto.UsuarioDTO;
import br.com.flashfood.comanda.model.Perfil;
import br.com.flashfood.comanda.service.UsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/usuarios")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Usuários", description = "RF-041 (somente ADMIN)")
public class UsuarioController {

    private final UsuarioService service;

    public UsuarioController(UsuarioService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<UsuarioDTO.Response> listar(@RequestParam(required = false) Perfil perfil,
                                                    @PageableDefault(size = 20, sort = "nome") Pageable pageable) {
        return service.listar(perfil, pageable);
    }

    @GetMapping("/{id}")
    public UsuarioDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria usuário interno (ADMIN, GERENTE ou COZINHEIRO)")
    public UsuarioDTO.Response criar(@Valid @RequestBody UsuarioDTO.CreateRequest req) {
        return service.criar(req);
    }

    @PutMapping("/{id}")
    public UsuarioDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody UsuarioDTO.UpdateRequest req) {
        return service.atualizar(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desativa (exclusão lógica)")
    public void desativar(@PathVariable Long id) {
        service.desativar(id);
    }
}
