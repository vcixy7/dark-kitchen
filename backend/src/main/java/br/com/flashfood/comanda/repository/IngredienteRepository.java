package br.com.flashfood.comanda.repository;

import br.com.flashfood.comanda.model.Ingrediente;
import br.com.flashfood.comanda.model.Status;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface IngredienteRepository extends JpaRepository<Ingrediente, Long> {

    boolean existsBySkuIgnoreCase(String sku);

    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);

    @Query("""
            select i from Ingrediente i
            where (:status is null or i.status = :status)
              and (:busca is null or lower(i.nome) like lower(concat('%', cast(:busca as string), '%'))
                   or lower(i.sku) like lower(concat('%', cast(:busca as string), '%')))
            """)
    Page<Ingrediente> buscar(@Param("status") Status status, @Param("busca") String busca, Pageable pageable);

    /** Trava as linhas dos ingredientes para evitar baixa concorrente (estoque negativo). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Ingrediente i where i.id in :ids order by i.id")
    List<Ingrediente> lockAllById(@Param("ids") Collection<Long> ids);
}
