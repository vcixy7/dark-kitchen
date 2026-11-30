package br.com.flashfood.comanda.security;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Proteção simples contra força bruta no login: após N falhas para a mesma
 * combinação IP+e-mail dentro da janela, bloqueia novas tentativas temporariamente.
 */
@Service
public class LoginAttemptService {

    private static final int MAX_FALHAS = 5;
    private static final Duration JANELA = Duration.ofMinutes(15);
    private static final int MAX_CHAVES = 50_000;

    private record Tentativas(int falhas, Instant inicio) {
    }

    private final Map<String, Tentativas> cache = new ConcurrentHashMap<>();

    public boolean bloqueado(String chave) {
        Tentativas t = cache.get(chave);
        if (t == null) {
            return false;
        }
        if (Instant.now().isAfter(t.inicio().plus(JANELA))) {
            cache.remove(chave);
            return false;
        }
        return t.falhas() >= MAX_FALHAS;
    }

    public void falhou(String chave) {
        if (cache.size() > MAX_CHAVES) {
            limparExpirados();
        }
        cache.compute(chave, (k, t) -> {
            Instant agora = Instant.now();
            if (t == null || agora.isAfter(t.inicio().plus(JANELA))) {
                return new Tentativas(1, agora);
            }
            return new Tentativas(t.falhas() + 1, t.inicio());
        });
    }

    public void sucesso(String chave) {
        cache.remove(chave);
    }

    private void limparExpirados() {
        Instant limite = Instant.now().minus(JANELA);
        cache.entrySet().removeIf(e -> e.getValue().inicio().isBefore(limite));
    }
}
