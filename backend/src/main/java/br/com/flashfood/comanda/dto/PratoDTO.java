package br.com.flashfood.comanda.dto;

import br.com.flashfood.comanda.model.Prato;
import br.com.flashfood.comanda.model.StatusPrato;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public final class PratoDTO {

    private PratoDTO() {
    }

    public record Request(
            @NotNull Long categoriaId,
            @NotBlank @Size(min = 2, max = 120) String nome,
            @Size(max = 2000) String descricao,
            @Size(max = 500) @Pattern(regexp = "^(https?://\\S+)?$", message = "deve ser uma URL http(s) válida")
            String fotoUrl,
            @NotNull @DecimalMin(value = "0.01") @Digits(integer = 8, fraction = 2) BigDecimal precoVenda,
            @NotNull @Min(1) @Max(600) Integer tempoPreparoMin,
            StatusPrato status,
            /** Opcional: salva a ficha técnica na mesma transação. */
            @Valid FichaDTO.Request ficha) {
    }

    public record Response(Long id, Long categoriaId, String categoriaNome, String nome, String descricao,
                           String fotoUrl, BigDecimal precoVenda, Integer tempoPreparoMin, StatusPrato status,
                           BigDecimal custo, BigDecimal foodCost, String faixaFoodCost, boolean possuiFicha) {
    }

    /** Item público do cardápio: sem custo nem dados internos. */
    public record CardapioItem(Long id, String nome, String descricao, String fotoUrl, BigDecimal precoVenda,
                               Integer tempoPreparoMin, Long categoriaId, String categoriaNome) {
        public static CardapioItem from(Prato p) {
            return new CardapioItem(p.getId(), p.getNome(), p.getDescricao(), p.getFotoUrl(), p.getPrecoVenda(),
                    p.getTempoPreparoMin(), p.getCategoria().getId(), p.getCategoria().getNome());
        }
    }
}
