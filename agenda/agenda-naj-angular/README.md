# Agenda NAJ — Frontend Angular

Frontend Angular 18 (standalone) alinhado ao overlay REST do Laravel (`agenda-naj-laravel-api.zip`).

## Comandos locais

```bash
# 1. Backend Laravel (na pasta Agenda_NAJ-main com o overlay aplicado)
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000

# 2. Frontend Angular (nesta pasta)
npm install
npm run typecheck
npm start
```

Abra `http://localhost:4200`. Em desenvolvimento, `environment.development.ts` aponta para `http://localhost:8000/api` com `authMode: 'bearer'`.

## O que está alinhado com os FormRequests do Laravel

- Tratamento centralizado de `401` (limpa sessão e redireciona para `/login?reason=expired`) e `422` (`parseApiError` exibe mensagem geral e erros por campo).
- Validações locais espelhando `RegisterRequest`, `StoreAssistidoRequest`, `StoreAgendaLoteRequest` e `CalendarActionRequest`.
- Calendário com filtro (`start`/`end`), criação (`add`), reagendamento (`update`) e exclusão (`delete`).
- Lacuna mantida explícita: `app/Http/Controllers/AssistidoController.php` original não pôde ser lido no Drive (`Entity not found`).
