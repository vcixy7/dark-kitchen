package br.com.flashfood.comanda;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
public class ComandaDigitalApplication {

    public static void main(String[] args) {
        // Datas de negócio (pedidos do dia, dashboard) no fuso da cozinha, independente do servidor (UTC na nuvem).
        String tz = System.getenv().getOrDefault("APP_TIMEZONE", "America/Sao_Paulo");
        TimeZone.setDefault(TimeZone.getTimeZone(tz));
        SpringApplication.run(ComandaDigitalApplication.class, args);
    }
}
