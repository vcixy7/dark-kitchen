package br.com.flashfood.comanda.controller;

import br.com.flashfood.comanda.dto.FornecedorDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.service.FornecedorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('ADMIN','GERENTE')")
@Tag(name = "Fornecedores", description = "RF-021 a RF-023")
public class FornecedorController {

    private final FornecedorService service;

    public FornecedorController(FornecedorService service) {
        this.service = service;
    }

    @GetMapping("/fornecedores")
    public PageResponse<FornecedorDTO.Response> listar(@RequestParam(required = false) Status status,
                                                       @RequestParam(required = false) String busca,
                                                       @PageableDefault(size = 20, sort = "razaoSocial") Pageable pageable) {
        return service.listar(status, busca, pageable);
    }

    @GetMapping("/fornecedores/{id}")
    public FornecedorDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping("/fornecedores")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria fornecedor (CNPJ validado pelo algoritmo — RN07)")
    public FornecedorDTO.Response criar(@Valid @RequestBody FornecedorDTO.Request req) {
        return service.criar(req);
    }

    @PutMapping("/fornecedores/{id}")
    public FornecedorDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody FornecedorDTO.Request req) {
        return service.atualizar(id, req);
    }

    @DeleteMapping("/fornecedores/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desativa (exclusão lógica)")
    public void desativar(@PathVariable Long id) {
        service.desativar(id);
    }

    @GetMapping("/fornecedores/{id}/produtos")
    @Operation(summary = "Catálogo do fornecedor (ingredientes e preços)")
    public PageResponse<FornecedorDTO.ProdutoResponse> catalogo(@PathVariable Long id,
            @PageableDefault(size = 50, sort = "ingrediente.nome") Pageable pageable) {
        return service.catalogo(id, pageable);
    }

    @PostMapping("/fornecedores/{id}/produtos")
    @Operation(summary = "Adiciona/atualiza um ingrediente no catálogo do fornecedor")
    public FornecedorDTO.ProdutoResponse salvarProduto(@PathVariable Long id,
                                                       @Valid @RequestBody FornecedorDTO.ProdutoRequest req) {
        return service.salvarProduto(id, req);
    }

    @DeleteMapping("/fornecedores/{id}/produtos/{produtoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerProduto(@PathVariable Long id, @PathVariable Long produtoId) {
        service.removerProduto(id, produtoId);
    }

    @GetMapping("/cotacao/{ingredienteId}")
    @Operation(summary = "Cotação comparativa: fornecedores que vendem o ingrediente, ordenados por preço")
    public FornecedorDTO.CotacaoResponse cotacao(@PathVariable Long ingredienteId) {
        return service.cotacao(ingredienteId);
    }
}
