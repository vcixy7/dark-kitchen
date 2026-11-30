import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { STATUS_PEDIDO } from '../../core/labels';
import { Page, PedidoResumo, StatusPedido } from '../../core/models';
import { Paginacao } from '../../shared/paginacao';
import { StatusBadge } from '../../shared/status-badge';
import { PedidoDetalhe } from './pedido-detalhe';

/** RF-019: lista com filtros (data, status, canal) e paginação. */
@Component({
  selector: 'app-pedidos',
  imports: [CurrencyPipe, DatePipe, FormsModule, Paginacao, StatusBadge, PedidoDetalhe],
  template: `
    <div class="mb-3">
      <h1 class="page-title">Pedidos</h1>
      <div class="page-subtitle">Todos os pedidos, mais recentes primeiro</div>
    </div>

    <div class="card p-3 mb-3">
      <div class="row g-2 align-items-end">
        <div class="col-6 col-md-3">
          <label class="form-label small mb-0" for="st">Status</label>
          <select id="st" class="form-select form-select-sm" [(ngModel)]="status">
            <option [ngValue]="null">Todos</option>
            @for (s of statusLista; track s) { <option [ngValue]="s">{{ info[s].label }}</option> }
          </select>
        </div>
        <div class="col-6 col-md-2">
          <label class="form-label small mb-0" for="canal">Canal</label>
          <select id="canal" class="form-select form-select-sm" [(ngModel)]="canal">
            <option [ngValue]="null">Todos</option>
            <option value="SITE">Site</option>
            <option value="TELEFONE">Telefone</option>
            <option value="BALCAO">Balcão</option>
          </select>
        </div>
        <div class="col-6 col-md-2">
          <label class="form-label small mb-0" for="di">De</label>
          <input id="di" type="date" class="form-control form-control-sm" [(ngModel)]="dataInicio" />
        </div>
        <div class="col-6 col-md-2">
          <label class="form-label small mb-0" for="df">Até</label>
          <input id="df" type="date" class="form-control form-control-sm" [(ngModel)]="dataFim" />
        </div>
        <div class="col-12 col-md-3 d-flex gap-2">
          <button class="btn btn-sm btn-primary flex-grow-1" (click)="carregar(0)"><i class="bi bi-funnel"></i> Filtrar</button>
          <button class="btn btn-sm btn-light" (click)="limpar()">Limpar</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead><tr><th>#</th><th>Data</th><th>Cliente</th><th class="d-none d-lg-table-cell">Itens</th><th>Status</th><th class="text-end">Total</th><th></th></tr></thead>
          <tbody>
            @for (p of pagina()?.content ?? []; track p.id) {
              <tr>
                <td class="fw-semibold">{{ p.id }}</td>
                <td class="text-nowrap">{{ p.createdAt | date: 'dd/MM/yy HH:mm' }}</td>
                <td>{{ p.clienteNome }}</td>
                <td class="d-none d-lg-table-cell small text-body-secondary">{{ p.itensResumo }}</td>
                <td><app-status-badge [status]="p.status" /></td>
                <td class="text-end text-nowrap">{{ p.valorTotal | currency }}</td>
                <td class="text-end"><button class="btn btn-sm btn-light" (click)="detalhe.set(p.id)"><i class="bi bi-eye"></i></button></td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="empty-state"><i class="bi bi-receipt"></i>Nenhum pedido encontrado.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-paginacao [pagina]="pagina()" (mudou)="carregar($event)" />

    @if (detalhe(); as id) {
      <app-pedido-detalhe [id]="id" (fechar)="detalhe.set(null)" (alterado)="carregar(pagina()?.page ?? 0)" />
    }
  `,
})
export class PedidosPage implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly pagina = signal<Page<PedidoResumo> | null>(null);
  protected readonly detalhe = signal<number | null>(null);
  protected readonly info = STATUS_PEDIDO;
  protected readonly statusLista = Object.keys(STATUS_PEDIDO) as StatusPedido[];
  protected status: StatusPedido | null = null;
  protected canal: string | null = null;
  protected dataInicio = '';
  protected dataFim = '';

  ngOnInit(): void {
    this.carregar(0);
  }

  carregar(page: number): void {
    this.api
      .pedidosAdmin({
        page,
        size: 15,
        status: this.status ? [this.status] : undefined,
        canal: this.canal,
        dataInicio: this.dataInicio,
        dataFim: this.dataFim,
      })
      .subscribe({ next: (p) => this.pagina.set(p) });
  }

  limpar(): void {
    this.status = null;
    this.canal = null;
    this.dataInicio = '';
    this.dataFim = '';
    this.carregar(0);
  }
}
