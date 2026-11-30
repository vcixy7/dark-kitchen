package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.AuthDTO;
import br.com.flashfood.comanda.dto.UsuarioDTO;
import br.com.flashfood.comanda.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticação", description = "Login, cadastro de cliente e conta do usuário logado")
public class AuthController {

    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(summary = "Login (todos os perfis). Retorna JWT com o perfil no payload.")
    public AuthDTO.TokenResponse login(@Valid @RequestBody AuthDTO.LoginRequest req, HttpServletRequest http) {
        return service.login(req, br.com.flashfood.comanda.security.ClientIp.of(http));
    }

    @PostMapping("/register")
    @SecurityRequirements
    @Operation(summary = "Cadastro público. Sempre cria perfil CLIENTE.")
    public ResponseEntity<AuthDTO.TokenResponse> register(@Valid @RequestBody AuthDTO.RegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.register(req));
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Dados do usuário logado")
    public UsuarioDTO.Response me() {
        return service.me();
    }

    @PutMapping("/me")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Atualiza nome, telefone e endereço do usuário logado")
    public UsuarioDTO.Response atualizar(@Valid @RequestBody AuthDTO.AtualizarPerfilRequest req) {
        return service.atualizarPerfil(req);
    }

    @PutMapping("/me/senha")
    @PreAuthorize("isAuthenticated()")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Altera a senha do usuário logado")
    public void alterarSenha(@Valid @RequestBody AuthDTO.AlterarSenhaRequest req) {
        service.alterarSenha(req);
    }
}
