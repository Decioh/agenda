import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Assistido } from '../../core/models';
import { AssistidoService } from '../../core/services/assistido.service';
import { formatCpf, formatDateBr, formatTelefone } from '../../shared/utils/formatters';
import { parseApiError } from '../../shared/utils/http-errors';

@Component({
  selector: 'app-assistido-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card">
      <div class="page-header">
        <h1>Buscar assistido</h1>
        <a class="btn btn-primary" routerLink="/assistidos/novo">Cadastrar</a>
      </div>

      <form class="actions-row" (ngSubmit)="buscar(1)" style="margin-bottom: 1rem;">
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
        <p class="muted">Carregando assistidos...</p>
      } @else if (assistidos().length === 0) {
        <p class="muted">
          @if (searchControl.value.trim()) {
            Não foi encontrado um assistido cadastrado com esse nome/CPF.
          } @else {
            Nenhum assistido cadastrado.
          }
        </p>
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
                    <div class="actions-row">
                      <a class="btn btn-sm" [routerLink]="['/assistidos', item.id, 'info']">Info</a>
                      <a class="btn btn-primary btn-sm" [routerLink]="['/assistidos', item.id, 'agendar']">
                        Agendar
                      </a>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="actions-row" style="margin-top: 1rem; justify-content: flex-end;">
          <button class="btn btn-sm" type="button" [disabled]="page() <= 1" (click)="buscar(page() - 1)">
            Anterior
          </button>
          <span class="muted">Página {{ page() }}</span>
          <button class="btn btn-sm" type="button" [disabled]="!hasNext()" (click)="buscar(page() + 1)">
            Próxima
          </button>
        </div>
      }
    </section>
  `,
})
export class AssistidoListComponent implements OnInit {
  private readonly assistidoService = inject(AssistidoService);

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly assistidos = signal<Assistido[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly hasNext = signal(false);

  readonly formatCpf = formatCpf;
  readonly formatTelefone = formatTelefone;
  readonly formatDateBr = formatDateBr;

  ngOnInit(): void {
    this.buscar(1);
  }

  buscar(targetPage: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.page.set(targetPage);

    this.assistidoService.list(this.searchControl.value, targetPage).subscribe({
      next: (res) => {
        this.assistidos.set(res.data ?? []);
        this.hasNext.set(
          Boolean(res.next_page_url) ||
            (res.last_page !== undefined && res.current_page < res.last_page),
        );
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(parseApiError(err, 'Erro ao consultar assistidos.').message);
      },
    });
  }
}
