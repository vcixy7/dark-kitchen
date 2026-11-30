package br.com.flashfood.comanda.dto;

import br.com.flashfood.comanda.model.Fornecedor;
import br.com.flashfood.comanda.model.Status;
import br.com.flashfood.comanda.model.Unidade;
import br.com.flashfood.comanda.validation.CNPJ;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class FornecedorDTO {

    private FornecedorDTO() {
    }

    public record Request(
            @NotBlank @Size(min = 2, max = 160) String razaoSocial,
            @NotBlank @CNPJ String cnpj,
            @Pattern(regexp = AuthDTO.TELEFONE_REGEX, message = "telefone inválido") String telefone,
            @Email @Size(max = 160) String email,
            @Size(max = 255) String categoriasProdutos,
            Status status) {
    }

    public record Response(Long id, String razaoSocial, String cnpj, String cnpjFormatado, String telefone,
                           String email, String categoriasProdutos, Status status, LocalDateTime createdAt) {
        public static Response from(Fornecedor f) {
            return new Response(f.getId(), f.getRazaoSocial(), f.getCnpj(), formatarCnpj(f.getCnpj()),
                    f.getTelefone(), f.getEmail(), f.getCategoriasProdutos(), f.getStatus(), f.getCreatedAt());
        }
    }

    public static String formatarCnpj(String d) {
        if (d == null || d.length() != 14) {
            return d;
        }
        return d.substring(0, 2) + "." + d.substring(2, 5) + "." + d.substring(5, 8) + "/"
                + d.substring(8, 12) + "-" + d.substring(12);
    }

    public record ProdutoRequest(
            @NotNull Long ingredienteId,
            @NotNull @DecimalMin(value = "0.0001") @Digits(integer = 6, fraction = 4) BigDecimal preco,
            @NotNull Unidade unidadeVenda,
            /** Opcional (padrão 2 dias). */
            @Min(0) @Max(60) Integer prazoEntregaDias) {
    }

    public record ProdutoResponse(Long id, Long fornecedorId, String fornecedorNome, Long ingredienteId,
                                  String ingredienteNome, Unidade unidadePadrao, BigDecimal preco,
                                  Unidade unidadeVenda, BigDecimal precoPorUnidadePadrao, Integer prazoEntregaDias) {
    }

    public record CotacaoResponse(Long ingredienteId, String ingredienteNome, Unidade unidadePadrao,
                                  BigDecimal custoAtual, List<ProdutoResponse> ofertas) {
    }

    public record PrecoHistoricoResponse(Long id, Long fornecedorId, String fornecedorNome, BigDecimal preco,
                                         String origem, LocalDateTime createdAt) {
    }
}
