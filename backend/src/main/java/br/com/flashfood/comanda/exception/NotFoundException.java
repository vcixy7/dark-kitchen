package br.com.flashfood.comanda.exception;

import org.springframework.http.HttpStatus;

public class NotFoundException extends ApiException {
    public NotFoundException(String recurso, Object id) {
        super(HttpStatus.NOT_FOUND, recurso + " não encontrado(a): " + id);
    }
}
