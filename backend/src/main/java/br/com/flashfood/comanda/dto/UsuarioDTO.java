package br.com.flashfood.comanda.dto;

import br.com.flashfood.comanda.model.Perfil;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.model.Usuario;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class UsuarioDTO {

    private UsuarioDTO() {
    }

    /** Nunca contém a senha (RNF01). */
    public record Response(Long id, String nome, String email, Perfil perfil, String telefone, String endereco,
                           Status status, LocalDateTime createdAt) {
        public static Response from(Usuario u) {
            return new Response(u.getId(), u.getNome(), u.getEmail(), u.getPerfil(), u.getTelefone(),
                    u.getEndereco(), u.getStatus(), u.getCreatedAt());
        }
    }

    public record CreateRequest(
            @NotBlank @Size(min = 2, max = 120) String nome,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Pattern(regexp = AuthDTO.SENHA_REGEX, message = AuthDTO.SENHA_MSG) String senha,
            @NotNull Perfil perfil,
            @Pattern(regexp = AuthDTO.TELEFONE_REGEX, message = "telefone inválido") String telefone) {
    }

    public record UpdateRequest(
            @NotBlank @Size(min = 2, max = 120) String nome,
            @NotBlank @Email @Size(max = 160) String email,
            @NotNull Perfil perfil,
            @Pattern(regexp = AuthDTO.TELEFONE_REGEX, message = "telefone inválido") String telefone,
            @NotNull Status status,
            /** Opcional: quando informado, redefine a senha. */
            @Pattern(regexp = AuthDTO.SENHA_REGEX, message = AuthDTO.SENHA_MSG) String novaSenha) {
    }
}
