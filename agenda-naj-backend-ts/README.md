# Agenda NAJ — Backend TypeScript (Node.js + Express + Prisma + Zod)

API REST consumida por `agenda-naj-frontend/` com paridade de rotas, status `401`/`422` e mapeamento para as tabelas existentes (`users`, `assistidos`, `agendas`, `assistido_agendas`).

## Como rodar localmente

```bash
cp .env.example .env
npm install
npm run prisma:generate
npm run typecheck
npm run build
npm run dev
```

Por padrão sobe em `http://localhost:8000/api`.

## Banco existente

- Aponte `DATABASE_URL` para o banco já migrado.
- Se `agendas.Status` ainda for `TINYINT(1)`/`BOOLEAN`, execute `prisma/sql/normalize_agendas_status.sql` (preserva `0`, `1` e `2`).
- Não rode `prisma migrate reset` sobre dados existentes.

## Autenticação e logout stateless

- Senhas aceitam hashes bcrypt do Laravel (`$2y$...` normalizado para `$2b$...`).
- `POST /api/auth/logout` registra o `jti` do JWT em um `Map` em memória até o `exp`. Limitação: vale apenas para uma instância Node e zera ao reiniciar o processo.

## Cuidados ao migrar do legado

- **Não porte exclusão implícita de agendas passadas**: preserve registros históricos para auditoria e consulta.
- **Trate `nome_assistido`, desvinculação e exclusão em transação**: `assistido_agendas.nome_assistido` duplica o nome do assistido. Ao renomear ou excluir um assistido, faça sincronização de `nome_assistido`, desvínculo de vínculos em `agendas`/`assistido_agendas` e exclusão dentro de `prisma.$transaction`. Hoje `DELETE /api/assistidos/:assistido` faz apenas `prisma.assistido.delete`.
