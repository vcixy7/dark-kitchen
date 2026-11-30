package br.com.flashfood.comanda.dto;

import br.com.flashfood.comanda.model.StatusCompra;
import br.com.flashfood.comanda.model.Unidade;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class CompraDTO {

    private CompraDTO() {
    }

    public record ItemRequest(
            @NotNull Long ingredienteId,
            /** Quantidade na unidade padrão do ingrediente. */
            @NotNull @DecimalMin(value = "0.001") @Digits(integer = 9, fraction = 3) BigDecimal quantidade,
            /** Opcional: se nulo, usa o preço do catálogo do fornecedor. Por unidade padrão. */
            @DecimalMin("0.0000") @Digits(integer = 6, fraction = 4) BigDecimal precoUnitario) {
    }

    public record Request(
            @NotNull Long fornecedorId,
            @Size(max = 500) String observacoes,
            @NotEmpty @Size(max = 100) List<@Valid ItemRequest> itens) {
    }

    public record ReceberItem(@NotNull Long itemId, @Size(max = 60) String lote, LocalDate validade) {
    }

    public record ReceberRequest(@Size(max = 100) List<@Valid ReceberItem> itens) {
    }

    public record ItemResponse(Long id, Long ingredienteId, String ingredienteNome, Unidade unidade,
                               BigDecimal quantidade, BigDecimal precoUnitario, BigDecimal subtotal) {
    }

    public record Response(Long id, Long fornecedorId, String fornecedorNome, StatusCompra status,
                           BigDecimal valorTotal, String observacoes, String usuarioNome,
                           LocalDateTime recebidoEm, LocalDateTime createdAt, List<ItemResponse> itens) {
    }
}
