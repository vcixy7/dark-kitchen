package br.com.flashfood.comanda.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * Origens permitidas no CORS (RNF03). Em produção, defina CORS_ALLOWED_ORIGINS com o domínio do front
 * (ex.: https://flashfood.vercel.app). Vários valores separados por vírgula.
 */
@ConfigurationProperties(prefix = "app.cors")
public record CorsProperties(List<String> allowedOrigins) {
}
