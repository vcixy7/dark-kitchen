package br.com.flashfood.comanda.exception;

import org.springframework.http.HttpStatus;

import java.util.List;

/** Violação de regra de negócio → 422 Unprocessable Entity. */
public class BusinessException extends ApiException {
    public BusinessException(String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, message);
    }

    public BusinessException(String message, List<String> detalhes) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, message, detalhes);
    }
}
