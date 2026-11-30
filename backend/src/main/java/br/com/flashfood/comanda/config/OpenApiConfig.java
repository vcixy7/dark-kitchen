package br.com.flashfood.comanda.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Swagger em /swagger-ui.html (RNF11) com botão "Authorize" para o Bearer JWT. */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI openAPI() {
        final String scheme = "bearerAuth";
        return new OpenAPI()
                .info(new Info()
                        .title("FlashFood · Comanda Digital API")
                        .version("1.0.0")
                        .description("""
                                API do sistema de pedidos da Dark Kitchen FlashFood.
                                1) Faça POST /api/auth/login (admin@email.com / senha123).
                                2) Copie o campo `token` e clique em **Authorize**.""")
                        .contact(new Contact().name("FlashFood")))
                .addSecurityItem(new SecurityRequirement().addList(scheme))
                .components(new Components().addSecuritySchemes(scheme,
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")));
    }
}
