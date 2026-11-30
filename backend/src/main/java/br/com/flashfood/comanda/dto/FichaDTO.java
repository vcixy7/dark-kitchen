package br.com.flashfood.comanda.dto;

import br.com.flashfood.comanda.model.Unidade;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public final class FichaDTO {

    private FichaDTO() {
    }

    public record ItemRequest(
            @NotNull Long ingredienteId,
            @NotNull @DecimalMin(value = "0.001", message = "deve ser maior que zero") @Digits(integer = 9, fraction = 3)
            BigDecimal quantidade,
            @NotNull Unidade unidade,
            /** RN08: fator de correção não pode ser menor que 1.0. */
            @NotNull @DecimalMin(value = "1.0", message = "fator de correção deve ser >= 1.0") @DecimalMax("10.0")
            @Digits(integer = 3, fraction = 3)
            BigDecimal fatorCorrecao) {
    }

    public record Request(
            @NotNull @Min(1) @Max(1000) Integer rendimento,
            @Size(max = 10000) String modoPreparo,
            @NotEmpty(message = "a ficha técnica precisa de pelo menos 1 ingrediente")
            @Size(max = 60) List<@Valid ItemRequest> itens) {
    }

    /** Simulação de custo em tempo real enquanto o admin edita a ficha (RF-012). */
    public record SimularRequest(
            @DecimalMin("0.00") BigDecimal precoVenda,
            @NotNull @Min(1) @Max(1000) Integer rendimento,
            @NotNull @Size(max = 60) List<@Valid ItemRequest> itens) {
    }

    public record ItemResponse(Long id, Long ingredienteId, String ingredienteNome, String ingredienteSku,
                               BigDecimal quantidade, Unidade unidade, BigDecimal fatorCorrecao) {
    }

    public record Response(Long id, Long pratoId, Integer rendimento, String modoPreparo,
                           List<ItemResponse> itens, CustoResponse custo) {
    }

    public record ItemCusto(Long ingredienteId, String ingredienteNome, BigDecimal quantidade, Unidade unidade,
                            BigDecimal fatorCorrecao, BigDecimal custoUnitario, Unidade unidadeCusto,
                            BigDecimal custo) {
    }

    /**
     * custo = SUM(qtd × fator_correcao × custo_unitario) / rendimento (RF-012)
     * foodCost = custo / preco_venda × 100 (RF-013). faixa: VERDE ≤30, AMARELO 31–35, VERMELHO >35.
     */
    public record CustoResponse(Long pratoId, BigDecimal precoVenda, Integer rendimento, BigDecimal custoTotal,
                                BigDecimal custoPorcao, BigDecimal foodCost, String faixa, String alerta,
                                List<ItemCusto> itens) {
    }
}
