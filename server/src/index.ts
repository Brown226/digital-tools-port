import express from 'express';
import cors from 'cors';
import path from 'path';
import { config } from './config';
import authRoutes from './routes/auth';
import categoryRoutes from './routes/categories';
import toolRoutes from './routes/tools';
import feedbackRoutes from './routes/feedback';
import logRoutes from './routes/logs';
import fileRoutes from './routes/files';
import userRoutes from './routes/users';
import favoriteRoutes from './routes/favorites';
import { initDatabase } from './db';

const app = express();

app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map((o) => o.trim()), credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/files', express.static(path.resolve(config.uploadDir)));

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/auth', authRoutes);
app.use('/categories', categoryRoutes);
app.use('/tools', toolRoutes);
app.use('/feedback', feedbackRoutes);
app.use('/logs', logRoutes);
app.use('/files', fileRoutes);
app.use('/users', userRoutes);
app.use('/favorites', favoriteRoutes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ message: '服务器错误' });
});

// 异步启动：先初始化数据库，再启动服务
async function start() {
  try {
    await initDatabase();
    app.listen(config.port, () => {
      console.log(`Backend listening on http://localhost:${config.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
