import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CarrinhoService, MAX_QTD } from '../../core/carrinho.service';
import { CardapioItem, Categoria } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { ImgFallback } from '../../shared/img-fallback';
import { Modal } from '../../shared/modal';
import { foto } from '../../shared/utils';

/** RF-001 (cardápio público com filtro) e RF-002 (detalhe do prato). */
@Component({
  selector: 'app-cardapio',
  imports: [CurrencyPipe, FormsModule, RouterLink, Modal, ImgFallback],
  template: `
    <section class="hero">
      <div class="container py-4 py-md-5">
        <span class="badge rounded-pill hero-pill mb-2 mb-md-3"><i class="bi bi-lightning-charge-fill"></i> Dark Kitchen · só delivery</span>
        <h1 class="hero-titulo fw-bold mb-2">Comida quentinha, do fogão direto pra sua porta.</h1>
        <p class="lead mb-0 opacity-75 d-none d-sm-block">Escolha, peça e acompanhe cada etapa do preparo em tempo real.</p>
      </div>
    </section>

    <div class="container mt-n4">
      <div class="card p-3 mb-4 filtros">
        <div class="row g-2 align-items-center">
          <div class="col-12 col-md-4">
            <div class="input-group">
              <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
              <input class="form-control" placeholder="Buscar prato..." [ngModel]="busca()" (ngModelChange)="buscar($event)"
                     maxlength="60" aria-label="Buscar prato" />
            </div>
          </div>
          <div class="col-12 col-md-8">
            <div class="chips" role="tablist" aria-label="Categorias">
              <button class="chip" [class.active]="categoriaId() === null" (click)="filtrar(null)">Todos</button>
              @for (c of categorias(); track c.id) {
                <button class="chip" [class.active]="categoriaId() === c.id" (click)="filtrar(c.id)">{{ c.nome }}</button>
              }
            </div>
          </div>
        </div>
      </div>

      @if (acordando()) {
        <div class="alert alert-warning d-flex align-items-start gap-2" role="status">
          <span class="spinner-border spinner-border-sm mt-1 flex-shrink-0"></span>
          <span><strong>Ligando o servidor…</strong> Quando o site fica um tempo sem visitas, o servidor gratuito desliga e leva até 2 minutos
            para voltar. Não feche a página: o cardápio aparece sozinho.</span>
        </div>
      }
      @if (carregando()) {
        <div class="row g-3">
          @for (i of [1, 2, 3, 4, 5, 6]; track i) {
            <div class="col-12 col-sm-6 col-lg-4"><div class="card skeleton" aria-hidden="true"></div></div>
          }
        </div>
      } @else if (erro()) {
        <div class="empty-state">
          <i class="bi bi-wifi-off"></i>
          Não conseguimos carregar o cardápio.
          <div><button class="btn btn-primary mt-3" (click)="carregar()">Tentar novamente</button></div>
        </div>
      } @else if (pratos().length === 0) {
        <div class="empty-state"><i class="bi bi-egg-fried"></i>Nenhum prato encontrado.</div>
      } @else {
        @for (grupo of grupos(); track grupo.nome) {
          <h2 class="h5 fw-bold mt-4 mb-3">{{ grupo.nome }}</h2>
          <div class="row g-3">
            @for (p of grupo.itens; track p.id) {
              <div class="col-12 col-sm-6 col-lg-4">
                <button class="card prato-card h-100 text-start w-100 p-0" (click)="abrir(p)">
                  <img [src]="foto(p.fotoUrl, 480)" appFallback [alt]="p.nome" class="prato-img" width="480" height="320"
                       loading="lazy" decoding="async" />
                  <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start gap-2">
                      <h3 class="h6 fw-bold mb-1">{{ p.nome }}</h3>
                      <span class="preco">{{ p.precoVenda | currency }}</span>
                    </div>
                    <p class="small text-body-secondary mb-2 desc">{{ p.descricao }}</p>
                    <span class="small text-body-secondary"><i class="bi bi-clock"></i> {{ p.tempoPreparoMin }} min</span>
                  </div>
                </button>
              </div>
            }
          </div>
        }
      }
    </div>

    @if (carrinho.quantidadeTotal() > 0) {
      <a routerLink="/carrinho" class="btn btn-primary btn-lg carrinho-flutuante shadow">
        <i class="bi bi-bag-check me-2"></i>Ver carrinho · {{ carrinho.total() | currency }}
        <span class="badge bg-white text-primary ms-2">{{ carrinho.quantidadeTotal() }}</span>
      </a>
    }

    @if (selecionado(); as p) {
      <app-modal [titulo]="p.nome" tamanho="lg" (fechar)="selecionado.set(null)">
        <div class="row g-3">
          <div class="col-md-6">
            <img [src]="foto(p.fotoUrl, 900)" appFallback [alt]="p.nome" class="img-fluid rounded-3 w-100 detalhe-img" width="900" height="600" />
          </div>
          <div class="col-md-6 d-flex flex-column">
            <span class="badge text-bg-light align-self-start mb-2">{{ p.categoriaNome }}</span>
            <p class="mb-2">{{ p.descricao }}</p>
            <p class="small text-body-secondary"><i class="bi bi-clock"></i> Tempo de preparo: {{ p.tempoPreparoMin }} min</p>
            <div class="fs-4 fw-bold text-primary mb-3">{{ p.precoVenda | currency }}</div>

            <label class="form-label small fw-semibold" for="obs">Observações</label>
            <textarea id="obs" class="form-control mb-3" rows="2" maxlength="255" placeholder="Ex.: sem cebola, ponto da carne..."
                      [(ngModel)]="observacoes"></textarea>

            <div class="d-flex align-items-center gap-3 mt-auto">
              <div class="input-group w-qtd">
                <button class="btn btn-outline-secondary" (click)="qtd.set(qtd() - 1)" [disabled]="qtd() <= 1" aria-label="Diminuir">−</button>
                <span class="form-control text-center">{{ qtd() }}</span>
                <button class="btn btn-outline-secondary" (click)="qtd.set(qtd() + 1)" [disabled]="qtd() >= max" aria-label="Aumentar">+</button>
              </div>
              <button class="btn btn-primary flex-grow-1" (click)="adicionar(p)">
                Adicionar · {{ p.precoVenda * qtd() | currency }}
              </button>
            </div>
          </div>
        </div>
      </app-modal>
    }
  `,
  styles: `
    .hero { background: radial-gradient(1200px 400px at 10% -20%, #ff8a3d55, transparent), linear-gradient(135deg, #e63946, #b5172a); color: #fff; padding-bottom: 2.5rem; }
    .hero-pill { background: rgba(255,255,255,.18); font-weight: 500; }
    .mt-n4 { margin-top: -2rem; }
    .filtros { position: relative; z-index: 2; }
    .chips { display: flex; gap: .5rem; overflow-x: auto; padding-bottom: 2px; scrollbar-width: thin; }
    .chip { border: 1px solid var(--ff-border); background: #fff; border-radius: 999px; padding: .4rem .9rem; font-size: .875rem; white-space: nowrap; font-weight: 500; }
    .chip.active { background: var(--ff-ink); color: #fff; border-color: var(--ff-ink); }
    .prato-card { overflow: hidden; transition: transform .15s ease, box-shadow .15s ease; border: 1px solid var(--ff-border); }
    .prato-card:hover { transform: translateY(-2px); box-shadow: 0 12px 28px rgba(0,0,0,.08); }
    .hero-titulo { font-size: clamp(1.35rem, 5vw, 2.5rem); line-height: 1.15; }
    .prato-card { display: flex; flex-direction: column; }
    .prato-img { width: 100%; height: 180px; object-fit: cover; background: var(--ff-red-soft); display: block; }
    /* Celular: lista compacta (foto à esquerda), mostra vários pratos por tela, como nos apps de delivery */
    @media (max-width: 575.98px) {
      .hero { padding-bottom: 2rem; }
      .hero .container { padding-top: 1rem !important; padding-bottom: 1rem !important; }
      .prato-card { flex-direction: row; align-items: stretch; min-height: 112px; }
      .prato-img { width: 112px; min-width: 112px; height: auto; min-height: 112px; }
      .prato-card .card-body { padding: .6rem .75rem; min-width: 0; }
      .prato-card h3 { font-size: .95rem; }
      .desc { min-height: 0; font-size: .8rem; }
      .skeleton { height: 112px; }
    }
    .detalhe-img { max-height: 320px; object-fit: cover; }
    .preco { font-weight: 700; color: var(--ff-red); white-space: nowrap; }
    .desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 2.6em; }
    .skeleton { height: 290px; background: linear-gradient(90deg, #eee, #f6f6f6, #eee); background-size: 200% 100%; animation: sk 1.2s infinite; }
    @keyframes sk { to { background-position: -200% 0; } }
    .carrinho-flutuante { position: fixed; bottom: 1rem; left: 50%; transform: translateX(-50%); z-index: 1000; border-radius: 999px; white-space: nowrap; }
  `,
})
export class CardapioPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  protected readonly carrinho = inject(CarrinhoService);

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly pratos = signal<CardapioItem[]>([]);
  protected readonly categoriaId = signal<number | null>(null);
  protected readonly busca = signal('');
  protected readonly carregando = signal(true);
  protected readonly acordando = signal(false);
  private tentativas = 0;
  protected readonly erro = signal(false);
  protected readonly selecionado = signal<CardapioItem | null>(null);
  protected readonly qtd = signal(1);
  protected observacoes = '';
  protected readonly max = MAX_QTD;
  protected readonly foto = foto;
  private avisoLento: ReturnType<typeof setTimeout> | null = null;
  private static readonly MAX_TENTATIVAS = 20; // ~3 min: cobre o "acordar" do servidor gratuito
  private debounce: ReturnType<typeof setTimeout> | null = null;

  protected readonly grupos = computed(() => {
    const mapa = new Map<string, CardapioItem[]>();
    for (const p of this.pratos()) {
      if (!mapa.has(p.categoriaNome)) mapa.set(p.categoriaNome, []);
      mapa.get(p.categoriaNome)!.push(p);
    }
    return [...mapa.entries()].map(([nome, itens]) => ({ nome, itens }));
  });

  ngOnInit(): void {
    this.carregar();
  }

  private carregarCategorias(): void {
    this.api.categoriasPublicas().subscribe({ next: (p) => this.categorias.set(p.content) });
  }

  carregar(): void {
    // se a API estava "acordando" (plano gratuito), as categorias podem ter falhado: tenta de novo
    if (this.categorias().length === 0) this.carregarCategorias();
    this.carregando.set(true);
    this.erro.set(false);
    // se a resposta demorar mais de 3 s, explica que o servidor está ligando (em vez de só "carregando")
    if (this.avisoLento) clearTimeout(this.avisoLento);
    this.avisoLento = setTimeout(() => this.acordando.set(true), 3000);
    this.api.cardapio({ categoriaId: this.categoriaId(), busca: this.busca() }).subscribe({
      next: (p) => {
        if (this.avisoLento) clearTimeout(this.avisoLento);
        this.pratos.set(p.content);
        this.carregando.set(false);
        this.acordando.set(false);
        this.tentativas = 0;
      },
      error: () => {
        if (this.avisoLento) clearTimeout(this.avisoLento);
        // plano gratuito do Render hiberna: tenta de novo por ~3 min antes de mostrar erro
        if (this.tentativas < CardapioPage.MAX_TENTATIVAS) {
          this.tentativas++;
          this.acordando.set(true);
          setTimeout(() => this.carregar(), 8000);
          return;
        }
        this.tentativas = 0;
        this.acordando.set(false);
        this.erro.set(true);
        this.carregando.set(false);
      },
    });
  }

  filtrar(id: number | null): void {
    this.categoriaId.set(id);
    this.carregar();
  }

  buscar(texto: string): void {
    this.busca.set(texto);
    if (this.debounce) clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.carregar(), 350);
  }

  abrir(p: CardapioItem): void {
    this.qtd.set(1);
    this.observacoes = '';
    this.selecionado.set(p);
    // RF-002: busca o detalhe atualizado (preço/descrição) no back-end
    this.api.cardapioDetalhe(p.id).subscribe({
      next: (d) => this.selecionado() && this.selecionado.set(d),
    });
  }

  adicionar(p: CardapioItem): void {
    this.carrinho.adicionar(p, this.qtd(), this.observacoes);
    this.toast.sucesso(`${this.qtd()}x ${p.nome} adicionado ao carrinho`);
    this.selecionado.set(null);
  }
}
