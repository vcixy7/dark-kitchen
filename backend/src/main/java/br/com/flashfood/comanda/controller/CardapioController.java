package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.CategoriaDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.dto.PratoDTO;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.service.CategoriaService;
import br.com.flashfood.comanda.service.PratoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@SecurityRequirements
@Tag(name = "Cardápio público", description = "Endpoints sem login (RF-001, RF-002)")
public class CardapioController {

    private final PratoService pratoService;
    private final CategoriaService categoriaService;

    public CardapioController(PratoService pratoService, CategoriaService categoriaService) {
        this.pratoService = pratoService;
        this.categoriaService = categoriaService;
    }

    @GetMapping("/cardapio")
    @Operation(summary = "Lista pratos ATIVOS (filtro por categoria e busca por nome)")
    public PageResponse<PratoDTO.CardapioItem> cardapio(
            @RequestParam(required = false) Long categoriaId,
            @RequestParam(required = false) String busca,
            @PageableDefault(size = 50, sort = {"categoria.ordem", "nome"}) Pageable pageable) {
        return pratoService.cardapio(categoriaId, busca, pageable);
    }

    @GetMapping("/cardapio/{id}")
    @Operation(summary = "Detalhe de um prato ativo")
    public PratoDTO.CardapioItem detalhe(@PathVariable Long id) {
        return pratoService.cardapioDetalhe(id);
    }

    @GetMapping("/categorias")
    @Operation(summary = "Categorias ativas (para o filtro do cardápio)")
    public PageResponse<CategoriaDTO.Response> categorias(
            @PageableDefault(size = 50, sort = {"ordem", "nome"}, direction = Sort.Direction.ASC) Pageable pageable) {
        return categoriaService.listar(Status.ATIVO, pageable);
    }
}
