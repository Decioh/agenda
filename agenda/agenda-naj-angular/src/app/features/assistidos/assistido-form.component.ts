import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AssistidoService } from '../../core/services/assistido.service';
import { onlyDigits } from '../../shared/utils/formatters';
import { firstFieldError, parseApiError } from '../../shared/utils/http-errors';

@Component({
  selector: 'app-assistido-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card" style="max-width: 680px;">
      <div class="page-header">
        <h1>
          @if (editId()) {
            Atualizando dados do assistido
          } @else if (agendaId()) {
            Adicionando parte para atendimento (Agenda #{{ agendaId() }})
          } @else {
            Cadastrar assistido
          }
        </h1>
        <a class="btn btn-sm" routerLink="/assistidos">Voltar</a>
      </div>

      @if (error()) {
        <div class="banner banner-error">{{ error() }}</div>
      }

      @if (loading()) {
        <p class="muted">Carregando dados...</p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="field">
            <label for="nome">Nome</label>
            <input id="nome" type="text" formControlName="nome" />
            @if (fieldError('nome'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>

          <div class="form-grid">
            <div class="field">
              <label for="nasc">Data de nascimento</label>
              <input id="nasc" type="date" formControlName="nasc" />
              @if (fieldError('nasc'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>
            <div class="field">
              <label for="cpf">CPF (11 dígitos)</label>
              <input id="cpf" type="text" maxlength="11" formControlName="cpf" />
              @if (fieldError('cpf'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>
          </div>

          <div class="form-grid">
            <div class="field">
              <label for="telefone">Telefone (10 ou 11 dígitos)</label>
              <input id="telefone" type="text" maxlength="11" formControlName="telefone" />
              @if (fieldError('telefone'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>
            <div class="field">
              <label for="email">E-mail</label>
              <input id="email" type="email" maxlength="45" formControlName="email" />
              @if (fieldError('email'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>
          </div>

          <div class="actions-row">
            <button class="btn btn-primary" type="submit" [disabled]="saving() || form.invalid">
              {{ editId() ? 'Confirmar alterações' : 'Cadastrar' }}
            </button>
            @if (!editId()) {
              <button class="btn" type="button" (click)="form.reset()">Limpar</button>
            }
            @if (editId()) {
              <button class="btn btn-danger" type="button" (click)="excluir()">
                Deletar assistido
              </button>
            }
          </div>
        </form>
      }
    </section>
  `,
})
export class AssistidoFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly assistidoService = inject(AssistidoService);

  readonly editId = signal<number | null>(null);
  readonly agendaId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string[]>>({});

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(255)]],
    nasc: [''],
    cpf: ['', [Validators.required, Validators.pattern(/^\d{11}$/)]],
    telefone: ['', [Validators.required, Validators.pattern(/^\d{10,11}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(45)]],
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const agendaParam = this.route.snapshot.paramMap.get('agendaId');

    if (agendaParam) {
      this.agendaId.set(Number(agendaParam));
    }

    if (idParam) {
      const id = Number(idParam);
      this.editId.set(id);
      this.loading.set(true);
      this.assistidoService.getInfo(id).subscribe({
        next: (detail) => {
          this.form.patchValue({
            nome: detail.assistido.nome,
            nasc: detail.assistido.nasc ?? '',
            cpf: detail.assistido.cpf,
            telefone: detail.assistido.telefone,
            email: detail.assistido.email,
          });
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.error.set(parseApiError(err, 'Não foi possível carregar o assistido.').message);
        },
      });
    }
  }

  fieldError(name: string): string | null {
    return firstFieldError(this.fieldErrors(), name);
  }

  submit(): void {
    if (this.form.invalid) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.fieldErrors.set({});

    const raw = this.form.getRawValue();
    const payload = {
      nome: raw.nome.trim(),
      nasc: raw.nasc || null,
      cpf: onlyDigits(raw.cpf),
      telefone: onlyDigits(raw.telefone),
      email: raw.email.trim(),
    };

    const id = this.editId();
    const agendaId = this.agendaId();

    const req$ = id
      ? this.assistidoService.update(id, payload)
      : agendaId
        ? this.assistidoService.createForAgenda(agendaId, payload)
        : this.assistidoService.create(payload);

    req$.subscribe({
      next: (assistido) => {
        this.saving.set(false);
        void this.router.navigate(['/assistidos', assistido.id, 'info']);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const parsed = parseApiError(err, 'Erro ao salvar assistido.');
        this.error.set(parsed.message);
        this.fieldErrors.set(parsed.fieldErrors);
      },
    });
  }

  excluir(): void {
    const id = this.editId();
    if (!id || !confirm('Deletar este assistido?')) {
      return;
    }
    this.assistidoService.delete(id).subscribe({
      next: () => void this.router.navigate(['/assistidos']),
      error: (err: unknown) => {
        this.error.set(parseApiError(err, 'Erro ao deletar assistido.').message);
      },
    });
  }
}
