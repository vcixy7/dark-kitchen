import { Component, computed, input, output } from '@angular/core';
import { Page } from '../core/models';

/** Paginação simples para qualquer Page<T> da API (RNF08). */
@Component({
  selector: 'app-paginacao',
  template: `
    @if (pagina(); as p) {
      @if (p.totalPages > 1 || p.totalElements > 0) {
        <nav class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3" aria-label="Paginação">
          <small class="text-body-secondary">
            {{ p.totalElements }} registro(s) · página {{ p.page + 1 }} de {{ p.totalPages || 1 }}
          </small>
          @if (p.totalPages > 1) {
            <ul class="pagination pagination-sm mb-0">
              <li class="page-item" [class.disabled]="p.first">
                <button class="page-link" (click)="ir(p.page - 1)" [disabled]="p.first" aria-label="Anterior">
                  <i class="bi bi-chevron-left"></i>
                </button>
              </li>
              @for (n of paginas(); track n) {
                <li class="page-item" [class.active]="n === p.page">
                  <button class="page-link" (click)="ir(n)">{{ n + 1 }}</button>
                </li>
              }
              <li class="page-item" [class.disabled]="p.last">
                <button class="page-link" (click)="ir(p.page + 1)" [disabled]="p.last" aria-label="Próxima">
                  <i class="bi bi-chevron-right"></i>
                </button>
              </li>
            </ul>
          }
        </nav>
      }
    }
  `,
})
export class Paginacao {
  readonly pagina = input<Page<unknown> | null>(null);
  readonly mudou = output<number>();

  protected readonly paginas = computed(() => {
    const p = this.pagina();
    if (!p) return [];
    const ini = Math.max(0, Math.min(p.page - 2, p.totalPages - 5));
    const fim = Math.min(p.totalPages, ini + 5);
    return Array.from({ length: fim - ini }, (_, i) => ini + i);
  });

  ir(n: number): void {
    const p = this.pagina();
    if (!p || n < 0 || n >= p.totalPages || n === p.page) return;
    this.mudou.emit(n);
  }
}
