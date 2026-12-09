import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Assistido } from '../../core/models';
import { AgendaService } from '../../core/services/agenda.service';
import { formatCpf, formatDateBr, formatTelefone } from '../../shared/utils/formatters';
import { parseApiError } from '../../shared/utils/http-errors';

@Component({
  selector: 'app-nova-parte',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card">
      <div class="page-header">
        <h1>Adicionando nova parte (Agenda #{{ agendaId() }})</h1>
        <a class="btn btn-primary btn-sm" [routerLink]="['/agendas', agendaId(), 'novo-assistido']">
          Cadastrar novo assistido
        </a>
      </div>

      <form class="actions-row" (ngSubmit)="buscar()" style="margin-bottom: 1rem;">
        <input
          type="text"
          [formControl]="searchControl"
          placeholder="Procure pelo Nome ou CPF"
          style="flex: 1; min-width: 240px; padding: 0.5rem 0.65rem; border: 1px solid var(--naj-border); border-radius: 7px;"
        />
        <button class="btn btn-warn" type="submit">Pesquisar</button>
      </form>

      @if (error()) {
        <div class="banner banner-error">{{ error() }}</div>
      }

      @if (loading()) {
        <p class="muted">Buscando assistidos...</p>
      } @else if (assistidos().length === 0) {
        <p class="muted">Não foi encontrado um assistido cadastrado com esse nome/CPF.</p>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Nome</th>
                <th>Nascimento</th>
                <th>CPF</th>
                <th>E-mail</th>
                <th>Telefone</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              @for (item of assistidos(); track item.id; let idx = $index) {
                <tr>
                  <td>{{ idx + 1 }}</td>
                  <td>{{ item.nome }}</td>
                  <td>{{ formatDateBr(item.nasc) }}</td>
                  <td>{{ formatCpf(item.cpf) }}</td>
                  <td>{{ item.email }}</td>
                  <td>{{ formatTelefone(item.telefone) }}</td>
                  <td>
                    <button class="btn btn-primary btn-sm" type="button" (click)="vincular(item.id)">
                      Adicionar à conciliação
                    </button>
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
export class NovaParteComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly agendaService = inject(AgendaService);

  readonly agendaId = signal(0);
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly assistidos = signal<Assistido[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly formatCpf = formatCpf;
  readonly formatTelefone = formatTelefone;
  readonly formatDateBr = formatDateBr;

  ngOnInit(): void {
    this.agendaId.set(Number(this.route.snapshot.paramMap.get('agendaId')));
    this.buscar();
  }

  buscar(): void {
    this.loading.set(true);
    this.error.set(null);

    this.agendaService.buscarNovaParte(this.agendaId(), this.searchControl.value).subscribe({
      next: (res) => {
        this.assistidos.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(parseApiError(err, 'Erro ao buscar assistidos.').message);
      },
    });
  }

  vincular(assistidoId: number): void {
    this.agendaService.vincularParte(this.agendaId(), assistidoId).subscribe({
      next: () => void this.router.navigate(['/assistidos', assistidoId, 'info']),
      error: (err: unknown) => {
        this.error.set(parseApiError(err, 'Erro ao vincular parte.').message);
      },
    });
  }
}
