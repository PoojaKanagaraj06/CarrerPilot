import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isTest = nodeEnv === 'test' || Boolean(process.env.VITEST);

if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('FATAL: JWT_SECRET environment variable is required in production.');
}

const env = {
  nodeEnv,
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: isTest ? (process.env.TEST_MONGO_URI || '') : (process.env.MONGO_URI || ''),
  allowInMemoryDb: isTest ? true : process.env.ALLOW_IN_MEMORY_DB !== 'false',
  jwtSecret: process.env.JWT_SECRET || 'careerpilot-dev-only-secret-change-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};

if (!process.env.JWT_SECRET && nodeEnv !== 'test') {
  console.warn('[env] JWT_SECRET not set; using development fallback secret. Do not use in production.');
}

export default env;
