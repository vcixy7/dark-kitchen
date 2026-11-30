import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Page, PedidoResumo } from '../../core/models';
import { Paginacao } from '../../shared/paginacao';
import { StatusBadge } from '../../shared/status-badge';

/** RF-008: histórico do cliente (mais recente primeiro). */
@Component({
  selector: 'app-meus-pedidos',
  imports: [CurrencyPipe, DatePipe, RouterLink, StatusBadge, Paginacao],
  template: `
    <div class="container py-4" style="max-width: 860px">
      <h1 class="page-title mb-3"><i class="bi bi-receipt me-2 text-primary"></i>Meus pedidos</h1>

      @if (pagina(); as p) {
        @if (p.content.length === 0) {
          <div class="card empty-state">
            <i class="bi bi-receipt"></i>Você ainda não fez nenhum pedido.
            <div><a routerLink="/" class="btn btn-primary mt-3">Fazer meu primeiro pedido</a></div>
          </div>
        } @else {
          <div class="vstack gap-2">
            @for (ped of p.content; track ped.id) {
              <a [routerLink]="['/pedido', ped.id]" class="card pedido-card text-decoration-none text-reset">
                <div class="card-body d-flex flex-wrap gap-2 align-items-center">
                  <div class="flex-grow-1">
                    <div class="d-flex align-items-center gap-2 mb-1">
                      <strong>Pedido #{{ ped.id }}</strong>
                      <app-status-badge [status]="ped.status" />
                    </div>
                    <div class="small text-body-secondary">{{ ped.createdAt | date: 'dd/MM/yyyy HH:mm' }}</div>
                    <div class="small mt-1">{{ ped.itensResumo }}</div>
                  </div>
                  <div class="text-end">
                    <div class="fw-bold">{{ ped.valorTotal | currency }}</div>
                    <span class="small text-primary">Ver detalhes <i class="bi bi-chevron-right"></i></span>
                  </div>
                </div>
              </a>
            }
          </div>
          <app-paginacao [pagina]="p" (mudou)="carregar($event)" />
        }
      } @else {
        <div class="text-center py-5"><div class="spinner-border text-primary"></div></div>
      }
    </div>
  `,
  styles: `.pedido-card:hover { border-color: var(--ff-red); }`,
})
export class MeusPedidosPage implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly pagina = signal<Page<PedidoResumo> | null>(null);

  ngOnInit(): void {
    this.carregar(0);
  }

  carregar(page: number): void {
    this.api.meusPedidos(page, 10).subscribe({ next: (p) => this.pagina.set(p) });
  }
}
