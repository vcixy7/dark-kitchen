package br.com.flashfood.comanda.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuração do JWT. O segredo vem SEMPRE de variável de ambiente (JWT_SECRET) — RNF12.
 *
 * @param secret          segredo HMAC (mínimo 32 bytes)
 * @param expirationHours validade do token em horas (padrão 8h — RNF02)
 * @param issuer          emissor do token
 */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, Long expirationHours, String issuer) {

    public long expirationHoursOrDefault() {
        return expirationHours == null || expirationHours <= 0 ? 8 : expirationHours;
    }

    public String issuerOrDefault() {
        return issuer == null || issuer.isBlank() ? "flashfood-comanda-digital" : issuer;
    }
}
