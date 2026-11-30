package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.DashboardDTO;
import br.com.flashfood.comanda.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/dashboard")
@PreAuthorize("hasAnyRole('ADMIN','GERENTE')")
@Tag(name = "Dashboard", description = "RF-034 a RF-037")
public class DashboardController {

    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping("/resumo")
    @Operation(summary = "KPIs do dia: faturamento, pedidos, ticket médio, food cost médio")
    public DashboardDTO.Resumo resumo(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data) {
        return service.resumo(data);
    }

    @GetMapping("/top-pratos")
    @Operation(summary = "Top pratos mais vendidos no período (padrão: últimos 30 dias, top 5)")
    public List<DashboardDTO.TopPrato> topPratos(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim,
            @RequestParam(defaultValue = "5") int limite) {
        return service.topPratos(inicio, fim, limite);
    }

    @GetMapping("/vendas")
    @Operation(summary = "Faturamento diário no período (gráfico de linha)")
    public List<DashboardDTO.VendaDia> vendas(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim) {
        return service.vendas(inicio, fim);
    }
}
