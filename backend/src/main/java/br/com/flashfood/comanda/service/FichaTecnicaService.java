package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.FichaDTO;
import br.com.flashfood.comanda.exception.BusinessException;
import br.com.flashfood.comanda.exception.NotFoundException;
import br.com.flashfood.comanda.model.*;
import br.com.flashfood.comanda.repository.FichaTecnicaRepository;
import br.com.flashfood.comanda.repository.IngredienteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Ficha técnica e cálculo de custo (RF-011 a RF-013, RN02, RN08).
 * <pre>
 * custo    = SUM(qtd × fator_correcao × custo_unitario) / rendimento
 * foodCost = (custo / preco_venda) × 100   → VERDE ≤ 30% · AMARELO 30–35% · VERMELHO > 35%
 * </pre>
 */
@Service
public class FichaTecnicaService {

    public static final BigDecimal LIMITE_VERDE = new BigDecimal("30");
    public static final BigDecimal LIMITE_AMARELO = new BigDecimal("35");
    private static final BigDecimal CEM = new BigDecimal("100");

    private final FichaTecnicaRepository fichaRepository;
    private final IngredienteRepository ingredienteRepository;

    public FichaTecnicaService(FichaTecnicaRepository fichaRepository, IngredienteRepository ingredienteRepository) {
        this.fichaRepository = fichaRepository;
        this.ingredienteRepository = ingredienteRepository;
    }

    /** Linha genérica de cálculo (vale para ficha salva e para simulação). */
    record Linha(Ingrediente ingrediente, BigDecimal quantidade, Unidade unidade, BigDecimal fatorCorrecao) {
    }

    // ------------------------------------------------------------------ leitura

    @Transactional(readOnly = true)
    public Optional<FichaTecnica> buscarPorPrato(Long pratoId) {
        return fichaRepository.findByPratoId(pratoId);
    }

    @Transactional(readOnly = true)
    public Map<Long, FichaTecnica> buscarPorPratos(Collection<Long> pratoIds) {
        if (pratoIds.isEmpty()) {
            return Map.of();
        }
        return fichaRepository.findByPratoIdIn(pratoIds).stream()
                .collect(Collectors.toMap(f -> f.getPrato().getId(), Function.identity()));
    }

    public FichaDTO.Response toResponse(FichaTecnica f, Prato prato) {
        List<FichaDTO.ItemResponse> itens = f.getItens().stream()
                .map(i -> new FichaDTO.ItemResponse(i.getId(), i.getIngrediente().getId(), i.getIngrediente().getNome(),
                        i.getIngrediente().getSku(), i.getQuantidade(), i.getUnidade(), i.getFatorCorrecao()))
                .toList();
        return new FichaDTO.Response(f.getId(), prato.getId(), f.getRendimento(), f.getModoPreparo(), itens,
                custo(f, prato));
    }

    // ------------------------------------------------------------------ escrita

    /** Cria ou substitui a ficha técnica do prato. */
    @Transactional
    public FichaTecnica salvar(Prato prato, FichaDTO.Request req) {
        List<Linha> linhas = resolverLinhas(req.itens(), true);
        FichaTecnica ficha = fichaRepository.findByPratoId(prato.getId()).orElseGet(() -> {
            FichaTecnica nova = new FichaTecnica();
            nova.setPrato(prato);
            return nova;
        });
        ficha.setRendimento(req.rendimento());
        ficha.setModoPreparo(req.modoPreparo());
        ficha.getItens().clear();
        for (Linha l : linhas) {
            FichaTecnicaItem item = new FichaTecnicaItem();
            item.setFichaTecnica(ficha);
            item.setIngrediente(l.ingrediente());
            item.setQuantidade(l.quantidade());
            item.setUnidade(l.unidade());
            item.setFatorCorrecao(l.fatorCorrecao());
            ficha.getItens().add(item);
        }
        return fichaRepository.save(ficha);
    }

    // ------------------------------------------------------------------ custo

    public FichaDTO.CustoResponse custo(FichaTecnica f, Prato prato) {
        List<Linha> linhas = f.getItens().stream()
                .map(i -> new Linha(i.getIngrediente(), i.getQuantidade(), i.getUnidade(), i.getFatorCorrecao()))
                .toList();
        return calcular(prato.getId(), prato.getPrecoVenda(), f.getRendimento(), linhas);
    }

    @Transactional(readOnly = true)
    public FichaDTO.CustoResponse simular(FichaDTO.SimularRequest req) {
        return calcular(null, req.precoVenda(), req.rendimento(), resolverLinhas(req.itens(), false));
    }

