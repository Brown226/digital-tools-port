import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { config } from '../config';
import { requireAuth, requireRole } from '../middleware/auth';
import { UserRole } from '../types';
import { audit } from '../middleware/audit';

const router = Router();

if (!fs.existsSync(config.uploadDir)) {
  fs.mkdirSync(config.uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.uploadDir),
  filename: (_req, file, cb) => {
    // 直接使用用户上传时的原始文件名，不添加时间戳前缀
    // 这样URL中的文件名就是原始文件名，浏览器下载时会使用正确的文件名
    cb(null, file.originalname);
  },
});

const upload = multer({ storage });

router.post(
  '/upload',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  upload.single('file'),
  audit('file:upload', (req) => `filename=${req.file?.originalname}`),
  (req, res) => {
    if (!req.file) return res.status(400).json({ message: '未收到文件' });
    const url = `/files/${req.file.filename}`;
    res.status(201).json({ url, filename: req.file.filename, size: req.file.size });
  }
);

router.get('/:filename', (req, res) => {
  const filename = req.params.filename;
  // 强制从查询参数中获取原始文件名
  const originalFilename = req.query.originalFilename as string;
  
  // 直接使用查询参数中的文件名，不做任何提取操作
  const finalFilename = originalFilename || filename;
  
  const filePath = path.join(config.uploadDir, filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ message: '文件不存在' });
  
  // 设置Content-Disposition头，确保浏览器使用正确的文件名
  // 使用多种编码方式，确保兼容各种浏览器
  // 使用纯UTF-8编码的filename*参数，优先被现代浏览器识别
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(finalFilename)}; filename="${finalFilename}"`);
  res.setHeader('Content-Type', 'application/octet-stream');
  
  res.sendFile(path.resolve(filePath));
});

export default router;

