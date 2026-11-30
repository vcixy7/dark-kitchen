import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from './models';

export function mensagemErro(err: unknown): { titulo: string; detalhes: string[] } {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return {
        titulo: 'Não foi possível conectar ao servidor.',
        detalhes: ['Verifique sua internet. Se o servidor estava inativo, ele pode levar ~1 minuto para acordar.'],
      };
    }
    const body = err.error as Partial<ApiError> | null;
    if (body && typeof body === 'object' && typeof body.mensagem === 'string') {
      return { titulo: body.mensagem, detalhes: Array.isArray(body.detalhes) ? body.detalhes : [] };
    }
    if (err.status === 403) return { titulo: 'Você não tem permissão para esta ação.', detalhes: [] };
    if (err.status === 404) return { titulo: 'Registro não encontrado.', detalhes: [] };
    if (err.status >= 500) return { titulo: 'Erro no servidor. Tente novamente em instantes.', detalhes: [] };
  }
  return { titulo: 'Ocorreu um erro inesperado.', detalhes: [] };
}
