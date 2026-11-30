import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ACAO_STATUS, STATUS_PEDIDO } from '../../core/labels';
import { Pedido, StatusPedido } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Modal } from '../../shared/modal';
import { StatusBadge } from '../../shared/status-badge';

/** RF-020: detalhe completo + ações (avançar status, cancelar com motivo). */
@Component({
  selector: 'app-pedido-detalhe',
  imports: [CurrencyPipe, DatePipe, FormsModule, Modal, StatusBadge],
  template: `
    <app-modal [titulo]="'Pedido #' + id()" tamanho="lg" (fechar)="fechar.emit()">
      @if (pedido(); as p) {
        <div class="d-flex flex-wrap justify-content-between gap-2 mb-3">
          <div>
            <app-status-badge [status]="p.status" />
            <div class="small text-body-secondary mt-1">{{ p.createdAt | date: 'dd/MM/yyyy HH:mm' }} · canal {{ p.canal }}</div>
          </div>
          <div class="text-end">
            <div class="fs-5 fw-bold">{{ p.valorTotal | currency }}</div>
            <div class="small text-body-secondary">{{ p.formaPagamento }} · {{ p.pago ? 'pago' : 'pendente' }}</div>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-md-7">
            <h6 class="fw-bold">Itens</h6>
            <ul class="list-group mb-3">
              @for (i of p.itens; track i.id) {
                <li class="list-group-item d-flex justify-content-between">
                  <div>
                    <strong>{{ i.quantidade }}x</strong> {{ i.pratoNome }}
                    @if (i.observacoes) { <div class="small text-danger fst-italic"><i class="bi bi-chat-left-text"></i> {{ i.observacoes }}</div> }
                  </div>
                  <span>{{ i.subtotal | currency }}</span>
                </li>
              }
            </ul>
            <h6 class="fw-bold">Cliente</h6>
            <p class="mb-1">{{ p.clienteNome }} @if (p.clienteTelefone) { · {{ p.clienteTelefone }} }</p>
            <p class="small text-body-secondary mb-2"><i class="bi bi-geo-alt"></i> {{ p.enderecoEntrega }}</p>
            @if (p.observacoes) { <div class="alert alert-warning py-2 small mb-2"><i class="bi bi-chat-dots"></i> {{ p.observacoes }}</div> }
            @if (p.motivoCancelamento) { <div class="alert alert-danger py-2 small">Motivo do cancelamento: {{ p.motivoCancelamento }}</div> }
          </div>
          <div class="col-md-5">
            <h6 class="fw-bold">Linha do tempo</h6>
            <ul class="list-unstyled tl">
              @for (h of p.historico; track $index) {
                <li>
                  <span class="badge text-bg-{{ info[h.status].cor }} me-1">{{ info[h.status].label }}</span>
                  <span class="small">{{ h.data | date: 'dd/MM HH:mm' }}</span>
                  @if (h.responsavel) { <div class="small text-body-secondary">por {{ h.responsavel }}</div> }
                </li>
              }
            </ul>
          </div>
        </div>

        @if (cancelando()) {
          <div class="border rounded-3 p-3 mt-2 bg-light">
            <label class="form-label small fw-semibold" for="motivo">Motivo do cancelamento (obrigatório)</label>
            <textarea id="motivo" class="form-control mb-2" rows="2" maxlength="500" [(ngModel)]="motivo"></textarea>
            <div class="small text-body-secondary mb-2">O estoque já baixado será estornado automaticamente.</div>
            <div class="d-flex gap-2 justify-content-end">
              <button class="btn btn-sm btn-light" (click)="cancelando.set(false)">Voltar</button>
              <button class="btn btn-sm btn-danger" [disabled]="motivo.trim().length < 3 || ocupado()" (click)="cancelar()">Confirmar cancelamento</button>
            </div>
          </div>
        }
      } @else {
        <div class="text-center py-5"><div class="spinner-border text-primary"></div></div>
      }

      <div rodape>
        @if (pedido(); as p) {
          @if (p.podeCancelar && !cancelando()) {
            <button class="btn btn-outline-danger me-auto" (click)="cancelando.set(true)"><i class="bi bi-x-circle"></i> Cancelar</button>
          }
          @for (s of p.proximosStatus; track s) {
            <button class="btn btn-primary" [disabled]="ocupado()" (click)="avancar(s)">
              <i class="bi {{ info[s].icone }} me-1"></i>{{ acao[s] }}
            </button>
          }
        }
      </div>
    </app-modal>
  `,
  styles: `.tl li { padding: .35rem 0; border-bottom: 1px dashed var(--ff-border); }`,
})
export class PedidoDetalhe implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  readonly id = input.required<number>();
  readonly fechar = output<void>();
  readonly alterado = output<Pedido>();

  protected readonly pedido = signal<Pedido | null>(null);
  protected readonly cancelando = signal(false);
  protected readonly ocupado = signal(false);
  protected motivo = '';
  protected readonly info = STATUS_PEDIDO;
  protected readonly acao = ACAO_STATUS;

  ngOnInit(): void {
    this.api.pedidoAdmin(this.id()).subscribe({ next: (p) => this.pedido.set(p), error: () => this.fechar.emit() });
  }

  avancar(s: StatusPedido): void {
    this.ocupado.set(true);
    this.api.alterarStatus(this.id(), s).subscribe({
      next: (p) => this.atualizado(p, `Pedido #${p.id}: ${STATUS_PEDIDO[p.status].label}`),
      error: () => this.ocupado.set(false),
    });
  }

  cancelar(): void {
    this.ocupado.set(true);
    this.api.cancelarPedido(this.id(), this.motivo.trim()).subscribe({
      next: (p) => this.atualizado(p, `Pedido #${p.id} cancelado e estoque estornado.`),
      error: () => this.ocupado.set(false),
    });
  }

  private atualizado(p: Pedido, msg: string): void {
    this.pedido.set(p);
    this.ocupado.set(false);
    this.cancelando.set(false);
    this.toast.sucesso(msg);
    this.alterado.emit(p);
  }
}
