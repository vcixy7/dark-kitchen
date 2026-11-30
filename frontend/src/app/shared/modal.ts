import { Component, HostListener, input, output } from '@angular/core';

/** Modal leve (sem JS do Bootstrap), controlado por @if no componente pai. */
@Component({
  selector: 'app-modal',
  template: `
    <div class="modal-backdrop fade show"></div>
    <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" (click)="fundo($event)">
      <div class="modal-dialog modal-dialog-scrollable modal-dialog-centered" [class]="'modal-' + tamanho()">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">{{ titulo() }}</h5>
            <button type="button" class="btn-close" aria-label="Fechar" (click)="fechar.emit()"></button>
          </div>
          <div class="modal-body">
            <ng-content />
          </div>
          <div class="modal-footer empty-hide">
            <ng-content select="[rodape]" />
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .modal-footer.empty-hide:not(:has([rodape] > *)) { display: none; }
  `,
})
export class Modal {
  readonly titulo = input('');
  readonly tamanho = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  readonly fechar = output<void>();

  @HostListener('document:keydown.escape')
  esc(): void {
    this.fechar.emit();
  }

  fundo(ev: MouseEvent): void {
    if ((ev.target as HTMLElement).classList.contains('modal')) this.fechar.emit();
  }
}
