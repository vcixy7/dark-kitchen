package br.com.flashfood.comanda.model;

import java.math.BigDecimal;

/**
 * Unidades de medida. Conversões permitidas apenas dentro da mesma grandeza
 * (massa: G/KG, volume: ML/L, contagem: UN).
 */
public enum Unidade {
    G("MASSA", BigDecimal.ONE),
    KG("MASSA", new BigDecimal("1000")),
    ML("VOLUME", BigDecimal.ONE),
    L("VOLUME", new BigDecimal("1000")),
    UN("CONTAGEM", BigDecimal.ONE);

    private final String grandeza;
    private final BigDecimal fatorBase;

    Unidade(String grandeza, BigDecimal fatorBase) {
        this.grandeza = grandeza;
        this.fatorBase = fatorBase;
    }

    public boolean compativelCom(Unidade outra) {
        return this.grandeza.equals(outra.grandeza);
    }

    /** Quantas unidades "destino" existem em 1 unidade "this". Ex.: KG -> G = 1000. */
    public BigDecimal fatorPara(Unidade destino) {
        if (!compativelCom(destino)) {
            throw new IllegalArgumentException("Unidades incompatíveis: " + this + " e " + destino);
        }
        return this.fatorBase.divide(destino.fatorBase, 10, java.math.RoundingMode.HALF_UP);
    }
}
