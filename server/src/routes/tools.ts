import { Router } from 'express';
import { db } from '../db';
import { AuthedRequest, requireAuth, requireRole } from '../middleware/auth';
import { UserRole } from '../types';
import { audit } from '../middleware/audit';
import { v4 as uuid } from 'uuid';

const router = Router();

router.get('/', (_req, res) => {
  const tools = db.prepare('SELECT * FROM tools ORDER BY updatedAt DESC').all();
  const versionsStmt = db.prepare('SELECT * FROM tool_versions WHERE toolId = ? ORDER BY createdAt DESC');
  const result = tools.map((t) => ({
    ...t,
    versions: versionsStmt.all(t.id),
  }));
  res.json(result);
});

router.get('/:id', (req, res) => {
  const tool = db.prepare('SELECT * FROM tools WHERE id = ?').get(req.params.id);
  if (!tool) return res.status(404).json({ message: '未找到工具' });
  const versions = db.prepare('SELECT * FROM tool_versions WHERE toolId = ? ORDER BY createdAt DESC').all(tool.id);
  res.json({ ...tool, versions });
});

router.post(
  '/',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  audit('tool:create', (req) => `name=${req.body?.name}`),
  (req: AuthedRequest, res) => {
    // 处理前端传递的嵌套结构
    let name, description, category, icon, version, changelog, fileUrl, manualUrl, size;
    
    // 检查是否是嵌套结构（前端传递的格式）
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
      // 兼容旧的扁平结构
      ({ name, description, category, icon, version, changelog, fileUrl, manualUrl, size } = req.body);
    }
    
    if (!name || !description || !category || !version || !changelog || !fileUrl || !size) {
      return res.status(400).json({ message: '缺少必填字段' });
    }
    const toolId = uuid();
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO tools (id, name, description, category, authorId, icon, updatedAt) VALUES (@id,@name,@description,@category,@authorId,@icon,@updatedAt)'
    ).run({
      id: toolId,
      name,
      description,
      category,
      authorId: req.user!.id,
      icon,
      updatedAt: now,
    });

    db.prepare(
      'INSERT INTO tool_versions (id, toolId, version, changelog, fileUrl, manualUrl, createdAt, size) VALUES (@id,@toolId,@version,@changelog,@fileUrl,@manualUrl,@createdAt,@size)'
    ).run({
      id: uuid(),
      toolId,
      version,
      changelog,
      fileUrl,
      manualUrl,
      createdAt: now,
      size,
    });

    const versions = db.prepare('SELECT * FROM tool_versions WHERE toolId = ? ORDER BY createdAt DESC').all(toolId);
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
  }
);

router.post(
  '/:id/version',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  audit('tool:addVersion', (req) => `id=${req.params.id};version=${req.body?.version}`),
  (req: AuthedRequest, res) => {
    const { id } = req.params;
    const tool = db.prepare('SELECT * FROM tools WHERE id = ?').get(id);
    if (!tool) return res.status(404).json({ message: '未找到工具' });

    const { version, changelog, fileUrl, manualUrl, size } = req.body;
    if (!version || !changelog || !fileUrl || !size) {
      return res.status(400).json({ message: '缺少必填字段' });
    }

    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO tool_versions (id, toolId, version, changelog, fileUrl, manualUrl, createdAt, size) VALUES (@id,@toolId,@version,@changelog,@fileUrl,@manualUrl,@createdAt,@size)'
    ).run({
      id: uuid(),
      toolId: id,
      version,
      changelog,
      fileUrl,
      manualUrl,
      createdAt: now,
      size,
    });

    db.prepare('UPDATE tools SET updatedAt = @updatedAt WHERE id = @id').run({ id, updatedAt: now });

    const versions = db.prepare('SELECT * FROM tool_versions WHERE toolId = ? ORDER BY createdAt DESC').all(id);
    res.json({ ...tool, updatedAt: now, versions });
  }
);

router.delete(
  '/:id',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  audit('tool:delete', (req) => `id=${req.params.id}`),
  (req: AuthedRequest, res) => {
    const { id } = req.params;
    
    // 检查工具是否存在
    const tool = db.prepare('SELECT * FROM tools WHERE id = ?').get(id);
    if (!tool) return res.status(404).json({ message: '未找到工具' });
    
    // 开启事务
    db.prepare('BEGIN TRANSACTION').run();
    
    try {
      // 删除相关的版本
      db.prepare('DELETE FROM tool_versions WHERE toolId = ?').run(id);
      
      // 删除相关的收藏
      db.prepare('DELETE FROM favorites WHERE toolId = ?').run(id);
      
      // 删除相关的反馈
      db.prepare('DELETE FROM feedback WHERE toolId = ?').run(id);
      
      // 删除相关的日志
      db.prepare('DELETE FROM download_logs WHERE toolId = ?').run(id);
      
      // 最后删除工具本身
      db.prepare('DELETE FROM tools WHERE id = ?').run(id);
      
      // 提交事务
      db.prepare('COMMIT').run();
      
      res.json({ message: '工具删除成功' });
    } catch (error) {
      // 回滚事务
      db.prepare('ROLLBACK').run();
      console.error('删除工具失败:', error);
      res.status(500).json({ message: '删除工具失败' });
    }
  }
);

export default router;

