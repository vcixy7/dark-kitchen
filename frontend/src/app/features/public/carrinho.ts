import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CarrinhoService, MAX_QTD } from '../../core/carrinho.service';
import { ToastService } from '../../core/toast.service';
import { ImgFallback } from '../../shared/img-fallback';
import { foto } from '../../shared/utils';

/** RF-003: carrinho com quantidade, observações, subtotal por item e total. */
@Component({
  selector: 'app-carrinho',
  imports: [CurrencyPipe, RouterLink, ImgFallback],
  template: `
    <div class="container py-4" style="max-width: 860px">
      <h1 class="page-title mb-3"><i class="bi bi-bag me-2 text-primary"></i>Seu carrinho</h1>

      @if (carrinho.vazio()) {
        <div class="card empty-state">
          <i class="bi bi-bag-x"></i>
          Seu carrinho está vazio.
          <div><a routerLink="/" class="btn btn-primary mt-3">Ver cardápio</a></div>
        </div>
      } @else {
        <div class="card mb-3">
          <ul class="list-group list-group-flush">
            @for (i of carrinho.itens(); track i.chave) {
              <li class="list-group-item py-3">
                <div class="d-flex gap-3 align-items-center flex-wrap flex-sm-nowrap">
                  <img [src]="foto(i.fotoUrl, 160)" appFallback [alt]="i.nome" class="thumb" width="64" height="64" loading="lazy" />
                  <div class="flex-grow-1 min-w-0">
                    <div class="fw-semibold">{{ i.nome }}</div>
                    <div class="small text-body-secondary">{{ i.precoUnitario | currency }} cada</div>
                    @if (i.observacoes) {
                      <div class="small fst-italic text-body-secondary"><i class="bi bi-chat-left-text"></i> {{ i.observacoes }}</div>
                    }
                  </div>
                  <div class="input-group input-group-sm w-qtd">
                    <button class="btn btn-outline-secondary" (click)="carrinho.alterarQuantidade(i.chave, i.quantidade - 1)" aria-label="Diminuir">−</button>
                    <span class="form-control text-center">{{ i.quantidade }}</span>
                    <button class="btn btn-outline-secondary" (click)="carrinho.alterarQuantidade(i.chave, i.quantidade + 1)"
                            [disabled]="i.quantidade >= max" aria-label="Aumentar">+</button>
                  </div>
                  <div class="fw-bold text-end subtotal">{{ i.precoUnitario * i.quantidade | currency }}</div>
                  <button class="btn btn-sm btn-link text-danger" (click)="carrinho.remover(i.chave)" aria-label="Remover item">
                    <i class="bi bi-trash"></i>
                  </button>
                </div>
              </li>
            }
          </ul>
          <div class="card-footer bg-white d-flex justify-content-between align-items-center py-3">
            <button class="btn btn-sm btn-outline-secondary" (click)="carrinho.limpar()">Esvaziar</button>
            <div class="fs-5">Total: <strong class="text-primary">{{ carrinho.total() | currency }}</strong></div>
          </div>
        </div>

        <div class="d-flex flex-column flex-sm-row gap-2 justify-content-end">
          <a routerLink="/" class="btn btn-outline-secondary">Continuar comprando</a>
          <button class="btn btn-primary btn-lg" (click)="finalizar()">
            Finalizar pedido <i class="bi bi-arrow-right ms-1"></i>
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .thumb { width: 64px; height: 64px; object-fit: cover; border-radius: 12px; background: var(--ff-red-soft); }
    .subtotal { min-width: 96px; }
    .min-w-0 { min-width: 0; }
  `,
})
export class CarrinhoPage {
  protected readonly carrinho = inject(CarrinhoService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly max = MAX_QTD;
  protected readonly foto = foto;

  /** Fluxo 8.1 passo 4: se não logado, vai pro login e volta pro checkout. */
  finalizar(): void {
    if (!this.auth.logado()) {
      this.toast.info('Entre ou crie sua conta para finalizar o pedido.');
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/checkout' } });
      return;
    }
    if (this.auth.perfil() !== 'CLIENTE') {
      this.toast.aviso('Pedidos só podem ser feitos com uma conta de cliente.');
      return;
    }
    this.router.navigateByUrl('/checkout');
  }
}
