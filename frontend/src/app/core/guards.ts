import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Perfil } from './models';
import { ToastService } from './toast.service';

/** RF-043 AuthGuard: exige usuário logado. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.token) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** RF-043 RoleGuard: exige um dos perfis listados em route.data.roles. */
export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.token) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }
  const roles = (route.data?.['roles'] as Perfil[] | undefined) ?? [];
  if (roles.length === 0 || auth.hasRole(...roles)) return true;
  inject(ToastService).aviso('Você não tem acesso a essa área.');
  return router.parseUrl(auth.homeRoute());
};

/** Impede usuário logado de ver login/cadastro. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.token ? inject(Router).parseUrl(auth.homeRoute()) : true;
};
