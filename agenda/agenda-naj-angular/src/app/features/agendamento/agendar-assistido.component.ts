import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Agenda } from '../../core/models';
import { AgendaService } from '../../core/services/agenda.service';
import { formatDayMonth, formatTime } from '../../shared/utils/formatters';
import { parseApiError } from '../../shared/utils/http-errors';

interface DiaLivre {
  chave: string;
  rotulo: string;
  slots: Agenda[];
}

@Component({
  selector: 'app-agendar-assistido',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page-card">
      <div class="page-header">
        <h1>Agendando assistido #{{ assistidoId() }}</h1>
        <a class="btn btn-sm" routerLink="/assistidos/novo">Cadastrar outro assistido</a>
      </div>

      <p class="muted">Ou continue e escolha um horário de atendimento disponível.</p>

      @if (error()) {
        <div class="banner banner-error">{{ error() }}</div>
      }

      @if (loading()) {
        <p class="muted">Carregando horários disponíveis...</p>
      } @else if (diasLivres().length === 0) {
        <p class="muted">Nenhum horário livre disponível.</p>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Dia</th>
                <th>Horários</th>
              </tr>
            </thead>
            <tbody>
              @for (grupo of diasLivres(); track grupo.chave; let idx = $index) {
                <tr>
                  <td>{{ idx + 1 }}</td>
                  <td>{{ grupo.rotulo }}</td>
                  <td>
                    <div class="actions-row">
                      @for (slot of grupo.slots; track slot.id) {
                        <button class="btn btn-primary btn-sm" type="button" (click)="reservar(slot.id)">
                          {{ formatTime(slot.start) }}
                        </button>
                      }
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
export class AgendarAssistidoComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly agendaService = inject(AgendaService);

  readonly assistidoId = signal(0);
  readonly agendas = signal<Agenda[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly formatTime = formatTime;

  readonly diasLivres = computed<DiaLivre[]>(() => {
    const mapa = new Map<string, DiaLivre>();
    for (const agenda of this.agendas()) {
      if (agenda.assistido_id !== null) {
        continue;
      }
      const chave = agenda.start.slice(0, 10);
      const item = mapa.get(chave);
      if (item) {
        item.slots.push(agenda);
      } else {
        mapa.set(chave, {
          chave,
          rotulo: `${agenda.dia} - ${formatDayMonth(agenda.start)}`,
          slots: [agenda],
        });
      }
    }
    return Array.from(mapa.values());
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.assistidoId.set(id);
    this.loading.set(true);

    this.agendaService.listHorariosParaAssistido(id).subscribe({
      next: (res) => {
        this.agendas.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(parseApiError(err, 'Erro ao carregar horários disponíveis.').message);
      },
    });
  }

  reservar(agendaId: number): void {
    this.agendaService.reservarHorario(this.assistidoId(), agendaId).subscribe({
      next: () => void this.router.navigate(['/agendas', agendaId, 'info']),
      error: (err: unknown) => {
        this.error.set(parseApiError(err, 'Erro ao reservar horário.').message);
      },
    });
  }
}
