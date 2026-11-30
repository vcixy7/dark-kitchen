package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.EstoqueDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.model.TipoMovimentacao;
import br.com.flashfood.comanda.service.EstoqueService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/estoque")
@PreAuthorize("hasAnyRole('ADMIN','GERENTE')")
@Tag(name = "Estoque", description = "RF-028 a RF-033")
public class EstoqueController {

    private final EstoqueService service;

    public EstoqueController(EstoqueService service) {
        this.service = service;
    }

    @GetMapping("/saldo")
    @Operation(summary = "Saldo atual de cada ingrediente (entradas - saídas)")
    public PageResponse<EstoqueDTO.SaldoResponse> saldo(@RequestParam(required = false) String busca,
                                                        @PageableDefault(size = 20, sort = "nome") Pageable pageable) {
        return service.listarSaldo(busca, pageable);
    }

    @GetMapping("/alertas")
    @Operation(summary = "Ingredientes abaixo do estoque mínimo")
    public PageResponse<EstoqueDTO.SaldoResponse> alertas(@PageableDefault(size = 20) Pageable pageable) {
        return service.alertas(pageable);
    }

    @GetMapping("/alertas/total")
    @PreAuthorize("hasAnyRole('ADMIN','GERENTE','COZINHEIRO')")
    @Operation(summary = "Quantidade de alertas (badge do menu)")
    public Map<String, Long> totalAlertas() {
        return Map.of("total", service.contarAlertas());
    }

    @GetMapping("/movimentacoes")
    @Operation(summary = "Histórico de entradas e saídas")
    public PageResponse<EstoqueDTO.MovimentacaoResponse> movimentacoes(
            @RequestParam(required = false) Long ingredienteId,
            @RequestParam(required = false) TipoMovimentacao tipo,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return service.movimentacoes(ingredienteId, tipo, pageable);
    }

    @PostMapping("/movimentacao")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Saída manual (perda com motivo) ou entrada manual de ajuste")
    public EstoqueDTO.MovimentacaoResponse registrar(@Valid @RequestBody EstoqueDTO.MovimentacaoRequest req) {
        return service.registrarManual(req);
    }
}
