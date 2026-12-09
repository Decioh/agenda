import 'dotenv/config';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('JWT_SECRET não definido no ambiente.');
}

const rawOrigins = process.env.CORS_ORIGINS ?? 'http://localhost:4200,http://127.0.0.1:4200';

export const config = {
  port: Number(process.env.PORT ?? 8000),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '12h',
  corsOrigins: rawOrigins
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean),
};
