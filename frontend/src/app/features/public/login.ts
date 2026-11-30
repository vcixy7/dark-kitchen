import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';

/** RF-005 / RF-038: login único para cliente e equipe. Redireciona pro checkout se veio do carrinho. */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrap container py-4 py-md-5">
      <div class="row g-0 auth-card shadow-sm overflow-hidden mx-auto">
        <div class="col-lg-6 d-none d-lg-flex auth-side">
          @if (mostrarVideo) {
            <video class="auth-video" src="promo-flashfood.mp4" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>
          }
          <div class="auth-side-content">
            <h2 class="fw-bold mb-2"><i class="bi bi-lightning-charge-fill"></i> FlashFood</h2>
            <p class="mb-0 opacity-75">Do pedido à entrega, tudo acompanhado em tempo real.</p>
          </div>
        </div>
        <div class="col-lg-6 bg-white p-4 p-md-5">
          <h1 class="h3 fw-bold mb-1">Bem-vindo de volta!</h1>
          <p class="text-body-secondary mb-4">Entre para fazer e acompanhar seus pedidos.</p>

          @if (expirou()) {
            <div class="alert alert-warning py-2 small"><i class="bi bi-clock-history me-1"></i>Sua sessão expirou. Entre novamente.</div>
          }

          <form [formGroup]="form" (ngSubmit)="entrar()" novalidate>
            <div class="mb-3">
              <label class="form-label fw-semibold small" for="email">E-mail</label>
              <div class="input-group">
                <span class="input-group-text bg-white"><i class="bi bi-envelope"></i></span>
                <input id="email" type="email" class="form-control" formControlName="email" autocomplete="username"
                       [class.is-invalid]="form.controls.email.touched && form.controls.email.invalid" />
              </div>
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold small" for="senha">Senha</label>
              <div class="input-group">
                <span class="input-group-text bg-white"><i class="bi bi-lock"></i></span>
                <input id="senha" [type]="verSenha() ? 'text' : 'password'" class="form-control" formControlName="senha"
                       autocomplete="current-password"
                       [class.is-invalid]="form.controls.senha.touched && form.controls.senha.invalid" />
                <button type="button" class="btn btn-outline-secondary" (click)="verSenha.set(!verSenha())"
                        [attr.aria-label]="verSenha() ? 'Ocultar senha' : 'Mostrar senha'">
                  <i class="bi" [class.bi-eye]="!verSenha()" [class.bi-eye-slash]="verSenha()"></i>
                </button>
              </div>
            </div>
            @if (erro()) {
              <div class="alert alert-danger py-2 small">{{ erro() }}</div>
            }
            <button class="btn btn-primary w-100 py-2" [disabled]="enviando()">
              @if (enviando()) { <span class="spinner-border spinner-border-sm me-2"></span> }
              Entrar
            </button>
          </form>

          <p class="text-center small mt-4 mb-0">
            Ainda não tem conta?
            <a [routerLink]="['/cadastro']" [queryParams]="returnUrl() ? { returnUrl: returnUrl() } : {}" class="fw-semibold">Cadastre-se</a>
          </p>
          <p class="text-center small text-body-secondary mt-2 mb-0">
            Equipe da cozinha (admin, gerente, cozinheiro) também entra por aqui.
          </p>
        </div>
      </div>
    </div>
  `,
  styles: `
    .auth-card { max-width: 980px; border-radius: 24px; background: #fff; }
    .auth-side { position: relative; background: linear-gradient(135deg, #e63946, #8f1020); color: #fff; min-height: 520px; align-items: flex-end; }
    .auth-video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .45; }
    .auth-side-content { position: relative; padding: 2.5rem; }
  `,
})
export class LoginPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly returnUrl = input<string>();
  readonly expirou = input<string>();

  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly verSenha = signal(false);
  protected mostrarVideo = false;

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    senha: ['', [Validators.required, Validators.maxLength(72)]],
  });

  ngOnInit(): void {
    // o vídeo promocional só é carregado em telas grandes (economiza dados no celular)
    this.mostrarVideo = typeof window !== 'undefined' && window.matchMedia('(min-width: 992px)').matches;
  }

  entrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    const { email, senha } = this.form.getRawValue();
    this.auth.login(email.trim(), senha).subscribe({
      next: (r) => {
        this.toast.sucesso(`Olá, ${r.usuario.nome.split(' ')[0]}!`);
        this.router.navigateByUrl(this.destino());
      },
      error: (e) => {
        this.enviando.set(false);
        this.erro.set(e?.error?.mensagem ?? 'Não foi possível entrar.');
      },
    });
  }

  /** Só aceita returnUrl interno (evita open redirect) e compatível com o perfil. */
  private destino(): string {
    const url = this.returnUrl();
    const seguro = url && url.startsWith('/') && !url.startsWith('//') ? url : null;
    if (this.auth.interno()) {
      return seguro?.startsWith('/admin') ? seguro : this.auth.homeRoute();
    }
    return seguro && !seguro.startsWith('/admin') ? seguro : '/';
  }
}
