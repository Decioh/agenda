# Agenda NAJ

Aplicação em TypeScript (`agenda-naj-backend-ts/` + `agenda-naj-frontend/`).

## Backend (`agenda-naj-backend-ts/`)

```bash
cd agenda-naj-backend-ts
cp .env.example .env
npm install
npm run prisma:generate
npm run typecheck
npm run build
npm run dev
```

Sobe por padrão em `http://localhost:8000/api`. Se o banco legado ainda tiver `agendas.Status` como `TINYINT(1)`/`BOOLEAN`, rode `agenda-naj-backend-ts/prisma/sql/normalize_agendas_status.sql` (não destrutivo; preserva `0`, `1` e `2`).

## Frontend (`agenda-naj-frontend/`)

```bash
cd agenda-naj-frontend
npm install
npm run typecheck
npm start
```

Abra `http://localhost:4200`. Em desenvolvimento, `src/environments/environment.development.ts` aponta para `http://localhost:8000/api`.

## Cuidados ao migrar do legado

- **Não porte exclusão implícita de agendas passadas**: limpezas automáticas por data podem apagar histórico de atendimentos e referências antigas.
- **Trate `nome_assistido`, desvinculação e exclusão em transação**: ao atualizar nome ou excluir assistido, envolva a atualização de `assistido_agendas.nome_assistido`, o desvínculo de `agendas`/`assistido_agendas` e o `delete` em uma única transação Prisma (`prisma.$transaction`) para evitar órfãos ou erro de chave estrangeira. No estado atual, `DELETE /api/assistidos/:assistido` executa apenas `delete` direto.
