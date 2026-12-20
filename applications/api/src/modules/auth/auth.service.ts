import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { User } from '../../database/models/user.model';
import { ActivityLog } from '../../database/models/activity-log.model';
import { AuthJwtPayload, getJwtAccessSecret, getJwtRefreshSecret } from './guards/jwt-auth.guard';

export interface SanitizedUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt: Date | null;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User) private readonly userModel: typeof User,
    @InjectModel(ActivityLog) private readonly activityLogModel: typeof ActivityLog,
  ) {}

  private sanitizeUser(user: User): SanitizedUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt,
    };
  }

  private signTokens(user: User) {
    const basePayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };

    const accessExpiresIn = (process.env.JWT_ACCESS_EXPIRES_IN || '15m') as jwt.SignOptions['expiresIn'];
    const refreshExpiresIn = (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];

    const accessToken = jwt.sign(
      { ...basePayload, type: 'access' },
      getJwtAccessSecret(),
      { expiresIn: accessExpiresIn },
    );

    const refreshToken = jwt.sign(
      { ...basePayload, type: 'refresh' },
      getJwtRefreshSecret(),
      { expiresIn: refreshExpiresIn },
    );

    return { accessToken, refreshToken };
  }

  async logActivity(params: {
    actorId?: string | null;
    actorEmail?: string | null;
    action: string;
    resource?: string;
    method?: string;
    path?: string;
    statusCode?: number;
    requestId?: string;
    metadata?: Record<string, unknown>;
  }) {
    try {
      await this.activityLogModel.create({
        id: randomUUID(),
        actorId: params.actorId ?? null,
        actorEmail: params.actorEmail ?? null,
        action: params.action,
        resource: params.resource ?? null,
        method: params.method ?? null,
        path: params.path ?? null,
        statusCode: params.statusCode ?? null,
        requestId: params.requestId ?? null,
        metadata: params.metadata ?? null,
      });
    } catch {
      // Do not fail auth request if audit log insert fails
    }
  }

  async login(email: string, password: string, requestId?: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.userModel.findOne({ where: { email: normalizedEmail } });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = this.signTokens(user);
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
    user.refreshTokenHash = refreshTokenHash;
    user.lastLoginAt = new Date();
    await user.save();

    await this.logActivity({
      actorId: user.id,
      actorEmail: user.email,
      action: 'AUTH_LOGIN',
      resource: 'auth',
      method: 'POST',
      path: '/api/v1/auth/login',
      statusCode: 200,
      requestId,
      metadata: { role: user.role },
    });

    return {
      message: 'Login successful',
      data: {
        user: this.sanitizeUser(user),
        tokens,
      },
      meta: null,
    };
  }

  async refresh(refreshToken: string, requestId?: string) {
    let payload: AuthJwtPayload;
    try {
      payload = jwt.verify(refreshToken, getJwtRefreshSecret()) as AuthJwtPayload;
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token type');
    }

    const user = await this.userModel.findByPk(payload.sub);
    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new UnauthorizedException('Session has been revoked');
    }

    const matches = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!matches) {
      throw new UnauthorizedException('Refresh token mismatch');
    }

    const tokens = this.signTokens(user);
    user.refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
    await user.save();

    await this.logActivity({
      actorId: user.id,
      actorEmail: user.email,
      action: 'AUTH_REFRESH',
      resource: 'auth',
      method: 'POST',
      path: '/api/v1/auth/refresh',
      statusCode: 200,
      requestId,
    });

    return {
      message: 'Token refreshed successfully',
      data: {
        user: this.sanitizeUser(user),
        tokens,
      },
      meta: null,
    };
  }

  async logout(userId: string, requestId?: string) {
    const user = await this.userModel.findByPk(userId);
    if (user) {
      user.refreshTokenHash = null;
      await user.save();

      await this.logActivity({
        actorId: user.id,
        actorEmail: user.email,
        action: 'AUTH_LOGOUT',
        resource: 'auth',
        method: 'POST',
        path: '/api/v1/auth/logout',
        statusCode: 200,
        requestId,
      });
    }

    return {
      message: 'Logged out successfully',
      data: null,
      meta: null,
    };
  }

  async me(userId: string) {
    const user = await this.userModel.findByPk(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User account is not active');
    }

    return {
      message: 'Current user fetched successfully',
      data: this.sanitizeUser(user),
      meta: null,
    };
  }
}
