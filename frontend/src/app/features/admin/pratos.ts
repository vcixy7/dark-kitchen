import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { STATUS_PRATO } from '../../core/labels';
import { Categoria, Page, Prato, StatusPrato } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { FoodCostBadge } from '../../shared/food-cost-badge';
import { ImgFallback } from '../../shared/img-fallback';
import { Paginacao } from '../../shared/paginacao';

/** RF-010 + RF-013: lista de pratos com custo e food cost colorido. */
@Component({
  selector: 'app-pratos',
  imports: [CurrencyPipe, FormsModule, RouterLink, Paginacao, FoodCostBadge, ImgFallback],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
      <div><h1 class="page-title">Pratos & fichas técnicas</h1><div class="page-subtitle">Custo calculado pela ficha técnica · food cost: verde ≤30%, amarelo 31–35%, vermelho &gt;35%</div></div>
      <a routerLink="/admin/pratos/novo" class="btn btn-primary"><i class="bi bi-plus-lg"></i> Novo prato</a>
    </div>

    <div class="card p-3 mb-3">
      <div class="row g-2">
        <div class="col-md-5"><input class="form-control form-control-sm" placeholder="Buscar por nome" [(ngModel)]="busca" (keyup.enter)="carregar(0)" maxlength="60" /></div>
        <div class="col-6 col-md-3">
          <select class="form-select form-select-sm" [(ngModel)]="categoriaId" (change)="carregar(0)">
            <option [ngValue]="null">Todas as categorias</option>
            @for (c of categorias(); track c.id) { <option [ngValue]="c.id">{{ c.nome }}</option> }
          </select>
        </div>
        <div class="col-6 col-md-2">
          <select class="form-select form-select-sm" [(ngModel)]="status" (change)="carregar(0)">
            <option [ngValue]="null">Todos status</option>
            <option value="ATIVO">Ativo</option><option value="PAUSADO">Pausado</option><option value="INATIVO">Inativo</option>
          </select>
        </div>
        <div class="col-md-2"><button class="btn btn-sm btn-primary w-100" (click)="carregar(0)">Buscar</button></div>
      </div>
    </div>

    <div class="card">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead><tr><th></th><th>Prato</th><th class="d-none d-md-table-cell">Categoria</th><th class="text-end">Preço</th><th class="text-end">Custo</th><th class="text-center">Food cost</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (p of pagina()?.content ?? []; track p.id) {
              <tr>
                <td style="width:56px"><img [src]="p.fotoUrl || ''" appFallback alt="" class="thumb" /></td>
                <td class="fw-semibold">{{ p.nome }} <div class="small text-body-secondary fw-normal">{{ p.tempoPreparoMin }} min</div></td>
                <td class="d-none d-md-table-cell">{{ p.categoriaNome }}</td>
                <td class="text-end text-nowrap">{{ p.precoVenda | currency }}</td>
                <td class="text-end text-nowrap">{{ p.custo === null ? '—' : (p.custo | currency) }}</td>
                <td class="text-center"><app-food-cost [valor]="p.foodCost" [faixa]="p.faixaFoodCost" /></td>
                <td><span class="badge text-bg-{{ cor[p.status] }}">{{ p.status }}</span></td>
                <td class="text-end text-nowrap">
                  <a [routerLink]="['/admin/pratos', p.id]" class="btn btn-sm btn-light" title="Editar prato e ficha"><i class="bi bi-pencil"></i></a>
                  @if (p.status !== 'INATIVO') {
                    <button class="btn btn-sm btn-light text-danger" (click)="desativar(p)" title="Desativar"><i class="bi bi-slash-circle"></i></button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="8" class="empty-state">Nenhum prato encontrado.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-paginacao [pagina]="pagina()" (mudou)="carregar($event)" />
  `,
  styles: `.thumb { width: 44px; height: 44px; object-fit: cover; border-radius: 10px; background: var(--ff-red-soft); }`,
})
export class PratosPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  protected readonly pagina = signal<Page<Prato> | null>(null);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly cor = STATUS_PRATO;
  protected busca = '';
  protected categoriaId: number | null = null;
  protected status: StatusPrato | null = null;

  ngOnInit(): void {
    this.api.categorias().subscribe({ next: (p) => this.categorias.set(p.content) });
    this.carregar(0);
  }

  carregar(page: number): void {
    this.api
      .pratos({ page, size: 15, busca: this.busca, categoriaId: this.categoriaId, status: this.status })
      .subscribe({ next: (p) => this.pagina.set(p) });
  }

  desativar(p: Prato): void {
    if (!confirm(`Desativar "${p.nome}"? Ele sai do cardápio público.`)) return;
    this.api.desativarPrato(p.id).subscribe({
      next: () => {
        this.toast.sucesso('Prato desativado.');
        this.carregar(this.pagina()?.page ?? 0);
      },
    });
  }
}
