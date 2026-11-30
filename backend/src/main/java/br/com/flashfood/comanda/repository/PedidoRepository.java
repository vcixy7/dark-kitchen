package br.com.flashfood.comanda.repository;

import br.com.flashfood.comanda.model.Pedido;
import br.com.flashfood.comanda.model.StatusPedido;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface PedidoRepository extends JpaRepository<Pedido, Long>, JpaSpecificationExecutor<Pedido> {

    @EntityGraph(attributePaths = "cliente")
    Page<Pedido> findByClienteId(Long clienteId, Pageable pageable);

    /** Pedidos que saíram para entrega há mais tempo que o limite (finalização automática). */
    List<Pedido> findTop100ByStatusAndUpdatedAtBefore(StatusPedido status, LocalDateTime limite);

    // ------------------------- Dashboard (RF-034 a RF-037) -------------------------

    @Query("""
            select coalesce(sum(p.valorTotal), 0) from Pedido p
            where p.status <> br.com.flashfood.comanda.model.StatusPedido.CANCELADO
              and p.createdAt >= :inicio and p.createdAt < :fim
            """)
    BigDecimal faturamento(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);

    @Query("""
            select count(p) from Pedido p
            where p.status <> br.com.flashfood.comanda.model.StatusPedido.CANCELADO
              and p.createdAt >= :inicio and p.createdAt < :fim
            """)
    long totalPedidos(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);

    @Query("""
            select count(p) from Pedido p
            where p.status = br.com.flashfood.comanda.model.StatusPedido.CANCELADO
              and p.createdAt >= :inicio and p.createdAt < :fim
            """)
    long totalCancelados(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);

    @Query("select count(p) from Pedido p where p.status in :status")
    long countByStatusIn(@Param("status") Collection<StatusPedido> status);

    /** [pratoId, nome, quantidade vendida, faturamento] ordenado pelos mais vendidos. */
    @Query("""
            select i.prato.id, i.prato.nome, sum(i.quantidade), sum(i.quantidade * i.precoUnitario)
            from PedidoItem i
            where i.pedido.status <> br.com.flashfood.comanda.model.StatusPedido.CANCELADO
              and i.pedido.createdAt >= :inicio and i.pedido.createdAt < :fim
            group by i.prato.id, i.prato.nome
            order by sum(i.quantidade) desc, sum(i.quantidade * i.precoUnitario) desc
            """)
    List<Object[]> topPratos(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim, Pageable pageable);

    /** [pratoId, quantidade vendida] para cálculo do food cost médio ponderado. */
    @Query("""
            select i.prato.id, sum(i.quantidade), sum(i.quantidade * i.precoUnitario)
            from PedidoItem i
            where i.pedido.status <> br.com.flashfood.comanda.model.StatusPedido.CANCELADO
              and i.pedido.createdAt >= :inicio and i.pedido.createdAt < :fim
            group by i.prato.id
            """)
    List<Object[]> vendasPorPrato(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);

    /** [dia, faturamento, pedidos] — vendas por período (RF-037). */
    @Query(value = """
            select cast(p.created_at as date) as dia, coalesce(sum(p.valor_total), 0) as faturamento, count(*) as pedidos
            from pedido p
            where p.status <> 'CANCELADO' and p.created_at >= :inicio and p.created_at < :fim
            group by cast(p.created_at as date)
            order by dia
            """, nativeQuery = true)
    List<Object[]> vendasPorDia(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);
}
