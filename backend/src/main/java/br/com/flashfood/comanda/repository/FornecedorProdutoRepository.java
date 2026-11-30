package br.com.flashfood.comanda.repository;

import br.com.flashfood.comanda.model.FornecedorProduto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FornecedorProdutoRepository extends JpaRepository<FornecedorProduto, Long> {

    @EntityGraph(attributePaths = "ingrediente")
    Page<FornecedorProduto> findByFornecedorId(Long fornecedorId, Pageable pageable);

    @EntityGraph(attributePaths = {"fornecedor", "ingrediente"})
    List<FornecedorProduto> findByIngredienteId(Long ingredienteId);

    Optional<FornecedorProduto> findByFornecedorIdAndIngredienteId(Long fornecedorId, Long ingredienteId);
}
