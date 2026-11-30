import { Injectable, signal } from '@angular/core';

export type ToastTipo = 'sucesso' | 'erro' | 'aviso' | 'info';

export interface Toast {
  id: number;
  tipo: ToastTipo;
  titulo: string;
  detalhes: string[];
}

/** RNF10: feedback visual de sucesso/erro. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private seq = 0;
  readonly toasts = signal<Toast[]>([]);

  sucesso(titulo: string): void {
    this.push('sucesso', titulo, [], 3500);
  }

  erro(titulo: string, detalhes: string[] = []): void {
    this.push('erro', titulo, detalhes, 7000);
  }

  aviso(titulo: string, detalhes: string[] = []): void {
    this.push('aviso', titulo, detalhes, 6000);
  }

  info(titulo: string): void {
    this.push('info', titulo, [], 4000);
  }

  fechar(id: number): void {
    this.toasts.update((t) => t.filter((x) => x.id !== id));
  }

  private push(tipo: ToastTipo, titulo: string, detalhes: string[], ms: number): void {
    const id = ++this.seq;
    this.toasts.update((t) => [...t.slice(-4), { id, tipo, titulo, detalhes }]);
    setTimeout(() => this.fechar(id), ms);
  }
}
