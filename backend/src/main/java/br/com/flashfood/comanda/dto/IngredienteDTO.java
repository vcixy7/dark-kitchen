package br.com.flashfood.comanda.dto;

import br.com.flashfood.comanda.model.Ingrediente;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.model.Unidade;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public final class IngredienteDTO {

    private IngredienteDTO() {
    }

    public record Request(
            @NotBlank @Size(min = 2, max = 120) String nome,
            @NotBlank @Size(max = 40) @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "use letras, números, - ou _")
            String sku,
            @NotNull Unidade unidadePadrao,
            @NotNull @DecimalMin("0.000") @Digits(integer = 9, fraction = 3) BigDecimal estoqueMinimo,
            @NotNull @DecimalMin("0.0000") @Digits(integer = 6, fraction = 4) BigDecimal custoUnitario,
            Status status) {
    }

    public record Response(Long id, String nome, String sku, Unidade unidadePadrao, BigDecimal estoqueMinimo,
                           BigDecimal custoUnitario, Status status, BigDecimal saldo) {
        public static Response from(Ingrediente i, BigDecimal saldo) {
            return new Response(i.getId(), i.getNome(), i.getSku(), i.getUnidadePadrao(), i.getEstoqueMinimo(),
                    i.getCustoUnitario(), i.getStatus(), saldo);
        }
    }
}
