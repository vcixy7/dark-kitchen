import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { FLUXO_CLIENTE, STATUS_PEDIDO } from '../../core/labels';
import { Pedido, StatusPedido } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { ImgFallback } from '../../shared/img-fallback';
import { foto } from '../../shared/utils';
import { Modal } from '../../shared/modal';
import { StatusBadge } from '../../shared/status-badge';

/** RF-007: acompanhamento com timeline visual. A tela consulta o status a cada 10 s; quem muda o status é a cozinha. */
@Component({
  selector: 'app-acompanhar-pedido',
  imports: [CurrencyPipe, DatePipe, RouterLink, StatusBadge, Modal, FormsModule, ImgFallback],
  template: `
    <div class="container py-4" style="max-width: 860px">
      @if (novo() && pedido()) {
        <div class="card confirmado mb-3 text-center p-4">
          <div class="display-6">🎉</div>
          <h1 class="h4 fw-bold mb-1">Pedido confirmado!</h1>
          <p class="mb-0 text-body-secondary">Recebemos seu pedido #{{ pedido()!.id }}. Acompanhe abaixo cada etapa.</p>
        </div>
      }

      @if (pedido(); as p) {
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <a routerLink="/meus-pedidos" class="small text-decoration-none"><i class="bi bi-arrow-left"></i> Meus pedidos</a>
            <h2 class="page-title">Pedido #{{ p.id }}</h2>
            <div class="small text-body-secondary">Feito em {{ p.createdAt | date: "dd/MM/yyyy 'às' HH:mm" }}</div>
          </div>
          <app-status-badge [status]="p.status" />
        </div>

        <div class="card mb-3">
          <div class="card-body">
            @if (p.status === 'CANCELADO') {
              <div class="alert alert-danger mb-0">
                <i class="bi bi-x-circle me-1"></i><strong>Pedido cancelado.</strong>
                @if (p.motivoCancelamento) { Motivo: {{ p.motivoCancelamento }} }
              </div>
            } @else {
              <ol class="timeline">
                @for (s of fluxo; track s; let i = $index) {
                  <li [class.done]="i <= indiceAtual()" [class.current]="i === indiceAtual()">
                    <span class="dot"><i class="bi {{ info[s].icone }}"></i></span>
                    <div>
                      <div class="fw-semibold">{{ info[s].label }}</div>
                      @if (dataDe(s); as d) {
                        <div class="small text-body-secondary">{{ d | date: 'HH:mm' }}</div>
                      }
                    </div>
                  </li>
                }
              </ol>
              @if (p.status === 'FINALIZADO') {
                <div class="alert alert-success mt-3 mb-0"><i class="bi bi-check-all me-1"></i>Pedido entregue. Bom apetite!</div>
              } @else {
                <p class="small text-body-secondary mt-3 mb-0"><i class="bi bi-bell"></i> Cada etapa aparece aqui assim que a cozinha atualizar o seu pedido. Não precisa recarregar a página.</p>
              }
            }
          </div>
        </div>

        <div class="card mb-3">
          <div class="card-header">Itens</div>
          <ul class="list-group list-group-flush">
            @for (i of p.itens; track i.id) {
              <li class="list-group-item d-flex gap-3 align-items-center">
                <img [src]="foto(i.fotoUrl, 120)" appFallback alt="" class="thumb" width="48" height="48" loading="lazy" />
                <div class="flex-grow-1">
                  <div><strong>{{ i.quantidade }}x</strong> {{ i.pratoNome }}</div>
                  @if (i.observacoes) { <div class="small fst-italic text-body-secondary">{{ i.observacoes }}</div> }
                </div>
                <span>{{ i.subtotal | currency }}</span>
              </li>
            }
          </ul>
          <div class="card-footer bg-white">
            <div class="d-flex justify-content-between"><span>Total ({{ p.formaPagamento }} · pago)</span><strong>{{ p.valorTotal | currency }}</strong></div>
            <div class="small text-body-secondary mt-1"><i class="bi bi-geo-alt"></i> {{ p.enderecoEntrega }}</div>
          </div>
        </div>

        @if (p.podeCancelar) {
          <button class="btn btn-outline-danger" (click)="cancelando.set(true)"><i class="bi bi-x-circle me-1"></i>Cancelar pedido</button>
          <p class="small text-body-secondary mt-2 mb-0">Você pode cancelar até a cozinha começar o preparo.</p>
        } @else if (p.status === 'EM_PREPARO' || p.status === 'PRONTO' || p.status === 'SAIU_ENTREGA') {
          <p class="small text-body-secondary mb-0"><i class="bi bi-info-circle me-1"></i>O preparo já começou, então este pedido não pode mais ser cancelado.</p>
        }
      } @else {
        <div class="text-center py-5"><div class="spinner-border text-primary"></div></div>
      }
    </div>

    @if (cancelando()) {
      <app-modal titulo="Cancelar pedido" (fechar)="cancelando.set(false)">
        <label class="form-label" for="motivo">Conte o motivo do cancelamento</label>
        <textarea id="motivo" class="form-control" rows="3" maxlength="500" [(ngModel)]="motivo"></textarea>
        <div rodape>
          <button class="btn btn-light" (click)="cancelando.set(false)">Voltar</button>
          <button class="btn btn-danger" [disabled]="motivo.trim().length < 3 || enviando()" (click)="cancelar()">
            @if (enviando()) { <span class="spinner-border spinner-border-sm me-1"></span> }
            Confirmar cancelamento
          </button>
        </div>
      </app-modal>
    }
  `,
  styles: `
    .confirmado { background: linear-gradient(135deg, #fff, #fdf4f5); border-color: #f6c6cb; }
    .thumb { width: 48px; height: 48px; object-fit: cover; border-radius: 10px; background: var(--ff-red-soft); }
    .timeline { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(5, 1fr); gap: .5rem; }
    .timeline li { display: flex; flex-direction: column; align-items: center; text-align: center; gap: .4rem; position: relative; color: #9a9aa0; }
    .timeline li::before { content: ''; position: absolute; top: 20px; left: -50%; width: 100%; height: 3px; background: #e6e6ea; z-index: 0; }
    .timeline li:first-child::before { display: none; }
    .timeline li.done::before { background: var(--ff-red); }
    .timeline .dot { width: 42px; height: 42px; border-radius: 50%; background: #f0f0f3; display: grid; place-items: center; font-size: 1.1rem; position: relative; z-index: 1; }
    .timeline li.done { color: var(--ff-ink); }
    .timeline li.done .dot { background: var(--ff-red); color: #fff; }
    .timeline li.current .dot { box-shadow: 0 0 0 6px rgba(230,57,70,.18); animation: pulse 1.6s infinite; }
    @keyframes pulse { 50% { box-shadow: 0 0 0 10px rgba(230,57,70,.06); } }
    @media (max-width: 575.98px) {
      .timeline { grid-template-columns: 1fr; }
      .timeline li { flex-direction: row; text-align: left; }
      .timeline li::before { top: -50%; left: 20px; width: 3px; height: 100%; }
    }
  `,
})
export class AcompanharPedidoPage implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly id = input.required<string>();
  readonly novo = input<string>();

  protected readonly pedido = signal<Pedido | null>(null);
  protected readonly cancelando = signal(false);
  /** true enquanto o cancelamento está sendo enviado: evita envio duplo (toque duplo no celular). */
  protected readonly enviando = signal(false);
  protected readonly foto = foto;
  protected motivo = '';
  protected readonly fluxo = FLUXO_CLIENTE;
  protected readonly info = STATUS_PEDIDO;
  private timer: ReturnType<typeof setInterval> | null = null;

  protected readonly indiceAtual = computed(() => {
    const s = this.pedido()?.status;
    if (!s) return -1;
    if (s === 'FINALIZADO') return this.fluxo.length - 1;
    return this.fluxo.indexOf(s);
  });

  ngOnInit(): void {
    this.carregar();
    this.timer = setInterval(() => this.atualizarStatus(), 10000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  dataDe(s: StatusPedido): string | null {
    const h = this.pedido()?.historico.filter((x) => x.status === s);
    return h && h.length ? h[h.length - 1].data : null;
  }

  private carregar(): void {
    const id = Number(this.id());
    if (!Number.isInteger(id)) return;
    this.api.meuPedido(id).subscribe({
      next: (p) => {
        this.pedido.set(p);
        // a cozinha começou o preparo enquanto a janela de cancelamento estava aberta: fecha a janela
        if (!p.podeCancelar && !this.enviando()) this.cancelando.set(false);
      },
    });
  }

  private atualizarStatus(): void {
    const p = this.pedido();
    if (!p || p.status === 'FINALIZADO' || p.status === 'CANCELADO' || document.hidden || this.enviando()) return;
    this.api.statusPedido(p.id, true).subscribe({
      next: (s) => {
        // ignora a resposta se, nesse meio-tempo, o próprio cliente cancelou (evita aviso duplicado)
        if (this.enviando() || this.pedido()?.status !== p.status) return;
        if (s.status !== p.status) {
          this.toast.info(`Pedido #${p.id}: ${STATUS_PEDIDO[s.status].label}`);
          this.carregar();
        }
      },
    });
  }

  cancelar(): void {
    const p = this.pedido();
    if (!p || this.enviando()) return;
    this.enviando.set(true);
    this.api.cancelarMeuPedido(p.id, this.motivo.trim()).subscribe({
      next: (r) => {
        this.pedido.set(r);
        this.enviando.set(false);
        this.cancelando.set(false);
        this.toast.sucesso('Pedido cancelado.');
      },
      error: () => {
        // ex.: a cozinha começou o preparo enquanto o cliente estava com a tela aberta.
        // A mensagem do servidor já aparece no aviso; aqui só atualizamos a tela com o status real.
        this.enviando.set(false);
        this.cancelando.set(false);
        this.carregar();
      },
    });
  }
}
