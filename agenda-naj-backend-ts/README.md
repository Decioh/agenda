# Agenda NAJ — Backend TypeScript (Node.js + Express + Prisma + Zod)

Substitui o overlay Laravel mantendo paridade com os contratos JSON, status `401`/`422` e rotas consumidas pelo `agenda-naj-angular`.

## Como rodar localmente

```bash
cp .env.example .env
npm install
npm run prisma:generate
npm run typecheck
npm run build
npm run dev
```

Por padrão sobe em `http://localhost:8000` (mesma URL de `environment.development.ts` no Angular).

## Banco existente do Agenda_NAJ

- Aponte `DATABASE_URL` para o banco já migrado do `Agenda_NAJ-main`.
- Se `agendas.Status` ainda for `TINYINT(1)` / `BOOLEAN`, execute `prisma/sql/normalize_agendas_status.sql` (não destrutivo; preserva `0`, `1` e `2`).
- Não rode `prisma migrate reset` sobre dados existentes.

## Autenticação e logout stateless

- Senhas aceitam hashes bcrypt do Laravel (`$2y$...` normalizado para `$2b$...`).
- `POST /api/auth/logout` registra o `jti` do JWT em um `Set` em memória até o `exp`. Limitação: vale apenas para uma instância Node e zera ao reiniciar o processo (sem Redis ou tabela extra).

## Lacuna mantida explícita

`app/Http/Controllers/AssistidoController.php` do `Agenda_NAJ-main` não pôde ser lido no Drive (`Entity not found`). As rotas de `/api/assistidos` refletem apenas `routes/web.php`, `create_assistidos_table` e as views Blade, sem regras ocultas inventadas.
