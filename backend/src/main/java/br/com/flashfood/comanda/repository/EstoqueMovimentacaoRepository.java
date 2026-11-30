package br.com.flashfood.comanda.repository;

import br.com.flashfood.comanda.model.EstoqueMovimentacao;
import br.com.flashfood.comanda.model.TipoMovimentacao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;

public interface EstoqueMovimentacaoRepository extends JpaRepository<EstoqueMovimentacao, Long> {

    /** Saldo = soma(ENTRADA + ESTORNO) - soma(SAIDA) (RF-031). Retorna [ingredienteId, saldo]. */
    @Query("""
            select m.ingrediente.id,
                   sum(case when m.tipo = br.com.flashfood.comanda.model.TipoMovimentacao.SAIDA
                            then -m.quantidade else m.quantidade end)
            from EstoqueMovimentacao m
            where m.ingrediente.id in :ids
            group by m.ingrediente.id
            """)
    List<Object[]> saldos(@Param("ids") Collection<Long> ids);

    @Query("""
            select coalesce(sum(case when m.tipo = br.com.flashfood.comanda.model.TipoMovimentacao.SAIDA
                                     then -m.quantidade else m.quantidade end), 0)
            from EstoqueMovimentacao m
            where m.ingrediente.id = :id
            """)
    BigDecimal saldo(@Param("id") Long ingredienteId);

    @EntityGraph(attributePaths = {"ingrediente", "usuario", "pedido", "pedidoCompra"})
    @Query("""
            select m from EstoqueMovimentacao m
            where (:ingredienteId is null or m.ingrediente.id = :ingredienteId)
              and (:tipo is null or m.tipo = :tipo)
            """)
    Page<EstoqueMovimentacao> buscar(@Param("ingredienteId") Long ingredienteId,
                                     @Param("tipo") TipoMovimentacao tipo,
                                     Pageable pageable);

    List<EstoqueMovimentacao> findByPedidoIdAndTipo(Long pedidoId, TipoMovimentacao tipo);

    /** Ingredientes ativos com saldo abaixo do mínimo (RF-032). */
    @Query(value = """
            select i.id, i.nome, i.sku, i.unidade_padrao, i.estoque_minimo, coalesce(s.saldo, 0) as saldo, i.custo_unitario
            from ingrediente i
            left join (
                select ingrediente_id,
                       sum(case when tipo = 'SAIDA' then -quantidade else quantidade end) as saldo
                from estoque_movimentacao group by ingrediente_id
            ) s on s.ingrediente_id = i.id
            where i.status = 'ATIVO' and coalesce(s.saldo, 0) < i.estoque_minimo
            order by (coalesce(s.saldo, 0) / nullif(i.estoque_minimo, 0)) asc, i.nome
            """,
            countQuery = """
            select count(*) from ingrediente i
            left join (
                select ingrediente_id,
                       sum(case when tipo = 'SAIDA' then -quantidade else quantidade end) as saldo
                from estoque_movimentacao group by ingrediente_id
            ) s on s.ingrediente_id = i.id
            where i.status = 'ATIVO' and coalesce(s.saldo, 0) < i.estoque_minimo
            """,
            nativeQuery = true)
    Page<Object[]> alertas(Pageable pageable);
}
