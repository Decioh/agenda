import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CalendarEventItem } from '../../core/models';
import { CalendarioService } from '../../core/services/calendario.service';
import { toDateTimeLocalValue } from '../../shared/utils/formatters';
import { firstFieldError, parseApiError } from '../../shared/utils/http-errors';

@Component({
  selector: 'app-calendario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="page-card">
      <div class="page-header">
        <h1>Calendário</h1>
        <span class="muted">Referência da view original: seg–sex, 09:00–12:00 e 13:00–18:00</span>
      </div>

      <form class="form-grid" [formGroup]="filtroForm" (ngSubmit)="carregar()">
        <div class="field">
          <label for="cal-start">Início</label>
          <input id="cal-start" type="date" formControlName="start" />
        </div>
        <div class="field">
          <label for="cal-end">Fim</label>
          <input id="cal-end" type="date" formControlName="end" />
        </div>
        <div class="actions-row" style="align-self: end; margin-bottom: 0.85rem;">
          <button class="btn btn-primary" type="submit">Consultar período</button>
        </div>
      </form>

      @if (feedback()) {
        <div class="banner banner-info">{{ feedback() }}</div>
      }
      @if (error()) {
        <div class="banner banner-error">{{ error() }}</div>
      }

      <form class="page-card" [formGroup]="eventoForm" (ngSubmit)="salvarEvento()">
        <div class="page-header">
          <h2>{{ editingId() ? 'Reagendar evento #' + editingId() : 'Novo evento no calendário' }}</h2>
          @if (editingId()) {
            <button class="btn btn-sm" type="button" (click)="cancelarEdicao()">Cancelar edição</button>
          }
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="ev-assistido">Assistido ID (opcional)</label>
            <input id="ev-assistido" type="number" min="1" formControlName="assistido_id" />
            @if (fieldError('assistido_id'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
          <div class="field">
            <label for="ev-start">Início</label>
            <input id="ev-start" type="datetime-local" formControlName="start" />
            @if (fieldError('start'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
          <div class="field">
            <label for="ev-end">Fim</label>
            <input id="ev-end" type="datetime-local" formControlName="end" />
            @if (fieldError('end'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>
        </div>

        <button class="btn btn-primary" type="submit" [disabled]="saving() || eventoForm.invalid">
          {{ editingId() ? 'Salvar alteração' : 'Adicionar evento' }}
        </button>
      </form>

      @if (loading()) {
        <p class="muted">Carregando eventos...</p>
      } @else if (eventos().length === 0) {
        <p class="muted">Nenhum evento retornado no intervalo.</p>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Assistido ID</th>
                <th>Início</th>
                <th>Fim</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              @for (ev of eventos(); track ev.id) {
                <tr>
                  <td>{{ ev.id }}</td>
                  <td>{{ ev.assistido_id ?? '-' }}</td>
                  <td>{{ ev.start }}</td>
                  <td>{{ ev.end }}</td>
                  <td>
                    <div class="actions-row">
                      <button class="btn btn-warn btn-sm" type="button" (click)="editar(ev)">
                        Editar
                      </button>
                      <button class="btn btn-danger btn-sm" type="button" (click)="remover(ev.id)">
                        Remover
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
})
export class CalendarioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly calendarioService = inject(CalendarioService);

  readonly eventos = signal<CalendarEventItem[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly feedback = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string[]>>({});

  readonly filtroForm = this.fb.nonNullable.group({
    start: [new Date().toISOString().slice(0, 10), [Validators.required]],
    end: [new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), [Validators.required]],
  });

  readonly eventoForm = this.fb.group({
    assistido_id: [null as number | null],
    start: ['', [Validators.required]],
    end: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.carregar();
  }

  fieldError(name: string): string | null {
    return firstFieldError(this.fieldErrors(), name);
  }

  carregar(): void {
    this.loading.set(true);
    this.error.set(null);
    const { start, end } = this.filtroForm.getRawValue();

    this.calendarioService.listEvents(start, end).subscribe({
      next: (rows) => {
        this.eventos.set(rows ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(parseApiError(err, 'Erro ao consultar calendário.').message);
      },
    });
  }

  editar(ev: CalendarEventItem): void {
    this.editingId.set(ev.id);
    this.eventoForm.patchValue({
      assistido_id: ev.assistido_id,
      start: toDateTimeLocalValue(ev.start),
      end: toDateTimeLocalValue(ev.end),
    });
  }

  cancelarEdicao(): void {
    this.editingId.set(null);
    this.eventoForm.reset();
    this.fieldErrors.set({});
  }

  salvarEvento(): void {
    if (this.eventoForm.invalid) {
      return;
    }
    const raw = this.eventoForm.getRawValue();
    const start = (raw.start ?? '').replace('T', ' ');
    const end = (raw.end ?? '').replace('T', ' ');

    if (end < start) {
      this.error.set('O término deve ser igual ou posterior ao início.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.feedback.set(null);
    this.fieldErrors.set({});

    const id = this.editingId();
    const payload = id
      ? {
          type: 'update' as const,
          id,
          assistido_id: raw.assistido_id ? Number(raw.assistido_id) : null,
          start,
          end,
        }
      : {
          type: 'add' as const,
          assistido_id: raw.assistido_id ? Number(raw.assistido_id) : null,
          start,
          end,
        };

    this.calendarioService.dispatchAction(payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.feedback.set(id ? 'Agendamento atualizado.' : 'Agendamento criado.');
        this.cancelarEdicao();
        this.carregar();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const parsed = parseApiError(err, 'Erro ao salvar evento.');
        this.error.set(parsed.message);
        this.fieldErrors.set(parsed.fieldErrors);
      },
    });
  }

  remover(id: number): void {
    if (!confirm('Remover agendamento?')) {
      return;
    }
    this.calendarioService.dispatchAction({ type: 'delete', id }).subscribe({
      next: () => {
        this.feedback.set('Agendamento removido.');
        this.carregar();
      },
      error: (err: unknown) => {
        this.error.set(parseApiError(err, 'Erro ao remover evento.').message);
      },
    });
  }
}
