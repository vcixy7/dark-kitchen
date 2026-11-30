import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { ApiService } from '../../core/api.service';
import { Cotacao, FornecedorProduto, Ingrediente, PrecoHistorico } from '../../core/models';

const CORES = ['#e63946', '#ff6600', '#1d3557', '#2a9d8f', '#6f42c1', '#e9c46a'];

/** RF-023 (cotação comparativa ordenada por preço) e RF-026 (gráfico de evolução de preços). */
@Component({
  selector: 'app-cotacao',
  imports: [CurrencyPipe, DecimalPipe, FormsModule, BaseChartDirective],
  template: `
    <div class="mb-3">
      <h1 class="page-title">Cotação comparativa</h1>
      <div class="page-subtitle">Compare o preço de um ingrediente entre fornecedores e veja a evolução</div>
    </div>
    <div class="card p-3 mb-3">
      <label class="form-label small fw-semibold" for="ing">Ingrediente</label>
      <select id="ing" class="form-select" [(ngModel)]="ingredienteId" (ngModelChange)="carregar()">
        <option [ngValue]="null" disabled>Selecione um ingrediente</option>
        @for (i of ingredientes(); track i.id) { <option [ngValue]="i.id">{{ i.nome }} · custo atual {{ i.custoUnitario | currency: 'BRL' : 'symbol' : '1.2-4' }}/{{ i.unidadePadrao }}</option> }
      </select>
    </div>

    @if (cotacao(); as c) {
      <div class="row g-3">
        <div class="col-xl-6">
          <div class="card h-100">
            <div class="card-header">Fornecedores de {{ c.ingredienteNome }} (menor preço primeiro)</div>
            <div class="table-responsive">
              <table class="table align-middle mb-0">
                <thead><tr><th>Fornecedor</th><th class="text-end">Preço</th><th class="text-end">por {{ c.unidadePadrao }}</th><th class="text-center">Entrega</th><th></th></tr></thead>
                <tbody>
                  @for (o of c.ofertas; track o.id; let first = $first) {
                    <tr [class.table-success]="first">
                      <td>
                        {{ o.fornecedorNome }}
                        <div>
                          @if (first) { <span class="badge text-bg-success me-1">mais barato</span> }
                          @if (o.prazoEntregaDias === maisRapido() && c.ofertas.length > 1) { <span class="badge text-bg-info">mais rápido</span> }
                        </div>
                      </td>
                      <td class="text-end">{{ o.preco | currency: 'BRL' : 'symbol' : '1.2-4' }}/{{ o.unidadeVenda }}</td>
                      <td class="text-end fw-semibold">{{ o.precoPorUnidadePadrao | currency: 'BRL' : 'symbol' : '1.2-4' }}</td>
                      <td class="text-center text-nowrap">{{ o.prazoEntregaDias }} dia(s)</td>
                      <td class="text-end"><button class="btn btn-sm btn-outline-primary" (click)="comprar(o)">Comprar</button></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="5" class="empty-state">Nenhum fornecedor vende este ingrediente. Cadastre no catálogo do fornecedor.</td></tr>
                  }
                </tbody>
              </table>
            </div>
            @if (c.ofertas.length > 1) {
              <div class="card-footer bg-white small">
                Economia escolhendo o melhor: <strong class="text-success">
                {{ (c.ofertas[c.ofertas.length - 1].precoPorUnidadePadrao - c.ofertas[0].precoPorUnidadePadrao) / c.ofertas[c.ofertas.length - 1].precoPorUnidadePadrao * 100 | number: '1.0-1' }}%</strong>
                em relação ao mais caro.
              </div>
            }
          </div>
        </div>
        <div class="col-xl-6">
          <div class="card h-100">
            <div class="card-header">Evolução de preço ({{ unidadeHistorico() }})</div>
            <div class="card-body">
              @if (historico().length) {
                <div style="position: relative; height: 280px">
                  <canvas baseChart [data]="grafico()" [options]="opts" type="line"></canvas>
                </div>
              } @else {
                <div class="empty-state py-4">Sem histórico de preços ainda.</div>
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class CotacaoPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  readonly ingrediente = input<string>();
  protected readonly ingredientes = signal<Ingrediente[]>([]);
  protected readonly cotacao = signal<Cotacao | null>(null);
  protected readonly historico = signal<PrecoHistorico[]>([]);
  protected ingredienteId: number | null = null;

  protected readonly maisRapido = computed(() => {
    const o = this.cotacao()?.ofertas ?? [];
    return o.length ? Math.min(...o.map((x) => x.prazoEntregaDias)) : null;
  });

  protected readonly unidadeHistorico = computed(() => {
    const u = this.cotacao()?.unidadePadrao;
    return u === 'G' || u === 'KG' ? 'R$/kg' : u === 'ML' || u === 'L' ? 'R$/L' : 'R$/un';
  });

  protected readonly grafico = computed<ChartConfiguration<'line'>['data']>(() => {
    const h = this.historico();
    const datas = [...new Set(h.map((x) => x.createdAt.slice(0, 10)))].sort();
    const fornecedores = [...new Set(h.map((x) => x.fornecedorNome))];
    return {
      labels: datas.map((d) => d.split('-').reverse().slice(0, 2).join('/')),
      datasets: fornecedores.map((f, i) => {
        let ultimo: number | null = null;
        const porData = new Map(h.filter((x) => x.fornecedorNome === f).map((x) => [x.createdAt.slice(0, 10), x.preco]));
        return {
          label: f,
          data: datas.map((d) => (porData.has(d) ? (ultimo = porData.get(d)!) : ultimo)),
          borderColor: CORES[i % CORES.length],
          backgroundColor: CORES[i % CORES.length],
          tension: 0.25,
          spanGaps: true,
        };
      }),
    };
  });

  protected readonly opts: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
    scales: { y: { ticks: { callback: (v) => 'R$ ' + Number(v).toFixed(2) } } },
  };

  ngOnInit(): void {
    this.api.ingredientes({ status: 'ATIVO', size: 200, sort: 'nome' }).subscribe({
      next: (p) => {
        this.ingredientes.set(p.content);
        const pre = Number(this.ingrediente());
        if (pre && p.content.some((i) => i.id === pre)) {
          this.ingredienteId = pre;
          this.carregar();
        }
      },
    });
  }

  carregar(): void {
    const id = this.ingredienteId;
    if (!id) return;
    this.api.cotacao(id).subscribe({ next: (c) => this.cotacao.set(c) });
    this.api.historicoPrecos(id).subscribe({ next: (p) => this.historico.set(p.content) });
  }

  comprar(o: FornecedorProduto): void {
    this.router.navigate(['/admin/compras'], {
      queryParams: { nova: 1, fornecedor: o.fornecedorId, ingrediente: o.ingredienteId },
    });
  }
}
