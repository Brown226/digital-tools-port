import { Response, NextFunction } from 'express';
import { db } from '../db';
import { AuthedRequest } from './auth';
import { v4 as uuid } from 'uuid';

export const audit = (action: string, detailBuilder?: (req: AuthedRequest) => string | undefined) => {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    try {
      const details = detailBuilder ? detailBuilder(req) : undefined;
      db.prepare(`INSERT INTO audit_logs (id, userId, action, details, createdAt)
        VALUES (@id, @userId, @action, @details, @createdAt)
      `).run({
        id: uuid(),
        userId: req.user?.id ?? null,
        action,
        details,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      // 审计失败不阻塞业务，但记录到控制台
      console.warn('Audit log failed', err);
    }
    next();
  };
};

