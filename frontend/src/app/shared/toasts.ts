import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toast-container position-fixed top-0 end-0 p-3" role="status" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast show ff-toast ff-toast-{{ t.tipo }}">
          <div class="d-flex align-items-start gap-2 p-3">
            <i class="bi fs-5" [class]="icone(t.tipo)"></i>
            <div class="flex-grow-1">
              <div class="fw-semibold">{{ t.titulo }}</div>
              @if (t.detalhes.length) {
                <ul class="mb-0 ps-3 small mt-1">
                  @for (d of t.detalhes; track $index) {
                    <li>{{ d }}</li>
                  }
                </ul>
              }
            </div>
            <button type="button" class="btn-close btn-sm" aria-label="Fechar" (click)="toast.fechar(t.id)"></button>
          </div>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  protected readonly toast = inject(ToastService);

  icone(tipo: string): string {
    return (
      {
        sucesso: 'bi-check-circle-fill text-success',
        erro: 'bi-x-octagon-fill text-danger',
        aviso: 'bi-exclamation-triangle-fill text-warning',
        info: 'bi-info-circle-fill text-info',
      } as Record<string, string>
    )[tipo];
  }
}
