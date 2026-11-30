package br.com.flashfood.comanda.service;

import br.com.flashfood.comanda.dto.FichaDTO;
import br.com.flashfood.comanda.model.*;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** Reproduz o exemplo do SRS: Hambúrguer Artesanal (R$ 39,90) → custo R$ 15,30, food cost 38,3% VERMELHO. */
class FichaTecnicaServiceTest {

    private final FichaTecnicaService service = new FichaTecnicaService(null, null);

    private static Ingrediente ing(long id, String nome, Unidade un, String custo) {
        Ingrediente i = new Ingrediente();
        i.setId(id);
        i.setNome(nome);
        i.setUnidadePadrao(un);
        i.setCustoUnitario(new BigDecimal(custo));
        return i;
    }

    private static FichaTecnicaService.Linha l(Ingrediente i, String qtd, Unidade un, String fc) {
        return new FichaTecnicaService.Linha(i, new BigDecimal(qtd), un, new BigDecimal(fc));
    }

    private List<FichaTecnicaService.Linha> hamburguer() {
        return List.of(
                l(ing(1, "Blend bovino", Unidade.G, "0.045"), "180", Unidade.G, "1.00"),
                l(ing(2, "Pão brioche", Unidade.UN, "2.80"), "1", Unidade.UN, "1.00"),
                l(ing(3, "Queijo cheddar", Unidade.G, "0.065"), "40", Unidade.G, "1.00"),
                l(ing(4, "Alface", Unidade.G, "0.012"), "30", Unidade.G, "1.40"),
                l(ing(5, "Tomate", Unidade.G, "0.008"), "50", Unidade.G, "1.25"),
                l(ing(6, "Molho especial", Unidade.ML, "0.032"), "25", Unidade.ML, "1.00"));
    }

    @Test
    void calculaExemploDoSrs() {
        FichaDTO.CustoResponse r = service.calcular(1L, new BigDecimal("39.90"), 1, hamburguer());
        assertEquals(new BigDecimal("15.30"), r.custoPorcao());
        assertEquals(new BigDecimal("38.3"), r.foodCost());
        assertEquals("VERMELHO", r.faixa());
        assertNotNull(r.alerta(), "RN02: food cost > 35% deve gerar aviso");
    }

    @Test
    void dividePeloRendimentoEConverteUnidades() {
        Ingrediente carne = ing(1, "Carne", Unidade.G, "0.050");
        FichaDTO.CustoResponse r = service.calcular(null, new BigDecimal("20.00"), 2,
                List.of(l(carne, "0.4", Unidade.KG, "1.10"))); // 400 g × 1,1 × 0,05 = 22,00 ÷ 2 = 11,00
        assertEquals(new BigDecimal("22.00"), r.custoTotal());
        assertEquals(new BigDecimal("11.00"), r.custoPorcao());
        assertEquals("VERMELHO", r.faixa());
    }

    @Test
    void faixasDeFoodCost() {
        assertEquals("VERDE", FichaTecnicaService.faixa(new BigDecimal("30.0")));
        assertEquals("AMARELO", FichaTecnicaService.faixa(new BigDecimal("30.1")));
        assertEquals("AMARELO", FichaTecnicaService.faixa(new BigDecimal("35.0")));
        assertEquals("VERMELHO", FichaTecnicaService.faixa(new BigDecimal("35.1")));
        assertNull(FichaTecnicaService.faixa(null));
    }

    @Test
    void consumoParaBaixaDeEstoque() {
        Prato prato = new Prato();
        prato.setId(10L);
        FichaTecnica f = new FichaTecnica();
        f.setPrato(prato);
        f.setRendimento(8);
        FichaTecnicaItem item = new FichaTecnicaItem();
        item.setIngrediente(ing(20, "Chocolate", Unidade.G, "0.06"));
        item.setQuantidade(new BigDecimal("400"));
        item.setUnidade(Unidade.G);
        item.setFatorCorrecao(BigDecimal.ONE);
        f.getItens().add(item);

        // 2 fatias de um brownie que rende 8 → 400 × 2 / 8 = 100 g
        Map<Long, BigDecimal> consumo = service.consumo(Map.of(10L, 2), Map.of(10L, f));
        assertEquals(0, new BigDecimal("100").compareTo(consumo.get(20L)));
    }
}
