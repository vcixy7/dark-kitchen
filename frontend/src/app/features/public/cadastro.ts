import { Component, inject, input, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';

const SENHA_FORTE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
const TELEFONE = /^[0-9()+\-\s]{8,20}$/;

function senhasIguais(group: AbstractControl): ValidationErrors | null {
  const s = group.get('senha')?.value;
  const c = group.get('confirmacao')?.value;
  return s && c && s !== c ? { senhasDiferentes: true } : null;
}

/** RF-004 / RF-039: cadastro público de cliente. */
@Component({
  selector: 'app-cadastro',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container py-4 py-md-5" style="max-width: 620px">
      <div class="card p-4 p-md-5">
        <h1 class="h3 fw-bold mb-1">Crie sua conta</h1>
        <p class="text-body-secondary mb-4">Leva menos de um minuto.</p>

        <form [formGroup]="form" (ngSubmit)="cadastrar()" novalidate class="row g-3">
          <div class="col-12">
            <label class="form-label small fw-semibold" for="nome">Nome completo</label>
            <input id="nome" class="form-control" formControlName="nome" autocomplete="name" maxlength="120" [class.is-invalid]="inv('nome')" />
            <div class="invalid-feedback">Informe seu nome.</div>
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="email">E-mail</label>
            <input id="email" type="email" class="form-control" formControlName="email" autocomplete="email" maxlength="160" [class.is-invalid]="inv('email')" />
            <div class="invalid-feedback">E-mail inválido.</div>
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="tel">Telefone</label>
            <input id="tel" class="form-control" formControlName="telefone" autocomplete="tel" placeholder="(11) 91234-5678" maxlength="20" [class.is-invalid]="inv('telefone')" />
            <div class="invalid-feedback">Telefone inválido.</div>
          </div>
          <div class="col-12">
            <label class="form-label small fw-semibold" for="end">Endereço de entrega</label>
            <input id="end" class="form-control" formControlName="endereco" autocomplete="street-address" maxlength="255"
                   placeholder="Rua, número, bairro, cidade" [class.is-invalid]="inv('endereco')" />
            <div class="invalid-feedback">Informe o endereço completo.</div>
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="senha">Senha</label>
            <input id="senha" type="password" class="form-control" formControlName="senha" autocomplete="new-password" [class.is-invalid]="inv('senha')" />
            <div class="form-text">Mínimo 8 caracteres, com letras e números.</div>
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold" for="conf">Confirmar senha</label>
            <input id="conf" type="password" class="form-control" formControlName="confirmacao" autocomplete="new-password"
                   [class.is-invalid]="form.controls.confirmacao.touched && (form.hasError('senhasDiferentes') || form.controls.confirmacao.invalid)" />
            <div class="invalid-feedback">As senhas não conferem.</div>
          </div>
          <div class="col-12">
            <button class="btn btn-primary w-100 py-2" [disabled]="enviando()">
              @if (enviando()) { <span class="spinner-border spinner-border-sm me-2"></span> }
              Criar conta
            </button>
          </div>
        </form>
        <p class="text-center small mt-4 mb-0">
          Já tem conta? <a [routerLink]="['/login']" [queryParams]="returnUrl() ? { returnUrl: returnUrl() } : {}" class="fw-semibold">Entrar</a>
        </p>
      </div>
    </div>
  `,
})
export class CadastroPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly returnUrl = input<string>();
  protected readonly enviando = signal(false);

  protected readonly form = this.fb.nonNullable.group(
    {
      nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
      telefone: ['', [Validators.required, Validators.pattern(TELEFONE)]],
      endereco: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]],
      senha: ['', [Validators.required, Validators.pattern(SENHA_FORTE)]],
      confirmacao: ['', Validators.required],
    },
    { validators: senhasIguais },
  );

  inv(campo: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[campo];
    return c.touched && c.invalid;
  }

  cadastrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { confirmacao, ...dados } = this.form.getRawValue();
    this.enviando.set(true);
    this.auth
      .register({ ...dados, nome: dados.nome.trim(), email: dados.email.trim(), endereco: dados.endereco.trim() })
      .subscribe({
        next: () => {
          this.toast.sucesso('Conta criada! Bem-vindo ao FlashFood.');
          const url = this.returnUrl();
          this.router.navigateByUrl(url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/admin') ? url : '/');
        },
        error: () => this.enviando.set(false),
      });
  }
}
