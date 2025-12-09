import dotenv from 'dotenv';
import path from 'path';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  dbPath: process.env.DB_PATH || path.resolve('data', 'data.db'),
  uploadDir: process.env.UPLOAD_DIR || path.resolve('uploads'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};

