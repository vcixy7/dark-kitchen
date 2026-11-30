package br.com.flashfood.comanda.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Roda a cada minuto e finaliza entregas antigas (APP_AUTO_FINALIZAR_MINUTOS, padrão 60; 0 desliga). */
@Component
public class FinalizacaoAutomaticaJob {

    private static final Logger log = LoggerFactory.getLogger(FinalizacaoAutomaticaJob.class);

    private final PedidoService pedidoService;
    private final int minutos;

    public FinalizacaoAutomaticaJob(PedidoService pedidoService,
                                    @Value("${app.pedidos.auto-finalizar-minutos:60}") int minutos) {
        this.pedidoService = pedidoService;
        this.minutos = minutos;
    }

    @Scheduled(fixedDelay = 60_000, initialDelay = 60_000)
    public void executar() {
        if (minutos <= 0) {
            return;
        }
        int n = pedidoService.finalizarEntregasAntigas(minutos);
        if (n > 0) {
            log.info("{} pedido(s) finalizado(s) automaticamente após {} min em entrega", n, minutos);
        }
    }
}
