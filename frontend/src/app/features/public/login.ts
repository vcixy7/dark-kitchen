import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Perfil } from '../../core/models';
import { ToastService } from '../../core/toast.service';

interface PerfilLogin {
  perfil: Perfil;
  label: string;
  titulo: string;
  subtitulo: string;
  icone: string;
  cor: string;
  fundo: string;
  demo: string;
}

/** Perfis de acesso (mesma identidade visual do FlashFood original: cada perfil com sua cor). */
const PERFIS: PerfilLogin[] = [
  {
    perfil: 'CLIENTE', label: 'Cliente', titulo: 'Bem-vindo ao FlashFood!', subtitulo: 'Entre para fazer e acompanhar seus pedidos.',
    icone: 'bi-bag-heart', cor: '#e63946', fundo: '#fdf4f5', demo: 'cliente@email.com',
  },
  {
    perfil: 'ADMIN', label: 'Admin', titulo: 'Administração', subtitulo: 'Cardápio, fichas técnicas, estoque, compras e usuários.',
    icone: 'bi-shield-lock', cor: '#a943ff', fundo: '#fcf5ff', demo: 'admin@email.com',
  },
  {
    perfil: 'GERENTE', label: 'Gerente', titulo: 'Gerência', subtitulo: 'Pedidos, estoque, fornecedores e dashboard.',
    icone: 'bi-graph-up-arrow', cor: '#ff6600', fundo: '#fff9f2', demo: 'gerente@email.com',
  },
  {
    perfil: 'COZINHEIRO', label: 'Cozinheiro', titulo: 'Cozinha', subtitulo: 'Veja os pedidos e atualize o preparo.',
    icone: 'bi-fire', cor: '#5b61f6', fundo: '#f0f3ff', demo: 'cozinheiro@email.com',
  },
];

