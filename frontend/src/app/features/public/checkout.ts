import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { CarrinhoService } from '../../core/carrinho.service';
import { FormaPagamento } from '../../core/models';
import { ToastService } from '../../core/toast.service';

/** RF-006: resumo + endereço + "Confirmar Pedido" (pagamento simulado). */
@Component({
  selector: 'app-checkout',
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink],
  template: `
    <div class="container py-4" style="max-width: 960px">
      <h1 class="page-title mb-3">Finalizar pedido</h1>

      @if (carrinho.vazio()) {
        <div class="card empty-state">
          <i class="bi bi-bag-x"></i>Seu carrinho está vazio.
          <div><a routerLink="/" class="btn btn-primary mt-3">Ver cardápio</a></div>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="confirmar()" class="row g-3">
          <div class="col-lg-7">
            <div class="card mb-3">
              <div class="card-header"><i class="bi bi-geo-alt me-2"></i>Endereço de entrega</div>
              <div class="card-body">
                <textarea class="form-control" rows="2" formControlName="enderecoEntrega" maxlength="255"
                          [class.is-invalid]="form.controls.enderecoEntrega.touched && form.controls.enderecoEntrega.invalid"></textarea>
                <div class="invalid-feedback">Informe o endereço completo (mín. 5 caracteres).</div>
              </div>
            </div>

            <div class="card mb-3">
              <div class="card-header"><i class="bi bi-credit-card me-2"></i>Pagamento <span class="badge text-bg-light ms-1">simulado</span></div>
              <div class="card-body d-flex flex-wrap gap-2">
                @for (f of formas; track f.valor) {
                  <input type="radio" class="btn-check" formControlName="formaPagamento" [value]="f.valor" [id]="'fp-' + f.valor" />
                  <label class="btn btn-outline-primary" [for]="'fp-' + f.valor"><i class="bi {{ f.icone }} me-1"></i>{{ f.label }}</label>
                }
                <p class="small text-body-secondary w-100 mb-0 mt-2">
                  Nenhuma cobrança real é feita: o pedido é registrado como pago.
                </p>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><i class="bi bi-chat-left-text me-2"></i>Observações do pedido</div>
              <div class="card-body">
                <textarea class="form-control" rows="2" formControlName="observacoes" maxlength="500"
                          placeholder="Ex.: interfone quebrado, deixar na portaria"></textarea>
              </div>
            </div>
          </div>

          <div class="col-lg-5">
            <div class="card sticky-lg-top" style="top: 80px">
              <div class="card-header">Resumo</div>
              <ul class="list-group list-group-flush">
                @for (i of carrinho.itens(); track i.chave) {
                  <li class="list-group-item d-flex justify-content-between gap-2">
                    <div>
                      <span class="fw-semibold">{{ i.quantidade }}x</span> {{ i.nome }}
                      @if (i.observacoes) {
                        <div class="small text-body-secondary fst-italic">{{ i.observacoes }}</div>
                      }
                    </div>
                    <span class="text-nowrap">{{ i.precoUnitario * i.quantidade | currency }}</span>
                  </li>
                }
                <li class="list-group-item d-flex justify-content-between">
                  <span>Entrega</span><span class="text-success fw-semibold">Grátis</span>
                </li>
              </ul>
              <div class="card-body">
                <div class="d-flex justify-content-between fs-5 mb-3">
                  <span>Total</span><strong class="text-primary">{{ carrinho.total() | currency }}</strong>
                </div>
                <button type="submit" class="btn btn-primary btn-lg w-100" [disabled]="enviando()">
                  @if (enviando()) {
                    <span class="spinner-border spinner-border-sm me-2"></span>Enviando...
                  } @else {
                    <i class="bi bi-check2-circle me-1"></i>Confirmar pedido
                  }
                </button>
                <a routerLink="/carrinho" class="btn btn-link w-100 mt-1">Voltar ao carrinho</a>
              </div>
            </div>
          </div>
        </form>
      }
    </div>
  `,
})
export class CheckoutPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly carrinho = inject(CarrinhoService);
  protected readonly enviando = signal(false);

  protected readonly formas: { valor: FormaPagamento; label: string; icone: string }[] = [
    { valor: 'PIX', label: 'Pix', icone: 'bi-qr-code' },
    { valor: 'CARTAO', label: 'Cartão', icone: 'bi-credit-card' },
    { valor: 'DINHEIRO', label: 'Dinheiro', icone: 'bi-cash' },
  ];

  protected readonly form = this.fb.nonNullable.group({
    enderecoEntrega: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]],
    formaPagamento: ['PIX' as FormaPagamento, Validators.required],
    observacoes: ['', Validators.maxLength(500)],
  });

  ngOnInit(): void {
    const end = this.auth.usuario()?.endereco;
    if (end) this.form.patchValue({ enderecoEntrega: end });
    this.auth.me().subscribe({
      next: (u) => {
        if (!this.form.controls.enderecoEntrega.value && u.endereco) {
          this.form.patchValue({ enderecoEntrega: u.endereco });
        }
      },
    });
  }

  confirmar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.api
      .criarPedido({
        itens: this.carrinho.itens().map((i) => ({
          pratoId: i.pratoId,
          quantidade: i.quantidade,
          observacoes: i.observacoes || null,
        })),
        enderecoEntrega: v.enderecoEntrega.trim(),
        observacoes: v.observacoes.trim() || null,
        formaPagamento: v.formaPagamento,
      })
      .subscribe({
        next: (pedido) => {
          this.carrinho.limpar();
          this.toast.sucesso('Pedido confirmado! 🎉');
          this.router.navigate(['/pedido', pedido.id], { queryParams: { novo: 1 } });
        },
        // 422 de estoque/indisponibilidade (RN03) já aparece no toast com os detalhes
        error: () => this.enviando.set(false),
      });
  }
}
