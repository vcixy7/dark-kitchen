package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.FornecedorDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.exception.BusinessException;
import br.com.flashfood.comanda.exception.ConflictException;
import br.com.flashfood.comanda.exception.NotFoundException;
import br.com.flashfood.comanda.model.*;
import br.com.flashfood.comanda.repository.FornecedorProdutoRepository;
import br.com.flashfood.comanda.repository.FornecedorRepository;
import br.com.flashfood.comanda.repository.PrecoHistoricoRepository;
import br.com.flashfood.comanda.validation.CNPJValidator;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;

/** RF-021 a RF-023 e RF-026: fornecedores, catálogo, cotação comparativa e histórico de preços. */
@Service
public class FornecedorService {

    private final FornecedorRepository repository;
    private final FornecedorProdutoRepository produtoRepository;
    private final PrecoHistoricoRepository historicoRepository;
    private final IngredienteService ingredienteService;

    public FornecedorService(FornecedorRepository repository, FornecedorProdutoRepository produtoRepository,
                             PrecoHistoricoRepository historicoRepository, IngredienteService ingredienteService) {
        this.repository = repository;
        this.produtoRepository = produtoRepository;
        this.historicoRepository = historicoRepository;
        this.ingredienteService = ingredienteService;
    }

    // ------------------------------------------------------------------ CRUD

    @Transactional(readOnly = true)
    public PageResponse<FornecedorDTO.Response> listar(Status status, String busca, Pageable pageable) {
        String b = busca == null || busca.isBlank() ? null : busca.trim();
        if (b != null && b.replaceAll("[\\d./-]", "").isEmpty()) {
            b = CNPJValidator.somenteDigitos(b); // busca por CNPJ com máscara
        }
        return PageResponse.of(repository.buscar(status, b, pageable), FornecedorDTO.Response::from);
    }

    @Transactional(readOnly = true)
    public FornecedorDTO.Response buscar(Long id) {
        return FornecedorDTO.Response.from(get(id));
    }

    @Transactional
    public FornecedorDTO.Response criar(FornecedorDTO.Request req) {
        String cnpj = CNPJValidator.somenteDigitos(req.cnpj());
        if (repository.existsByCnpj(cnpj)) {
            throw new ConflictException("Já existe um fornecedor com este CNPJ.");
        }
        Fornecedor f = new Fornecedor();
        aplicar(f, req, cnpj);
        return FornecedorDTO.Response.from(repository.save(f));
    }

    @Transactional
    public FornecedorDTO.Response atualizar(Long id, FornecedorDTO.Request req) {
        Fornecedor f = get(id);
        String cnpj = CNPJValidator.somenteDigitos(req.cnpj());
        if (repository.existsByCnpjAndIdNot(cnpj, id)) {
            throw new ConflictException("Já existe um fornecedor com este CNPJ.");
        }
        aplicar(f, req, cnpj);
        return FornecedorDTO.Response.from(f);
    }

    @Transactional
    public void desativar(Long id) {
        get(id).setStatus(Status.INATIVO);
    }

    // ------------------------------------------------------------------ catálogo (RF-022)

    @Transactional(readOnly = true)
    public PageResponse<FornecedorDTO.ProdutoResponse> catalogo(Long fornecedorId, Pageable pageable) {
        Fornecedor f = get(fornecedorId);
        return PageResponse.of(produtoRepository.findByFornecedorId(fornecedorId, pageable), p -> toProduto(p, f));
    }

    @Transactional
    public FornecedorDTO.ProdutoResponse salvarProduto(Long fornecedorId, FornecedorDTO.ProdutoRequest req) {
        Fornecedor f = get(fornecedorId);
        Ingrediente ing = ingredienteService.get(req.ingredienteId());
        if (!req.unidadeVenda().compativelCom(ing.getUnidadePadrao())) {
            throw new BusinessException("Unidade de venda " + req.unidadeVenda() + " incompatível com '"
                    + ing.getNome() + "' (" + ing.getUnidadePadrao() + ").");
        }
        FornecedorProduto p = produtoRepository.findByFornecedorIdAndIngredienteId(fornecedorId, ing.getId())
                .orElseGet(() -> {
                    FornecedorProduto novo = new FornecedorProduto();
                    novo.setFornecedor(f);
                    novo.setIngrediente(ing);
                    return novo;
                });
        boolean mudouPreco = p.getPreco() == null || p.getPreco().compareTo(req.preco()) != 0
                || p.getUnidadeVenda() != req.unidadeVenda();
        p.setPreco(req.preco());
        p.setUnidadeVenda(req.unidadeVenda());
        if (req.prazoEntregaDias() != null) {
            p.setPrazoEntregaDias(req.prazoEntregaDias());
        }
        produtoRepository.save(p);
        if (mudouPreco) {
            registrarHistorico(f, ing, precoPorUnidadePadrao(p), "CATALOGO");
        }
        return toProduto(p, f);
    }

