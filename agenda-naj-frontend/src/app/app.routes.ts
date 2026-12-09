import { Routes } from '@angular/router';
import { authGuard, mediadorGuard } from './core/guards/auth.guard';

export const appRoutes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'assistidos',
  },
  {
    path: 'assistidos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/assistidos/assistido-list.component').then(
        (m) => m.AssistidoListComponent,
      ),
  },
  {
    path: 'assistidos/novo',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/assistidos/assistido-form.component').then(
        (m) => m.AssistidoFormComponent,
      ),
  },
  {
    path: 'assistidos/:id/editar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/assistidos/assistido-form.component').then(
        (m) => m.AssistidoFormComponent,
      ),
  },
  {
    path: 'assistidos/:id/info',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/assistidos/assistido-info.component').then(
        (m) => m.AssistidoInfoComponent,
      ),
  },
  {
    path: 'assistidos/:id/agendar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/agendamento/agendar-assistido.component').then(
        (m) => m.AgendarAssistidoComponent,
      ),
  },
  {
    path: 'agendas/:agendaId/info',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/agendamento/agenda-info-form.component').then(
        (m) => m.AgendaInfoFormComponent,
      ),
  },
  {
    path: 'agendas/:agendaId/nova-parte',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/agendamento/nova-parte.component').then((m) => m.NovaParteComponent),
  },
  {
    path: 'agendas/:agendaId/novo-assistido',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/assistidos/assistido-form.component').then(
        (m) => m.AssistidoFormComponent,
      ),
  },
  {
    path: 'mediacao/agendamentos',
    canActivate: [authGuard, mediadorGuard],
    loadComponent: () =>
      import('./features/mediacao/mediacao-agendamentos.component').then(
        (m) => m.MediacaoAgendamentosComponent,
      ),
  },
  {
    path: 'mediacao/criar-agenda',
    canActivate: [authGuard, mediadorGuard],
    loadComponent: () =>
      import('./features/mediacao/criar-agenda.component').then((m) => m.CriarAgendaComponent),
  },
  {
    path: 'calendario',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/calendario/calendario.component').then((m) => m.CalendarioComponent),
  },
  {
    path: '**',
    redirectTo: 'assistidos',
  },
];
