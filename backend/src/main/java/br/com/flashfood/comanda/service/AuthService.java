package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.AuthDTO;
import br.com.flashfood.comanda.dto.UsuarioDTO;
import br.com.flashfood.comanda.exception.ApiException;
import br.com.flashfood.comanda.exception.BusinessException;
import br.com.flashfood.comanda.exception.NotFoundException;
import br.com.flashfood.comanda.model.Perfil;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.model.Usuario;
import br.com.flashfood.comanda.repository.UsuarioRepository;
import br.com.flashfood.comanda.security.JwtService;
import br.com.flashfood.comanda.security.LoginAttemptService;
import br.com.flashfood.comanda.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;

@Service
public class AuthService {

    /** Hash "dummy" para equalizar o tempo de resposta quando o e-mail não existe (evita enumeração). */
    private final String dummyHash;

    private final UsuarioRepository usuarioRepository;
    private final UsuarioService usuarioService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginAttemptService loginAttempts;

    public AuthService(UsuarioRepository usuarioRepository, UsuarioService usuarioService,
                       PasswordEncoder passwordEncoder, JwtService jwtService, LoginAttemptService loginAttempts) {
        this.usuarioRepository = usuarioRepository;
        this.usuarioService = usuarioService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginAttempts = loginAttempts;
        this.dummyHash = passwordEncoder.encode(java.util.UUID.randomUUID().toString());
    }

    /** RF-038: login único para CLIENTE e equipe interna. Retorna JWT com o perfil no payload. */
    @Transactional(readOnly = true)
    public AuthDTO.TokenResponse login(AuthDTO.LoginRequest req, String ip) {
        String email = normalizarEmail(req.email());
        String chave = ip + "|" + email;
        if (loginAttempts.bloqueado(chave)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Muitas tentativas de login. Aguarde alguns minutos e tente novamente.");
        }

        Usuario usuario = usuarioRepository.findByEmail(email).orElse(null);
        String hash = usuario == null ? dummyHash : usuario.getSenhaHash();
        boolean senhaOk = passwordEncoder.matches(req.senha(), hash);

        if (usuario == null || !senhaOk) {
            loginAttempts.falhou(chave);
            throw new BadCredentialsException("credenciais inválidas");
        }
        if (usuario.getStatus() != Status.ATIVO) {
            throw new DisabledException("usuário inativo");
        }
        loginAttempts.sucesso(chave);
        return token(usuario);
    }

    /** RF-039 / RF-004: cadastro público sempre cria perfil CLIENTE. RN10: e-mail único (409). */
    @Transactional
    public AuthDTO.TokenResponse register(AuthDTO.RegisterRequest req) {
        Usuario u = new Usuario();
        u.setNome(req.nome().trim());
        u.setEmail(normalizarEmail(req.email()));
        u.setSenhaHash(passwordEncoder.encode(req.senha()));
        u.setPerfil(Perfil.CLIENTE);
        u.setTelefone(req.telefone().trim());
        u.setEndereco(req.endereco().trim());
        u.setStatus(Status.ATIVO);
        Usuario salvo = usuarioService.salvarNovo(u);
        return token(salvo);
    }

    @Transactional(readOnly = true)
    public UsuarioDTO.Response me() {
        Long id = SecurityUtils.usuarioAtual().id();
        return UsuarioDTO.Response.from(usuarioRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Usuário", id)));
    }

    @Transactional
    public UsuarioDTO.Response atualizarPerfil(AuthDTO.AtualizarPerfilRequest req) {
        Long id = SecurityUtils.usuarioAtual().id();
        Usuario u = usuarioRepository.findById(id).orElseThrow(() -> new NotFoundException("Usuário", id));
        u.setNome(req.nome().trim());
        u.setTelefone(blankToNull(req.telefone()));
        u.setEndereco(blankToNull(req.endereco()));
        return UsuarioDTO.Response.from(u);
    }

    @Transactional
    public void alterarSenha(AuthDTO.AlterarSenhaRequest req) {
        Long id = SecurityUtils.usuarioAtual().id();
        Usuario u = usuarioRepository.findById(id).orElseThrow(() -> new NotFoundException("Usuário", id));
        if (!passwordEncoder.matches(req.senhaAtual(), u.getSenhaHash())) {
            throw new BusinessException("Senha atual incorreta.");
        }
        if (passwordEncoder.matches(req.novaSenha(), u.getSenhaHash())) {
            throw new BusinessException("A nova senha deve ser diferente da atual.");
        }
        u.setSenhaHash(passwordEncoder.encode(req.novaSenha()));
    }

    private AuthDTO.TokenResponse token(Usuario u) {
        Instant agora = Instant.now();
        return new AuthDTO.TokenResponse(jwtService.gerarToken(u), "Bearer", jwtService.expiracao(agora),
                jwtService.expiracaoSegundos(), UsuarioDTO.Response.from(u));
    }

    static String normalizarEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
