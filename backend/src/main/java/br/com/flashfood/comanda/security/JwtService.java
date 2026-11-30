package br.com.flashfood.comanda.security;

import br.com.flashfood.comanda.config.JwtProperties;
import br.com.flashfood.comanda.model.Perfil;
import br.com.flashfood.comanda.model.Usuario;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Date;
import java.util.Optional;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final int MIN_SECRET_BYTES = 32;

    private final SecretKey key;
    private final JwtProperties props;

    public JwtService(JwtProperties props, Environment env) {
        this.props = props;
        String secret = props.secret();
        if (secret == null || secret.isBlank()) {
            boolean prod = Arrays.asList(env.getActiveProfiles()).contains("prod");
            if (prod) {
                throw new IllegalStateException("JWT_SECRET não configurado. Defina a variável de ambiente em produção.");
            }
            byte[] random = new byte[64];
            new SecureRandom().nextBytes(random);
            this.key = Keys.hmacShaKeyFor(random);
            log.warn("JWT_SECRET não definido: usando segredo aleatório (tokens expiram a cada reinício). "
                    + "Defina JWT_SECRET em produção.");
        } else {
            byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
            if (bytes.length < MIN_SECRET_BYTES) {
                throw new IllegalStateException("JWT_SECRET deve ter pelo menos " + MIN_SECRET_BYTES + " caracteres.");
            }
            this.key = Keys.hmacShaKeyFor(bytes);
        }
    }

    public String gerarToken(Usuario usuario) {
        Instant agora = Instant.now();
        return Jwts.builder()
                .issuer(props.issuerOrDefault())
                .subject(String.valueOf(usuario.getId()))
                .claim("email", usuario.getEmail())
                .claim("nome", usuario.getNome())
                .claim("perfil", usuario.getPerfil().name())
                .claim("role", "ROLE_" + usuario.getPerfil().name())
                .issuedAt(Date.from(agora))
                .expiration(Date.from(expiracao(agora)))
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }

    public Instant expiracao(Instant emitidoEm) {
        return emitidoEm.plus(props.expirationHoursOrDefault(), ChronoUnit.HOURS);
    }

    public long expiracaoSegundos() {
        return props.expirationHoursOrDefault() * 3600;
    }

    /** Valida assinatura, emissor e expiração. Retorna vazio se o token for inválido. */
    public Optional<UsuarioAutenticado> validar(String token) {
        try {
            Claims c = Jwts.parser()
                    .verifyWith(key)
                    .requireIssuer(props.issuerOrDefault())
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            return Optional.of(new UsuarioAutenticado(
                    Long.valueOf(c.getSubject()),
                    c.get("nome", String.class),
                    c.get("email", String.class),
                    Perfil.valueOf(c.get("perfil", String.class))));
        } catch (JwtException | IllegalArgumentException e) {
            log.debug("JWT inválido: {}", e.getMessage());
            return Optional.empty();
        }
    }
}
