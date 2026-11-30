package br.com.flashfood.comanda.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Fluxo ponta a ponta contra um PostgreSQL real (migrations + seed do Flyway).
 * Roda quando SPRING_DATASOURCE_URL está definida (ex.: no CI com o serviço postgres).
 */
@SpringBootTest(properties = "app.jwt.secret=integration-test-secret-0123456789abcdef-xyz")
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named = "SPRING_DATASOURCE_URL", matches = ".+")
class FluxoPedidoIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    private String login(String email, String senha) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("token").asText();
    }

    private ResultActions call(MockHttpServletRequestBuilder req, String token, String body) throws Exception {
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(body);
        return mvc.perform(req);
    }

    private JsonNode read(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString());
    }

    private BigDecimal saldo(String admin, long ingredienteId) throws Exception {
        return read(call(get("/api/admin/ingredientes/" + ingredienteId), admin, null).andExpect(status().isOk()))
                .get("saldo").decimalValue();
    }

    @Test
    void fluxoCompletoDoPedidoComBaixaEstornoERbac() throws Exception {
        // público
        call(get("/api/cardapio"), null, null).andExpect(status().isOk()).andExpect(jsonPath("$.content").isArray());
        call(get("/api/admin/pratos"), null, null).andExpect(status().isUnauthorized());

        // RF-012/013: exemplo do SRS
        String admin = login("admin@email.com", "senha123");
        call(get("/api/admin/pratos/1/custo"), admin, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.custoPorcao").value(15.30))
                .andExpect(jsonPath("$.foodCost").value(38.3))
                .andExpect(jsonPath("$.faixa").value("VERMELHO"));

        // cadastro público + e-mail único (409)
        String email = "it-" + UUID.randomUUID() + "@teste.com";
        String cadastro = "{\"nome\":\"Cliente IT\",\"email\":\"" + email + "\",\"senha\":\"teste1234\","
                + "\"telefone\":\"(11) 90000-0000\",\"endereco\":\"Rua Teste, 1\"}";
        String cliente = read(call(post("/api/auth/register"), null, cadastro).andExpect(status().isCreated()))
                .get("token").asText();
        call(post("/api/auth/register"), null, cadastro).andExpect(status().isConflict());
        call(get("/api/admin/pedidos"), cliente, null).andExpect(status().isForbidden());

        // cria pedido (preço vem do banco, não do cliente)
        JsonNode pedido = read(call(post("/api/pedidos"), cliente,
                "{\"itens\":[{\"pratoId\":1,\"quantidade\":2}],\"formaPagamento\":\"PIX\"}")
                .andExpect(status().isCreated()));
        long id = pedido.get("id").asLong();
        assertThat(pedido.get("status").asText()).isEqualTo("RECEBIDO");
        assertThat(pedido.get("valorTotal").decimalValue()).isEqualByComparingTo("79.80");

        // RN03: estoque insuficiente → 422
        call(post("/api/pedidos"), cliente, "{\"itens\":[{\"pratoId\":6,\"quantidade\":50}]}")
                .andExpect(status().isUnprocessableEntity());

        // cozinheiro confirma → baixa automática (2 × 180 g de blend)
        String coz = login("cozinheiro@email.com", "senha123");
        String ger = login("gerente@email.com", "senha123");
        BigDecimal antes = saldo(admin, 1);
        call(patch("/api/admin/pedidos/" + id + "/status"), coz, "{\"status\":\"CONFIRMADO\"}").andExpect(status().isOk());
        assertThat(saldo(admin, 1)).isEqualByComparingTo(antes.subtract(new BigDecimal("360")));

        // pular etapa → 422; cozinheiro inicia preparo; depois disso só gerente/admin cancela (RN04)
        call(patch("/api/admin/pedidos/" + id + "/status"), coz, "{\"status\":\"PRONTO\"}").andExpect(status().isUnprocessableEntity());
        call(patch("/api/admin/pedidos/" + id + "/status"), coz, "{\"status\":\"EM_PREPARO\"}").andExpect(status().isOk());
        call(patch("/api/admin/pedidos/" + id + "/cancelar"), coz, "{\"motivo\":\"teste\"}").andExpect(status().isForbidden());
        call(patch("/api/pedidos/" + id + "/cancelar"), cliente, "{\"motivo\":\"teste\"}").andExpect(status().isUnprocessableEntity());
        call(patch("/api/admin/pedidos/" + id + "/cancelar"), ger, "{\"motivo\":\"cliente desistiu\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELADO"));

        // RF-018: estorno devolve o estoque
        assertThat(saldo(admin, 1)).isEqualByComparingTo(antes);

        // senha nunca aparece nas respostas
        String usuarios = call(get("/api/admin/usuarios"), admin, null).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(usuarios).doesNotContain("senha").doesNotContain("$2a$");
        call(get("/api/admin/usuarios"), ger, null).andExpect(status().isForbidden());

        // gerente: opera estoque/fornecedores, mas cardápio, fichas e custos são do ADMIN (SRS §1.3)
        call(get("/api/admin/pratos"), ger, null).andExpect(status().isForbidden());
        call(get("/api/admin/categorias"), ger, null).andExpect(status().isForbidden());
        call(get("/api/admin/ingredientes"), ger, null).andExpect(status().isOk());
        call(put("/api/admin/ingredientes/1"), ger, "{\"nome\":\"Teste\",\"sku\":\"TST-1\",\"unidadePadrao\":\"G\","
                + "\"estoqueMinimo\":1,\"custoUnitario\":1}").andExpect(status().isForbidden());
        call(get("/api/admin/estoque/saldo"), ger, null).andExpect(status().isOk());
        call(get("/api/admin/dashboard/resumo"), coz, null).andExpect(status().isForbidden());

        // compra só aceita ingredientes do catálogo do fornecedor (açougue não vende tomate)
        call(post("/api/admin/compras"), ger, "{\"fornecedorId\":1,\"itens\":[{\"ingredienteId\":5,\"quantidade\":1000}]}")
                .andExpect(status().isUnprocessableEntity());
        call(post("/api/admin/compras"), ger, "{\"fornecedorId\":1,\"itens\":[{\"ingredienteId\":1,\"quantidade\":1000}]}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.valorTotal").value(45.00));
        call(get("/api/admin/cotacao/1"), ger, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.ofertas[0].prazoEntregaDias").isNumber());
    }
}