    FichaDTO.CustoResponse calcular(Long pratoId, BigDecimal precoVenda, int rendimento, List<Linha> linhas) {
        BigDecimal total = BigDecimal.ZERO;
        List<FichaDTO.ItemCusto> itens = new ArrayList<>();
        for (Linha l : linhas) {
            Ingrediente ing = l.ingrediente();
            BigDecimal qtdPadrao = l.quantidade().multiply(l.unidade().fatorPara(ing.getUnidadePadrao()));
            BigDecimal custoItem = qtdPadrao.multiply(l.fatorCorrecao()).multiply(ing.getCustoUnitario());
            total = total.add(custoItem);
            itens.add(new FichaDTO.ItemCusto(ing.getId(), ing.getNome(), l.quantidade(), l.unidade(),
                    l.fatorCorrecao(), ing.getCustoUnitario(), ing.getUnidadePadrao(),
                    custoItem.setScale(2, RoundingMode.HALF_UP)));
        }
        BigDecimal custoTotal = total.setScale(2, RoundingMode.HALF_UP);
        BigDecimal custoPorcao = total.divide(BigDecimal.valueOf(Math.max(rendimento, 1)), 2, RoundingMode.HALF_UP);
        BigDecimal foodCost = foodCost(custoPorcao, precoVenda);
        String faixa = faixa(foodCost);
        String alerta = foodCost != null && foodCost.compareTo(LIMITE_AMARELO) > 0
                ? "Food cost de " + foodCost.toPlainString().replace('.', ',')
                  + "% acima do limite de 35%. Revise o preço de venda ou a ficha técnica."
                : null;
        return new FichaDTO.CustoResponse(pratoId, precoVenda, rendimento, custoTotal, custoPorcao, foodCost,
                faixa, alerta, itens);
    }

    public static BigDecimal foodCost(BigDecimal custoPorcao, BigDecimal precoVenda) {
        if (custoPorcao == null || precoVenda == null || precoVenda.signum() <= 0) {
            return null;
        }
        return custoPorcao.multiply(CEM).divide(precoVenda, 1, RoundingMode.HALF_UP);
    }

    public static String faixa(BigDecimal foodCost) {
        if (foodCost == null) {
            return null;
        }
        if (foodCost.compareTo(LIMITE_VERDE) <= 0) {
            return "VERDE";
        }
        return foodCost.compareTo(LIMITE_AMARELO) <= 0 ? "AMARELO" : "VERMELHO";
    }

    // ------------------------------------------------------------------ consumo (baixa de estoque)

    /**
     * Quantidade de cada ingrediente (na unidade padrão) necessária para produzir as porções pedidas.
     * Consumo por porção = qtd × fator_correcao / rendimento.
     */
    public Map<Long, BigDecimal> consumo(Map<Long, Integer> porcoesPorPrato, Map<Long, FichaTecnica> fichas) {
        Map<Long, BigDecimal> necessidade = new HashMap<>();
        porcoesPorPrato.forEach((pratoId, porcoes) -> {
            FichaTecnica f = fichas.get(pratoId);
            if (f == null) {
                return;
            }
            BigDecimal rendimento = BigDecimal.valueOf(Math.max(f.getRendimento(), 1));
            for (FichaTecnicaItem i : f.getItens()) {
                BigDecimal qtdPadrao = i.getQuantidade()
                        .multiply(i.getUnidade().fatorPara(i.getIngrediente().getUnidadePadrao()))
                        .multiply(i.getFatorCorrecao())
                        .multiply(BigDecimal.valueOf(porcoes))
                        .divide(rendimento, 6, RoundingMode.HALF_UP);
                necessidade.merge(i.getIngrediente().getId(), qtdPadrao, BigDecimal::add);
            }
        });
        necessidade.replaceAll((k, v) -> {
            BigDecimal r = v.setScale(3, RoundingMode.UP);
            return r.signum() == 0 ? new BigDecimal("0.001") : r;
        });
        return necessidade;
    }

    // ------------------------------------------------------------------ helpers

    private List<Linha> resolverLinhas(List<FichaDTO.ItemRequest> itens, boolean exigirAtivo) {
        if (itens == null || itens.isEmpty()) {
            return List.of();
        }
        Set<Long> ids = new HashSet<>();
        for (FichaDTO.ItemRequest i : itens) {
            if (!ids.add(i.ingredienteId())) {
                throw new BusinessException("Ingrediente repetido na ficha técnica (id " + i.ingredienteId()
                        + "). Some as quantidades em uma única linha.");
            }
        }
        Map<Long, Ingrediente> mapa = ingredienteRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Ingrediente::getId, Function.identity()));
        List<Linha> linhas = new ArrayList<>();
        for (FichaDTO.ItemRequest i : itens) {
            Ingrediente ing = mapa.get(i.ingredienteId());
            if (ing == null) {
                throw new NotFoundException("Ingrediente", i.ingredienteId());
            }
            if (exigirAtivo && ing.getStatus() != Status.ATIVO) {
                throw new BusinessException("O ingrediente '" + ing.getNome() + "' está inativo.");
            }
            if (!i.unidade().compativelCom(ing.getUnidadePadrao())) {
                throw new BusinessException("Unidade " + i.unidade() + " incompatível com o ingrediente '"
                        + ing.getNome() + "' (unidade padrão " + ing.getUnidadePadrao() + ").");
            }
            if (i.fatorCorrecao().compareTo(BigDecimal.ONE) < 0) { // RN08 (defesa extra além do @DecimalMin)
                throw new BusinessException("Fator de correção não pode ser menor que 1.0.");
            }
            linhas.add(new Linha(ing, i.quantidade(), i.unidade(), i.fatorCorrecao()));
        }
        return linhas;
    }
}
