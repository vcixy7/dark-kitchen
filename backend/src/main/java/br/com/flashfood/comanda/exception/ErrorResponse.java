package br.com.flashfood.comanda.exception;

import java.time.OffsetDateTime;
import java.util.List;

/** Formato padronizado de erro devolvido pela API (RNF06). */
public record ErrorResponse(
        OffsetDateTime timestamp,
        int status,
        String erro,
        String mensagem,
        String caminho,
        List<String> detalhes
) {
    public static ErrorResponse of(int status, String erro, String mensagem, String caminho, List<String> detalhes) {
        return new ErrorResponse(OffsetDateTime.now(), status, erro, mensagem, caminho,
                detalhes == null ? List.of() : detalhes);
    }
}
