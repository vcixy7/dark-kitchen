package br.com.flashfood.comanda.security;

import br.com.flashfood.comanda.exception.ErrorResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Limite de requisições por IP (janela fixa de 1 minuto), aplicado ANTES do Spring Security:
 * <ul>
 *   <li>login/cadastro: protege contra força bruta e criação de contas em massa;</li>
 *   <li>criação de pedidos: evita spam de pedidos;</li>
 *   <li>geral: segura floods simples contra a API.</li>
 * </ul>
 * Excedeu → 429 Too Many Requests com o cabeçalho Retry-After.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_CHAVES = 100_000;

    private record Janela(long minuto, AtomicInteger contador) {
    }

    private final Map<String, Janela> janelas = new ConcurrentHashMap<>();
    private final ObjectMapper mapper;
    private final boolean ativo;
    private final int limiteAuth;
    private final int limitePedidos;
    private final int limiteGeral;

    public RateLimitFilter(ObjectMapper mapper,
                           @Value("${app.rate-limit.enabled:true}") boolean ativo,
                           @Value("${app.rate-limit.auth-per-minute:20}") int limiteAuth,
                           @Value("${app.rate-limit.orders-per-minute:10}") int limitePedidos,
                           @Value("${app.rate-limit.general-per-minute:300}") int limiteGeral) {
        this.mapper = mapper;
        this.ativo = ativo;
        this.limiteAuth = limiteAuth;
        this.limitePedidos = limitePedidos;
        this.limiteGeral = limiteGeral;
    }

    @Override
    protected boolean shouldNotFilter(@NonNull HttpServletRequest request) {
        return !ativo || !request.getRequestURI().startsWith("/api/") || "OPTIONS".equals(request.getMethod());
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest req, @NonNull HttpServletResponse res,
                                    @NonNull FilterChain chain) throws ServletException, IOException {
        String ip = ClientIp.of(req);
        String uri = req.getRequestURI();
        boolean post = "POST".equals(req.getMethod());

        if (!permitir("geral|" + ip, limiteGeral)
                || (post && uri.startsWith("/api/auth/") && !permitir("auth|" + ip, limiteAuth))
                || (post && uri.equals("/api/pedidos") && !permitir("pedido|" + ip, limitePedidos))) {
            negar(req, res);
            return;
        }
        chain.doFilter(req, res);
    }

    private boolean permitir(String chave, int limite) {
        long minuto = System.currentTimeMillis() / 60_000;
        if (janelas.size() > MAX_CHAVES) {
            janelas.entrySet().removeIf(e -> e.getValue().minuto() < minuto);
        }
        Janela j = janelas.compute(chave, (k, atual) ->
                atual == null || atual.minuto() != minuto ? new Janela(minuto, new AtomicInteger()) : atual);
        return j.contador().incrementAndGet() <= limite;
    }

    private void negar(HttpServletRequest req, HttpServletResponse res) throws IOException {
        int segundos = (int) (60 - (System.currentTimeMillis() / 1000) % 60);
        res.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        res.setHeader("Retry-After", String.valueOf(segundos));
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        mapper.writeValue(res.getOutputStream(), ErrorResponse.of(429, "Too Many Requests",
                "Muitas requisições em pouco tempo. Aguarde " + segundos + "s e tente novamente.",
                req.getRequestURI(), List.of()));
    }
}
