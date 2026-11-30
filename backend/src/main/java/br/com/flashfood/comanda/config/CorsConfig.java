package br.com.flashfood.comanda.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.time.Duration;
import java.util.List;

@Configuration
public class CorsConfig {

    @Bean
    public CorsConfigurationSource corsConfigurationSource(CorsProperties props) {
        List<String> origens = props.allowedOrigins() == null || props.allowedOrigins().isEmpty()
                ? List.of("http://localhost:4200")
                : props.allowedOrigins().stream().map(String::trim).filter(s -> !s.isEmpty()).toList();

        CorsConfiguration cfg = new CorsConfiguration();
        // allowedOriginPatterns permite curingas controlados, ex.: https://*.vercel.app (previews)
        cfg.setAllowedOriginPatterns(origens);
        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cfg.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        cfg.setExposedHeaders(List.of("Location"));
        cfg.setAllowCredentials(false); // token vai no header, não em cookie
        cfg.setMaxAge(Duration.ofHours(1));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cfg);
        return source;
    }
}
