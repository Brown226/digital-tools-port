import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UserRole } from '../types';

export interface JwtPayload {
  sub: string;
  role: UserRole;
  username: string;
}

export const signToken = (payload: JwtPayload) =>
  jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });

export const verifyToken = (token: string): JwtPayload =>
  jwt.verify(token, config.jwtSecret) as JwtPayload;

