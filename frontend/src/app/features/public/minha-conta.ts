import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-minha-conta',
  imports: [ReactiveFormsModule],
  template: `
    <div class="container py-4" style="max-width: 760px">
      <h1 class="page-title mb-3"><i class="bi bi-person-circle me-2 text-primary"></i>Minha conta</h1>
      <div class="card mb-3">
        <div class="card-header">Dados pessoais</div>
        <form class="card-body row g-3" [formGroup]="perfil" (ngSubmit)="salvarPerfil()">
          <div class="col-12">
            <label class="form-label small fw-semibold">E-mail</label>
            <input class="form-control" [value]="auth.usuario()?.email" disabled />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="nome">Nome</label>
            <input id="nome" class="form-control" formControlName="nome" maxlength="120" />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="tel">Telefone</label>
            <input id="tel" class="form-control" formControlName="telefone" maxlength="20" />
          </div>
          <div class="col-12">
            <label class="form-label small fw-semibold" for="end">Endereço</label>
            <input id="end" class="form-control" formControlName="endereco" maxlength="255" />
          </div>
          <div class="col-12 text-end">
            <button class="btn btn-primary" [disabled]="perfil.invalid || salvando()">Salvar</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-header">Alterar senha</div>
        <form class="card-body row g-3" [formGroup]="senha" (ngSubmit)="alterarSenha()">
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="atual">Senha atual</label>
            <input id="atual" type="password" class="form-control" formControlName="senhaAtual" autocomplete="current-password" />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="nova">Nova senha</label>
            <input id="nova" type="password" class="form-control" formControlName="novaSenha" autocomplete="new-password"
                   [class.is-invalid]="senha.controls.novaSenha.touched && senha.controls.novaSenha.invalid" />
            <div class="form-text">Mínimo 8 caracteres, com letras e números.</div>
          </div>
          <div class="col-12 text-end">
            <button class="btn btn-outline-primary" [disabled]="senha.invalid || salvando()">Alterar senha</button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class MinhaContaPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  protected readonly salvando = signal(false);

  protected readonly perfil = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    telefone: ['', Validators.pattern(/^[0-9()+\-\s]{8,20}$/)],
    endereco: ['', Validators.maxLength(255)],
  });

  protected readonly senha = this.fb.nonNullable.group({
    senhaAtual: ['', Validators.required],
    novaSenha: ['', [Validators.required, Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/)]],
  });

  ngOnInit(): void {
    this.auth.me().subscribe({
      next: (u) => this.perfil.patchValue({ nome: u.nome, telefone: u.telefone ?? '', endereco: u.endereco ?? '' }),
    });
  }

  salvarPerfil(): void {
    const v = this.perfil.getRawValue();
    this.salvando.set(true);
    this.auth
      .atualizarPerfil({ nome: v.nome.trim(), telefone: v.telefone.trim() || null, endereco: v.endereco.trim() || null })
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.toast.sucesso('Dados atualizados.');
        },
        error: () => this.salvando.set(false),
      });
  }

  alterarSenha(): void {
    const v = this.senha.getRawValue();
    this.salvando.set(true);
    this.auth.alterarSenha(v.senhaAtual, v.novaSenha).subscribe({
      next: () => {
        this.salvando.set(false);
        this.senha.reset();
        this.toast.sucesso('Senha alterada.');
      },
      error: () => this.salvando.set(false),
    });
  }
}
