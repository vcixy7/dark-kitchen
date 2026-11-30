package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.CategoriaDTO;
import br.com.flashfood.comanda.dto.PageResponse;
import br.com.flashfood.comanda.exception.NotFoundException;
import br.com.flashfood.comanda.model.Categoria;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.repository.CategoriaRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RF-009: CRUD de categorias com exclusão lógica (RN06). */
@Service
public class CategoriaService {

    private final CategoriaRepository repository;

    public CategoriaService(CategoriaRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public PageResponse<CategoriaDTO.Response> listar(Status status, Pageable pageable) {
        var page = status == null ? repository.findAll(pageable) : repository.findByStatus(status, pageable);
        return PageResponse.of(page, CategoriaDTO.Response::from);
    }

    @Transactional(readOnly = true)
    public CategoriaDTO.Response buscar(Long id) {
        return CategoriaDTO.Response.from(get(id));
    }

    @Transactional
    public CategoriaDTO.Response criar(CategoriaDTO.Request req) {
        Categoria c = new Categoria();
        aplicar(c, req);
        return CategoriaDTO.Response.from(repository.save(c));
    }

    @Transactional
    public CategoriaDTO.Response atualizar(Long id, CategoriaDTO.Request req) {
        Categoria c = get(id);
        aplicar(c, req);
        return CategoriaDTO.Response.from(c);
    }

    @Transactional
    public void desativar(Long id) {
        get(id).setStatus(Status.INATIVO);
    }

    Categoria get(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Categoria", id));
    }

    private void aplicar(Categoria c, CategoriaDTO.Request req) {
        c.setNome(req.nome().trim());
        c.setDescricao(req.descricao());
        c.setOrdem(req.ordem() == null ? 0 : req.ordem());
        c.setStatus(req.status() == null ? Status.ATIVO : req.status());
    }
}
