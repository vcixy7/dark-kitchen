import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { UNIDADES } from '../../core/labels';
import { Ingrediente, Page, Status, Unidade } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Modal } from '../../shared/modal';
import { Paginacao } from '../../shared/paginacao';

/** RF-027: CRUD de ingredientes (nome, SKU, unidade, estoque mínimo, custo unitário, status). */
@Component({
  selector: 'app-ingredientes',
  imports: [CurrencyPipe, DecimalPipe, FormsModule, ReactiveFormsModule, Modal, Paginacao],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
      @if (!embutido()) {
        <div><h1 class="page-title">Ingredientes</h1><div class="page-subtitle">Insumos usados nas fichas técnicas</div></div>
      } @else {
        <div class="small text-body-secondary">Cadastro dos insumos: nome, SKU, unidade, custo e estoque mínimo. As quantidades ficam nas abas Saldo e Movimentações.</div>
      }
      <button class="btn btn-primary" (click)="abrir()"><i class="bi bi-plus-lg"></i> Novo ingrediente</button>
    </div>
    <div class="card p-3 mb-3">
      <div class="row g-2">
        <div class="col-md-6"><input class="form-control form-control-sm" placeholder="Buscar por nome ou SKU" [(ngModel)]="busca" (keyup.enter)="carregar(0)" maxlength="60" /></div>
        <div class="col-6 col-md-3">
          <select class="form-select form-select-sm" [(ngModel)]="status" (change)="carregar(0)">
            <option [ngValue]="null">Todos</option><option value="ATIVO">Ativos</option><option value="INATIVO">Inativos</option>
          </select>
        </div>
        <div class="col-6 col-md-3"><button class="btn btn-sm btn-primary w-100" (click)="carregar(0)">Buscar</button></div>
      </div>
    </div>
    <div class="card">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead><tr><th>SKU</th><th>Nome</th><th>Un.</th><th class="text-end">Custo unit.</th><th class="text-end">Saldo</th><th class="text-end">Mínimo</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (i of pagina()?.content ?? []; track i.id) {
              <tr [class.opacity-50]="i.status === 'INATIVO'">
                <td class="small font-monospace">{{ i.sku }}</td>
                <td class="fw-semibold">{{ i.nome }}</td>
                <td>{{ i.unidadePadrao }}</td>
                <td class="text-end">{{ i.custoUnitario | currency: 'BRL' : 'symbol' : '1.2-4' }}</td>
                <td class="text-end" [class.text-danger]="i.saldo < i.estoqueMinimo">{{ i.saldo | number: '1.0-3' }}</td>
                <td class="text-end">{{ i.estoqueMinimo | number: '1.0-3' }}</td>
                <td><span class="badge" [class]="i.status === 'ATIVO' ? 'text-bg-success' : 'text-bg-secondary'">{{ i.status }}</span></td>
                <td class="text-end text-nowrap">
                  <button class="btn btn-sm btn-light" (click)="abrir(i)" title="Editar"><i class="bi bi-pencil"></i></button>
                  @if (i.status === 'ATIVO') {
                    <button class="btn btn-sm btn-light text-danger" (click)="desativar(i)" title="Desativar"><i class="bi bi-slash-circle"></i></button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="8" class="empty-state">Nenhum ingrediente.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-paginacao [pagina]="pagina()" (mudou)="carregar($event)" />

    @if (editando() !== undefined) {
      <app-modal [titulo]="editando() ? 'Editar ingrediente' : 'Novo ingrediente'" (fechar)="editando.set(undefined)">
        <form [formGroup]="form" (ngSubmit)="salvar()" id="fing" class="row g-3">
          <div class="col-md-8">
            <label class="form-label small fw-semibold" for="nome">Nome</label>
            <input id="nome" class="form-control" formControlName="nome" maxlength="120" [class.is-invalid]="form.controls.nome.touched && form.controls.nome.invalid" />
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-semibold" for="sku">SKU</label>
            <input id="sku" class="form-control text-uppercase" formControlName="sku" maxlength="40" [class.is-invalid]="form.controls.sku.touched && form.controls.sku.invalid" />
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-semibold" for="un">Unidade padrão</label>
            <select id="un" class="form-select" formControlName="unidadePadrao">
              @for (u of unidades; track u) { <option [value]="u">{{ u }}</option> }
            </select>
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-semibold" for="min">Estoque mínimo</label>
            <input id="min" type="number" min="0" step="any" class="form-control" formControlName="estoqueMinimo" />
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-semibold" for="custo">Custo por {{ form.controls.unidadePadrao.value }} (R$)</label>
            <input id="custo" type="number" min="0" step="0.0001" class="form-control" formControlName="custoUnitario" />
          </div>
          <div class="col-12">
            <label class="form-label small fw-semibold" for="st">Status</label>
            <select id="st" class="form-select" formControlName="status"><option value="ATIVO">Ativo</option><option value="INATIVO">Inativo</option></select>
            <div class="form-text">O custo unitário é atualizado automaticamente a cada recebimento de compra.</div>
          </div>
        </form>
        <div rodape>
          <button class="btn btn-light" (click)="editando.set(undefined)">Cancelar</button>
          <button class="btn btn-primary" type="submit" form="fing" [disabled]="salvando()">Salvar</button>
        </div>
      </app-modal>
    }
  `,
})
export class IngredientesPage implements OnInit {
  /** true quando a tela aparece como aba dentro do Estoque. */
  readonly embutido = input(false);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected readonly pagina = signal<Page<Ingrediente> | null>(null);
  protected readonly editando = signal<Ingrediente | null | undefined>(undefined);
  protected readonly salvando = signal(false);
  protected readonly unidades = UNIDADES;
  protected busca = '';
  protected status: Status | null = null;

  protected readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    sku: ['', [Validators.required, Validators.maxLength(40), Validators.pattern(/^[A-Za-z0-9_-]+$/)]],
    unidadePadrao: ['G' as Unidade, Validators.required],
    estoqueMinimo: [0, [Validators.required, Validators.min(0)]],
    custoUnitario: [0, [Validators.required, Validators.min(0)]],
    status: ['ATIVO' as Status],
  });

  ngOnInit(): void {
    this.carregar(0);
  }

  carregar(page: number): void {
    this.api.ingredientes({ page, size: 15, busca: this.busca, status: this.status, sort: 'nome' }).subscribe({ next: (p) => this.pagina.set(p) });
  }

  abrir(i?: Ingrediente): void {
    this.form.reset({
      nome: i?.nome ?? '', sku: i?.sku ?? '', unidadePadrao: i?.unidadePadrao ?? 'G',
      estoqueMinimo: i?.estoqueMinimo ?? 0, custoUnitario: i?.custoUnitario ?? 0, status: i?.status ?? 'ATIVO',
    });
    this.editando.set(i ?? null);
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.salvando.set(true);
    this.api.salvarIngrediente({ ...v, nome: v.nome.trim(), sku: v.sku.trim().toUpperCase() }, this.editando()?.id).subscribe({
      next: () => {
        this.salvando.set(false);
        this.editando.set(undefined);
        this.toast.sucesso('Ingrediente salvo.');
        this.carregar(this.pagina()?.page ?? 0);
      },
      error: () => this.salvando.set(false),
    });
  }

  desativar(i: Ingrediente): void {
    if (!confirm(`Desativar "${i.nome}"?`)) return;
    this.api.desativarIngrediente(i.id).subscribe({
      next: () => {
        this.toast.sucesso('Ingrediente desativado.');
        this.carregar(this.pagina()?.page ?? 0);
      },
    });
  }
}
