package br.com.flashfood.comanda.validation;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CNPJValidatorTest {

    @Test
    void aceitaCnpjValidoComOuSemMascara() {
        assertTrue(CNPJValidator.isValido("11.222.333/0001-81"));
        assertTrue(CNPJValidator.isValido("11222333000181"));
        assertTrue(CNPJValidator.isValido("11.444.777/0001-61"));
    }

    @Test
    void rejeitaCnpjInvalido() {
        assertFalse(CNPJValidator.isValido("11.222.333/0001-82"));
        assertFalse(CNPJValidator.isValido("11111111111111"));
        assertFalse(CNPJValidator.isValido("123"));
        assertFalse(CNPJValidator.isValido(null));
    }
}
