# Agenda NAJ — Frontend Angular

Frontend Angular 18 (standalone) integrado à API em `../agenda-naj-backend-ts/`.

## Comandos locais

```bash
npm install
npm run typecheck
npm start
```

Abra `http://localhost:4200`. Em desenvolvimento, `src/environments/environment.development.ts` aponta para `http://localhost:8000/api` com `authMode: 'bearer'`. Em produção, ajuste `src/environments/environment.ts` se a API estiver em outra origem.

## Contratos alinhados com a API

- Tratamento centralizado de `401` (limpa sessão e redireciona para `/login?reason=expired`) e `422` (`parseApiError` exibe mensagem geral e erros por campo).
- Validações locais alinhadas aos esquemas Zod do backend (cadastro, assistidos, criação de agendas em lote e ações do calendário).
- Calendário com filtro (`start`/`end`), criação (`add`), reagendamento (`update`) e exclusão (`delete`).

## Cuidados ao migrar do legado

- **Não porte exclusão implícita de agendas passadas**: telas de listagem e calendário assumem que o histórico não desaparece silenciosamente.
- **Trate `nome_assistido`, desvinculação e exclusão em transação**: antes de usar exclusão de assistidos em dados reais, garanta no backend a atualização transacional de `assistido_agendas.nome_assistido` e o desvínculo de agendas associadas.
