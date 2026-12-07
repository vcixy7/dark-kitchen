import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ACAO_STATUS, STATUS_PEDIDO } from '../../core/labels';
import { PedidoResumo, StatusPedido } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { PedidoDetalhe } from './pedido-detalhe';

const COLUNAS: StatusPedido[] = ['RECEBIDO', 'CONFIRMADO', 'EM_PREPARO', 'PRONTO', 'SAIU_ENTREGA'];

/** Tela da cozinha (fluxo 8.2): quadro por status, atualização automática a cada 10s. */
@Component({
  selector: 'app-cozinha',
  imports: [CurrencyPipe, DatePipe, PedidoDetalhe],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
      <div>
        <h1 class="page-title">Cozinha</h1>
        <div class="page-subtitle">Pedidos novos aparecem sozinhos. O status só muda quando você clica no botão de cada pedido.
          @if (atualizadoEm()) { <span class="text-nowrap">· conferido às {{ atualizadoEm() | date: 'HH:mm:ss' }}</span> }
        </div>
      </div>
      <button class="btn btn-sm btn-outline-secondary" (click)="carregar()"><i class="bi bi-arrow-clockwise"></i> Atualizar</button>
    </div>

    <div class="kanban">
      @for (col of colunas(); track col) {
        <section class="coluna">
          <header class="col-head">
            <span><i class="bi {{ info[col].icone }} me-1"></i>{{ info[col].label }}</span>
            <span class="badge rounded-pill text-bg-{{ info[col].cor }}">{{ porStatus()[col].length }}</span>
          </header>
          <div class="vstack gap-2">
            @for (p of porStatus()[col]; track p.id) {
              <article class="card ticket" [class.atrasado]="minutos(p.createdAt) > 40">
                <div class="card-body p-3">
                  <div class="d-flex justify-content-between">
                    <button class="btn btn-link p-0 fw-bold text-reset text-decoration-none" (click)="detalhe.set(p.id)">#{{ p.id }}</button>
                    <span class="small" [class.text-danger]="minutos(p.createdAt) > 40">
                      <i class="bi bi-stopwatch"></i> {{ minutos(p.createdAt) }} min
                    </span>
                  </div>
                  <div class="small text-body-secondary mb-2">{{ p.clienteNome }} · {{ p.valorTotal | currency }}</div>
                  <div class="small itens">{{ p.itensResumo }}</div>
                  <div class="d-flex gap-1 mt-2">
                    <button class="btn btn-sm btn-light flex-grow-0" (click)="detalhe.set(p.id)" title="Detalhes"><i class="bi bi-eye"></i></button>
                    @if (proximo(p.status); as prox) {
                      <button class="btn btn-sm btn-primary flex-grow-1" [disabled]="ocupado() === p.id" (click)="avancar(p, prox)">
                        {{ acao[prox] }}
                      </button>
                    }
                  </div>
                </div>
              </article>
            } @empty {
              <div class="vazio">Nenhum pedido</div>
            }
          </div>
        </section>
      }
    </div>

    @if (detalhe(); as id) {
      <app-pedido-detalhe [id]="id" (fechar)="detalhe.set(null)" (alterado)="carregar()" />
    }
  `,
  styles: `
    .kanban { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(210px, 1fr); gap: 1rem; overflow-x: auto; padding-bottom: .5rem; }
    .coluna { background: #efeff3; border-radius: 16px; padding: .75rem; min-height: 60vh; }
    .col-head { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: .9rem; margin-bottom: .75rem; }
    .ticket { border-left: 4px solid var(--ff-red); }
    .ticket.atrasado { border-left-color: #dc3545; background: #fff7f7; }
    .itens { white-space: normal; }
    .vazio { text-align: center; color: var(--ff-muted); font-size: .85rem; padding: 1.5rem 0; }
  `,
})
export class CozinhaPage implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly pedidos = signal<PedidoResumo[]>([]);
  protected readonly detalhe = signal<number | null>(null);
  protected readonly ocupado = signal<number | null>(null);
  protected readonly atualizadoEm = signal<Date | null>(null);
  protected readonly info = STATUS_PEDIDO;
  protected readonly acao = ACAO_STATUS;
  private timer: ReturnType<typeof setInterval> | null = null;
  private idsConhecidos = new Set<number>();
  private agora = signal(Date.now());

  /** Cozinheiro: Recebido → Confirmado → Em preparo → Pronto (saída para entrega é do gerente). */
  protected readonly colunas = computed(() =>
    this.auth.perfil() === 'COZINHEIRO' ? COLUNAS.filter((c) => c !== 'SAIU_ENTREGA') : COLUNAS,
  );

  protected readonly porStatus = computed(() => {
    const r = Object.fromEntries(COLUNAS.map((c) => [c, [] as PedidoResumo[]])) as Record<string, PedidoResumo[]>;
    for (const p of this.pedidos()) r[p.status]?.push(p);
    return r;
  });

  ngOnInit(): void {
    this.carregar(true);
    this.timer = setInterval(() => {
      this.agora.set(Date.now());
      if (!document.hidden) this.carregar(false, true);
    }, 10000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  carregar(primeira = false, silencioso = false): void {
    this.api
      .pedidosAdmin({ status: COLUNAS, size: 200, sort: 'createdAt,asc' }, silencioso)
      .subscribe({
        next: (p) => {
          const novos = p.content.filter((x) => x.status === 'RECEBIDO' && !this.idsConhecidos.has(x.id));
          if (!primeira && novos.length) this.toast.info(`🔔 ${novos.length} novo(s) pedido(s) recebido(s)!`);
          this.idsConhecidos = new Set(p.content.map((x) => x.id));
          this.pedidos.set(p.content);
          this.atualizadoEm.set(new Date());
        },
      });
  }

  proximo(s: StatusPedido): StatusPedido | null {
    const ordem: StatusPedido[] = [...COLUNAS, 'FINALIZADO'];
    const prox = ordem[ordem.indexOf(s) + 1] ?? null;
    if (this.auth.perfil() === 'COZINHEIRO' && !['CONFIRMADO', 'EM_PREPARO', 'PRONTO'].includes(prox ?? '')) return null;
    return prox;
  }

  avancar(p: PedidoResumo, s: StatusPedido): void {
    this.ocupado.set(p.id);
    this.api.alterarStatus(p.id, s).subscribe({
      next: () => {
        this.ocupado.set(null);
        this.toast.sucesso(`#${p.id} → ${STATUS_PEDIDO[s].label}`);
        this.carregar();
      },
      error: () => this.ocupado.set(null),
    });
  }

  minutos(iso: string): number {
    return Math.max(0, Math.floor((this.agora() - new Date(iso).getTime()) / 60000));
  }
}
