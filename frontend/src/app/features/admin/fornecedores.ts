import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { UNIDADES_COMPATIVEIS } from '../../core/labels';
import { Fornecedor, FornecedorProduto, Ingrediente, Page, Status, Unidade } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Modal } from '../../shared/modal';
import { Paginacao } from '../../shared/paginacao';

/** RN07: valida CNPJ pelo algoritmo dos dígitos verificadores (o back-end valida de novo). */
export function cnpjValidator(c: AbstractControl): ValidationErrors | null {
  const d = String(c.value ?? '').replace(/\D/g, '');
  if (!d) return null;
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return { cnpj: true };
  const calc = (base: string, pesos: number[]) => {
    const s = base.split('').reduce((acc, n, i) => acc + Number(n) * pesos[i], 0) % 11;
    return s < 2 ? 0 : 11 - s;
  };
  const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d1 = calc(d.slice(0, 12), p1);
  const d2 = calc(d.slice(0, 12) + d1, [6, ...p1]);
  return d.endsWith(`${d1}${d2}`) ? null : { cnpj: true };
}

function mascaraCnpj(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

/** RF-021 (CRUD fornecedores) e RF-022 (catálogo por fornecedor). */
@Component({
  selector: 'app-fornecedores',
  imports: [CurrencyPipe, FormsModule, ReactiveFormsModule, Modal, Paginacao],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
      <div><h1 class="page-title">Fornecedores</h1><div class="page-subtitle">Cadastro e catálogo de preços</div></div>
      <button class="btn btn-primary" (click)="abrir()"><i class="bi bi-plus-lg"></i> Novo fornecedor</button>
    </div>
    <div class="card p-3 mb-3"><div class="row g-2">
      <div class="col-md-6"><input class="form-control form-control-sm" placeholder="Razão social ou CNPJ" [(ngModel)]="busca" (keyup.enter)="carregar(0)" maxlength="60" /></div>
      <div class="col-6 col-md-3">
        <select class="form-select form-select-sm" [(ngModel)]="status" (change)="carregar(0)">
          <option [ngValue]="null">Todos</option><option value="ATIVO">Ativos</option><option value="INATIVO">Inativos</option>
        </select>
      </div>
      <div class="col-6 col-md-3"><button class="btn btn-sm btn-primary w-100" (click)="carregar(0)">Buscar</button></div>
    </div></div>

    <div class="card">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead><tr><th>Razão social</th><th>CNPJ</th><th class="d-none d-md-table-cell">Contato</th><th class="d-none d-lg-table-cell">Categorias</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (f of pagina()?.content ?? []; track f.id) {
              <tr [class.opacity-50]="f.status === 'INATIVO'">
                <td class="fw-semibold">{{ f.razaoSocial }}</td>
                <td class="font-monospace small text-nowrap">{{ f.cnpjFormatado }}</td>
                <td class="small d-none d-md-table-cell">{{ f.telefone }}<br />{{ f.email }}</td>
                <td class="small d-none d-lg-table-cell">{{ f.categoriasProdutos }}</td>
                <td><span class="badge" [class]="f.status === 'ATIVO' ? 'text-bg-success' : 'text-bg-secondary'">{{ f.status }}</span></td>
                <td class="text-end text-nowrap">
                  <button class="btn btn-sm btn-outline-primary" (click)="abrirCatalogo(f)"><i class="bi bi-list-ul"></i> Catálogo</button>
                  <button class="btn btn-sm btn-light" (click)="abrir(f)" title="Editar"><i class="bi bi-pencil"></i></button>
                  @if (f.status === 'ATIVO') {
                    <button class="btn btn-sm btn-light text-danger" (click)="desativar(f)" title="Desativar"><i class="bi bi-slash-circle"></i></button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="empty-state">Nenhum fornecedor.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-paginacao [pagina]="pagina()" (mudou)="carregar($event)" />

    @if (editando() !== undefined) {
      <app-modal [titulo]="editando() ? 'Editar fornecedor' : 'Novo fornecedor'" (fechar)="editando.set(undefined)">
        <form [formGroup]="form" (ngSubmit)="salvar()" id="fforn" class="row g-3">
          <div class="col-12">
            <label class="form-label small fw-semibold" for="rs">Razão social</label>
            <input id="rs" class="form-control" formControlName="razaoSocial" maxlength="160" [class.is-invalid]="form.controls.razaoSocial.touched && form.controls.razaoSocial.invalid" />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="cnpj">CNPJ</label>
            <input id="cnpj" class="form-control font-monospace" formControlName="cnpj" placeholder="00.000.000/0000-00" maxlength="18"
                   (input)="mascarar()" [class.is-invalid]="form.controls.cnpj.touched && form.controls.cnpj.invalid" />
            <div class="invalid-feedback">CNPJ inválido (dígitos verificadores não conferem).</div>
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="tel">Telefone</label>
            <input id="tel" class="form-control" formControlName="telefone" maxlength="20" [class.is-invalid]="form.controls.telefone.touched && form.controls.telefone.invalid" />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="email">E-mail</label>
            <input id="email" type="email" class="form-control" formControlName="email" maxlength="160" [class.is-invalid]="form.controls.email.touched && form.controls.email.invalid" />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="st">Status</label>
            <select id="st" class="form-select" formControlName="status"><option value="ATIVO">Ativo</option><option value="INATIVO">Inativo</option></select>
          </div>
          <div class="col-12">
            <label class="form-label small fw-semibold" for="cats">Categorias de produtos</label>
            <input id="cats" class="form-control" formControlName="categoriasProdutos" maxlength="255" placeholder="Ex.: Hortifruti, laticínios" />
          </div>
        </form>
        <div rodape>
          <button class="btn btn-light" (click)="editando.set(undefined)">Cancelar</button>
          <button class="btn btn-primary" type="submit" form="fforn" [disabled]="salvando()">Salvar</button>
        </div>
      </app-modal>
    }

    @if (catalogoDe(); as f) {
      <app-modal [titulo]="'Catálogo · ' + f.razaoSocial" tamanho="lg" (fechar)="catalogoDe.set(null)">
        <div class="row g-2 align-items-end mb-3">
          <div class="col-md-5">
            <label class="form-label small mb-0" for="cing">Ingrediente</label>
            <select id="cing" class="form-select form-select-sm" [(ngModel)]="novo.ingredienteId" (ngModelChange)="ajustarUnidade()">
              <option [ngValue]="null">Selecione</option>
              @for (i of ingredientes(); track i.id) { <option [ngValue]="i.id">{{ i.nome }} ({{ i.unidadePadrao }})</option> }
            </select>
          </div>
          <div class="col-4 col-md-2">
            <label class="form-label small mb-0" for="cpreco">Preço (R$)</label>
            <input id="cpreco" type="number" min="0.0001" step="0.0001" class="form-control form-control-sm" [(ngModel)]="novo.preco" />
          </div>
          <div class="col-4 col-md-2">
            <label class="form-label small mb-0" for="cun">por</label>
            <select id="cun" class="form-select form-select-sm" [(ngModel)]="novo.unidadeVenda">
              @for (u of unidadesNovo(); track u) { <option [value]="u">{{ u }}</option> }
            </select>
          </div>
          <div class="col-4 col-md-2">
            <label class="form-label small mb-0" for="cprazo">Entrega (dias)</label>
            <input id="cprazo" type="number" min="0" max="60" class="form-control form-control-sm" [(ngModel)]="novo.prazoEntregaDias" />
          </div>
          <div class="col-8 col-md-12 col-lg-3 ms-auto">
            <button class="btn btn-sm btn-primary w-100" [disabled]="!novo.ingredienteId || !(novo.preco > 0)" (click)="salvarProduto(f)">
              <i class="bi bi-plus-lg"></i> Adicionar / atualizar
            </button>
          </div>
        </div>
        <div class="table-responsive">
          <table class="table table-sm align-middle mb-0">
            <thead><tr><th>Ingrediente</th><th class="text-end">Preço</th><th class="text-end">Equivale a</th><th class="text-center">Entrega</th><th></th></tr></thead>
            <tbody>
              @for (p of catalogo(); track p.id) {
                <tr>
                  <td>{{ p.ingredienteNome }}</td>
                  <td class="text-end">{{ p.preco | currency: 'BRL' : 'symbol' : '1.2-4' }} / {{ p.unidadeVenda }}</td>
                  <td class="text-end small text-body-secondary">{{ p.precoPorUnidadePadrao | currency: 'BRL' : 'symbol' : '1.2-4' }} / {{ p.unidadePadrao }}</td>
                  <td class="text-center small">{{ p.prazoEntregaDias }} dia(s)</td>
                  <td class="text-end"><button class="btn btn-sm btn-light text-danger" (click)="removerProduto(f, p)" aria-label="Remover"><i class="bi bi-trash"></i></button></td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="text-center text-body-secondary py-3">Nenhum ingrediente no catálogo.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </app-modal>
    }
  `,
})
export class FornecedoresPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected readonly pagina = signal<Page<Fornecedor> | null>(null);
  protected readonly editando = signal<Fornecedor | null | undefined>(undefined);
  protected readonly catalogoDe = signal<Fornecedor | null>(null);
  protected readonly catalogo = signal<FornecedorProduto[]>([]);
  protected readonly ingredientes = signal<Ingrediente[]>([]);
  protected readonly salvando = signal(false);
  protected busca = '';
  protected status: Status | null = null;
  protected novo: { ingredienteId: number | null; preco: number; unidadeVenda: Unidade; prazoEntregaDias: number } = { ingredienteId: null, preco: 0, unidadeVenda: 'KG', prazoEntregaDias: 2 };

  protected readonly form = this.fb.nonNullable.group({
    razaoSocial: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(160)]],
    cnpj: ['', [Validators.required, cnpjValidator]],
    telefone: ['', Validators.pattern(/^[0-9()+\-\s]{8,20}$/)],
    email: ['', [Validators.email, Validators.maxLength(160)]],
    categoriasProdutos: ['', Validators.maxLength(255)],
    status: ['ATIVO' as Status],
  });

  ngOnInit(): void {
    this.carregar(0);
    this.api.ingredientes({ status: 'ATIVO', size: 200, sort: 'nome' }).subscribe({ next: (p) => this.ingredientes.set(p.content) });
  }

  carregar(page: number): void {
    this.api.fornecedores({ page, size: 15, busca: this.busca, status: this.status }).subscribe({ next: (p) => this.pagina.set(p) });
  }

  abrir(f?: Fornecedor): void {
    this.form.reset({
      razaoSocial: f?.razaoSocial ?? '', cnpj: f?.cnpjFormatado ?? '', telefone: f?.telefone ?? '',
      email: f?.email ?? '', categoriasProdutos: f?.categoriasProdutos ?? '', status: f?.status ?? 'ATIVO',
    });
    this.editando.set(f ?? null);
  }

  mascarar(): void {
    const c = this.form.controls.cnpj;
    c.setValue(mascaraCnpj(c.value), { emitEvent: false });
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.salvando.set(true);
    this.api
      .salvarFornecedor(
        { ...v, razaoSocial: v.razaoSocial.trim(), telefone: v.telefone.trim() || null, email: v.email.trim() || null, categoriasProdutos: v.categoriasProdutos.trim() || null },
        this.editando()?.id,
      )
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.editando.set(undefined);
          this.toast.sucesso('Fornecedor salvo.');
          this.carregar(this.pagina()?.page ?? 0);
        },
        error: () => this.salvando.set(false),
      });
  }

  desativar(f: Fornecedor): void {
    if (!confirm(`Desativar "${f.razaoSocial}"?`)) return;
    this.api.desativarFornecedor(f.id).subscribe({
      next: () => {
        this.toast.sucesso('Fornecedor desativado.');
        this.carregar(this.pagina()?.page ?? 0);
      },
    });
  }

  abrirCatalogo(f: Fornecedor): void {
    this.catalogoDe.set(f);
    this.novo = { ingredienteId: null, preco: 0, unidadeVenda: 'KG', prazoEntregaDias: 2 };
    this.carregarCatalogo(f.id);
  }

  private carregarCatalogo(id: number): void {
    this.api.catalogo(id).subscribe({ next: (p) => this.catalogo.set(p.content) });
  }

  unidadesNovo(): string[] {
    const ing = this.ingredientes().find((i) => i.id === this.novo.ingredienteId);
    return ing ? UNIDADES_COMPATIVEIS[ing.unidadePadrao] : ['KG', 'G', 'L', 'ML', 'UN'];
  }

  ajustarUnidade(): void {
    const opcoes = this.unidadesNovo();
    if (!opcoes.includes(this.novo.unidadeVenda)) this.novo.unidadeVenda = opcoes[opcoes.length - 1] as Unidade;
  }

  salvarProduto(f: Fornecedor): void {
    this.api.salvarProduto(f.id, this.novo).subscribe({
      next: () => {
        this.toast.sucesso('Catálogo atualizado.');
        this.novo = { ingredienteId: null, preco: 0, unidadeVenda: 'KG', prazoEntregaDias: 2 };
        this.carregarCatalogo(f.id);
      },
    });
  }

  removerProduto(f: Fornecedor, p: FornecedorProduto): void {
    if (!confirm(`Remover ${p.ingredienteNome} do catálogo?`)) return;
    this.api.removerProduto(f.id, p.id).subscribe({ next: () => this.carregarCatalogo(f.id) });
  }
}
