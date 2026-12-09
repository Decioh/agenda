import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AgendaService } from '../../core/services/agenda.service';
import { firstFieldError, parseApiError } from '../../shared/utils/http-errors';

@Component({
  selector: 'app-criar-agenda',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card" style="max-width: 720px;">
      <div class="page-header">
        <h1>Criando horários de atendimento</h1>
        <a class="btn btn-sm" routerLink="/mediacao/agendamentos">Voltar</a>
      </div>

      @if (error()) {
        <div class="banner banner-error">{{ error() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="form-grid">
          <div class="field">
            <label for="start">Começo</label>
            <input id="start" type="datetime-local" formControlName="start" />
            @if (fieldError('start'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
          <div class="field">
            <label for="fim">Final</label>
            <input id="fim" type="datetime-local" formControlName="fim" />
            @if (fieldError('fim'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="dur">Tempo para cada atendimento (min, 1–60)</label>
            <input id="dur" type="number" min="1" max="60" formControlName="dur" />
            @if (fieldError('dur'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
          <div class="field">
            <label for="vagas">Vagas por dia (1–40)</label>
            <input id="vagas" type="number" min="1" max="40" formControlName="vagas" />
            @if (fieldError('vagas'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
          <div class="field">
            <label for="vag_h">Atendimentos simultâneos (1–40)</label>
            <input id="vag_h" type="number" min="1" max="40" formControlName="vag_h" />
            @if (fieldError('vag_h'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
        </div>

        <div class="field">
          <label>Selecione os dias que terão atendimento</label>
          <div class="actions-row">
            <label><input type="checkbox" formControlName="seg" /> seg</label>
            <label><input type="checkbox" formControlName="ter" /> ter</label>
            <label><input type="checkbox" formControlName="qua" /> qua</label>
            <label><input type="checkbox" formControlName="qui" /> qui</label>
            <label><input type="checkbox" formControlName="sex" /> sex</label>
            <label><input type="checkbox" formControlName="sab" /> sab</label>
            <label><input type="checkbox" formControlName="dom" /> dom</label>
          </div>
          @if (fieldError('dias'); as msg) {
            <span class="field-error">{{ msg }}</span>
          }
        </div>

        <div class="actions-row">
          <button class="btn btn-primary" type="submit" [disabled]="saving() || form.invalid">
            {{ saving() ? 'Criando...' : 'Criar' }}
          </button>
          <button class="btn" type="button" (click)="form.reset()">Limpar</button>
        </div>
      </form>
    </section>
  `,
})
export class CriarAgendaComponent {
  private readonly fb = inject(FormBuilder);
  private readonly agendaService = inject(AgendaService);
  private readonly router = inject(Router);

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string[]>>({});

  readonly form = this.fb.nonNullable.group({
    start: ['', [Validators.required]],
    fim: ['', [Validators.required]],
    dur: [30, [Validators.required, Validators.min(1), Validators.max(60)]],
    vagas: [4, [Validators.required, Validators.min(1), Validators.max(40)]],
    vag_h: [1, [Validators.required, Validators.min(1), Validators.max(40)]],
    seg: [true],
    ter: [true],
    qua: [true],
    qui: [true],
    sex: [true],
    sab: [false],
    dom: [false],
  });

  fieldError(name: string): string | null {
    return firstFieldError(this.fieldErrors(), name);
  }

  submit(): void {
    if (this.form.invalid) {
      return;
    }
    const v = this.form.getRawValue();
    if (v.fim < v.start) {
      this.error.set('A data final deve ser igual ou posterior ao começo.');
      return;
    }

    const dias: number[] = [];
    if (v.dom) dias.push(0);
    if (v.seg) dias.push(1);
    if (v.ter) dias.push(2);
    if (v.qua) dias.push(3);
    if (v.qui) dias.push(4);
    if (v.sex) dias.push(5);
    if (v.sab) dias.push(6);

    if (dias.length === 0) {
      this.error.set('Selecione pelo menos um dia da semana.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.fieldErrors.set({});

    this.agendaService
      .createBatch({
        start: v.start.replace('T', ' '),
        fim: v.fim.replace('T', ' '),
        dur: v.dur,
        vagas: v.vagas,
        vag_h: v.vag_h,
        dias,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          void this.router.navigate(['/mediacao/agendamentos']);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          const parsed = parseApiError(err, 'Erro ao gerar horários em lote.');
          this.error.set(parsed.message);
          this.fieldErrors.set(parsed.fieldErrors);
        },
      });
  }
}
