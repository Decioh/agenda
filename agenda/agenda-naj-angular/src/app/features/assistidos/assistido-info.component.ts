import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Agenda, Assistido, AssistidoAgenda } from '../../core/models';
import { AgendaService } from '../../core/services/agenda.service';
import { AssistidoService } from '../../core/services/assistido.service';
import { AuthService } from '../../core/services/auth.service';
import {
  formatCpf,
  formatDateBr,
  formatDayMonth,
  formatTelefone,
  formatTime,
} from '../../shared/utils/formatters';
import { parseApiError } from '../../shared/utils/http-errors';

@Component({
  selector: 'app-assistido-info',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    @if (error()) {
      <div class="banner banner-error">{{ error() }}</div>
    }

    @if (loading()) {
      <section class="page-card">
        <p class="muted">Carregando informações do assistido...</p>
      </section>
    } @else if (!assistido()) {
      <section class="page-card">
        <p class="muted">Assistido não encontrado.</p>
      </section>
    } @else if (assistido(); as person) {
      <section class="page-card">
        <div class="page-header">
          <h1>Informações do assistido</h1>
          <div class="actions-row">
            <a class="btn btn-warn btn-sm" [routerLink]="['/assistidos', person.id, 'editar']">Editar</a>
            <a class="btn btn-primary btn-sm" [routerLink]="['/assistidos', person.id, 'agendar']">
              Agendar
            </a>
          </div>
        </div>

        <div class="form-grid">
          <div><strong>Nome:</strong> {{ person.nome }}</div>
          <div><strong>Nascimento:</strong> {{ formatDateBr(person.nasc) }}</div>
          <div><strong>CPF:</strong> {{ formatCpf(person.cpf) }}</div>
          <div><strong>E-mail:</strong> {{ person.email }}</div>
          <div><strong>Telefone:</strong> {{ formatTelefone(person.telefone) }}</div>
        </div>
      </section>

      <section class="page-card">
        <div class="page-header">
          <h2>Conciliações</h2>
        </div>

        @if (agendas().length === 0) {
          <p class="muted">Assistido sem agendamentos.</p>
        } @else {
          <div class="form-grid">
            @for (agenda of agendas(); track agenda.id) {
              <article class="page-card" style="margin-bottom: 0;">
                <div class="page-header">
                  <strong>{{ agenda.dia }}</strong>
                  <span class="badge" [ngClass]="statusClass(agenda.Status)">
                    {{ statusLabel(agenda.Status) }}
                  </span>
                </div>

                <p class="muted" style="margin: 0 0 0.5rem;">
                  {{ formatDayMonth(agenda.start) }} às {{ formatTime(agenda.start) }}
                </p>

                <p style="margin: 0 0 0.75rem;">
                  <strong>Informações:</strong><br />
                  {{ agenda.info || 'Sem observações registradas.' }}
                </p>

                <div style="margin-bottom: 0.75rem;">
                  <strong>Partes:</strong>
                  @for (parte of partesDaAgenda(agenda.id); track parte.id) {
                    <div class="actions-row" style="justify-content: space-between; margin-top: 0.35rem;">
                      <span>{{ parte.nome_assistido }}</span>
                      @if (parte.assistido_id) {
                        <button
                          class="btn btn-danger btn-sm"
                          type="button"
                          (click)="removerParte(parte.assistido_id, agenda.id)"
                        >
                          Remover parte
                        </button>
                      }
                    </div>
                  } @empty {
                    <p class="muted" style="margin: 0.25rem 0 0;">Nenhuma parte adicional vinculada.</p>
                  }
                </div>

                <div class="actions-row">
                  <a class="btn btn-primary btn-sm" [routerLink]="['/agendas', agenda.id, 'nova-parte']">
                    Adicionar parte
                  </a>
                  <a class="btn btn-sm" [routerLink]="['/agendas', agenda.id, 'info']">
                    Editar informações
                  </a>

                  @if (authService.isMediador()) {
                    <button class="btn btn-warn btn-sm" type="button" (click)="alternarStatus(agenda.id)">
                      {{ agenda.Status === 2 ? 'Agendamento confirmado' : 'Confirmar agendamento' }}
                    </button>
                    <button class="btn btn-danger btn-sm" type="button" (click)="cancelar(agenda.id)">
                      Cancelar agendamento
                    </button>
                  }
                </div>
              </article>
            }
          </div>
        }
      </section>
    }
  `,
})
export class AssistidoInfoComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly assistidoService = inject(AssistidoService);
  private readonly agendaService = inject(AgendaService);
  readonly authService = inject(AuthService);

  readonly assistido = signal<Assistido | null>(null);
  readonly agendas = signal<Agenda[]>([]);
  readonly partes = signal<AssistidoAgenda[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly formatCpf = formatCpf;
  readonly formatTelefone = formatTelefone;
  readonly formatDateBr = formatDateBr;
  readonly formatDayMonth = formatDayMonth;
  readonly formatTime = formatTime;

  ngOnInit(): void {
    this.carregar();
  }

  partesDaAgenda(agendaId: number): AssistidoAgenda[] {
    return this.partes().filter((p) => p.agenda_id === agendaId);
  }

  statusLabel(status: number): string {
    if (status === 2) return 'Confirmado';
    if (status === 1) return 'Pendente';
    return 'Livre';
  }

  statusClass(status: number): string {
    if (status === 2) return 'badge-confirmado';
    if (status === 1) return 'badge-pendente';
    return 'badge-livre';
  }

  alternarStatus(agendaId: number): void {
    this.agendaService.toggleStatus(agendaId).subscribe({
      next: () => this.carregar(),
      error: (err: unknown) => {
        this.error.set(parseApiError(err, 'Erro ao alternar status.').message);
      },
    });
  }

  cancelar(agendaId: number): void {
    if (!confirm('Cancelar este agendamento?')) {
      return;
    }
    this.agendaService.cancelarAgendamento(agendaId).subscribe({
      next: () => this.carregar(),
      error: (err: unknown) => {
        this.error.set(parseApiError(err, 'Erro ao cancelar agendamento.').message);
      },
    });
  }

  removerParte(assistidoId: number, agendaId: number): void {
    this.agendaService.removerParte(assistidoId, agendaId).subscribe({
      next: () => this.carregar(),
      error: (err: unknown) => {
        this.error.set(parseApiError(err, 'Erro ao remover parte.').message);
      },
    });
  }

  private carregar(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    this.assistidoService.getInfo(id).subscribe({
      next: (res) => {
        this.assistido.set(res.assistido);
        this.agendas.set(res.agendas ?? []);
        this.partes.set(res.partes ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(parseApiError(err, 'Erro ao carregar informações do assistido.').message);
      },
    });
  }
}
