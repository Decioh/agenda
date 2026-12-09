import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <header class="topbar">
        <a class="brand" routerLink="/assistidos">Agenda NAJ · Defensoria Pública - DF</a>

        <nav class="nav">
          @if (authService.isAuthenticated()) {
            <a routerLink="/assistidos" routerLinkActive="active">Home</a>
            @if (authService.isMediador()) {
              <a routerLink="/mediacao/agendamentos" routerLinkActive="active">Meus atendimentos</a>
            }
            <a routerLink="/calendario" routerLinkActive="active">Calendário</a>
            <button class="btn btn-sm" type="button" (click)="sair()">Logout</button>
          } @else {
            <a routerLink="/login" routerLinkActive="active">Login</a>
            <a routerLink="/register" routerLinkActive="active">Cadastrar</a>
          }
        </nav>
      </header>

      <main class="content">
        <router-outlet />
      </main>

      <footer class="footer">
        Produzido para a Defensoria Pública - DF
      </footer>
    </div>
  `,
  styles: [
    `
      .shell {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
      }
      .topbar {
        background: #fff;
        border-bottom: 1px solid var(--naj-border);
        padding: 0.85rem 1.25rem;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
      }
      .brand {
        font-weight: 800;
        font-size: 1.05rem;
        text-decoration: none;
        color: var(--naj-green-deep);
      }
      .nav {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.9rem;
      }
      .nav a {
        text-decoration: none;
        font-weight: 600;
        color: var(--naj-green-deep);
      }
      .nav a.active {
        text-decoration: underline;
      }
      .content {
        flex: 1;
        width: 100%;
        max-width: 1120px;
        margin: 0 auto;
        padding: 1.25rem;
      }
      .footer {
        background: var(--naj-green-deep);
        color: #fff;
        text-align: center;
        padding: 0.6rem 1rem;
        font-size: 0.8rem;
      }
    `,
  ],
})
export class AppComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  sair(): void {
    this.authService.logout().subscribe(() => {
      void this.router.navigate(['/login']);
    });
  }
}
