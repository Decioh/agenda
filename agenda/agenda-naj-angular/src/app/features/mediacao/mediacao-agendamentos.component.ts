import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Agenda } from '../../core/models';
import { AgendaService } from '../../core/services/agenda.service';
import { formatDayMonth, formatTime } from '../../shared/utils/formatters';
import { parseApiError } from '../../shared/utils/http-errors';

interface DiaAgrupado {
  chave: string;
  rotulo: string;
  slots: Agenda[];
}

@Component({
  selector: 'app-mediacao-agendamentos',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page-card">
      <div class="page-header">
        <h1>Meus agendamentos</h1>
        <div class="actions-row">
          <a class="btn btn-primary" routerLink="/mediacao/criar-agenda">
            Disponibilizar novo horário na agenda
          </a>
          <a class="btn btn-warn" routerLink="/assistidos">Pesquisar/Cadastrar assistido</a>
        </div>
      </div>

      @if (error()) {
        <div class="banner banner-error">{{ error() }}</div>
      }

      @if (loading()) {
        <p class="muted">Carregando horários...</p>
      } @else if (dias().length === 0) {
        <p class="muted">Você ainda não criou um horário de atendimento.</p>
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
              @for (grupo of dias(); track grupo.chave; let idx = $index) {
                <tr>
                  <td>{{ idx + 1 }}</td>
                  <td>{{ grupo.rotulo }}</td>
                  <td>
                    <div class="actions-row">
                      @for (slot of grupo.slots; track slot.id) {
                        @if (slot.assistido_id === null) {
                          <span class="badge badge-livre">
                            {{ formatTime(slot.start) }} - vaga {{ slot.vag_h }}
                          </span>
                        } @else {
                          <a
                            class="btn btn-sm"
                            [ngClass]="slot.Status === 1 ? 'btn-warn' : ''"
                            [routerLink]="['/assistidos', slot.assistido_id, 'info']"
                            [title]="slot.assistido?.nome || 'Assistido #' + slot.assistido_id"
                          >
                            {{ formatTime(slot.start) }}
                            ({{ slot.Status === 2 ? 'Confirmado' : 'Pendente' }})
                          </a>
                        }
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
export class MediacaoAgendamentosComponent implements OnInit {
  private readonly agendaService = inject(AgendaService);

  readonly agendas = signal<Agenda[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly formatTime = formatTime;

  readonly dias = computed<DiaAgrupado[]>(() => {
    const mapa = new Map<string, DiaAgrupado>();
    for (const agenda of this.agendas()) {
      const chave = agenda.start.slice(0, 10);
      const existente = mapa.get(chave);
      if (existente) {
        existente.slots.push(agenda);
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
    this.loading.set(true);
    this.agendaService.listMediacao().subscribe({
      next: (rows) => {
        this.agendas.set(rows ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(parseApiError(err, 'Erro ao carregar agendamentos.').message);
      },
    });
  }
}
