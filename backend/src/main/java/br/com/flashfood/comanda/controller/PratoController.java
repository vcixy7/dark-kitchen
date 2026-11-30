package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.FichaDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.dto.PratoDTO;
import br.com.flashfood.comanda.model.StatusPrato;
import br.com.flashfood.comanda.service.FichaTecnicaService;
import br.com.flashfood.comanda.service.PratoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/pratos")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Pratos e fichas técnicas", description = "RF-010 a RF-014 (somente ADMIN — SRS §1.3)")
public class PratoController {

    private final PratoService service;
    private final FichaTecnicaService fichaService;

    public PratoController(PratoService service, FichaTecnicaService fichaService) {
        this.service = service;
        this.fichaService = fichaService;
    }

    @GetMapping
    @Operation(summary = "Lista paginada de pratos com custo e food cost")
    public PageResponse<PratoDTO.Response> listar(@RequestParam(required = false) Long categoriaId,
                                                  @RequestParam(required = false) StatusPrato status,
                                                  @RequestParam(required = false) String busca,
                                                  @PageableDefault(size = 20, sort = "nome") Pageable pageable) {
        return service.listar(categoriaId, status, busca, pageable);
    }

    @GetMapping("/{id}")
    public PratoDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria prato (opcionalmente com a ficha técnica). RN01: ATIVO exige ficha.")
    public PratoDTO.Response criar(@Valid @RequestBody PratoDTO.Request req) {
        return service.criar(req);
    }

    @PutMapping("/{id}")
    public PratoDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody PratoDTO.Request req) {
        return service.atualizar(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desativa (exclusão lógica)")
    public void desativar(@PathVariable Long id) {
        service.desativar(id);
    }

    @GetMapping("/{id}/custo")
    @Operation(summary = "Custo calculado + food cost (com alerta se > 35%)")
    public FichaDTO.CustoResponse custo(@PathVariable Long id) {
        return service.custo(id);
    }

    @GetMapping("/{id}/ficha")
    public FichaDTO.Response ficha(@PathVariable Long id) {
        return service.ficha(id);
    }

    @PostMapping("/{id}/ficha")
    public ResponseEntity<FichaDTO.Response> criarFicha(@PathVariable Long id, @Valid @RequestBody FichaDTO.Request req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.salvarFicha(id, req));
    }

    @PutMapping("/{id}/ficha")
    public FichaDTO.Response atualizarFicha(@PathVariable Long id, @Valid @RequestBody FichaDTO.Request req) {
        return service.salvarFicha(id, req);
    }

    @PostMapping("/custo/simular")
    @Operation(summary = "Simula custo/food cost enquanto a ficha é editada (tempo real, cálculo no Service)")
    public FichaDTO.CustoResponse simular(@Valid @RequestBody FichaDTO.SimularRequest req) {
        return fichaService.simular(req);
    }
}