/** RF-005 / RF-038: login com seleção de perfil. Redireciona pro checkout se veio do carrinho. */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="login-bg py-4 py-md-5" [style.background]="atual().fundo" [style.--cor]="atual().cor">
      <div class="container">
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
            <div class="icone-perfil mb-3"><i class="bi {{ atual().icone }}"></i></div>
            <h1 class="h3 fw-bold mb-1">{{ atual().titulo }}</h1>
            <p class="text-body-secondary mb-4">{{ atual().subtitulo }}</p>

            @if (expirou()) {
              <div class="alert alert-warning py-2 small"><i class="bi bi-clock-history me-1"></i>Sua sessão expirou. Entre novamente.</div>
            }

            <form [formGroup]="form" (ngSubmit)="entrar()" novalidate>
              <div class="mb-3">
                <label class="form-label fw-semibold small" for="email">E-mail</label>
                <div class="input-group">
                  <span class="input-group-text bg-white"><i class="bi bi-envelope"></i></span>
                  <input id="email" type="email" class="form-control" formControlName="email" autocomplete="username"
                         [placeholder]="atual().demo"
                         [class.is-invalid]="form.controls.email.touched && form.controls.email.invalid" />
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label fw-semibold small" for="senha">Senha</label>
                <div class="input-group">
                  <span class="input-group-text bg-white"><i class="bi bi-lock"></i></span>
                  <input id="senha" [type]="verSenha() ? 'text' : 'password'" class="form-control" formControlName="senha"
                         autocomplete="current-password" placeholder="••••••••"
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
              <button class="btn btn-entrar w-100 py-2" [disabled]="enviando()">
                @if (enviando()) { <span class="spinner-border spinner-border-sm me-2"></span> }
                Entrar como {{ atual().label.toLowerCase() }}
              </button>
            </form>

            <button type="button" class="btn btn-link btn-sm w-100 mt-2 demo" (click)="usarDemo()">
              <i class="bi bi-person-badge me-1"></i>Usar conta de demonstração ({{ atual().demo }})
            </button>

            @if (atual().perfil === 'CLIENTE') {
              <p class="text-center small mt-3 mb-0">
                Ainda não tem conta?
                <a [routerLink]="['/cadastro']" [queryParams]="returnUrl() ? { returnUrl: returnUrl() } : {}" class="fw-semibold link-perfil">Cadastre-se</a>
              </p>
            }

            <hr class="my-4" />
            <p class="text-center small text-body-secondary mb-2">Acessar como:</p>
            <div class="perfis" role="tablist" aria-label="Perfil de acesso">
              @for (p of perfis; track p.perfil) {
                <button type="button" role="tab" [class.active]="p.perfil === selecionado()" [attr.aria-selected]="p.perfil === selecionado()"
                        (click)="trocar(p.perfil)">
                  {{ p.label }}
                </button>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .login-bg { min-height: calc(100vh - 140px); transition: background .3s ease; }
    .auth-card { max-width: 980px; border-radius: 24px; background: #fff; }
    .auth-side { position: relative; background: linear-gradient(135deg, var(--cor), #1c1c1e); color: #fff; min-height: 560px; align-items: flex-end; transition: background .3s ease; }
    .auth-video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .45; }
    .auth-side-content { position: relative; padding: 2.5rem; }
    .icone-perfil { width: 56px; height: 56px; border-radius: 14px; display: grid; place-items: center; font-size: 1.6rem; color: var(--cor); background: color-mix(in srgb, var(--cor) 12%, white); }
    .btn-entrar { background: var(--cor); border-color: var(--cor); color: #fff; font-weight: 600; }
    .btn-entrar:hover, .btn-entrar:focus { background: color-mix(in srgb, var(--cor) 85%, black); color: #fff; }
    .demo, .link-perfil { color: var(--cor); }
    .perfis { display: flex; flex-wrap: wrap; justify-content: center; gap: .5rem; }
    .perfis button { border: 0; background: #f2f2f7; color: var(--ff-ink); border-radius: 10px; padding: .5rem 1rem; font-size: .85rem; font-weight: 600; }
    .perfis button.active { background: #1c1c1e; color: #fff; }
  `,
})
export class LoginPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly returnUrl = input<string>();
  readonly expirou = input<string>();
  readonly perfilParam = input<string>(undefined, { alias: 'perfil' });

  protected readonly perfis = PERFIS;
  protected readonly selecionado = signal<Perfil>('CLIENTE');
  protected readonly atual = computed(() => PERFIS.find((p) => p.perfil === this.selecionado()) ?? PERFIS[0]);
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
    const p = this.perfilParam()?.toUpperCase();
    if (p && PERFIS.some((x) => x.perfil === p)) this.selecionado.set(p as Perfil);
    else if (this.returnUrl()?.startsWith('/admin')) this.selecionado.set('ADMIN');
  }

  trocar(p: Perfil): void {
    this.selecionado.set(p);
    this.erro.set(null);
  }

  usarDemo(): void {
    this.form.setValue({ email: this.atual().demo, senha: 'senha123' });
    this.erro.set(null);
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
        const esperado = this.selecionado();
        if (r.usuario.perfil !== esperado) {
          // a conta existe, mas não é do perfil escolhido: não deixa entrar pela aba errada
          const certo = PERFIS.find((p) => p.perfil === r.usuario.perfil)?.label ?? r.usuario.perfil;
          this.auth.logout(false);
          this.enviando.set(false);
          this.erro.set(`Esta conta é de ${certo.toLowerCase()}. Selecione "${certo}" abaixo para entrar.`);
          return;
        }
        this.toast.sucesso(`Olá, ${r.usuario.nome.split(' ')[0]}!`);
        this.router.navigateByUrl(this.destino());
      },
      error: (e) => {
        this.enviando.set(false);
        this.erro.set(e?.error?.mensagem ?? 'Não foi possível entrar. Verifique sua conexão e tente novamente.');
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
