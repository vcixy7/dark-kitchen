package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.IngredienteDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.exception.BusinessException;
import br.com.flashfood.comanda.exception.ConflictException;
import br.com.flashfood.comanda.exception.NotFoundException;
import br.com.flashfood.comanda.model.Ingrediente;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.repository.IngredienteRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.Map;

/** RF-027: CRUD de ingredientes. */
@Service
public class IngredienteService {

    private final IngredienteRepository repository;
    private final EstoqueService estoqueService;

    public IngredienteService(IngredienteRepository repository, EstoqueService estoqueService) {
        this.repository = repository;
        this.estoqueService = estoqueService;
    }

    @Transactional(readOnly = true)
    public PageResponse<IngredienteDTO.Response> listar(Status status, String busca, Pageable pageable) {
        Page<Ingrediente> page = repository.buscar(status, busca == null || busca.isBlank() ? null : busca.trim(),
                pageable);
        Map<Long, BigDecimal> saldos = estoqueService.saldos(page.map(Ingrediente::getId).getContent());
        return PageResponse.of(page, i -> IngredienteDTO.Response.from(i, saldos.getOrDefault(i.getId(), BigDecimal.ZERO)));
    }

    @Transactional(readOnly = true)
    public IngredienteDTO.Response buscar(Long id) {
        Ingrediente i = get(id);
        return IngredienteDTO.Response.from(i, estoqueService.saldo(id));
    }

    @Transactional
    public IngredienteDTO.Response criar(IngredienteDTO.Request req) {
        String sku = normalizarSku(req.sku());
        if (repository.existsBySkuIgnoreCase(sku)) {
            throw new ConflictException("Já existe um ingrediente com o SKU " + sku + ".");
        }
        Ingrediente i = new Ingrediente();
        aplicar(i, req, sku);
        repository.save(i);
        return IngredienteDTO.Response.from(i, BigDecimal.ZERO);
    }

    @Transactional
    public IngredienteDTO.Response atualizar(Long id, IngredienteDTO.Request req) {
        Ingrediente i = get(id);
        String sku = normalizarSku(req.sku());
        if (repository.existsBySkuIgnoreCaseAndIdNot(sku, id)) {
            throw new ConflictException("Já existe um ingrediente com o SKU " + sku + ".");
        }
        if (req.unidadePadrao() != i.getUnidadePadrao() && estoqueService.saldo(id).signum() != 0) {
            throw new BusinessException("Não é possível trocar a unidade padrão de um ingrediente com saldo em estoque.");
        }
        aplicar(i, req, sku);
        return IngredienteDTO.Response.from(i, estoqueService.saldo(id));
    }

    @Transactional
    public void desativar(Long id) {
        get(id).setStatus(Status.INATIVO);
    }

    Ingrediente get(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Ingrediente", id));
    }

    private void aplicar(Ingrediente i, IngredienteDTO.Request req, String sku) {
        i.setNome(req.nome().trim());
        i.setSku(sku);
        i.setUnidadePadrao(req.unidadePadrao());
        i.setEstoqueMinimo(req.estoqueMinimo());
        i.setCustoUnitario(req.custoUnitario());
        i.setStatus(req.status() == null ? Status.ATIVO : req.status());
    }

    private static String normalizarSku(String sku) {
        return sku.trim().toUpperCase(Locale.ROOT);
    }
}
