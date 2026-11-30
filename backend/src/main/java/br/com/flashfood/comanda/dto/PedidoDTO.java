package br.com.flashfood.comanda.dto;

import br.com.flashfood.comanda.model.CanalPedido;
import br.com.flashfood.comanda.model.FormaPagamento;
import br.com.flashfood.comanda.model.StatusPedido;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class PedidoDTO {

    private PedidoDTO() {
    }

    public record ItemRequest(
            @NotNull Long pratoId,
            @NotNull @Min(1) @Max(50) Integer quantidade,
            @Size(max = 255) String observacoes) {
    }

    /** Preços NUNCA vêm do cliente: são lidos do banco no momento do pedido. */
    public record CriarRequest(
            @NotEmpty(message = "o carrinho está vazio") @Size(max = 30) List<@Valid ItemRequest> itens,
            @Size(min = 5, max = 255) String enderecoEntrega,
            @Size(max = 500) String observacoes,
            FormaPagamento formaPagamento) {
    }

    public record ItemResponse(Long id, Long pratoId, String pratoNome, String fotoUrl, Integer quantidade,
                               BigDecimal precoUnitario, BigDecimal subtotal, String observacoes) {
    }

    public record HistoricoResponse(StatusPedido status, LocalDateTime data, String responsavel) {
    }

    public record Response(Long id, StatusPedido status, CanalPedido canal, BigDecimal valorTotal,
                           FormaPagamento formaPagamento, boolean pago, String enderecoEntrega, String observacoes,
                           String motivoCancelamento, LocalDateTime createdAt, LocalDateTime updatedAt,
                           Long clienteId, String clienteNome, String clienteTelefone,
                           List<ItemResponse> itens, List<HistoricoResponse> historico,
                           List<StatusPedido> proximosStatus, boolean podeCancelar) {
    }

    public record ResumoResponse(Long id, StatusPedido status, CanalPedido canal, BigDecimal valorTotal,
                                 LocalDateTime createdAt, LocalDateTime updatedAt, String clienteNome,
                                 int quantidadeItens, String itensResumo) {
    }

    public record StatusResponse(Long id, StatusPedido status, LocalDateTime atualizadoEm,
                                 List<HistoricoResponse> historico) {
    }

    public record AlterarStatusRequest(@NotNull StatusPedido status) {
    }

    public record CancelarRequest(@NotBlank @Size(min = 3, max = 500) String motivo) {
    }
}
