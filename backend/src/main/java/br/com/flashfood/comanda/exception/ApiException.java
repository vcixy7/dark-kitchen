package br.com.flashfood.comanda.exception;

import org.springframework.http.HttpStatus;

import java.util.List;

/** Exceção de negócio com status HTTP associado. Tratada pelo GlobalExceptionHandler. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final List<String> detalhes;

    public ApiException(HttpStatus status, String message) {
        this(status, message, List.of());
    }

    public ApiException(HttpStatus status, String message, List<String> detalhes) {
        super(message);
        this.status = status;
        this.detalhes = detalhes == null ? List.of() : List.copyOf(detalhes);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public List<String> getDetalhes() {
        return detalhes;
    }
}
