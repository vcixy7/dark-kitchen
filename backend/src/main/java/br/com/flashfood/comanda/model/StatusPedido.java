package br.com.flashfood.comanda.model;

import java.util.List;

/**
 * Ciclo de vida do pedido (RF-016):
 * RECEBIDO > CONFIRMADO > EM_PREPARO > PRONTO > SAIU_ENTREGA > FINALIZADO. Também CANCELADO.
 */
public enum StatusPedido {
    RECEBIDO, CONFIRMADO, EM_PREPARO, PRONTO, SAIU_ENTREGA, FINALIZADO, CANCELADO;

    public static final List<StatusPedido> FLUXO =
            List.of(RECEBIDO, CONFIRMADO, EM_PREPARO, PRONTO, SAIU_ENTREGA, FINALIZADO);

    /** Próximo status no fluxo normal, ou null se for final. */
    public StatusPedido proximo() {
        int idx = FLUXO.indexOf(this);
        return (idx < 0 || idx == FLUXO.size() - 1) ? null : FLUXO.get(idx + 1);
    }

    public boolean isFinal() {
        return this == FINALIZADO || this == CANCELADO;
    }

    /** true se o pedido já chegou (ou passou) de EM_PREPARO. */
    public boolean emPreparoOuDepois() {
        int idx = FLUXO.indexOf(this);
        return idx >= FLUXO.indexOf(EM_PREPARO);
    }
}
