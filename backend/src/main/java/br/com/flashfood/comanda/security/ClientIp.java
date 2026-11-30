package br.com.flashfood.comanda.security;

import jakarta.servlet.http.HttpServletRequest;

/**
 * IP do cliente. Com server.forward-headers-strategy=framework, o Spring já resolve o IP a partir do
 * X-Forwarded-For enviado pelo proxy do Render. Como esse cabeçalho pode ser forjado pelo cliente,
 * o IP serve só para limitar floods; a proteção da senha usa também um limite por conta
 * (ver {@link LoginAttemptService}), que não depende do IP.
 */
public final class ClientIp {

    private ClientIp() {
    }

    public static String of(HttpServletRequest req) {
        return req.getRemoteAddr();
    }
}
