package br.com.flashfood.comanda.security;

import br.com.flashfood.comanda.exception.ErrorResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.List;

/** Respostas JSON para 401 e 403 geradas pela cadeia de filtros do Spring Security. */
@Component
public class RestAuthHandlers {

    private final ObjectMapper mapper;

    public RestAuthHandlers(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    public AuthenticationEntryPoint entryPoint() {
        return (req, res, ex) -> write(req, res, HttpStatus.UNAUTHORIZED,
                "Não autenticado. Faça login para continuar.");
    }

    public AccessDeniedHandler accessDeniedHandler() {
        return (req, res, ex) -> write(req, res, HttpStatus.FORBIDDEN,
                "Você não tem permissão para acessar este recurso.");
    }

    private void write(HttpServletRequest req, HttpServletResponse res, HttpStatus status, String msg) throws IOException {
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        mapper.writeValue(res.getOutputStream(),
                ErrorResponse.of(status.value(), status.getReasonPhrase(), msg, req.getRequestURI(), List.of()));
    }
}
