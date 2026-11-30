package br.com.flashfood.comanda.security;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Proteção contra força bruta no login, em duas camadas (janela de 15 min):
 * <ul>
 *   <li>IP + e-mail: 5 falhas bloqueiam aquela origem;</li>
 *   <li>só o e-mail: 10 falhas bloqueiam a conta, mesmo que o atacante troque de IP.</li>
 * </ul>
 */
@Service
public class LoginAttemptService {

    private static final int MAX_FALHAS = 5;
    private static final int MAX_FALHAS_POR_CONTA = 10;
    private static final Duration JANELA = Duration.ofMinutes(15);
    private static final int MAX_CHAVES = 50_000;

    private record Tentativas(int falhas, Instant inicio) {
    }

    private final Map<String, Tentativas> cache = new ConcurrentHashMap<>();

    public boolean bloqueado(String ip, String email) {
        return excedeu(ip + "|" + email, MAX_FALHAS) || excedeu("conta|" + email, MAX_FALHAS_POR_CONTA);
    }

    public void falhou(String ip, String email) {
        registrar(ip + "|" + email);
        registrar("conta|" + email);
    }

    public void sucesso(String ip, String email) {
        cache.remove(ip + "|" + email);
        cache.remove("conta|" + email);
    }

    private boolean excedeu(String chave, int max) {
        Tentativas t = cache.get(chave);
        if (t == null) {
            return false;
        }
        if (Instant.now().isAfter(t.inicio().plus(JANELA))) {
            cache.remove(chave);
            return false;
        }
        return t.falhas() >= max;
    }

    private void registrar(String chave) {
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

    private void limparExpirados() {
        Instant limite = Instant.now().minus(JANELA);
        cache.entrySet().removeIf(e -> e.getValue().inicio().isBefore(limite));
    }
}
