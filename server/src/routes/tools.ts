import { Router } from 'express';
import { db } from '../db';
import { AuthedRequest, requireAuth, requireRole } from '../middleware/auth';
import { UserRole } from '../types';
import { audit } from '../middleware/audit';
import { v4 as uuid } from 'uuid';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const tools = await db.all('SELECT * FROM tools ORDER BY "updatedAt" DESC');
    const result = await Promise.all(
      tools.map(async (t) => {
        const versions = await db.all('SELECT * FROM tool_versions WHERE "toolId" = $1 ORDER BY "createdAt" DESC', [t.id]);
        return { ...t, versions };
      })
    );
    res.json(result);
  } catch (err) {
    console.error('Get tools error:', err);
    res.status(500).json({ message: '获取工具列表失败' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const tool = await db.get('SELECT * FROM tools WHERE id = $1', [req.params.id]);
    if (!tool) return res.status(404).json({ message: '未找到工具' });
    const versions = await db.all('SELECT * FROM tool_versions WHERE "toolId" = $1 ORDER BY "createdAt" DESC', [tool.id]);
    res.json({ ...tool, versions });
  } catch (err) {
    console.error('Get tool error:', err);
    res.status(500).json({ message: '获取工具详情失败' });
  }
});

router.post(
  '/',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  audit('tool:create', (req) => `name=${req.body?.name}`),
  async (req: AuthedRequest, res) => {
    try {
      let name, description, category, icon, version, changelog, fileUrl, manualUrl, size;

      if (req.body.version) {
        name = req.body.name;
        description = req.body.description;
        category = req.body.category;
        icon = req.body.icon;
        version = req.body.version.version;
        changelog = req.body.version.changelog;
        fileUrl = req.body.version.fileUrl;
        manualUrl = req.body.version.manualUrl;
        size = req.body.version.size;
      } else {
        ({ name, description, category, icon, version, changelog, fileUrl, manualUrl, size } = req.body);
      }

      if (!name || !description || !category || !version || !changelog || !fileUrl || !size) {
        return res.status(400).json({ message: '缺少必填字段' });
      }
      const toolId = uuid();
      const now = new Date().toISOString();

      await db.run(
        'INSERT INTO tools (id, name, description, category, "authorId", icon, "updatedAt") VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [toolId, name, description, category, req.user!.id, icon || null, now]
      );

      await db.run(
        'INSERT INTO tool_versions (id, "toolId", version, changelog, "fileUrl", "manualUrl", "createdAt", size) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [uuid(), toolId, version, changelog, fileUrl, manualUrl || null, now, size]
      );

      const versions = await db.all('SELECT * FROM tool_versions WHERE "toolId" = $1 ORDER BY "createdAt" DESC', [toolId]);
      res.status(201).json({
        id: toolId,
        name,
        description,
        category,
        authorId: req.user!.id,
        icon,
        updatedAt: now,
        versions,
      });
    } catch (err) {
      console.error('Create tool error:', err);
      res.status(500).json({ message: '创建工具失败' });
    }
  }
);

router.post(
  '/:id/version',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  audit('tool:addVersion', (req) => `id=${req.params.id};version=${req.body?.version}`),
  async (req: AuthedRequest, res) => {
    try {
      const { id } = req.params;
      const tool = await db.get('SELECT * FROM tools WHERE id = $1', [id]);
      if (!tool) return res.status(404).json({ message: '未找到工具' });

      const { version, changelog, fileUrl, manualUrl, size } = req.body;
      if (!version || !changelog || !fileUrl || !size) {
        return res.status(400).json({ message: '缺少必填字段' });
      }

      const now = new Date().toISOString();
      await db.run(
        'INSERT INTO tool_versions (id, "toolId", version, changelog, "fileUrl", "manualUrl", "createdAt", size) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [uuid(), id, version, changelog, fileUrl, manualUrl || null, now, size]
      );

      await db.run('UPDATE tools SET "updatedAt" = $1 WHERE id = $2', [now, id]);

      const versions = await db.all('SELECT * FROM tool_versions WHERE "toolId" = $1 ORDER BY "createdAt" DESC', [id]);
      res.json({ ...tool, updatedAt: now, versions });
    } catch (err) {
      console.error('Add version error:', err);
      res.status(500).json({ message: '添加版本失败' });
    }
  }
);

router.delete(
  '/:id',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  audit('tool:delete', (req) => `id=${req.params.id}`),
  async (req: AuthedRequest, res) => {
    const { id } = req.params;
    try {
      const tool = await db.get('SELECT * FROM tools WHERE id = $1', [id]);
      if (!tool) return res.status(404).json({ message: '未找到工具' });

      await db.transaction(async (client) => {
        await client.query('DELETE FROM tool_versions WHERE "toolId" = $1', [id]);
        await client.query('DELETE FROM favorites WHERE "toolId" = $1', [id]);
        await client.query('DELETE FROM feedback WHERE "toolId" = $1', [id]);
        await client.query('DELETE FROM download_logs WHERE "toolId" = $1', [id]);
        await client.query('DELETE FROM tools WHERE id = $1', [id]);
      });

      res.json({ message: '工具删除成功' });
    } catch (error) {
      console.error('删除工具失败:', error);
      res.status(500).json({ message: '删除工具失败' });
    }
  }
);

export default router;
