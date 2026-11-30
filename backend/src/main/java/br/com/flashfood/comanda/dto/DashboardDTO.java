package br.com.flashfood.comanda.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class DashboardDTO {

    private DashboardDTO() {
    }

    public record Resumo(LocalDate data, BigDecimal faturamento, long totalPedidos, BigDecimal ticketMedio,
                         BigDecimal foodCostMedio, long pedidosEmAndamento, long cancelados,
                         long alertasEstoque) {
    }

    public record TopPrato(Long pratoId, String nome, long quantidade, BigDecimal faturamento) {
    }

    public record VendaDia(LocalDate data, BigDecimal faturamento, long pedidos) {
    }
}
