import { app } from './app.js';
import { config } from './lib/config.js';

app.listen(config.port, () => {
  console.log(`Agenda NAJ API rodando em http://localhost:${config.port}/api`);
});