    @Transactional
    public void removerProduto(Long fornecedorId, Long produtoId) {
        FornecedorProduto p = produtoRepository.findById(produtoId)
                .filter(x -> x.getFornecedor().getId().equals(fornecedorId))
                .orElseThrow(() -> new NotFoundException("Produto do fornecedor", produtoId));
        produtoRepository.delete(p); // vínculo de catálogo (não é registro de negócio); o histórico de preço é mantido
    }

    // ------------------------------------------------------------------ cotação (RF-023) e histórico (RF-026)

    @Transactional(readOnly = true)
    public FornecedorDTO.CotacaoResponse cotacao(Long ingredienteId) {
        Ingrediente ing = ingredienteService.get(ingredienteId);
        List<FornecedorDTO.ProdutoResponse> ofertas = produtoRepository.findByIngredienteId(ingredienteId).stream()
                .filter(p -> p.getFornecedor().getStatus() == Status.ATIVO)
                .map(p -> toProduto(p, p.getFornecedor()))
                .sorted(Comparator.comparing(FornecedorDTO.ProdutoResponse::precoPorUnidadePadrao)
                        .thenComparing(FornecedorDTO.ProdutoResponse::prazoEntregaDias))
                .toList();
        return new FornecedorDTO.CotacaoResponse(ing.getId(), ing.getNome(), ing.getUnidadePadrao(),
                ing.getCustoUnitario(), ofertas);
    }

    @Transactional(readOnly = true)
    public PageResponse<FornecedorDTO.PrecoHistoricoResponse> historico(Long ingredienteId, Pageable pageable) {
        ingredienteService.get(ingredienteId);
        return PageResponse.of(historicoRepository.findByIngredienteId(ingredienteId, pageable),
                h -> new FornecedorDTO.PrecoHistoricoResponse(h.getId(), h.getFornecedor().getId(),
                        h.getFornecedor().getRazaoSocial(), h.getPreco(), h.getOrigem(), h.getCreatedAt()));
    }

    /** Preço (por unidade padrão do ingrediente) praticado pelo fornecedor, se houver no catálogo. */
    @Transactional(readOnly = true)
    public BigDecimal precoCatalogo(Long fornecedorId, Long ingredienteId) {
        return produtoRepository.findByFornecedorIdAndIngredienteId(fornecedorId, ingredienteId)
                .map(FornecedorService::precoPorUnidadePadrao)
                .orElse(null);
    }

    @Transactional
    public void registrarHistorico(Fornecedor f, Ingrediente ing, BigDecimal precoPorUnidadePadrao, String origem) {
        PrecoHistorico h = new PrecoHistorico();
        h.setFornecedor(f);
        h.setIngrediente(ing);
        // histórico sempre na unidade de venda "grande" (KG/L/UN) para leitura humana no gráfico
        h.setPreco(precoPorUnidadePadrao.multiply(unidadeExibicao(ing.getUnidadePadrao())
                .fatorPara(ing.getUnidadePadrao())).setScale(4, RoundingMode.HALF_UP));
        h.setOrigem(origem);
        historicoRepository.save(h);
    }

    Fornecedor get(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Fornecedor", id));
    }

    // ------------------------------------------------------------------ helpers

    static BigDecimal precoPorUnidadePadrao(FornecedorProduto p) {
        // preço por unidade de venda ÷ (quantas unidades padrão há em 1 unidade de venda)
        BigDecimal fator = p.getUnidadeVenda().fatorPara(p.getIngrediente().getUnidadePadrao());
        return p.getPreco().divide(fator, 6, RoundingMode.HALF_UP);
    }

    /** Unidade "de prateleira" usada para exibir preços: G→KG, ML→L. */
    static Unidade unidadeExibicao(Unidade padrao) {
        return switch (padrao) {
            case G, KG -> Unidade.KG;
            case ML, L -> Unidade.L;
            case UN -> Unidade.UN;
        };
    }

    private FornecedorDTO.ProdutoResponse toProduto(FornecedorProduto p, Fornecedor f) {
        Ingrediente ing = p.getIngrediente();
        return new FornecedorDTO.ProdutoResponse(p.getId(), f.getId(), f.getRazaoSocial(), ing.getId(), ing.getNome(),
                ing.getUnidadePadrao(), p.getPreco(), p.getUnidadeVenda(),
                precoPorUnidadePadrao(p).setScale(4, RoundingMode.HALF_UP), p.getPrazoEntregaDias());
    }

    private void aplicar(Fornecedor f, FornecedorDTO.Request req, String cnpj) {
        f.setRazaoSocial(req.razaoSocial().trim());
        f.setCnpj(cnpj);
        f.setTelefone(req.telefone());
        f.setEmail(req.email() == null || req.email().isBlank() ? null : req.email().trim().toLowerCase());
        f.setCategoriasProdutos(req.categoriasProdutos());
        f.setStatus(req.status() == null ? Status.ATIVO : req.status());
    }
}
