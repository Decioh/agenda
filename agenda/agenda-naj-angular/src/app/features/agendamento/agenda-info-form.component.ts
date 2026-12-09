import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AgendaService } from '../../core/services/agenda.service';
import { firstFieldError, parseApiError } from '../../shared/utils/http-errors';

@Component({
  selector: 'app-agenda-info-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="page-card" style="max-width: 600px;">
      <div class="page-header">
        <h1>Informações sobre o agendamento #{{ agendaId() }}</h1>
      </div>

      @if (error()) {
        <div class="banner banner-error">{{ error() }}</div>
      }

      <form (ngSubmit)="submit()">
        <div class="field">
          <label for="info">Informações sobre o agendamento</label>
          <textarea id="info" rows="5" [formControl]="infoControl"></textarea>
          @if (fieldError('info'); as msg) {
            <span class="field-error">{{ msg }}</span>
          }
        </div>

        <button class="btn btn-primary" type="submit" [disabled]="saving() || infoControl.invalid">
          {{ saving() ? 'Salvando...' : 'Agendar' }}
        </button>
      </form>
    </section>
  `,
})
export class AgendaInfoFormComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly agendaService = inject(AgendaService);

  readonly agendaId = signal(0);
  readonly infoControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(5000)],
  });
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string[]>>({});

  ngOnInit(): void {
    this.agendaId.set(Number(this.route.snapshot.paramMap.get('agendaId')));
  }

  fieldError(name: string): string | null {
    return firstFieldError(this.fieldErrors(), name);
  }

  submit(): void {
    this.saving.set(true);
    this.error.set(null);
    this.fieldErrors.set({});

    this.agendaService.salvarInfo(this.agendaId(), this.infoControl.value).subscribe({
      next: (agenda) => {
        this.saving.set(false);
        if (agenda.assistido_id) {
          void this.router.navigate(['/assistidos', agenda.assistido_id, 'info']);
        } else {
          void this.router.navigate(['/assistidos']);
        }
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const parsed = parseApiError(err, 'Erro ao salvar informações do agendamento.');
        this.error.set(parsed.message);
        this.fieldErrors.set(parsed.fieldErrors);
      },
    });
  }
}
