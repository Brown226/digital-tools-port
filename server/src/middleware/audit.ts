import { Response, NextFunction } from 'express';
import { db } from '../db';
import { AuthedRequest } from './auth';
import { v4 as uuid } from 'uuid';

export const audit = (action: string, detailBuilder?: (req: AuthedRequest) => string | undefined) => {
  return async (req: AuthedRequest, _res: Response, next: NextFunction) => {
    try {
      const details = detailBuilder ? detailBuilder(req) : undefined;
      await db.run(
        `INSERT INTO audit_logs (id, "userId", action, details, "createdAt")
         VALUES ($1, $2, $3, $4, $5)`,
        [uuid(), req.user?.id ?? null, action, details || null, new Date().toISOString()]
      );
    } catch (err) {
      // 审计失败不阻塞业务，但记录到控制台
      console.warn('Audit log failed', err);
    }
    next();
  };
};
