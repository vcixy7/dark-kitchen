import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Perfil } from '../../core/models';

interface MenuItem {
  rota: string;
  label: string;
  icone: string;
  perfis: Perfil[];
  badgeAlertas?: boolean;
}

const GESTAO: Perfil[] = ['ADMIN', 'GERENTE'];
const TODOS: Perfil[] = ['ADMIN', 'GERENTE', 'COZINHEIRO'];

const MENU: { secao: string; itens: MenuItem[] }[] = [
  {
    secao: 'Operação',
    itens: [
      { rota: '/admin/dashboard', label: 'Dashboard', icone: 'bi-graph-up-arrow', perfis: GESTAO },
      { rota: '/admin/cozinha', label: 'Cozinha', icone: 'bi-fire', perfis: TODOS },
      { rota: '/admin/pedidos', label: 'Pedidos', icone: 'bi-receipt', perfis: TODOS },
    ],
  },
  {
    secao: 'Cardápio (dono)',
    itens: [
      { rota: '/admin/pratos', label: 'Pratos & fichas', icone: 'bi-journal-richtext', perfis: ['ADMIN'] },
      { rota: '/admin/categorias', label: 'Categorias', icone: 'bi-tags', perfis: ['ADMIN'] },
    ],
  },
  {
    secao: 'Estoque & compras',
    itens: [
      { rota: '/admin/estoque', label: 'Estoque', icone: 'bi-box-seam', perfis: GESTAO, badgeAlertas: true },
      { rota: '/admin/ingredientes', label: 'Ingredientes', icone: 'bi-basket', perfis: ['ADMIN'] },
      { rota: '/admin/fornecedores', label: 'Fornecedores', icone: 'bi-truck', perfis: GESTAO },
      { rota: '/admin/cotacao', label: 'Cotação', icone: 'bi-bar-chart-steps', perfis: GESTAO },
      { rota: '/admin/compras', label: 'Compras', icone: 'bi-cart-check', perfis: GESTAO },
    ],
  },
  {
    secao: 'Administração',
    itens: [{ rota: '/admin/usuarios', label: 'Usuários', icone: 'bi-people', perfis: ['ADMIN'] }],
  },
];

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="admin-shell" [class.aberto]="menuAberto()">
      <aside class="sidebar" aria-label="Menu do painel">
        <a routerLink="/" class="brand"><span class="brand-icon"><i class="bi bi-lightning-charge-fill"></i></span><span>Flash<strong>Food</strong></span></a>
        <div class="perfil-chip">{{ auth.perfil() }}</div>
        <nav>
          @for (s of menu(); track s.secao) {
            <div class="secao">{{ s.secao }}</div>
            @for (i of s.itens; track i.rota) {
              <a [routerLink]="i.rota" routerLinkActive="active" class="item">
                <i class="bi {{ i.icone }}"></i><span>{{ i.label }}</span>
                @if (i.badgeAlertas && alertas() > 0) {
                  <span class="badge rounded-pill bg-danger ms-auto" title="Ingredientes abaixo do mínimo">{{ alertas() }}</span>
                }
              </a>
            }
          }
        </nav>
        <div class="mt-auto pt-3">
          <a routerLink="/" class="item"><i class="bi bi-shop"></i><span>Ver cardápio público</span></a>
        </div>
      </aside>
      <div class="backdrop" (click)="menuAberto.set(false)"></div>

      <div class="conteudo">
        <header class="topbar">
          <button class="btn btn-light d-lg-none" (click)="menuAberto.set(!menuAberto())" aria-label="Abrir menu">
            <i class="bi bi-list fs-5"></i>
          </button>
          <div class="ms-auto d-flex align-items-center gap-2">
            @if (alertas() > 0 && gestao()) {
              <a routerLink="/admin/estoque" class="btn btn-sm btn-outline-danger">
                <i class="bi bi-exclamation-triangle"></i> {{ alertas() }} alerta(s) de estoque
              </a>
            }
            <span class="small text-body-secondary d-none d-sm-inline">{{ auth.usuario()?.nome }}</span>
            <button class="btn btn-sm btn-outline-secondary" (click)="auth.logout()"><i class="bi bi-box-arrow-right"></i> Sair</button>
          </div>
        </header>
        <main class="p-3 p-md-4">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: `
    .admin-shell { display: flex; min-height: 100vh; }
    .sidebar { width: 250px; flex-shrink: 0; background: var(--ff-sidebar); color: #c7c7cc; display: flex; flex-direction: column; padding: 1.25rem .75rem; position: sticky; top: 0; height: 100vh; overflow-y: auto; z-index: 1040; }
    .brand { color: #fff; text-decoration: none; font-size: 1.2rem; display: flex; align-items: center; gap: .5rem; padding: 0 .5rem; }
    .brand-icon { width: 32px; height: 32px; border-radius: 9px; background: var(--ff-red); display: grid; place-items: center; }
    .perfil-chip { margin: .75rem .5rem 0; font-size: .7rem; letter-spacing: .08em; background: rgba(255,255,255,.08); color: #fff; border-radius: 999px; padding: .15rem .6rem; align-self: flex-start; }
    .secao { text-transform: uppercase; font-size: .68rem; letter-spacing: .08em; color: #7d7d84; margin: 1.25rem .5rem .4rem; }
    .item { display: flex; align-items: center; gap: .65rem; color: #c7c7cc; text-decoration: none; padding: .55rem .65rem; border-radius: 10px; font-size: .92rem; }
    .item:hover { background: rgba(255,255,255,.06); color: #fff; }
    .item.active { background: var(--ff-red); color: #fff; }
    .conteudo { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .topbar { display: flex; align-items: center; gap: .5rem; padding: .6rem 1rem; background: #fff; border-bottom: 1px solid var(--ff-border); position: sticky; top: 0; z-index: 1030; }
    .backdrop { display: none; }
    @media (max-width: 991.98px) {
      .sidebar { position: fixed; left: 0; top: 0; transform: translateX(-100%); transition: transform .2s ease; }
      .aberto .sidebar { transform: none; }
      .aberto .backdrop { display: block; position: fixed; inset: 0; background: rgba(0,0,0,.4); z-index: 1035; }
    }
  `,
})
export class AdminLayout implements OnInit, OnDestroy {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly menuAberto = signal(false);
  protected readonly alertas = signal(0);
  private timer: ReturnType<typeof setInterval> | null = null;

  protected readonly gestao = computed(() => this.auth.hasRole('ADMIN', 'GERENTE'));
  protected readonly menu = computed(() => {
    const p = this.auth.perfil();
    return MENU.map((s) => ({ ...s, itens: s.itens.filter((i) => p && i.perfis.includes(p)) })).filter(
      (s) => s.itens.length > 0,
    );
  });

  ngOnInit(): void {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.menuAberto.set(false);
      this.carregarAlertas();
    });
    this.carregarAlertas();
    this.timer = setInterval(() => this.carregarAlertas(), 60000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  /** RF-032: badge vermelho no menu com o número de ingredientes abaixo do mínimo. */
  private carregarAlertas(): void {
    if (!this.auth.token) return;
    this.api.totalAlertas().subscribe({ next: (r) => this.alertas.set(r.total), error: () => {} });
  }
}
