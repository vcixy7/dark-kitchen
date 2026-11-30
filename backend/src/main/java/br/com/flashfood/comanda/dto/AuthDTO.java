package br.com.flashfood.comanda.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class AuthDTO {

    private AuthDTO() {
    }

    public static final String SENHA_REGEX = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$";
    public static final String SENHA_MSG = "deve ter de 8 a 72 caracteres, com letras e números";
    public static final String TELEFONE_REGEX = "^[0-9()+\\-\\s]{8,20}$";

    public record LoginRequest(
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Size(max = 72) String senha) {
    }

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 120) String nome,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Pattern(regexp = SENHA_REGEX, message = SENHA_MSG) String senha,
            @NotBlank @Pattern(regexp = TELEFONE_REGEX, message = "telefone inválido") String telefone,
            @NotBlank @Size(min = 5, max = 255) String endereco) {
    }

    public record TokenResponse(
            String token,
            String tipo,
            Instant expiraEm,
            long expiraEmSegundos,
            UsuarioDTO.Response usuario) {
    }

    public record AtualizarPerfilRequest(
            @NotBlank @Size(min = 2, max = 120) String nome,
            @Pattern(regexp = TELEFONE_REGEX, message = "telefone inválido") String telefone,
            @Size(max = 255) String endereco) {
    }

    public record AlterarSenhaRequest(
            @NotBlank @Size(max = 72) String senhaAtual,
            @NotBlank @Pattern(regexp = SENHA_REGEX, message = SENHA_MSG) String novaSenha) {
    }
}
