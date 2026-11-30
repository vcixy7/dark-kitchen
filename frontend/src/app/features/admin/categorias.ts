import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Categoria, Status } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Modal } from '../../shared/modal';
import { limpar } from '../../shared/utils';

/** RF-009: CRUD de categorias (desativar = exclusão lógica). */
@Component({
  selector: 'app-categorias',
  imports: [ReactiveFormsModule, Modal],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
      <div><h1 class="page-title">Categorias</h1><div class="page-subtitle">Organização do cardápio</div></div>
      <button class="btn btn-primary" (click)="abrir()"><i class="bi bi-plus-lg"></i> Nova categoria</button>
    </div>
    <div class="card">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead><tr><th>Ordem</th><th>Nome</th><th class="d-none d-md-table-cell">Descrição</th><th>Status</th><th class="text-end">Ações</th></tr></thead>
          <tbody>
            @for (c of lista(); track c.id) {
              <tr [class.opacity-50]="c.status === 'INATIVO'">
                <td>{{ c.ordem }}</td>
                <td class="fw-semibold">{{ c.nome }}</td>
                <td class="d-none d-md-table-cell small text-body-secondary">{{ c.descricao }}</td>
                <td><span class="badge" [class]="c.status === 'ATIVO' ? 'text-bg-success' : 'text-bg-secondary'">{{ c.status }}</span></td>
                <td class="text-end text-nowrap">
                  <button class="btn btn-sm btn-light" (click)="abrir(c)" title="Editar"><i class="bi bi-pencil"></i></button>
                  @if (c.status === 'ATIVO') {
                    <button class="btn btn-sm btn-light text-danger" (click)="desativar(c)" title="Desativar"><i class="bi bi-slash-circle"></i></button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="5" class="empty-state">Nenhuma categoria.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (editando() !== undefined) {
      <app-modal [titulo]="editando() ? 'Editar categoria' : 'Nova categoria'" (fechar)="editando.set(undefined)">
        <form [formGroup]="form" (ngSubmit)="salvar()" id="fcat" class="row g-3">
          <div class="col-8">
            <label class="form-label small fw-semibold" for="nome">Nome</label>
            <input id="nome" class="form-control" formControlName="nome" maxlength="80"
                   [class.is-invalid]="form.controls.nome.touched && form.controls.nome.invalid" />
          </div>
          <div class="col-4">
            <label class="form-label small fw-semibold" for="ordem">Ordem</label>
            <input id="ordem" type="number" class="form-control" formControlName="ordem" min="0" />
          </div>
          <div class="col-12">
            <label class="form-label small fw-semibold" for="desc">Descrição</label>
            <input id="desc" class="form-control" formControlName="descricao" maxlength="255" />
          </div>
          <div class="col-12">
            <label class="form-label small fw-semibold" for="st">Status</label>
            <select id="st" class="form-select" formControlName="status">
              <option value="ATIVO">Ativo</option><option value="INATIVO">Inativo</option>
            </select>
          </div>
        </form>
        <div rodape>
          <button class="btn btn-light" (click)="editando.set(undefined)">Cancelar</button>
          <button class="btn btn-primary" type="submit" form="fcat" [disabled]="salvando()">Salvar</button>
        </div>
      </app-modal>
    }
  `,
})
export class CategoriasPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected readonly lista = signal<Categoria[]>([]);
  /** undefined = fechado; null = nova; Categoria = edição */
  protected readonly editando = signal<Categoria | null | undefined>(undefined);
  protected readonly salvando = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    descricao: ['', Validators.maxLength(255)],
    ordem: [0, [Validators.min(0), Validators.max(9999)]],
    status: ['ATIVO' as Status],
  });

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.api.categorias({ sort: ['ordem', 'nome'] }).subscribe({ next: (p) => this.lista.set(p.content) });
  }

  abrir(c?: Categoria): void {
    this.form.reset({ nome: c?.nome ?? '', descricao: c?.descricao ?? '', ordem: c?.ordem ?? this.lista().length + 1, status: c?.status ?? 'ATIVO' });
    this.editando.set(c ?? null);
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.api.salvarCategoria(limpar(this.form.getRawValue()), this.editando()?.id).subscribe({
      next: () => {
        this.salvando.set(false);
        this.editando.set(undefined);
        this.toast.sucesso('Categoria salva.');
        this.carregar();
      },
      error: () => this.salvando.set(false),
    });
  }

  desativar(c: Categoria): void {
    if (!confirm(`Desativar a categoria "${c.nome}"? Os pratos dela somem do cardápio público.`)) return;
    this.api.desativarCategoria(c.id).subscribe({
      next: () => {
        this.toast.sucesso('Categoria desativada.');
        this.carregar();
      },
    });
  }
}
