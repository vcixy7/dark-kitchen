import { computed, Injectable, signal } from '@angular/core';

/** Contador global de requisições em andamento (barra de progresso no topo). */
@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pendentes = signal(0);
  readonly ativo = computed(() => this.pendentes() > 0);

  inicio(): void {
    this.pendentes.update((n) => n + 1);
  }

  fim(): void {
    this.pendentes.update((n) => Math.max(0, n - 1));
  }
}
