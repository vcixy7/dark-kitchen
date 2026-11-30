import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Page, Perfil, Status, Usuario } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Modal } from '../../shared/modal';
import { Paginacao } from '../../shared/paginacao';

const SENHA_FORTE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

/** RF-041: ADMIN cria/edita/desativa usuários internos (senha com BCrypt no back-end). */
@Component({
  selector: 'app-usuarios',
  imports: [DatePipe, FormsModule, ReactiveFormsModule, Modal, Paginacao],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
      <div><h1 class="page-title">Usuários</h1><div class="page-subtitle">Equipe interna e clientes cadastrados</div></div>
      <button class="btn btn-primary" (click)="abrir()"><i class="bi bi-person-plus"></i> Novo usuário interno</button>
    </div>
    <div class="card p-3 mb-3"><div class="row g-2">
      <div class="col-md-4">
        <select class="form-select form-select-sm" [(ngModel)]="perfil" (change)="carregar(0)">
          <option [ngValue]="null">Todos os perfis</option>
          <option value="ADMIN">Admin</option><option value="GERENTE">Gerente</option><option value="COZINHEIRO">Cozinheiro</option><option value="CLIENTE">Cliente</option>
        </select>
      </div>
    </div></div>
    <div class="card">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th class="d-none d-md-table-cell">Desde</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (u of pagina()?.content ?? []; track u.id) {
              <tr [class.opacity-50]="u.status === 'INATIVO'">
                <td class="fw-semibold">{{ u.nome }} @if (u.id === auth.usuario()?.id) { <span class="badge text-bg-light">você</span> }</td>
                <td class="small">{{ u.email }}</td>
                <td><span class="badge text-bg-dark">{{ u.perfil }}</span></td>
                <td class="small d-none d-md-table-cell">{{ u.createdAt | date: 'dd/MM/yyyy' }}</td>
                <td><span class="badge" [class]="u.status === 'ATIVO' ? 'text-bg-success' : 'text-bg-secondary'">{{ u.status }}</span></td>
                <td class="text-end text-nowrap">
                  <button class="btn btn-sm btn-light" (click)="abrir(u)" title="Editar"><i class="bi bi-pencil"></i></button>
                  @if (u.status === 'ATIVO' && u.id !== auth.usuario()?.id) {
                    <button class="btn btn-sm btn-light text-danger" (click)="desativar(u)" title="Desativar"><i class="bi bi-slash-circle"></i></button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="empty-state">Nenhum usuário.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
    <app-paginacao [pagina]="pagina()" (mudou)="carregar($event)" />

    @if (editando() !== undefined) {
      <app-modal [titulo]="editando() ? 'Editar usuário' : 'Novo usuário interno'" (fechar)="editando.set(undefined)">
        <form [formGroup]="form" (ngSubmit)="salvar()" id="fusr" class="row g-3">
          <div class="col-12">
            <label class="form-label small fw-semibold" for="nome">Nome</label>
            <input id="nome" class="form-control" formControlName="nome" maxlength="120" [class.is-invalid]="form.controls.nome.touched && form.controls.nome.invalid" />
          </div>
          <div class="col-md-7">
            <label class="form-label small fw-semibold" for="email">E-mail</label>
            <input id="email" type="email" class="form-control" formControlName="email" maxlength="160" [class.is-invalid]="form.controls.email.touched && form.controls.email.invalid" />
          </div>
          <div class="col-md-5">
            <label class="form-label small fw-semibold" for="tel">Telefone</label>
            <input id="tel" class="form-control" formControlName="telefone" maxlength="20" />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="perfil">Perfil</label>
            <select id="perfil" class="form-select" formControlName="perfil">
              @if (editando()?.perfil === 'CLIENTE') {
                <option value="CLIENTE">Cliente</option>
              } @else {
                <option value="GERENTE">Gerente</option><option value="COZINHEIRO">Cozinheiro</option><option value="ADMIN">Admin</option>
              }
            </select>
          </div>
          @if (editando()) {
            <div class="col-md-6">
              <label class="form-label small fw-semibold" for="st">Status</label>
              <select id="st" class="form-select" formControlName="status"><option value="ATIVO">Ativo</option><option value="INATIVO">Inativo</option></select>
            </div>
          }
          <div class="col-12">
            <label class="form-label small fw-semibold" for="senha">{{ editando() ? 'Nova senha (opcional)' : 'Senha inicial' }}</label>
            <input id="senha" type="password" class="form-control" formControlName="senha" autocomplete="new-password"
                   [class.is-invalid]="form.controls.senha.touched && form.controls.senha.invalid" />
            <div class="form-text">Mínimo 8 caracteres, com letras e números. Armazenada com BCrypt.</div>
          </div>
        </form>
        <div rodape>
          <button class="btn btn-light" (click)="editando.set(undefined)">Cancelar</button>
          <button class="btn btn-primary" type="submit" form="fusr" [disabled]="salvando()">Salvar</button>
        </div>
      </app-modal>
    }
  `,
})
export class UsuariosPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected readonly auth = inject(AuthService);
  protected readonly pagina = signal<Page<Usuario> | null>(null);
  protected readonly editando = signal<Usuario | null | undefined>(undefined);
  protected readonly salvando = signal(false);
  protected perfil: Perfil | null = null;

  protected readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    telefone: ['', Validators.pattern(/^[0-9()+\-\s]{8,20}$/)],
    perfil: ['COZINHEIRO' as Perfil, Validators.required],
    status: ['ATIVO' as Status],
    senha: [''],
  });

  ngOnInit(): void {
    this.carregar(0);
  }

  carregar(page: number): void {
    this.api.usuarios({ page, size: 15, perfil: this.perfil }).subscribe({ next: (p) => this.pagina.set(p) });
  }

  abrir(u?: Usuario): void {
    this.form.reset({ nome: u?.nome ?? '', email: u?.email ?? '', telefone: u?.telefone ?? '', perfil: u?.perfil ?? 'COZINHEIRO', status: u?.status ?? 'ATIVO', senha: '' });
    const senha = this.form.controls.senha;
    senha.setValidators(u ? [Validators.pattern(SENHA_FORTE)] : [Validators.required, Validators.pattern(SENHA_FORTE)]);
    senha.updateValueAndValidity();
    this.editando.set(u ?? null);
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const atual = this.editando();
    const corpo = atual
      ? { nome: v.nome.trim(), email: v.email.trim(), telefone: v.telefone.trim() || null, perfil: v.perfil, status: v.status, novaSenha: v.senha || null }
      : { nome: v.nome.trim(), email: v.email.trim(), telefone: v.telefone.trim() || null, perfil: v.perfil, senha: v.senha };
    this.salvando.set(true);
    this.api.salvarUsuario(corpo, atual?.id).subscribe({
      next: () => {
        this.salvando.set(false);
        this.editando.set(undefined);
        this.toast.sucesso('Usuário salvo.');
        this.carregar(this.pagina()?.page ?? 0);
      },
      error: () => this.salvando.set(false),
    });
  }

  desativar(u: Usuario): void {
    if (!confirm(`Desativar ${u.nome}? Ele perde o acesso imediatamente.`)) return;
    this.api.desativarUsuario(u.id).subscribe({
      next: () => {
        this.toast.sucesso('Usuário desativado.');
        this.carregar(this.pagina()?.page ?? 0);
      },
    });
  }
}
