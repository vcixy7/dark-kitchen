package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.dto.UsuarioDTO;
import br.com.flashfood.comanda.exception.BusinessException;
import br.com.flashfood.comanda.exception.ConflictException;
import br.com.flashfood.comanda.exception.NotFoundException;
import br.com.flashfood.comanda.model.Perfil;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.model.Usuario;
import br.com.flashfood.comanda.repository.UsuarioRepository;
import br.com.flashfood.comanda.security.SecurityUtils;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumSet;
import java.util.Set;

/** RF-041: gestão de usuários internos (somente ADMIN). */
@Service
public class UsuarioService {

    private static final Set<Perfil> INTERNOS = EnumSet.of(Perfil.ADMIN, Perfil.GERENTE, Perfil.COZINHEIRO);

    private final UsuarioRepository repository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository repository, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public PageResponse<UsuarioDTO.Response> listar(Perfil perfil, Pageable pageable) {
        Set<Perfil> filtro = perfil == null ? EnumSet.allOf(Perfil.class) : EnumSet.of(perfil);
        return PageResponse.of(repository.findByPerfilIn(filtro, pageable), UsuarioDTO.Response::from);
    }

    @Transactional(readOnly = true)
    public UsuarioDTO.Response buscar(Long id) {
        return UsuarioDTO.Response.from(get(id));
    }

    @Transactional
    public UsuarioDTO.Response criar(UsuarioDTO.CreateRequest req) {
        validarPerfilInterno(req.perfil());
        Usuario u = new Usuario();
        u.setNome(req.nome().trim());
        u.setEmail(AuthService.normalizarEmail(req.email()));
        u.setSenhaHash(passwordEncoder.encode(req.senha()));
        u.setPerfil(req.perfil());
        u.setTelefone(req.telefone());
        u.setStatus(Status.ATIVO);
        return UsuarioDTO.Response.from(salvarNovo(u));
    }

    @Transactional
    public UsuarioDTO.Response atualizar(Long id, UsuarioDTO.UpdateRequest req) {
        Usuario u = get(id);
        String email = AuthService.normalizarEmail(req.email());
        if (repository.existsByEmailAndIdNot(email, id)) {
            throw new ConflictException("Já existe um usuário com este e-mail.");
        }
        Long atual = SecurityUtils.usuarioAtual().id();
        if (u.getPerfil() != Perfil.CLIENTE) {
            validarPerfilInterno(req.perfil());
        } else if (req.perfil() != Perfil.CLIENTE) {
            throw new BusinessException("Contas de cliente não podem ser promovidas a perfil interno.");
        }
        if (id.equals(atual) && (req.status() != Status.ATIVO || req.perfil() != Perfil.ADMIN)) {
            throw new BusinessException("Você não pode desativar nem rebaixar o seu próprio usuário.");
        }
        u.setNome(req.nome().trim());
        u.setEmail(email);
        u.setPerfil(req.perfil());
        u.setTelefone(req.telefone());
        u.setStatus(req.status());
        if (req.novaSenha() != null && !req.novaSenha().isBlank()) {
            u.setSenhaHash(passwordEncoder.encode(req.novaSenha()));
        }
        return UsuarioDTO.Response.from(u);
    }

    /** RN06: exclusão lógica. */
    @Transactional
    public void desativar(Long id) {
        if (id.equals(SecurityUtils.usuarioAtual().id())) {
            throw new BusinessException("Você não pode desativar o seu próprio usuário.");
        }
        get(id).setStatus(Status.INATIVO);
    }

    /** RN10: e-mail único → 409. */
    @Transactional
    public Usuario salvarNovo(Usuario u) {
        if (repository.existsByEmail(u.getEmail())) {
            throw new ConflictException("Já existe uma conta cadastrada com este e-mail.");
        }
        return repository.save(u);
    }

    private void validarPerfilInterno(Perfil perfil) {
        if (!INTERNOS.contains(perfil)) {
            throw new BusinessException("Perfil inválido para usuário interno. Use ADMIN, GERENTE ou COZINHEIRO.");
        }
    }

    private Usuario get(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Usuário", id));
    }
}
