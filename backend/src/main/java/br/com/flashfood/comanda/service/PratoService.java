package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.FichaDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.dto.PratoDTO;
import br.com.flashfood.comanda.exception.BusinessException;
import br.com.flashfood.comanda.exception.NotFoundException;
import br.com.flashfood.comanda.model.*;
import br.com.flashfood.comanda.repository.PratoRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

/** RF-001, RF-002, RF-010, RN01, RN09. */
@Service
public class PratoService {

    private final PratoRepository repository;
    private final CategoriaService categoriaService;
    private final FichaTecnicaService fichaService;

    public PratoService(PratoRepository repository, CategoriaService categoriaService, FichaTecnicaService fichaService) {
        this.repository = repository;
        this.categoriaService = categoriaService;
        this.fichaService = fichaService;
    }

    // ------------------------------------------------------------------ público

    /** RN09: o cardápio público só exibe pratos ATIVOS. */
    @Transactional(readOnly = true)
    public PageResponse<PratoDTO.CardapioItem> cardapio(Long categoriaId, String busca, Pageable pageable) {
        return PageResponse.of(repository.findCardapio(categoriaId, blankToNull(busca), pageable),
                PratoDTO.CardapioItem::from);
    }

    @Transactional(readOnly = true)
    public PratoDTO.CardapioItem cardapioDetalhe(Long id) {
        Prato p = repository.findWithCategoriaById(id)
                .filter(x -> x.getStatus() == StatusPrato.ATIVO && x.getCategoria().getStatus() == Status.ATIVO)
                .orElseThrow(() -> new NotFoundException("Prato", id));
        return PratoDTO.CardapioItem.from(p);
    }

    // ------------------------------------------------------------------ admin

    @Transactional(readOnly = true)
    public PageResponse<PratoDTO.Response> listar(Long categoriaId, StatusPrato status, String busca, Pageable pageable) {
        Page<Prato> page = repository.buscar(categoriaId, status, blankToNull(busca), pageable);
        Map<Long, FichaTecnica> fichas = fichaService.buscarPorPratos(page.map(Prato::getId).getContent());
        return PageResponse.of(page, p -> toResponse(p, fichas.get(p.getId())));
    }

    @Transactional(readOnly = true)
    public PratoDTO.Response buscar(Long id) {
        Prato p = get(id);
        return toResponse(p, fichaService.buscarPorPrato(id).orElse(null));
    }

    @Transactional
    public PratoDTO.Response criar(PratoDTO.Request req) {
        Prato p = new Prato();
        aplicar(p, req);
        p.setStatus(StatusPrato.INATIVO);
        repository.save(p);
        return finalizarSalvamento(p, req);
    }

    @Transactional
    public PratoDTO.Response atualizar(Long id, PratoDTO.Request req) {
        Prato p = get(id);
        aplicar(p, req);
        return finalizarSalvamento(p, req);
    }

    /** RN06: exclusão lógica. */
    @Transactional
    public void desativar(Long id) {
        get(id).setStatus(StatusPrato.INATIVO);
    }

    @Transactional(readOnly = true)
    public FichaDTO.CustoResponse custo(Long id) {
        Prato p = get(id);
        FichaTecnica f = fichaService.buscarPorPrato(id)
                .orElseThrow(() -> new BusinessException("Este prato ainda não possui ficha técnica."));
        return fichaService.custo(f, p);
    }

    @Transactional(readOnly = true)
    public FichaDTO.Response ficha(Long id) {
        Prato p = get(id);
        FichaTecnica f = fichaService.buscarPorPrato(id)
                .orElseThrow(() -> new NotFoundException("Ficha técnica do prato", id));
        return fichaService.toResponse(f, p);
    }

    @Transactional
    public FichaDTO.Response salvarFicha(Long id, FichaDTO.Request req) {
        Prato p = get(id);
        FichaTecnica f = fichaService.salvar(p, req);
        return fichaService.toResponse(f, p);
    }

    // ------------------------------------------------------------------ helpers

    private PratoDTO.Response finalizarSalvamento(Prato p, PratoDTO.Request req) {
        FichaTecnica ficha = req.ficha() != null
                ? fichaService.salvar(p, req.ficha())
                : fichaService.buscarPorPrato(p.getId()).orElse(null);

        StatusPrato desejado = req.status() == null ? StatusPrato.INATIVO : req.status();
        if (desejado == StatusPrato.ATIVO && (ficha == null || ficha.getItens().isEmpty())) {
            // RN01: prato só fica ATIVO se tiver ficha técnica com pelo menos 1 ingrediente.
            throw new BusinessException("O prato só pode ficar ATIVO se tiver ficha técnica com pelo menos 1 ingrediente.");
        }
        p.setStatus(desejado);
        return toResponse(p, ficha);
    }

    private void aplicar(Prato p, PratoDTO.Request req) {
        Categoria c = categoriaService.get(req.categoriaId());
        if (c.getStatus() != Status.ATIVO && (p.getCategoria() == null || !p.getCategoria().getId().equals(c.getId()))) {
            throw new BusinessException("A categoria '" + c.getNome() + "' está inativa.");
        }
        p.setCategoria(c);
        p.setNome(req.nome().trim());
        p.setDescricao(req.descricao());
        p.setFotoUrl(blankToNull(req.fotoUrl()));
        p.setPrecoVenda(req.precoVenda());
        p.setTempoPreparoMin(req.tempoPreparoMin());
    }

    private PratoDTO.Response toResponse(Prato p, FichaTecnica ficha) {
        FichaDTO.CustoResponse custo = ficha == null ? null : fichaService.custo(ficha, p);
        return new PratoDTO.Response(p.getId(), p.getCategoria().getId(), p.getCategoria().getNome(), p.getNome(),
                p.getDescricao(), p.getFotoUrl(), p.getPrecoVenda(), p.getTempoPreparoMin(), p.getStatus(),
                custo == null ? null : custo.custoPorcao(),
                custo == null ? null : custo.foodCost(),
                custo == null ? null : custo.faixa(),
                ficha != null && !ficha.getItens().isEmpty());
    }

    Prato get(Long id) {
        return repository.findWithCategoriaById(id).orElseThrow(() -> new NotFoundException("Prato", id));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
