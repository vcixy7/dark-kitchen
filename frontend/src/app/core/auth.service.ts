import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Perfil, TokenResponse, Usuario } from './models';
import { storage } from './storage';

interface Sessao {
  token: string;
  expiraEm: string;
  usuario: Usuario;
}

const KEY = 'flashfood.sessao';
export const PERFIS_INTERNOS: Perfil[] = ['ADMIN', 'GERENTE', 'COZINHEIRO'];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly api = environment.apiUrl;

  private readonly sessao = signal<Sessao | null>(this.carregar());
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly usuario = computed(() => this.sessao()?.usuario ?? null);
  readonly logado = computed(() => this.sessao() !== null);
  readonly perfil = computed(() => this.usuario()?.perfil ?? null);
  readonly interno = computed(() => {
    const p = this.perfil();
    return p !== null && PERFIS_INTERNOS.includes(p);
  });

  constructor() {
    this.agendarExpiracao();
  }

  get token(): string | null {
    const s = this.sessao();
    if (!s) return null;
    if (new Date(s.expiraEm).getTime() <= Date.now()) {
      this.encerrar();
      return null;
    }
    return s.token;
  }

  login(email: string, senha: string): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${this.api}/auth/login`, { email, senha })
      .pipe(tap((r) => this.iniciar(r)));
  }

  register(dados: {
    nome: string;
    email: string;
    senha: string;
    telefone: string;
    endereco: string;
  }): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${this.api}/auth/register`, dados)
      .pipe(tap((r) => this.iniciar(r)));
  }

  me(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.api}/auth/me`).pipe(tap((u) => this.atualizarUsuario(u)));
  }

  atualizarPerfil(dados: { nome: string; telefone: string | null; endereco: string | null }) {
    return this.http.put<Usuario>(`${this.api}/auth/me`, dados).pipe(tap((u) => this.atualizarUsuario(u)));
  }

  alterarSenha(senhaAtual: string, novaSenha: string) {
    return this.http.put<void>(`${this.api}/auth/me/senha`, { senhaAtual, novaSenha });
  }

  hasRole(...perfis: Perfil[]): boolean {
    const p = this.perfil();
    return p !== null && perfis.includes(p);
  }

  /** Rota inicial de cada perfil após o login. */
  homeRoute(): string {
    switch (this.perfil()) {
      case 'ADMIN':
      case 'GERENTE':
        return '/admin/dashboard';
      case 'COZINHEIRO':
        return '/admin/cozinha';
      default:
        return '/';
    }
  }

  logout(redirect = true): void {
    this.encerrar();
    if (redirect) {
      this.router.navigateByUrl('/login');
    }
  }

  /** Chamado pelo interceptor em respostas 401. */
  sessaoExpirada(): void {
    if (!this.sessao()) return;
    this.encerrar();
    this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url, expirou: 1 } });
  }

  private iniciar(r: TokenResponse): void {
    const s: Sessao = { token: r.token, expiraEm: r.expiraEm, usuario: r.usuario };
    this.sessao.set(s);
    storage.set(KEY, s);
    this.agendarExpiracao();
  }

  private atualizarUsuario(u: Usuario): void {
    const s = this.sessao();
    if (!s) return;
    const novo = { ...s, usuario: u };
    this.sessao.set(novo);
    storage.set(KEY, novo);
  }

  private encerrar(): void {
    this.sessao.set(null);
    storage.remove(KEY);
    if (this.timer) clearTimeout(this.timer);
  }

  private carregar(): Sessao | null {
    const s = storage.get<Sessao>(KEY);
    if (!s?.token || !s.expiraEm || !s.usuario || new Date(s.expiraEm).getTime() <= Date.now()) {
      storage.remove(KEY);
      return null;
    }
    return s;
  }

  private agendarExpiracao(): void {
    if (this.timer) clearTimeout(this.timer);
    const s = this.sessao();
    if (!s) return;
    const ms = new Date(s.expiraEm).getTime() - Date.now();
    // setTimeout aceita no máximo ~24,8 dias; o JWT dura 8h.
    this.timer = setTimeout(() => this.sessaoExpirada(), Math.max(0, Math.min(ms, 2 ** 31 - 1)));
  }
}
