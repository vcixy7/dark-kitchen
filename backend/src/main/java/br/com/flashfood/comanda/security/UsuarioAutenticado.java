package br.com.flashfood.comanda.security;

import br.com.flashfood.comanda.model.Perfil;

/** Principal colocado no SecurityContext após validar o JWT. Nunca carrega senha. */
public record UsuarioAutenticado(Long id, String nome, String email, Perfil perfil) {

    public boolean is(Perfil... perfis) {
        for (Perfil p : perfis) {
            if (p == perfil) {
                return true;
            }
        }
        return false;
    }
}
