import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { IngredientesPage } from './ingredientes';
import { MOTIVO_LABEL, MOTIVOS_PERDA } from '../../core/labels';
import { Ingrediente, MotivoMovimentacao, Movimentacao, Page, Saldo, TipoMovimentacao } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Modal } from '../../shared/modal';
import { Paginacao } from '../../shared/paginacao';

type Aba = 'saldo' | 'alertas' | 'movimentacoes' | 'ingredientes';

/** RF-028 a RF-033: saldo em tempo real, alertas de mínimo, saídas manuais (perdas), entradas de ajuste e movimentações. */
@Component({
  selector: 'app-estoque',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, FormsModule, ReactiveFormsModule, RouterLink, Modal, Paginacao, IngredientesPage],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
      <div><h1 class="page-title">Estoque</h1><div class="page-subtitle">Saldo = entradas − saídas · baixa automática ao confirmar pedidos</div></div>
      <div class="d-flex gap-2">
        <button class="btn btn-outline-danger" (click)="abrirMov('SAIDA')"><i class="bi bi-box-arrow-up"></i> Registrar perda</button>
        <button class="btn btn-outline-primary" (click)="abrirMov('ENTRADA')"><i class="bi bi-box-arrow-in-down"></i> Entrada manual</button>
      </div>
    </div>

    <ul class="nav nav-pills mb-3 gap-1">
      <li class="nav-item"><button class="nav-link" [class.active]="aba() === 'saldo'" (click)="trocar('saldo')">Saldo</button></li>
      <li class="nav-item"><button class="nav-link" [class.active]="aba() === 'alertas'" (click)="trocar('alertas')">
        Alertas @if ((alertas()?.totalElements ?? 0) > 0) { <span class="badge bg-danger ms-1">{{ alertas()!.totalElements }}</span> }</button></li>
      <li class="nav-item"><button class="nav-link" [class.active]="aba() === 'movimentacoes'" (click)="trocar('movimentacoes')">Movimentações</button></li>
      @if (ehAdmin) {
        <li class="nav-item"><button class="nav-link" [class.active]="aba() === 'ingredientes'" (click)="trocar('ingredientes')">
          <i class="bi bi-basket me-1"></i>Ingredientes (cadastro)</button></li>
      }
    </ul>

    @if (aba() === 'ingredientes') {
      <app-ingredientes [embutido]="true" />
    } @else if (aba() !== 'movimentacoes') {
      @if (aba() === 'saldo') {
        <div class="card p-3 mb-3"><div class="row g-2">
          <div class="col-md-8"><input class="form-control form-control-sm" placeholder="Buscar ingrediente" [(ngModel)]="busca" (keyup.enter)="carregarSaldo(0)" maxlength="60" /></div>
          <div class="col-md-4"><button class="btn btn-sm btn-primary w-100" (click)="carregarSaldo(0)">Buscar</button></div>
        </div></div>
      }
      @let pg = aba() === 'saldo' ? saldo() : alertas();
      <div class="card">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead><tr><th>Ingrediente</th><th class="text-end">Saldo</th><th class="text-end">Mínimo</th><th style="min-width:140px">Nível</th><th class="text-end">Valor em estoque</th><th></th></tr></thead>
            <tbody>
              @for (s of pg?.content ?? []; track s.ingredienteId) {
                <tr>
                  <td><span class="fw-semibold">{{ s.nome }}</span> <span class="small text-body-secondary font-monospace">{{ s.sku }}</span></td>
                  <td class="text-end fw-semibold" [class.text-danger]="s.abaixoMinimo">{{ s.saldo | number: '1.0-3' }} {{ s.unidade }}</td>
                  <td class="text-end">{{ s.estoqueMinimo | number: '1.0-3' }}</td>
                  <td>
                    <div class="progress" style="height: 8px" [title]="nivel(s) + '% do mínimo'">
                      <div class="progress-bar" [class]="s.abaixoMinimo ? 'bg-danger' : nivel(s) < 150 ? 'bg-warning' : 'bg-success'" [style.width.%]="Math.min(100, nivel(s) / 2)"></div>
                    </div>
                  </td>
                  <td class="text-end">{{ s.valorEstoque | currency }}</td>
                  <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-light" title="Ver movimentações" (click)="verMovs(s.ingredienteId)"><i class="bi bi-clock-history"></i></button>
                    @if (s.abaixoMinimo) { <a routerLink="/admin/cotacao" [queryParams]="{ ingrediente: s.ingredienteId }" class="btn btn-sm btn-outline-primary">Cotar</a> }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="empty-state">
                  @if (aba() === 'alertas') { <i class="bi bi-check2-circle text-success"></i>Nenhum ingrediente abaixo do mínimo. } @else { Nenhum ingrediente. }
                </td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
      <app-paginacao [pagina]="pg" (mudou)="aba() === 'saldo' ? carregarSaldo($event) : carregarAlertas($event)" />
    } @else {
      <div class="card p-3 mb-3"><div class="row g-2">
        <div class="col-md-5">
          <select class="form-select form-select-sm" [(ngModel)]="filtroIngrediente" (change)="carregarMovs(0)">
            <option [ngValue]="null">Todos os ingredientes</option>
            @for (i of ingredientes(); track i.id) { <option [ngValue]="i.id">{{ i.nome }}</option> }
          </select>
        </div>
        <div class="col-md-4">
          <select class="form-select form-select-sm" [(ngModel)]="filtroTipo" (change)="carregarMovs(0)">
            <option [ngValue]="null">Todos os tipos</option><option value="ENTRADA">Entradas</option><option value="SAIDA">Saídas</option><option value="ESTORNO">Estornos</option>
          </select>
        </div>
      </div></div>
      <div class="card">
        <div class="table-responsive">
          <table class="table table-sm table-hover align-middle mb-0">
            <thead><tr><th>Data</th><th>Ingrediente</th><th>Tipo</th><th>Motivo</th><th class="text-end">Qtd</th><th class="d-none d-lg-table-cell">Lote / validade</th><th>Referência</th><th class="d-none d-md-table-cell">Usuário</th></tr></thead>
            <tbody>
              @for (m of movs()?.content ?? []; track m.id) {
                <tr>
                  <td class="text-nowrap small">{{ m.createdAt | date: 'dd/MM/yy HH:mm' }}</td>
                  <td>{{ m.ingredienteNome }}</td>
                  <td><span class="badge" [class]="m.tipo === 'SAIDA' ? 'text-bg-danger' : m.tipo === 'ESTORNO' ? 'text-bg-info' : 'text-bg-success'">{{ m.tipo }}</span></td>
                  <td class="small">{{ motivoLabel[m.motivo] }}</td>
                  <td class="text-end text-nowrap">{{ m.tipo === 'SAIDA' ? '−' : '+' }}{{ m.quantidade | number: '1.0-3' }} {{ m.unidade }}</td>
                  <td class="small d-none d-lg-table-cell">{{ m.lote || '—' }} @if (m.validade) { · {{ m.validade | date: 'dd/MM/yy' }} }</td>
                  <td class="small">
                    @if (m.pedidoId) { Pedido #{{ m.pedidoId }} } @else if (m.pedidoCompraId) { Compra #{{ m.pedidoCompraId }} } @else { {{ m.observacao || '—' }} }
                  </td>
                  <td class="small d-none d-md-table-cell">{{ m.usuarioNome }}</td>
                </tr>
              } @empty {
                <tr><td colspan="8" class="empty-state">Nenhuma movimentação.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
      <app-paginacao [pagina]="movs()" (mudou)="carregarMovs($event)" />
    }

    @if (tipoMov(); as tipo) {
      <app-modal [titulo]="tipo === 'SAIDA' ? 'Registrar perda (saída manual)' : 'Entrada manual (ajuste)'" (fechar)="tipoMov.set(null)">
        <form [formGroup]="form" (ngSubmit)="registrar()" id="fmov" class="row g-3">
          <div class="col-12">
            <label class="form-label small fw-semibold" for="ing">Ingrediente</label>
            <select id="ing" class="form-select" formControlName="ingredienteId" [class.is-invalid]="form.controls.ingredienteId.touched && form.controls.ingredienteId.invalid">
              <option [ngValue]="null" disabled>Selecione</option>
              @for (i of ingredientes(); track i.id) { <option [ngValue]="i.id">{{ i.nome }} (saldo {{ i.saldo | number: '1.0-3' }} {{ i.unidadePadrao }})</option> }
            </select>
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="qtd">Quantidade ({{ unidadeSelecionada() }})</label>
            <input id="qtd" type="number" min="0.001" step="any" class="form-control" formControlName="quantidade" [class.is-invalid]="form.controls.quantidade.touched && form.controls.quantidade.invalid" />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="mot">Motivo</label>
            @if (tipo === 'SAIDA') {
              <select id="mot" class="form-select" formControlName="motivo">
                @for (m of motivosPerda; track m.valor) { <option [value]="m.valor">{{ m.label }}</option> }
              </select>
            } @else {
              <input class="form-control" value="Ajuste" disabled />
            }
          </div>
          @if (tipo === 'ENTRADA') {
            <div class="col-md-4"><label class="form-label small fw-semibold" for="lote">Lote</label><input id="lote" class="form-control" formControlName="lote" maxlength="60" /></div>
            <div class="col-md-4"><label class="form-label small fw-semibold" for="val">Validade</label><input id="val" type="date" class="form-control" formControlName="validade" /></div>
            <div class="col-md-4"><label class="form-label small fw-semibold" for="cu">Custo unit. (R$)</label><input id="cu" type="number" min="0" step="0.0001" class="form-control" formControlName="custoUnitario" /></div>
          }
          <div class="col-12"><label class="form-label small fw-semibold" for="obs">Observação</label><input id="obs" class="form-control" formControlName="observacao" maxlength="255" /></div>
        </form>
        <div rodape>
          <button class="btn btn-light" (click)="tipoMov.set(null)">Cancelar</button>
          <button class="btn" [class]="tipo === 'SAIDA' ? 'btn-danger' : 'btn-primary'" type="submit" form="fmov" [disabled]="salvando()">Registrar</button>
        </div>
      </app-modal>
    }
  `,
})
export class EstoquePage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected readonly Math = Math;
  protected readonly aba = signal<Aba>('saldo');
  protected readonly ehAdmin = inject(AuthService).hasRole('ADMIN');
  /** ?aba=ingredientes abre direto o cadastro (o antigo menu "Ingredientes" redireciona para cá). */
  readonly abaParam = input<string>(undefined, { alias: 'aba' });
  protected readonly saldo = signal<Page<Saldo> | null>(null);
  protected readonly alertas = signal<Page<Saldo> | null>(null);
  protected readonly movs = signal<Page<Movimentacao> | null>(null);
  protected readonly ingredientes = signal<Ingrediente[]>([]);
  protected readonly tipoMov = signal<TipoMovimentacao | null>(null);
  protected readonly salvando = signal(false);
  protected readonly motivosPerda = MOTIVOS_PERDA;
  protected readonly motivoLabel = MOTIVO_LABEL;
  protected busca = '';
  protected filtroIngrediente: number | null = null;
  protected filtroTipo: TipoMovimentacao | null = null;

  protected readonly form = this.fb.group({
    ingredienteId: this.fb.control<number | null>(null, Validators.required),
    quantidade: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.001)]),
    motivo: this.fb.nonNullable.control<MotivoMovimentacao>('DESPERDICIO'),
    lote: this.fb.nonNullable.control(''),
    validade: this.fb.nonNullable.control(''),
    custoUnitario: this.fb.control<number | null>(null, Validators.min(0)),
    observacao: this.fb.nonNullable.control('', Validators.maxLength(255)),
  });

  ngOnInit(): void {
    if (this.abaParam() === 'ingredientes' && this.ehAdmin) this.aba.set('ingredientes');
    this.carregarSaldo(0);
    this.carregarAlertas(0);
    this.carregarIngredientes();
  }

  trocar(a: Aba): void {
    this.aba.set(a);
    if (a === 'movimentacoes') this.carregarMovs(0);
    if (a === 'saldo' || a === 'alertas') {
      this.carregarSaldo(0);
      this.carregarAlertas(0);
    }
  }

  carregarSaldo(page: number): void {
    this.api.saldo({ page, size: 15, busca: this.busca, sort: 'nome' }).subscribe({ next: (p) => this.saldo.set(p) });
  }

  carregarAlertas(page: number): void {
    this.api.alertas({ page, size: 15 }).subscribe({ next: (p) => this.alertas.set(p) });
  }

  carregarMovs(page: number): void {
    this.api
      .movimentacoes({ page, size: 20, ingredienteId: this.filtroIngrediente, tipo: this.filtroTipo })
      .subscribe({ next: (p) => this.movs.set(p) });
  }

  private carregarIngredientes(): void {
    this.api.ingredientes({ status: 'ATIVO', size: 200, sort: 'nome' }).subscribe({ next: (p) => this.ingredientes.set(p.content) });
  }

  verMovs(id: number): void {
    this.filtroIngrediente = id;
    this.filtroTipo = null;
    this.trocar('movimentacoes');
  }

  nivel(s: Saldo): number {
    return s.estoqueMinimo > 0 ? Math.round((s.saldo / s.estoqueMinimo) * 100) : 200;
  }

  unidadeSelecionada(): string {
    return this.ingredientes().find((i) => i.id === this.form.controls.ingredienteId.value)?.unidadePadrao ?? '';
  }

  abrirMov(tipo: TipoMovimentacao): void {
    this.form.reset({ ingredienteId: null, quantidade: null, motivo: tipo === 'SAIDA' ? 'DESPERDICIO' : 'AJUSTE', lote: '', validade: '', custoUnitario: null, observacao: '' });
    this.tipoMov.set(tipo);
  }

  registrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const tipo = this.tipoMov()!;
    this.salvando.set(true);
    this.api
      .registrarMovimentacao({
        ingredienteId: v.ingredienteId,
        tipo,
        motivo: tipo === 'SAIDA' ? v.motivo : 'AJUSTE',
        quantidade: v.quantidade,
        lote: v.lote.trim() || null,
        validade: v.validade || null,
        custoUnitario: v.custoUnitario,
        observacao: v.observacao.trim() || null,
      })
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.tipoMov.set(null);
          this.toast.sucesso(tipo === 'SAIDA' ? 'Perda registrada.' : 'Entrada registrada.');
          this.carregarSaldo(this.saldo()?.page ?? 0);
          this.carregarAlertas(0);
          this.carregarIngredientes();
          if (this.aba() === 'movimentacoes') this.carregarMovs(0);
        },
        error: () => this.salvando.set(false),
      });
  }
}
