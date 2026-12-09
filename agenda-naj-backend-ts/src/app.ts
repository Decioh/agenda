import cors from 'cors';
import express from 'express';
import { config } from './lib/config.js';
import { errorHandler } from './lib/errors.js';
import { agendasRouter } from './routes/agendas.routes.js';
import { assistidosRouter } from './routes/assistidos.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { calendarioRouter } from './routes/calendario.routes.js';

export const app = express();

app.use(
  cors({
    origin: config.corsOrigins,
    credentials: false,
  }),
);
app.use(express.json());

app.use('/api', authRouter);
app.use('/api', assistidosRouter);
app.use('/api', agendasRouter);
app.use('/api', calendarioRouter);

app.use(errorHandler);
