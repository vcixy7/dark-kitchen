package br.com.flashfood.comanda.repository;

import br.com.flashfood.comanda.model.Fornecedor;
import br.com.flashfood.comanda.model.Status;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FornecedorRepository extends JpaRepository<Fornecedor, Long> {

    boolean existsByCnpj(String cnpj);

    boolean existsByCnpjAndIdNot(String cnpj, Long id);

    @Query("""
            select f from Fornecedor f
            where (:status is null or f.status = :status)
              and (:busca is null or lower(f.razaoSocial) like lower(concat('%', cast(:busca as string), '%'))
                   or f.cnpj like concat('%', cast(:busca as string), '%'))
            """)
    Page<Fornecedor> buscar(@Param("status") Status status, @Param("busca") String busca, Pageable pageable);
}
