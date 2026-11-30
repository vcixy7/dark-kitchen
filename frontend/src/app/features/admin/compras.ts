import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { STATUS_COMPRA } from '../../core/labels';
import { Compra, Fornecedor, FornecedorProduto, Page, StatusCompra } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Modal } from '../../shared/modal';
import { Paginacao } from '../../shared/paginacao';

type ItemCompraForm = FormGroup<{
  ingredienteId: FormControl<number | null>;
  quantidade: FormControl<number | null>;
  precoUnitario: FormControl<number | null>;
}>;

/** RF-024 (pedido de compra RASCUNHO > ENVIADO > RECEBIDO) e RF-025 (recebimento com entrada no estoque). */
@Component({
  selector: 'app-compras',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, FormsModule, ReactiveFormsModule, Modal, Paginacao],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
      <div><h1 class="page-title">Compras</h1><div class="page-subtitle">Pedidos de compra aos fornecedores</div></div>
      <button class="btn btn-primary" (click)="nova()"><i class="bi bi-plus-lg"></i> Nova compra</button>
    </div>

    <div class="card p-3 mb-3"><div class="row g-2">
      <div class="col-6 col-md-3">
        <select class="form-select form-select-sm" [(ngModel)]="filtroStatus" (change)="carregar(0)">
          <option [ngValue]="null">Todos status</option>
          <option value="RASCUNHO">Rascunho</option><option value="ENVIADO">Enviado</option><option value="RECEBIDO">Recebido</option><option value="CANCELADO">Cancelado</option>
        </select>
      </div>
      <div class="col-6 col-md-4">
        <select class="form-select form-select-sm" [(ngModel)]="filtroFornecedor" (change)="carregar(0)">
          <option [ngValue]="null">Todos fornecedores</option>
          @for (f of fornecedores(); track f.id) { <option [ngValue]="f.id">{{ f.razaoSocial }}</option> }
        </select>
      </div>
    </div></div>

    <div class="card">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead><tr><th>#</th><th>Data</th><th>Fornecedor</th><th>Status</th><th class="text-end">Total</th><th class="d-none d-md-table-cell">Criado por</th><th></th></tr></thead>
          <tbody>
            @for (c of pagina()?.content ?? []; track c.id) {
              <tr>
                <td class="fw-semibold">{{ c.id }}</td>
                <td class="text-nowrap">{{ c.createdAt | date: 'dd/MM/yy HH:mm' }}</td>
                <td>{{ c.fornecedorNome }}</td>
                <td><span class="badge text-bg-{{ corStatus[c.status] }}">{{ c.status }}</span></td>
                <td class="text-end">{{ c.valorTotal | currency }}</td>
                <td class="small d-none d-md-table-cell">{{ c.usuarioNome }}</td>
                <td class="text-end"><button class="btn btn-sm btn-light" (click)="abrirDetalhe(c.id)"><i class="bi bi-eye"></i></button></td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="empty-state">Nenhuma compra.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-paginacao [pagina]="pagina()" (mudou)="carregar($event)" />

    <!-- formulário (criar/editar rascunho) -->
    @if (editando() !== undefined) {
      <app-modal [titulo]="editando() ? 'Editar compra #' + editando()!.id : 'Nova compra'" tamanho="lg" (fechar)="editando.set(undefined)">
        <form [formGroup]="form" id="fcompra" (ngSubmit)="salvar()">
          <div class="row g-3 mb-3">
            <div class="col-md-6">
              <label class="form-label small fw-semibold" for="forn">Fornecedor</label>
              <select id="forn" class="form-select" formControlName="fornecedorId" (change)="fornecedorMudou()"
                      [class.is-invalid]="form.controls.fornecedorId.touched && form.controls.fornecedorId.invalid">
                <option [ngValue]="null" disabled>Selecione</option>
                @for (f of fornecedoresAtivos(); track f.id) { <option [ngValue]="f.id">{{ f.razaoSocial }}</option> }
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-semibold" for="obs">Observações</label>
              <input id="obs" class="form-control" formControlName="observacoes" maxlength="500" />
            </div>
          </div>
          @if (!form.controls.fornecedorId.value) {
            <div class="alert alert-light border text-center small mb-0"><i class="bi bi-truck me-1"></i>Selecione o fornecedor para ver os produtos que ele vende.</div>
          } @else if (catalogo().length === 0) {
            <div class="alert alert-warning small mb-0">Este fornecedor ainda não tem produtos no catálogo. Cadastre em <strong>Fornecedores → Catálogo</strong>.</div>
          } @else {
          <table class="table table-sm align-middle">
            <thead><tr><th>Produto do fornecedor</th><th style="width:130px">Qtd (un. padrão)</th><th style="width:140px">Preço unit.</th><th class="text-end">Subtotal</th><th></th></tr></thead>
            <tbody formArrayName="itens">
              @for (g of itens.controls; track g; let i = $index) {
                <tr [formGroupName]="i">
                  <td>
                    <select class="form-select form-select-sm" formControlName="ingredienteId" (change)="precoSugerido(i, true)">
                      <option [ngValue]="null" disabled>Selecione</option>
                      @for (p of catalogo(); track p.id) {
                        <option [ngValue]="p.ingredienteId">{{ p.ingredienteNome }} · {{ p.preco | currency: 'BRL' : 'symbol' : '1.2-4' }}/{{ p.unidadeVenda }} · {{ p.prazoEntregaDias }}d</option>
                      }
                    </select>
                  </td>
                  <td><input type="number" min="0.001" step="any" class="form-control form-control-sm" formControlName="quantidade"
                             [class.is-invalid]="g.controls.quantidade.touched && g.controls.quantidade.invalid" /></td>
                  <td><input type="number" min="0" step="0.0001" class="form-control form-control-sm" formControlName="precoUnitario" placeholder="do catálogo" /></td>
                  <td class="text-end small">{{ subtotal(i) | currency }}</td>
                  <td><button type="button" class="btn btn-sm btn-light text-danger" (click)="itens.removeAt(i)" aria-label="Remover"><i class="bi bi-trash"></i></button></td>
                </tr>
              }
            </tbody>
          </table>
          <div class="d-flex justify-content-between align-items-center">
            <button type="button" class="btn btn-sm btn-outline-primary" (click)="addItem()"><i class="bi bi-plus-lg"></i> Item</button>
            <div class="text-end">
              <div>Total estimado: <strong>{{ totalForm() | currency }}</strong></div>
              @if (prazoForm() !== null) { <div class="small text-body-secondary"><i class="bi bi-clock"></i> entrega em até {{ prazoForm() }} dia(s)</div> }
            </div>
          </div>
          <div class="form-text">Só aparecem os produtos do catálogo deste fornecedor. Quantidade e preço na unidade padrão do ingrediente (o preço vem do catálogo e pode ser ajustado se você negociar outro valor).</div>
          }
        </form>
        <div rodape>
          <button class="btn btn-light" (click)="editando.set(undefined)">Cancelar</button>
          <button class="btn btn-primary" type="submit" form="fcompra" [disabled]="salvando()">Salvar rascunho</button>
        </div>
      </app-modal>
    }

    <!-- detalhe / ações -->
    @if (detalhe(); as c) {
      <app-modal [titulo]="'Compra #' + c.id + ' · ' + c.fornecedorNome" tamanho="lg" (fechar)="detalhe.set(null)">
        <div class="d-flex justify-content-between mb-3">
          <span class="badge fs-6 text-bg-{{ corStatus[c.status] }}">{{ c.status }}</span>
          <span class="small text-body-secondary">Criada em {{ c.createdAt | date: 'dd/MM/yy HH:mm' }} por {{ c.usuarioNome }}
            @if (c.recebidoEm) { · recebida em {{ c.recebidoEm | date: 'dd/MM/yy HH:mm' }} }</span>
        </div>
        <div class="table-responsive">
          <table class="table table-sm align-middle">
            <thead><tr><th>Ingrediente</th><th class="text-end">Qtd</th><th class="text-end">Preço unit.</th><th class="text-end">Subtotal</th>
              @if (c.status === 'ENVIADO') { <th>Lote</th><th>Validade</th> }</tr></thead>
            <tbody>
              @for (i of c.itens; track i.id) {
                <tr>
                  <td>{{ i.ingredienteNome }}</td>
                  <td class="text-end">{{ i.quantidade | number: '1.0-3' }} {{ i.unidade }}</td>
                  <td class="text-end">{{ i.precoUnitario | currency: 'BRL' : 'symbol' : '1.2-4' }}</td>
                  <td class="text-end">{{ i.subtotal | currency }}</td>
                  @if (c.status === 'ENVIADO') {
                    <td><input class="form-control form-control-sm" maxlength="60" [(ngModel)]="recebimento[i.id].lote" /></td>
                    <td><input type="date" class="form-control form-control-sm" [(ngModel)]="recebimento[i.id].validade" /></td>
                  }
                </tr>
              }
            </tbody>
            <tfoot><tr><th colspan="3" class="text-end">Total</th><th class="text-end">{{ c.valorTotal | currency }}</th></tr></tfoot>
          </table>
        </div>
        @if (c.observacoes) { <p class="small"><strong>Obs.:</strong> {{ c.observacoes }}</p> }
        @if (c.status === 'ENVIADO') {
          <div class="alert alert-info small mb-0">Ao registrar o recebimento: entra no estoque, o custo unitário de cada ingrediente é atualizado para o preço desta compra e o food cost dos pratos é recalculado.</div>
        }
        <div rodape>
          @if (c.status === 'RASCUNHO' || c.status === 'ENVIADO') {
            <button class="btn btn-outline-danger me-auto" (click)="cancelar(c)">Cancelar compra</button>
          }
          @if (c.status === 'RASCUNHO') {
            <button class="btn btn-light" (click)="editar(c)"><i class="bi bi-pencil"></i> Editar</button>
            <button class="btn btn-primary" (click)="enviar(c)"><i class="bi bi-send"></i> Enviar ao fornecedor</button>
          }
          @if (c.status === 'ENVIADO') {
            <button class="btn btn-success" (click)="receber(c)"><i class="bi bi-box-arrow-in-down"></i> Registrar recebimento</button>
          }
        </div>
      </app-modal>
    }
  `,
})
export class ComprasPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  // query params vindos da cotação
  readonly novaParam = input<string>(undefined, { alias: 'nova' });
  readonly fornecedorParam = input<string>(undefined, { alias: 'fornecedor' });
  readonly ingredienteParam = input<string>(undefined, { alias: 'ingrediente' });

  protected readonly pagina = signal<Page<Compra> | null>(null);
  protected readonly fornecedores = signal<Fornecedor[]>([]);
  protected readonly fornecedoresAtivos = computed(() => this.fornecedores().filter((f) => f.status === 'ATIVO'));
  protected readonly catalogo = signal<FornecedorProduto[]>([]);
  protected readonly editando = signal<Compra | null | undefined>(undefined);
  protected readonly detalhe = signal<Compra | null>(null);
  protected readonly salvando = signal(false);
  protected readonly corStatus = STATUS_COMPRA;
  protected recebimento: Record<number, { lote: string; validade: string }> = {};
  protected filtroStatus: StatusCompra | null = null;
  protected filtroFornecedor: number | null = null;
  private readonly versao = signal(0);

  protected readonly form = this.fb.group({
    fornecedorId: this.fb.control<number | null>(null, Validators.required),
    observacoes: this.fb.nonNullable.control('', Validators.maxLength(500)),
    itens: this.fb.array<ItemCompraForm>([]),
  });

  get itens(): FormArray<ItemCompraForm> {
    return this.form.controls.itens;
  }

  protected readonly totalForm = computed(() => {
    this.versao();
    return this.itens.controls.reduce((s, _, i) => s + this.subtotal(i), 0);
  });

  constructor() {
    this.form.valueChanges.subscribe(() => this.versao.update((v) => v + 1));
  }

  ngOnInit(): void {
    this.api.fornecedores({ size: 200, sort: 'razaoSocial' }).subscribe({ next: (p) => this.fornecedores.set(p.content) });
    if (this.novaParam()) this.novaComParametros();
    this.carregar(0);
  }

  carregar(page: number): void {
    this.api
      .compras({ page, size: 15, status: this.filtroStatus, fornecedorId: this.filtroFornecedor })
      .subscribe({ next: (p) => this.pagina.set(p) });
  }

  private novoItem(ingredienteId: number | null = null, quantidade: number | null = null, preco: number | null = null): ItemCompraForm {
    return this.fb.group({
      ingredienteId: this.fb.control<number | null>(ingredienteId, Validators.required),
      quantidade: this.fb.control<number | null>(quantidade, [Validators.required, Validators.min(0.001)]),
      precoUnitario: this.fb.control<number | null>(preco, Validators.min(0)),
    });
  }

  nova(): void {
    this.form.reset({ fornecedorId: null, observacoes: '' });
    this.itens.clear();
    this.itens.push(this.novoItem());
    this.catalogo.set([]);
    this.editando.set(null);
  }

  private novaComParametros(): void {
    this.nova();
    const f = Number(this.fornecedorParam());
    const ing = Number(this.ingredienteParam());
    if (f) {
      this.form.controls.fornecedorId.setValue(f);
      this.api.catalogo(f).subscribe({
        next: (p) => {
          this.catalogo.set(p.content);
          if (ing) {
            this.itens.at(0).patchValue({ ingredienteId: ing });
            this.precoSugerido(0);
          }
        },
      });
    }
  }

  editar(c: Compra): void {
    this.detalhe.set(null);
    this.form.reset({ fornecedorId: c.fornecedorId, observacoes: c.observacoes ?? '' });
    this.itens.clear();
    c.itens.forEach((i) => this.itens.push(this.novoItem(i.ingredienteId, i.quantidade, i.precoUnitario)));
    this.api.catalogo(c.fornecedorId).subscribe({ next: (p) => this.catalogo.set(p.content) });
    this.editando.set(c);
  }

  addItem(): void {
    this.itens.push(this.novoItem());
  }

  /** Ao trocar o fornecedor, só ficam os itens que ele vende (com o preço dele). */
  fornecedorMudou(): void {
    const id = this.form.controls.fornecedorId.value;
    if (!id) return;
    this.api.catalogo(id).subscribe({
      next: (p) => {
        this.catalogo.set(p.content);
        const vende = new Set(p.content.map((x) => x.ingredienteId));
        let removidos = 0;
        for (let i = this.itens.length - 1; i >= 0; i--) {
          const ing = this.itens.at(i).controls.ingredienteId.value;
          if (ing !== null && !vende.has(ing)) {
            this.itens.removeAt(i);
            removidos++;
          }
        }
        if (removidos) this.toast.aviso(`${removidos} item(ns) removido(s): não são vendidos por este fornecedor.`);
        if (this.itens.length === 0) this.itens.push(this.novoItem());
        this.itens.controls.forEach((_, i) => this.precoSugerido(i, true));
      },
    });
  }

  /** Maior prazo de entrega entre os itens escolhidos. */
  protected readonly prazoForm = computed(() => {
    this.versao();
    const prazos = this.itens.controls
      .map((g) => this.catalogo().find((p) => p.ingredienteId === g.controls.ingredienteId.value)?.prazoEntregaDias)
      .filter((x): x is number => x !== undefined);
    return prazos.length ? Math.max(...prazos) : null;
  });

  precoSugerido(i: number, forcar = false): void {
    const g = this.itens.at(i);
    const p = this.catalogo().find((x) => x.ingredienteId === g.controls.ingredienteId.value);
    if (p && (forcar || g.controls.precoUnitario.value === null)) {
      g.controls.precoUnitario.setValue(Number(p.precoPorUnidadePadrao));
    }
  }

  subtotal(i: number): number {
    const g = this.itens.at(i);
    if (!g) return 0;
    const qtd = Number(g.controls.quantidade.value) || 0;
    let preco = g.controls.precoUnitario.value;
    if (preco === null) {
      preco = this.catalogo().find((x) => x.ingredienteId === g.controls.ingredienteId.value)?.precoPorUnidadePadrao ?? 0;
    }
    return Math.round(qtd * Number(preco) * 100) / 100;
  }

  salvar(): void {
    if (this.form.invalid || this.itens.length === 0) {
      this.form.markAllAsTouched();
      this.toast.aviso('Selecione o fornecedor e ao menos um item válido.');
      return;
    }
    const v = this.form.getRawValue();
    this.salvando.set(true);
    this.api
      .salvarCompra(
        {
          fornecedorId: v.fornecedorId,
          observacoes: v.observacoes.trim() || null,
          itens: v.itens.map((i) => ({ ingredienteId: i.ingredienteId, quantidade: i.quantidade, precoUnitario: i.precoUnitario })),
        },
        this.editando()?.id,
      )
      .subscribe({
        next: (c) => {
          this.salvando.set(false);
          this.editando.set(undefined);
          this.toast.sucesso(`Compra #${c.id} salva como rascunho.`);
          this.carregar(0);
          this.mostrar(c);
        },
        error: () => this.salvando.set(false),
      });
  }

  abrirDetalhe(id: number): void {
    this.api.compra(id).subscribe({ next: (c) => this.mostrar(c) });
  }

  private mostrar(c: Compra): void {
    this.recebimento = Object.fromEntries(c.itens.map((i) => [i.id, { lote: '', validade: '' }]));
    this.detalhe.set(c);
  }

  enviar(c: Compra): void {
    this.api.enviarCompra(c.id).subscribe({
      next: (r) => {
        this.toast.sucesso(`Compra #${r.id} enviada ao fornecedor.`);
        this.mostrar(r);
        this.carregar(this.pagina()?.page ?? 0);
      },
    });
  }

  receber(c: Compra): void {
    const itens = c.itens.map((i) => ({
      itemId: i.id,
      lote: this.recebimento[i.id]?.lote?.trim() || null,
      validade: this.recebimento[i.id]?.validade || null,
    }));
    this.api.receberCompra(c.id, itens).subscribe({
      next: (r) => {
        this.toast.sucesso(`Compra #${r.id} recebida: estoque e custos atualizados.`);
        this.mostrar(r);
        this.carregar(this.pagina()?.page ?? 0);
      },
    });
  }

  cancelar(c: Compra): void {
    if (!confirm(`Cancelar a compra #${c.id}?`)) return;
    this.api.cancelarCompra(c.id).subscribe({
      next: () => {
        this.toast.sucesso('Compra cancelada.');
        this.detalhe.set(null);
        this.carregar(this.pagina()?.page ?? 0);
      },
    });
  }
}
