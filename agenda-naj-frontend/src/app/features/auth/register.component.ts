import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { onlyDigits } from '../../shared/utils/formatters';
import { firstFieldError, parseApiError } from '../../shared/utils/http-errors';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card" style="max-width: 540px; margin: 1.5rem auto;">
      <div class="page-header">
        <h1>Cadastro de usuário</h1>
      </div>

      @if (error()) {
        <div class="banner banner-error">{{ error() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="field">
          <label for="name">Nome</label>
          <input id="name" type="text" formControlName="name" />
          @if (fieldError('name'); as msg) {
            <span class="field-error">{{ msg }}</span>
          }
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="cpf">CPF (11 dígitos)</label>
            <input id="cpf" type="text" maxlength="11" formControlName="cpf" />
            @if (fieldError('cpf'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
          <div class="field">
            <label for="telefone">Telefone (10 ou 11 dígitos)</label>
            <input id="telefone" type="text" maxlength="11" formControlName="telefone" />
            @if (fieldError('telefone'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
        </div>

        <div class="field">
          <label for="email">E-mail</label>
          <input id="email" type="email" formControlName="email" />
          @if (fieldError('email'); as msg) {
            <span class="field-error">{{ msg }}</span>
          }
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="password">Senha (mínimo 8 caracteres)</label>
            <input id="password" type="password" formControlName="password" />
            @if (fieldError('password'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
          <div class="field">
            <label for="password_confirmation">Confirmar senha</label>
            <input id="password_confirmation" type="password" formControlName="password_confirmation" />
          </div>
        </div>

        <div class="actions-row">
          <button class="btn btn-primary" type="submit" [disabled]="loading() || form.invalid">
            {{ loading() ? 'Cadastrando...' : 'Cadastrar' }}
          </button>
          <a class="btn" routerLink="/login">Já tenho conta</a>
        </div>
      </form>
    </section>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string[]>>({});

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    cpf: ['', [Validators.required, Validators.pattern(/^\d{11}$/)]],
    telefone: ['', [Validators.required, Validators.pattern(/^\d{10,11}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    password_confirmation: ['', [Validators.required]],
  });

  fieldError(name: string): string | null {
    return firstFieldError(this.fieldErrors(), name);
  }

  submit(): void {
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue();
    if (raw.password !== raw.password_confirmation) {
      this.error.set('A confirmação de senha não confere.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.fieldErrors.set({});

    this.authService
      .register({
        ...raw,
        cpf: onlyDigits(raw.cpf),
        telefone: onlyDigits(raw.telefone),
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          void this.router.navigate(['/assistidos']);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          const parsed = parseApiError(err, 'Falha ao cadastrar usuário.');
          this.error.set(parsed.message);
          this.fieldErrors.set(parsed.fieldErrors);
        },
      });
  }
}
