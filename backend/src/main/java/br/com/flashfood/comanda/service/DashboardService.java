package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.DashboardDTO;
import br.com.flashfood.comanda.dto.FichaDTO;
import br.com.flashfood.comanda.model.FichaTecnica;
import br.com.flashfood.comanda.model.Prato;
import br.com.flashfood.comanda.model.StatusPedido;
import br.com.flashfood.comanda.repository.PedidoRepository;
import br.com.flashfood.comanda.repository.PratoRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** RF-034 a RF-037. Todas as agregações são feitas por queries no repository. */
@Service
public class DashboardService {

    private static final int MAX_DIAS = 366;

    private final PedidoRepository pedidoRepository;
    private final PratoRepository pratoRepository;
    private final FichaTecnicaService fichaService;
    private final EstoqueService estoqueService;

    public DashboardService(PedidoRepository pedidoRepository, PratoRepository pratoRepository,
                            FichaTecnicaService fichaService, EstoqueService estoqueService) {
        this.pedidoRepository = pedidoRepository;
        this.pratoRepository = pratoRepository;
        this.fichaService = fichaService;
        this.estoqueService = estoqueService;
    }

    /** RF-034: faturamento do dia, total de pedidos, ticket médio e food cost médio (ponderado pelas vendas). */
    @Transactional(readOnly = true)
    public DashboardDTO.Resumo resumo(LocalDate data) {
        LocalDate dia = data == null ? LocalDate.now() : data;
        LocalDateTime ini = dia.atStartOfDay();
        LocalDateTime fim = dia.plusDays(1).atStartOfDay();

        BigDecimal faturamento = pedidoRepository.faturamento(ini, fim);
        long total = pedidoRepository.totalPedidos(ini, fim);
        BigDecimal ticket = total == 0 ? BigDecimal.ZERO
                : faturamento.divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP);
        long emAndamento = pedidoRepository.countByStatusIn(EnumSet.of(StatusPedido.RECEBIDO, StatusPedido.CONFIRMADO,
                StatusPedido.EM_PREPARO, StatusPedido.PRONTO, StatusPedido.SAIU_ENTREGA));

        return new DashboardDTO.Resumo(dia, faturamento.setScale(2, RoundingMode.HALF_UP), total, ticket,
                foodCostMedio(ini, fim), emAndamento, pedidoRepository.totalCancelados(ini, fim),
                estoqueService.contarAlertas());
    }

    /** RF-035: top N pratos mais vendidos no período. */
    @Transactional(readOnly = true)
    public List<DashboardDTO.TopPrato> topPratos(LocalDate inicio, LocalDate fim, int limite) {
        LocalDate[] p = periodo(inicio, fim);
        int n = Math.min(Math.max(limite, 1), 20);
        return pedidoRepository.topPratos(p[0].atStartOfDay(), p[1].plusDays(1).atStartOfDay(), PageRequest.of(0, n))
                .stream()
                .map(r -> new DashboardDTO.TopPrato(((Number) r[0]).longValue(), (String) r[1],
                        ((Number) r[2]).longValue(), ((BigDecimal) r[3]).setScale(2, RoundingMode.HALF_UP)))
                .toList();
    }

    /** RF-037: faturamento por dia (dias sem venda aparecem com zero para o gráfico de linha). */
    @Transactional(readOnly = true)
    public List<DashboardDTO.VendaDia> vendas(LocalDate inicio, LocalDate fim) {
        LocalDate[] p = periodo(inicio, fim);
        Map<LocalDate, Object[]> porDia = new HashMap<>();
        for (Object[] r : pedidoRepository.vendasPorDia(p[0].atStartOfDay(), p[1].plusDays(1).atStartOfDay())) {
            LocalDate d = r[0] instanceof Date sql ? sql.toLocalDate() : (LocalDate) r[0];
            porDia.put(d, r);
        }
        List<DashboardDTO.VendaDia> lista = new ArrayList<>();
        for (LocalDate d = p[0]; !d.isAfter(p[1]); d = d.plusDays(1)) {
            Object[] r = porDia.get(d);
            lista.add(r == null ? new DashboardDTO.VendaDia(d, BigDecimal.ZERO, 0)
                    : new DashboardDTO.VendaDia(d, new BigDecimal(r[1].toString()).setScale(2, RoundingMode.HALF_UP),
                    ((Number) r[2]).longValue()));
        }
        return lista;
    }

    private BigDecimal foodCostMedio(LocalDateTime ini, LocalDateTime fim) {
        List<Object[]> vendas = pedidoRepository.vendasPorPrato(ini, fim);
        Set<Long> pratoIds = vendas.stream().map(r -> ((Number) r[0]).longValue()).collect(Collectors.toSet());
        if (pratoIds.isEmpty()) {
            // Sem vendas no dia: média simples do food cost dos pratos ativos do cardápio
            return foodCostCardapio();
        }
        Map<Long, FichaTecnica> fichas = fichaService.buscarPorPratos(pratoIds);
        Map<Long, Prato> pratos = pratoRepository.findAllById(pratoIds).stream()
                .collect(Collectors.toMap(Prato::getId, Function.identity()));
        BigDecimal custoTotal = BigDecimal.ZERO;
        BigDecimal receitaTotal = BigDecimal.ZERO;
        for (Object[] r : vendas) {
            Long id = ((Number) r[0]).longValue();
            FichaTecnica f = fichas.get(id);
            if (f == null) {
                continue;
            }
            FichaDTO.CustoResponse c = fichaService.custo(f, pratos.get(id));
            BigDecimal qtd = BigDecimal.valueOf(((Number) r[1]).longValue());
            custoTotal = custoTotal.add(c.custoPorcao().multiply(qtd));
            receitaTotal = receitaTotal.add((BigDecimal) r[2]);
        }
        return receitaTotal.signum() == 0 ? null
                : custoTotal.multiply(BigDecimal.valueOf(100)).divide(receitaTotal, 1, RoundingMode.HALF_UP);
    }

    private BigDecimal foodCostCardapio() {
        var ativos = pratoRepository.findCardapio(null, null, PageRequest.of(0, 500)).getContent();
        Map<Long, FichaTecnica> fichas = fichaService.buscarPorPratos(ativos.stream().map(Prato::getId).toList());
        List<BigDecimal> fcs = ativos.stream()
                .filter(p -> fichas.containsKey(p.getId()))
                .map(p -> fichaService.custo(fichas.get(p.getId()), p).foodCost())
                .filter(Objects::nonNull)
                .toList();
        if (fcs.isEmpty()) {
            return null;
        }
        return fcs.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(fcs.size()), 1, RoundingMode.HALF_UP);
    }

    private LocalDate[] periodo(LocalDate inicio, LocalDate fim) {
        LocalDate f = fim == null ? LocalDate.now() : fim;
        LocalDate i = inicio == null ? f.minusDays(29) : inicio;
        if (i.isAfter(f)) {
            LocalDate t = i;
            i = f;
            f = t;
        }
        if (i.plusDays(MAX_DIAS).isBefore(f)) {
            i = f.minusDays(MAX_DIAS);
        }
        return new LocalDate[]{i, f};
    }
}
