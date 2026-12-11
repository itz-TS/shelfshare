import 'dotenv/config';

const required = ['MONGODB_URI', 'JWT_SECRET'];

export function loadConfig() {
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length && process.env.NODE_ENV !== 'test') {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }

  return {
    port: Number(process.env.PORT) || 5000,
    mongoUri: process.env.MONGODB_URI,
    jwtSecret: process.env.JWT_SECRET || 'test-secret',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    maxLoanDays: Number(process.env.MAX_LOAN_DAYS) || 30,
  };
}

export const config = loadConfig();
