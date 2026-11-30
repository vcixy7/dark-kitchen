package br.com.flashfood.comanda.repository;

import br.com.flashfood.comanda.model.Categoria;
import br.com.flashfood.comanda.model.Status;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoriaRepository extends JpaRepository<Categoria, Long> {

    Page<Categoria> findByStatus(Status status, Pageable pageable);
}
