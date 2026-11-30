import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { LoadingService } from './loading.service';
import { ToastService } from './toast.service';
import { mensagemErro } from './erros';

/** Marque requisições com este token para não exibir toast automático de erro. */
export const SILENCIAR_ERRO = new HttpContextToken<boolean>(() => false);
/** Requisições de polling não acionam a barra de loading. */
export const SEM_LOADING = new HttpContextToken<boolean>(() => false);

/** RF-042: coloca "Authorization: Bearer <token>" apenas nas chamadas para a NOSSA API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token;
  if (token && req.url.startsWith(environment.apiUrl)) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};

/** Trata 401 (sessão expirada → login), 403 e falhas de rede de forma centralizada. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const loading = inject(LoadingService);
  const semLoading = req.context.get(SEM_LOADING);
  if (!semLoading) loading.inicio();

  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && req.url.startsWith(environment.apiUrl)) {
        const ehLogin = req.url.endsWith('/auth/login');
        if (err.status === 401 && !ehLogin) {
          auth.sessaoExpirada();
          toast.aviso('Sua sessão expirou. Faça login novamente.');
        } else if (!req.context.get(SILENCIAR_ERRO)) {
          const { titulo, detalhes } = mensagemErro(err);
          toast.erro(titulo, detalhes);
        }
      }
      return throwError(() => err);
    }),
    finalize(() => {
      if (!semLoading) loading.fim();
    }),
  );
};
