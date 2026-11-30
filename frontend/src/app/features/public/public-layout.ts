import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CarrinhoService } from '../../core/carrinho.service';

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="ff-header sticky-top">
      <nav class="container d-flex align-items-center gap-2 py-2">
        <a routerLink="/" class="ff-logo me-auto" aria-label="FlashFood - início">
          <span class="ff-logo-icon"><i class="bi bi-lightning-charge-fill"></i></span>
          <span>Flash<strong>Food</strong></span>
        </a>

        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }"
           class="btn btn-link nav-btn d-none d-sm-inline-flex">Cardápio</a>
        @if (auth.perfil() === 'CLIENTE') {
          <a routerLink="/meus-pedidos" routerLinkActive="active" class="btn btn-link nav-btn d-none d-sm-inline-flex">
            Meus pedidos
          </a>
        }
        @if (auth.interno()) {
          <a [routerLink]="auth.homeRoute()" class="btn btn-sm btn-dark">
            <i class="bi bi-speedometer2 me-1"></i><span class="d-none d-md-inline">Painel</span>
          </a>
        }

        <a routerLink="/carrinho" class="btn btn-outline-primary position-relative cart-btn" aria-label="Carrinho">
          <i class="bi bi-bag"></i>
          @if (carrinho.quantidadeTotal() > 0) {
            <span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-primary">
              {{ carrinho.quantidadeTotal() }}
            </span>
          }
        </a>

        @if (auth.usuario(); as u) {
          <div class="position-relative">
            <button class="btn btn-light user-btn" (click)="menu.set(!menu())" [attr.aria-expanded]="menu()">
              <span class="avatar">{{ u.nome.charAt(0).toUpperCase() }}</span>
              <span class="d-none d-md-inline ms-1">{{ primeiroNome(u.nome) }}</span>
              <i class="bi bi-chevron-down small ms-1"></i>
            </button>
            @if (menu()) {
              <div class="dropdown-menu dropdown-menu-end show shadow border-0 mt-1" style="right:0;left:auto">
                <span class="dropdown-item-text small text-body-secondary">{{ u.email }}</span>
                <a class="dropdown-item d-sm-none" routerLink="/" (click)="menu.set(false)">Cardápio</a>
                @if (u.perfil === 'CLIENTE') {
                  <a class="dropdown-item d-sm-none" routerLink="/meus-pedidos" (click)="menu.set(false)">Meus pedidos</a>
                }
                <a class="dropdown-item" routerLink="/minha-conta" (click)="menu.set(false)">
                  <i class="bi bi-person me-2"></i>Minha conta
                </a>
                <hr class="dropdown-divider" />
                <button class="dropdown-item text-danger" (click)="sair()"><i class="bi bi-box-arrow-right me-2"></i>Sair</button>
              </div>
            }
          </div>
        } @else {
          <a routerLink="/login" class="btn btn-primary">Entrar</a>
        }
      </nav>
    </header>

    <main class="pb-5" (click)="menu.set(false)">
      <router-outlet />
    </main>

    <footer class="border-top py-4 bg-white">
      <div class="container d-flex flex-wrap gap-2 justify-content-between small text-body-secondary">
        <span><i class="bi bi-lightning-charge-fill text-primary"></i> FlashFood Dark Kitchen · delivery apenas</span>
        <span>Pagamento simulado · Comanda Digital</span>
      </div>
    </footer>
  `,
  styles: `
    .ff-header { background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(10px); border-bottom: 1px solid var(--ff-border); }
    .ff-logo { display: inline-flex; align-items: center; gap: .5rem; text-decoration: none; color: var(--ff-ink); font-size: 1.25rem; }
    .ff-logo-icon { width: 36px; height: 36px; border-radius: 10px; background: var(--ff-red); color: #fff; display: grid; place-items: center; }
    .nav-btn { color: var(--ff-ink); text-decoration: none; font-weight: 500; }
    .nav-btn.active { color: var(--ff-red); }
    .cart-btn { border-radius: 12px; }
    .user-btn { border-radius: 12px; display: inline-flex; align-items: center; }
    .avatar { width: 26px; height: 26px; border-radius: 50%; background: var(--ff-red); color: #fff; display: grid; place-items: center; font-size: .8rem; font-weight: 700; }
    main { min-height: calc(100vh - 140px); }
  `,
})
export class PublicLayout {
  protected readonly auth = inject(AuthService);
  protected readonly carrinho = inject(CarrinhoService);
  private readonly router = inject(Router);
  protected readonly menu = signal(false);

  primeiroNome(nome: string): string {
    return nome.split(' ')[0];
  }

  sair(): void {
    this.menu.set(false);
    this.auth.logout(false);
    this.router.navigateByUrl('/');
  }
}
