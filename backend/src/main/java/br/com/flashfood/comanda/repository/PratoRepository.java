package br.com.flashfood.comanda.repository;

import br.com.flashfood.comanda.model.Prato;
import br.com.flashfood.comanda.model.StatusPrato;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PratoRepository extends JpaRepository<Prato, Long> {

    /** Cardápio público: só pratos ATIVOS de categorias ATIVAS (RN09). */
    @EntityGraph(attributePaths = "categoria")
    @Query("""
            select p from Prato p
            where p.status = br.com.flashfood.comanda.model.StatusPrato.ATIVO
              and p.categoria.status = br.com.flashfood.comanda.model.Status.ATIVO
              and (:categoriaId is null or p.categoria.id = :categoriaId)
              and (:busca is null or lower(p.nome) like lower(concat('%', cast(:busca as string), '%')))
            """)
    Page<Prato> findCardapio(@Param("categoriaId") Long categoriaId, @Param("busca") String busca, Pageable pageable);

    @EntityGraph(attributePaths = "categoria")
    @Query("""
            select p from Prato p
            where (:categoriaId is null or p.categoria.id = :categoriaId)
              and (:status is null or p.status = :status)
              and (:busca is null or lower(p.nome) like lower(concat('%', cast(:busca as string), '%')))
            """)
    Page<Prato> buscar(@Param("categoriaId") Long categoriaId, @Param("status") StatusPrato status,
                       @Param("busca") String busca, Pageable pageable);

    @EntityGraph(attributePaths = "categoria")
    Optional<Prato> findWithCategoriaById(Long id);
}
