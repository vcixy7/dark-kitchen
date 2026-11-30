package br.com.flashfood.comanda.dto;

import br.com.flashfood.comanda.model.EstoqueMovimentacao;
import br.com.flashfood.comanda.model.MotivoMovimentacao;
import br.com.flashfood.comanda.model.TipoMovimentacao;
import br.com.flashfood.comanda.model.Unidade;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public final class EstoqueDTO {

    private EstoqueDTO() {
    }

    public record SaldoResponse(Long ingredienteId, String nome, String sku, Unidade unidade, BigDecimal saldo,
                                BigDecimal estoqueMinimo, BigDecimal custoUnitario, BigDecimal valorEstoque,
                                boolean abaixoMinimo) {
    }

    /**
     * Movimentação manual: SAIDA (perdas — RF-030) com motivo DESPERDICIO, VENCIMENTO, QUEBRA ou USO_INTERNO,
     * ou ENTRADA manual de ajuste (RF-028) com motivo AJUSTE.
     */
    public record MovimentacaoRequest(
            @NotNull Long ingredienteId,
            @NotNull TipoMovimentacao tipo,
            @NotNull MotivoMovimentacao motivo,
            @NotNull @DecimalMin(value = "0.001", message = "deve ser maior que zero") @Digits(integer = 9, fraction = 3)
            BigDecimal quantidade,
            @Size(max = 60) String lote,
            LocalDate validade,
            @DecimalMin("0.0000") @Digits(integer = 6, fraction = 4) BigDecimal custoUnitario,
            @Size(max = 255) String observacao) {
    }

    public record MovimentacaoResponse(Long id, Long ingredienteId, String ingredienteNome, Unidade unidade,
                                       TipoMovimentacao tipo, BigDecimal quantidade, MotivoMovimentacao motivo,
                                       String lote, LocalDate validade, BigDecimal custoUnitario, String observacao,
                                       Long pedidoId, Long pedidoCompraId, String usuarioNome,
                                       LocalDateTime createdAt) {
        public static MovimentacaoResponse from(EstoqueMovimentacao m) {
            return new MovimentacaoResponse(m.getId(), m.getIngrediente().getId(), m.getIngrediente().getNome(),
                    m.getIngrediente().getUnidadePadrao(), m.getTipo(), m.getQuantidade(), m.getMotivo(),
                    m.getLote(), m.getValidade(), m.getCustoUnitario(), m.getObservacao(),
                    m.getPedido() == null ? null : m.getPedido().getId(),
                    m.getPedidoCompra() == null ? null : m.getPedidoCompra().getId(),
                    m.getUsuario() == null ? null : m.getUsuario().getNome(),
                    m.getCreatedAt());
        }
    }
}
