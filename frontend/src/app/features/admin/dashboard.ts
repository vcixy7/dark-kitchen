import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { DashboardResumo, Saldo, TopPrato, VendaDia } from '../../core/models';
import { diasAtras, isoDate } from '../../shared/utils';

/** RF-034 a RF-037: KPIs do dia, top 5 pratos, alertas de estoque e vendas por período (Chart.js). */
@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, DecimalPipe, FormsModule, RouterLink, BaseChartDirective],
  template: `
    <div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
      <div>
        <h1 class="page-title">Dashboard</h1>
        <div class="page-subtitle">Visão geral da operação</div>
      </div>
      <div class="d-flex flex-wrap gap-2 align-items-end">
        <div>
          <label class="form-label small mb-0" for="ini">De</label>
          <input id="ini" type="date" class="form-control form-control-sm" [(ngModel)]="inicio" [max]="fim" />
        </div>
        <div>
          <label class="form-label small mb-0" for="fim">Até</label>
          <input id="fim" type="date" class="form-control form-control-sm" [(ngModel)]="fim" [min]="inicio" [max]="hoje" />
        </div>
        <button class="btn btn-sm btn-primary" (click)="carregarPeriodo()"><i class="bi bi-funnel"></i> Aplicar</button>
      </div>
    </div>

    @if (resumo(); as r) {
      <div class="row g-3 mb-3">
        <div class="col-6 col-xl-3">
          <div class="card kpi h-100"><div class="card-body">
            <div class="kpi-label"><i class="bi bi-cash-coin"></i> Faturamento hoje</div>
            <div class="kpi-valor">{{ r.faturamento | currency }}</div>
          </div></div>
        </div>
        <div class="col-6 col-xl-3">
          <div class="card kpi h-100"><div class="card-body">
            <div class="kpi-label"><i class="bi bi-receipt"></i> Pedidos hoje</div>
            <div class="kpi-valor">{{ r.totalPedidos }}</div>
            <div class="small text-body-secondary">{{ r.pedidosEmAndamento }} em andamento · {{ r.cancelados }} cancelado(s)</div>
          </div></div>
        </div>
        <div class="col-6 col-xl-3">
          <div class="card kpi h-100"><div class="card-body">
            <div class="kpi-label"><i class="bi bi-ticket-perforated"></i> Ticket médio</div>
            <div class="kpi-valor">{{ r.ticketMedio | currency }}</div>
          </div></div>
        </div>
        <div class="col-6 col-xl-3">
          <div class="card kpi h-100"><div class="card-body">
            <div class="kpi-label"><i class="bi bi-pie-chart"></i> Food cost médio</div>
            <div class="kpi-valor" [class]="corFoodCost(r.foodCostMedio)">
              {{ r.foodCostMedio === null ? '—' : (r.foodCostMedio | number: '1.1-1') + '%' }}
            </div>
            <div class="small text-body-secondary">meta: até 30%</div>
          </div></div>
        </div>
      </div>
    }

    <div class="row g-3">
      <div class="col-xl-8">
        <div class="card h-100">
          <div class="card-header d-flex justify-content-between">
            <span>Vendas por período</span>
            <span class="text-body-secondary small">Total: {{ totalPeriodo() | currency }}</span>
          </div>
          <div class="card-body"><div class="chart-box">
            @if (vendasChart(); as c) { <canvas baseChart [data]="c" [options]="linhaOpts" type="line"></canvas> }
          </div></div>
        </div>
      </div>
      <div class="col-xl-4">
        <div class="card h-100">
          <div class="card-header d-flex justify-content-between align-items-center">
            <span><i class="bi bi-exclamation-triangle text-danger me-1"></i>Estoque crítico</span>
            <a routerLink="/admin/estoque" class="small">ver tudo</a>
          </div>
          @if (alertas().length === 0) {
            <div class="card-body empty-state py-4"><i class="bi bi-check2-circle text-success"></i>Tudo acima do mínimo.</div>
          } @else {
            <ul class="list-group list-group-flush">
              @for (a of alertas(); track a.ingredienteId) {
                <li class="list-group-item d-flex justify-content-between align-items-center">
                  <div>
                    <div class="fw-semibold">{{ a.nome }}</div>
                    <div class="small text-body-secondary">mín. {{ a.estoqueMinimo | number: '1.0-3' }} {{ a.unidade }}</div>
                  </div>
                  <span class="badge text-bg-danger">{{ a.saldo | number: '1.0-3' }} {{ a.unidade }}</span>
                </li>
              }
            </ul>
            <div class="card-footer bg-white"><a routerLink="/admin/cotacao" class="btn btn-sm btn-outline-primary w-100">Cotar e comprar</a></div>
          }
        </div>
      </div>

      <div class="col-xl-6">
        <div class="card h-100">
          <div class="card-header">Top 5 pratos mais vendidos</div>
          <div class="card-body"><div class="chart-box">
            @if (topChart(); as c) { <canvas baseChart [data]="c" [options]="barraOpts" type="bar"></canvas> }
          </div></div>
        </div>
      </div>
      <div class="col-xl-6">
        <div class="card h-100">
          <div class="card-header">Resumo por dia</div>
          <div class="table-responsive" style="max-height: 320px">
            <table class="table table-sm table-hover mb-0">
              <thead class="sticky-top bg-white"><tr><th>Dia</th><th class="text-end">Pedidos</th><th class="text-end">Faturamento</th><th class="text-end">Ticket</th></tr></thead>
              <tbody>
                @for (v of vendasDesc(); track v.data) {
                  <tr>
                    <td>{{ formatarDia(v.data) }}</td>
                    <td class="text-end">{{ v.pedidos }}</td>
                    <td class="text-end">{{ v.faturamento | currency }}</td>
                    <td class="text-end">{{ (v.pedidos ? v.faturamento / v.pedidos : 0) | currency }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .kpi-label { font-size: .8rem; color: var(--ff-muted); font-weight: 500; }
    .kpi-valor { font-size: 1.6rem; font-weight: 800; margin-top: .25rem; }
    .chart-box { position: relative; height: 300px; }
  `,
})
export class DashboardPage implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly hoje = isoDate(new Date());
  protected inicio = diasAtras(13);
  protected fim = this.hoje;

  protected readonly resumo = signal<DashboardResumo | null>(null);
  protected readonly vendas = signal<VendaDia[]>([]);
  protected readonly top = signal<TopPrato[]>([]);
  protected readonly alertas = signal<Saldo[]>([]);

  protected readonly totalPeriodo = computed(() => this.vendas().reduce((s, v) => s + v.faturamento, 0));
  protected readonly vendasDesc = computed(() => [...this.vendas()].reverse());

  protected readonly vendasChart = computed<ChartConfiguration<'line'>['data'] | null>(() => {
    const v = this.vendas();
    if (!v.length) return null;
    return {
      labels: v.map((x) => this.formatarDia(x.data)),
      datasets: [
        {
          label: 'Faturamento (R$)',
          data: v.map((x) => x.faturamento),
          borderColor: '#e63946',
          backgroundColor: 'rgba(230,57,70,.12)',
          fill: true,
          tension: 0.35,
          pointRadius: 3,
        },
      ],
    };
  });

  protected readonly topChart = computed<ChartConfiguration<'bar'>['data'] | null>(() => {
    const t = this.top();
    return {
      labels: t.map((x) => x.nome),
      datasets: [{ label: 'Unidades vendidas', data: t.map((x) => x.quantidade), backgroundColor: '#ff6600', borderRadius: 8 }],
    };
  });

  protected readonly linhaOpts: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { callback: (v) => 'R$ ' + v } } },
  };
  protected readonly barraOpts: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: { legend: { display: false } },
    scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
  };

  ngOnInit(): void {
    this.api.dashboardResumo().subscribe({ next: (r) => this.resumo.set(r) });
    this.api.alertas({ size: 6 }).subscribe({ next: (p) => this.alertas.set(p.content) });
    this.carregarPeriodo();
  }

  carregarPeriodo(): void {
    forkJoin({
      vendas: this.api.vendas(this.inicio, this.fim),
      top: this.api.topPratos(this.inicio, this.fim, 5),
    }).subscribe({
      next: ({ vendas, top }) => {
        this.vendas.set(vendas);
        this.top.set(top);
      },
    });
  }

  formatarDia(iso: string): string {
    const [, m, d] = iso.split('-');
    return `${d}/${m}`;
  }

  corFoodCost(v: number | null): string {
    if (v === null) return 'kpi-valor';
    return 'kpi-valor ' + (v <= 30 ? 'text-success' : v <= 35 ? 'text-warning' : 'text-danger');
  }
}
