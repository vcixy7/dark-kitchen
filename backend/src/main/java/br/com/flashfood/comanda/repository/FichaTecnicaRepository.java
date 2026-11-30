package br.com.flashfood.comanda.repository;

import br.com.flashfood.comanda.model.FichaTecnica;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface FichaTecnicaRepository extends JpaRepository<FichaTecnica, Long> {

    @Query("select distinct f from FichaTecnica f left join fetch f.itens i left join fetch i.ingrediente where f.prato.id = :pratoId")
    Optional<FichaTecnica> findByPratoId(@Param("pratoId") Long pratoId);

    @Query("select distinct f from FichaTecnica f left join fetch f.itens i left join fetch i.ingrediente where f.prato.id in :pratoIds")
    List<FichaTecnica> findByPratoIdIn(@Param("pratoIds") Collection<Long> pratoIds);

    @Query("select count(i) from FichaTecnicaItem i where i.fichaTecnica.prato.id = :pratoId")
    long countItensByPratoId(@Param("pratoId") Long pratoId);
}
