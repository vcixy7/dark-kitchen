import { CurrencyPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, forkJoin, of, switchMap, catchError } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { UNIDADES_COMPATIVEIS } from '../../core/labels';
import { Categoria, CustoResponse, FichaItemRequest, Ingrediente, PratoRequest, StatusPrato, Unidade } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { FoodCostBadge } from '../../shared/food-cost-badge';
import { ImgFallback } from '../../shared/img-fallback';

type ItemForm = FormGroup<{
  ingredienteId: import('@angular/forms').FormControl<number | null>;
  quantidade: import('@angular/forms').FormControl<number | null>;
  unidade: import('@angular/forms').FormControl<Unidade>;
  fatorCorrecao: import('@angular/forms').FormControl<number>;
}>;

/**
 * RF-010 (prato), RF-011 (ficha técnica com FormArray), RF-012 (custo em tempo real calculado no Service),
 * RF-013 (food cost colorido), RF-014 (modo de preparo), RN01 (ATIVO exige ficha), RN08 (FC ≥ 1,0).
 */
@Component({
  selector: 'app-prato-form',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, FoodCostBadge, ImgFallback],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
      <div>
        <a routerLink="/admin/pratos" class="small text-decoration-none"><i class="bi bi-arrow-left"></i> Pratos</a>
        <h1 class="page-title">{{ pratoId() ? 'Editar prato' : 'Novo prato' }}</h1>
      </div>
      <div class="d-flex gap-2">
        <a routerLink="/admin/pratos" class="btn btn-light">Cancelar</a>
        <button class="btn btn-primary" (click)="salvar()" [disabled]="salvando()">
          @if (salvando()) { <span class="spinner-border spinner-border-sm me-1"></span> }
          <i class="bi bi-check2"></i> Salvar prato e ficha
        </button>
      </div>
    </div>

    <form [formGroup]="form" (ngSubmit)="salvar()" class="row g-3">
      <!-- dados do prato -->
      <div class="col-xl-5">
        <div class="card mb-3">
          <div class="card-header">Dados do prato</div>
          <div class="card-body row g-3">
            <div class="col-12">
              <label class="form-label small fw-semibold" for="nome">Nome</label>
              <input id="nome" class="form-control" formControlName="nome" maxlength="120" [class.is-invalid]="inv('nome')" />
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-semibold" for="cat">Categoria</label>
              <select id="cat" class="form-select" formControlName="categoriaId" [class.is-invalid]="inv('categoriaId')">
                <option [ngValue]="null" disabled>Selecione</option>
                @for (c of categorias(); track c.id) { <option [ngValue]="c.id">{{ c.nome }}{{ c.status === 'INATIVO' ? ' (inativa)' : '' }}</option> }
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-semibold" for="status">Status</label>
              <select id="status" class="form-select" formControlName="status">
                <option value="ATIVO">Ativo (aparece no cardápio)</option>
                <option value="PAUSADO">Pausado</option>
                <option value="INATIVO">Inativo</option>
              </select>
            </div>
            <div class="col-6">
              <label class="form-label small fw-semibold" for="preco">Preço de venda (R$)</label>
              <input id="preco" type="number" step="0.01" min="0.01" class="form-control" formControlName="precoVenda" [class.is-invalid]="inv('precoVenda')" />
            </div>
            <div class="col-6">
              <label class="form-label small fw-semibold" for="tempo">Tempo de preparo (min)</label>
              <input id="tempo" type="number" min="1" max="600" class="form-control" formControlName="tempoPreparoMin" [class.is-invalid]="inv('tempoPreparoMin')" />
            </div>
            <div class="col-12">
              <label class="form-label small fw-semibold" for="foto">URL da foto</label>
              <div class="d-flex gap-2 align-items-center">
                <input id="foto" class="form-control" formControlName="fotoUrl" placeholder="https://..." maxlength="500" [class.is-invalid]="inv('fotoUrl')" />
                @if (form.controls.fotoUrl.value) { <img [src]="form.controls.fotoUrl.value" appFallback alt="" class="preview" /> }
              </div>
              <div class="invalid-feedback d-block" [class.d-none]="!inv('fotoUrl')">Use uma URL http(s) válida.</div>
            </div>
            <div class="col-12">
              <label class="form-label small fw-semibold" for="desc">Descrição</label>
              <textarea id="desc" class="form-control" rows="3" formControlName="descricao" maxlength="2000"></textarea>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">Modo de preparo</div>
          <div class="card-body" formGroupName="ficha">
            <textarea class="form-control" rows="7" formControlName="modoPreparo" maxlength="10000"
                      placeholder="1. Separe os ingredientes...&#10;2. ..."></textarea>
          </div>
        </div>
      </div>

      <!-- ficha técnica -->
      <div class="col-xl-7">
        <div class="card mb-3" formGroupName="ficha">
          <div class="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
            <span>Ficha técnica</span>
            <div class="d-flex align-items-center gap-2">
              <label class="small mb-0" for="rend">Rendimento (porções)</label>
              <input id="rend" type="number" min="1" max="1000" class="form-control form-control-sm" style="width: 90px" formControlName="rendimento" />
            </div>
          </div>
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead><tr><th>Ingrediente</th><th style="width:110px">Qtd</th><th style="width:90px">Un</th><th style="width:100px">FC</th><th class="text-end">Custo</th><th></th></tr></thead>
              <tbody formArrayName="itens">
                @for (g of itens.controls; track g; let i = $index) {
                  <tr [formGroupName]="i">
                    <td>
                      <select class="form-select form-select-sm" formControlName="ingredienteId" (change)="ingredienteMudou(i)"
                              [class.is-invalid]="g.controls.ingredienteId.touched && g.controls.ingredienteId.invalid">
                        <option [ngValue]="null" disabled>Selecione</option>
                        @for (ing of ingredientes(); track ing.id) { <option [ngValue]="ing.id">{{ ing.nome }} ({{ ing.unidadePadrao }})</option> }
                      </select>
                    </td>
                    <td><input type="number" min="0.001" step="any" class="form-control form-control-sm" formControlName="quantidade"
                               [class.is-invalid]="g.controls.quantidade.touched && g.controls.quantidade.invalid" /></td>
                    <td>
                      <select class="form-select form-select-sm" formControlName="unidade">
                        @for (u of unidadesDe(g.controls.ingredienteId.value); track u) { <option [value]="u">{{ u }}</option> }
                      </select>
                    </td>
                    <td><input type="number" min="1" max="10" step="0.01" class="form-control form-control-sm" formControlName="fatorCorrecao"
                               [class.is-invalid]="g.controls.fatorCorrecao.invalid" title="Fator de correção (perda no preparo) ≥ 1,0" /></td>
                    <td class="text-end text-nowrap small">{{ custoItem(i) }}</td>
                    <td><button type="button" class="btn btn-sm btn-light text-danger" (click)="remover(i)" aria-label="Remover"><i class="bi bi-trash"></i></button></td>
                  </tr>
                } @empty {
                  <tr><td colspan="6" class="text-center text-body-secondary py-4">Adicione os ingredientes da receita.</td></tr>
                }
              </tbody>
            </table>
          </div>
          <div class="card-body pt-2">
            <button type="button" class="btn btn-sm btn-outline-primary" (click)="adicionar()"><i class="bi bi-plus-lg"></i> Adicionar ingrediente</button>
            <div class="form-text">FC = fator de correção (perda no preparo). Ex.: alface 1,40 · tomate 1,25. Mínimo 1,0.</div>
          </div>
        </div>

        <div class="card custo-card">
          <div class="card-header d-flex justify-content-between align-items-center">
            <span><i class="bi bi-calculator me-1"></i>Custo em tempo real</span>
            @if (calculando()) { <span class="spinner-border spinner-border-sm text-primary"></span> }
          </div>
          <div class="card-body">
            @if (custo(); as c) {
              <div class="row text-center g-2">
                <div class="col-6 col-md-3"><div class="small text-body-secondary">Custo total</div><div class="fw-bold">{{ c.custoTotal | currency }}</div></div>
                <div class="col-6 col-md-3"><div class="small text-body-secondary">Custo/porção</div><div class="fw-bold fs-5">{{ c.custoPorcao | currency }}</div></div>
                <div class="col-6 col-md-3"><div class="small text-body-secondary">Preço</div><div class="fw-bold">{{ (form.controls.precoVenda.value ?? 0) | currency }}</div></div>
                <div class="col-6 col-md-3"><div class="small text-body-secondary">Food cost</div><div class="fs-5"><app-food-cost [valor]="c.foodCost" [faixa]="c.faixa" /></div></div>
              </div>
              @if (c.alerta) {
                <div class="alert alert-danger py-2 small mt-3 mb-0"><i class="bi bi-exclamation-triangle me-1"></i>{{ c.alerta }}</div>
              }
              @if (margem() !== null) {
                <div class="small text-body-secondary mt-2 text-center">Margem bruta por porção: <strong>{{ margem() | currency }}</strong>
                  · preço sugerido p/ 30%: <strong>{{ c.custoPorcao / 0.3 | currency }}</strong></div>
              }
            } @else {
              <div class="text-body-secondary small text-center">Preencha os ingredientes para ver o custo. O cálculo é feito no servidor:
                <code>custo = Σ(qtd × FC × custo unitário) ÷ rendimento</code></div>
            }
          </div>
        </div>
      </div>
    </form>
  `,
  styles: `
    .preview { width: 44px; height: 44px; object-fit: cover; border-radius: 8px; }
    .custo-card { border-color: #f6c6cb; background: linear-gradient(180deg, #fff, #fffafa); }
  `,
})
export class PratoFormPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input<string>();
  protected readonly pratoId = computed(() => {
    const n = Number(this.id());
    return Number.isInteger(n) && n > 0 ? n : null;
  });

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly ingredientes = signal<Ingrediente[]>([]);
  protected readonly custo = signal<CustoResponse | null>(null);
  protected readonly calculando = signal(false);
  protected readonly salvando = signal(false);
  protected readonly margem = computed(() => {
    const c = this.custo();
    const preco = this.precoAtual();
    return c && preco ? preco - c.custoPorcao : null;
  });
  private readonly precoAtual = signal<number | null>(null);

  protected readonly form = this.fb.group({
    nome: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]),
    categoriaId: this.fb.control<number | null>(null, Validators.required),
    descricao: this.fb.nonNullable.control('', Validators.maxLength(2000)),
    fotoUrl: this.fb.nonNullable.control('', [Validators.maxLength(500), Validators.pattern(/^(https?:\/\/\S+)?$/)]),
    precoVenda: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    tempoPreparoMin: this.fb.control<number | null>(15, [Validators.required, Validators.min(1), Validators.max(600)]),
    status: this.fb.nonNullable.control<StatusPrato>('ATIVO'),
    ficha: this.fb.group({
      rendimento: this.fb.nonNullable.control(1, [Validators.required, Validators.min(1), Validators.max(1000)]),
      modoPreparo: this.fb.nonNullable.control('', Validators.maxLength(10000)),
      itens: this.fb.array<ItemForm>([]),
    }),
  });

  get itens(): FormArray<ItemForm> {
    return this.form.controls.ficha.controls.itens;
  }

  constructor() {
    // RF-012: recalcula o custo no back-end (Service) sempre que a ficha ou o preço mudam
    this.form.valueChanges
      .pipe(
        debounceTime(400),
        switchMap(() => {
          this.precoAtual.set(this.form.controls.precoVenda.value);
          const itens = this.itensValidos();
          if (itens.length === 0) {
            this.custo.set(null);
            return of(null);
          }
          this.calculando.set(true);
          return this.api
            .simularCusto({
              precoVenda: this.form.controls.precoVenda.value,
              rendimento: this.form.controls.ficha.controls.rendimento.value || 1,
              itens,
            })
            .pipe(catchError(() => of(null)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((c) => {
        this.calculando.set(false);
        if (c) this.custo.set(c);
      });
  }

  ngOnInit(): void {
    const id = this.pratoId();
    forkJoin({
      categorias: this.api.categorias(),
      ingredientes: this.api.ingredientes({ status: 'ATIVO', size: 200, sort: 'nome' }),
    }).subscribe({
      next: ({ categorias, ingredientes }) => {
        this.categorias.set(categorias.content);
        this.ingredientes.set(ingredientes.content);
        if (id) this.carregarPrato(id);
        else this.adicionar();
      },
    });
  }

  private carregarPrato(id: number): void {
    this.api.prato(id).subscribe({
      next: (p) => {
        this.form.patchValue({
          nome: p.nome,
          categoriaId: p.categoriaId,
          descricao: p.descricao ?? '',
          fotoUrl: p.fotoUrl ?? '',
          precoVenda: p.precoVenda,
          tempoPreparoMin: p.tempoPreparoMin,
          status: p.status,
        });
        if (p.possuiFicha) {
          this.api.ficha(id).subscribe({
            next: (f) => {
              this.itens.clear();
              // garante que ingredientes inativos usados na ficha apareçam no select
              const faltando = f.itens.filter((i) => !this.ingredientes().some((x) => x.id === i.ingredienteId));
              if (faltando.length) {
                this.ingredientes.update((l) => [
                  ...l,
                  ...faltando.map((i) => ({ id: i.ingredienteId, nome: i.ingredienteNome + ' (inativo)', sku: i.ingredienteSku,
                    unidadePadrao: i.unidade, estoqueMinimo: 0, custoUnitario: 0, status: 'INATIVO' as const, saldo: 0 })),
                ]);
              }
              f.itens.forEach((i) => this.itens.push(this.novoItem(i)));
              this.form.controls.ficha.patchValue({ rendimento: f.rendimento, modoPreparo: f.modoPreparo ?? '' });
              this.custo.set(f.custo);
            },
          });
        }
      },
    });
  }

  private novoItem(v?: Partial<FichaItemRequest>): ItemForm {
    return this.fb.group({
      ingredienteId: this.fb.control<number | null>(v?.ingredienteId ?? null, Validators.required),
      quantidade: this.fb.control<number | null>(v?.quantidade ?? null, [Validators.required, Validators.min(0.001)]),
      unidade: this.fb.nonNullable.control<Unidade>(v?.unidade ?? 'G', Validators.required),
      // RN08: fator de correção ≥ 1,0
      fatorCorrecao: this.fb.nonNullable.control(v?.fatorCorrecao ?? 1, [Validators.required, Validators.min(1), Validators.max(10)]),
    });
  }

  adicionar(): void {
    this.itens.push(this.novoItem());
  }

  remover(i: number): void {
    this.itens.removeAt(i);
  }

  ingredienteMudou(i: number): void {
    const g = this.itens.at(i);
    const ing = this.ingredientes().find((x) => x.id === g.controls.ingredienteId.value);
    if (ing) g.controls.unidade.setValue(ing.unidadePadrao);
  }

  unidadesDe(ingredienteId: number | null): string[] {
    const ing = this.ingredientes().find((x) => x.id === ingredienteId);
    return ing ? UNIDADES_COMPATIVEIS[ing.unidadePadrao] : ['G', 'KG', 'ML', 'L', 'UN'];
  }

  custoItem(i: number): string {
    const id = this.itens.at(i).controls.ingredienteId.value;
    const c = this.custo()?.itens.find((x) => x.ingredienteId === id);
    return c ? c.custo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—';
  }

  inv(campo: 'nome' | 'categoriaId' | 'precoVenda' | 'tempoPreparoMin' | 'fotoUrl'): boolean {
    const c = this.form.controls[campo];
    return c.touched && c.invalid;
  }

  private itensValidos(): FichaItemRequest[] {
    return this.itens.controls
      .filter((g) => g.valid)
      .map((g) => ({
        ingredienteId: g.controls.ingredienteId.value!,
        quantidade: Number(g.controls.quantidade.value),
        unidade: g.controls.unidade.value,
        fatorCorrecao: Number(g.controls.fatorCorrecao.value),
      }));
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.aviso('Verifique os campos destacados.');
      return;
    }
    const v = this.form.getRawValue();
    const itens = this.itensValidos();
    if (v.status === 'ATIVO' && itens.length === 0) {
      this.toast.aviso('RN01: para ficar ATIVO o prato precisa de ficha técnica com pelo menos 1 ingrediente.');
      return;
    }
    const req: PratoRequest = {
      categoriaId: v.categoriaId!,
      nome: v.nome.trim(),
      descricao: v.descricao.trim() || null,
      fotoUrl: v.fotoUrl.trim() || null,
      precoVenda: Number(v.precoVenda),
      tempoPreparoMin: Number(v.tempoPreparoMin),
      status: v.status,
      ficha: itens.length
        ? { rendimento: v.ficha.rendimento, modoPreparo: v.ficha.modoPreparo.trim() || null, itens }
        : null,
    };
    this.salvando.set(true);
    this.api.salvarPrato(req, this.pratoId() ?? undefined).subscribe({
      next: (p) => {
        this.salvando.set(false);
        const fc = p.foodCost !== null ? ` · food cost ${p.foodCost.toLocaleString('pt-BR')}%` : '';
        this.toast.sucesso(`Prato "${p.nome}" salvo${fc}.`);
        if (p.faixaFoodCost === 'VERMELHO') this.toast.aviso('Food cost acima de 35%. Revise o preço ou a ficha.');
        this.router.navigateByUrl('/admin/pratos');
      },
      error: () => this.salvando.set(false),
    });
  }
}
