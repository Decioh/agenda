import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { firstFieldError, parseApiError } from '../../shared/utils/http-errors';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card" style="max-width: 440px; margin: 2rem auto;">
      <div class="page-header">
        <h1>Entrar no Agenda NAJ</h1>
      </div>

      @if (error()) {
        <div class="banner banner-error">{{ error() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="field">
          <label for="email">E-mail</label>
          <input id="email" type="email" formControlName="email" autocomplete="username" />
          @if (fieldError('email'); as msg) {
            <span class="field-error">{{ msg }}</span>
          }
        </div>

        <div class="field">
          <label for="password">Senha</label>
          <input id="password" type="password" formControlName="password" autocomplete="current-password" />
          @if (fieldError('password'); as msg) {
            <span class="field-error">{{ msg }}</span>
          }
        </div>

        <div class="actions-row">
          <button class="btn btn-primary" type="submit" [disabled]="loading() || form.invalid">
            {{ loading() ? 'Entrando...' : 'Entrar' }}
          </button>
          <a class="btn" routerLink="/register">Cadastrar</a>
        </div>
      </form>
    </section>
  `,
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string[]>>({});

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('reason') === 'expired') {
      this.error.set('Sua sessão expirou. Faça login novamente.');
    }
  }

  fieldError(name: string): string | null {
    return firstFieldError(this.fieldErrors(), name);
  }

  submit(): void {
    if (this.form.invalid) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.fieldErrors.set({});

    this.authService.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/assistidos']);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const parsed = parseApiError(err, 'Falha ao autenticar.');
        this.error.set(parsed.message);
        this.fieldErrors.set(parsed.fieldErrors);
      },
    });
  }
}
