import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { UserRole } from '../../../constants';

export interface AuthJwtPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  type: 'access' | 'refresh';
}

export function getJwtAccessSecret(): string {
  return process.env.JWT_ACCESS_SECRET || 'eduatlas-dev-access-secret-key';
}

export function getJwtRefreshSecret(): string {
  return process.env.JWT_REFRESH_SECRET || 'eduatlas-dev-refresh-secret-key';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const authHeader = req.headers?.authorization;

    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication token is required');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedException('Authentication token is required');
    }

    try {
      const payload = jwt.verify(token, getJwtAccessSecret()) as AuthJwtPayload;
      if (payload.type !== 'access') {
        throw new UnauthorizedException('Invalid access token type');
      }
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication token');
    }
  }
}
