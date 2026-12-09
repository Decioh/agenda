# Agenda NAJ — Overlay de API REST (Laravel)

Arquivos para copiar sobre a raiz do projeto `Agenda_NAJ-main` (Laravel 8 + Sanctum).

## Instalação no projeto Laravel existente

1. Copie `routes/`, `app/`, `config/` e `database/` sobre a raiz do `Agenda_NAJ-main`.
2. Rode a migration não destrutiva:
   ```bash
   php artisan migrate
   php artisan route:list --path=api
   ```
3. Suba a API localmente:
   ```bash
   php artisan serve --host=127.0.0.1 --port=8000
   ```

## Correções aplicadas

- **Auth Sanctum por token**: `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout` e `GET /api/auth/me` (além de `GET /api/user`).
- **CORS (`config/cors.php`)**: origens explícitas `http://localhost:4200` e `http://127.0.0.1:4200` em `paths => ['api/*', 'sanctum/csrf-cookie']`.
- **`Status` vs `status` e `AgendaController::destroy()`**: `destroy(Agenda $agenda)` agora opera por `agendas.id` (não `assistido_id`) e grava `Status = 0` (coluna real da migration).
- **Migration explícita**: amplia `agendas.Status` para `TINYINT UNSIGNED NOT NULL DEFAULT 0` sem apagar nem alterar registros existentes (`0`, `1`, `2`).
- **`user_type` coerente com `create_users_table`**: `1` (Mediador) reserva como `Status = 2` (confirmado) e acessa `/api/mediacao/*`; `2` (Usuário NAJ) reserva como `Status = 1` (pendente).
- **Relacionamentos**: `Agenda::assistidoAgenda()` corrigido para FK `agenda_id`; `Assistido::agenda()` corrigido para FK `assistido_id`.
- **Calendário**: protegido por `auth:sanctum`; `add`/`update` gravam `assistido_id`, `start`, `end`, `dia`, `vag_h` e `user_id` em vez da coluna inexistente `assistido`.

## Lacuna mantida explícita

`app/Http/Controllers/AssistidoController.php` do repositório original não pôde ser lido no Drive (`Entity not found`). O controller REST aqui entregue cobre apenas os contratos observáveis em `routes/web.php`, na migration `create_assistidos_table` e nas views Blade, sem regras ocultas inventadas.
