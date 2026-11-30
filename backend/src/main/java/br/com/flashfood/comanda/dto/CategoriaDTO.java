package br.com.flashfood.comanda.dto;

import br.com.flashfood.comanda.model.Categoria;
import br.com.flashfood.comanda.model.Status;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class CategoriaDTO {

    private CategoriaDTO() {
    }

    public record Request(
            @NotBlank @Size(min = 2, max = 80) String nome,
            @Size(max = 255) String descricao,
            @Min(0) @Max(9999) Integer ordem,
            Status status) {
    }

    public record Response(Long id, String nome, String descricao, Integer ordem, Status status) {
        public static Response from(Categoria c) {
            return new Response(c.getId(), c.getNome(), c.getDescricao(), c.getOrdem(), c.getStatus());
        }
    }
}
