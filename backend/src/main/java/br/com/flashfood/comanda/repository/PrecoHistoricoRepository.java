package br.com.flashfood.comanda.repository;

import br.com.flashfood.comanda.model.PrecoHistorico;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PrecoHistoricoRepository extends JpaRepository<PrecoHistorico, Long> {

    @EntityGraph(attributePaths = {"fornecedor", "ingrediente"})
    Page<PrecoHistorico> findByIngredienteId(Long ingredienteId, Pageable pageable);
}
