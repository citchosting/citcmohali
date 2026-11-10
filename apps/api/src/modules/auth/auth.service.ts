// apps/api/src/modules/auth/auth.service.ts

import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { SignJWT } from 'jose';
import argon2 from 'argon2';
import speakeasy from 'speakeasy';
import { randomBytes } from 'node:crypto';
import { loadConfig } from '@citc/config';
import { prisma } from '@citc/db';

import { encrypt, decrypt, hashToken } from '../../common/crypto.js';

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_DAYS = 30;
const MAX_FAILED_ATTEMPTS = 10;
const LOCKOUT_MINUTES = 15;

export interface LoginDto {
  email: string;
  password: string;
  totp?: string;
}

export interface ResetPasswordDto {
  token: string;
  newPassword: string;
}

@Injectable()
export class AuthService {
  /**
   * Generates a signed JWT access token (15-min lifetime).
   */
  async generateAccessToken(userId: string, email: string): Promise<string> {
    const config = loadConfig();
    const secret = new TextEncoder().encode(config.JWT_ACCESS_SECRET);

    return new SignJWT({ sub: userId, email })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(ACCESS_TOKEN_EXPIRY)
      .sign(secret);
  }

  /**
   * Generates a secure random refresh token string and stores its hash in DB.
   */
  async createRefreshToken(
    userId: string,
    userAgent?: string,
    ip?: string,
  ): Promise<string> {
    const rawToken = randomBytes(48).toString('base64url');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_DAYS);

    await prisma.refreshToken.create({
      data: {
        id: randomBytes(16).toString('hex'),
        userId,
        tokenHash,
        expiresAt,
        userAgent,
        ip,
      },
    });

    return rawToken;
  }

  /**
   * Authenticates user with email, password, and optional TOTP.
   */
  async login(dto: LoginDto, ip?: string, userAgent?: string) {
    const email = dto.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException({
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
      });
    }

    if (!user.isActive) {
      throw new UnauthorizedException({
        error: { code: 'ACCOUNT_INACTIVE', message: 'Account is deactivated' },
      });
    }

    // Check account lockout
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesRemaining = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 60000,
      );
      throw new UnauthorizedException({
        error: {
          code: 'ACCOUNT_LOCKED',
          message: `Account is locked. Try again in ${minutesRemaining} minutes`,
        },
      });
    }

    // Verify password with argon2id
    const passwordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!passwordValid) {
      const failedCount = user.failedLoginCount + 1;
      const updateData: { failedLoginCount: number; lockedUntil?: Date } = {
        failedLoginCount: failedCount,
      };

      if (failedCount >= MAX_FAILED_ATTEMPTS) {
        const lockoutTime = new Date();
        lockoutTime.setMinutes(lockoutTime.getMinutes() + LOCKOUT_MINUTES);
        updateData.lockedUntil = lockoutTime;
      }

      await prisma.user.update({
        where: { id: user.id },
        data: updateData,
      });

      throw new UnauthorizedException({
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
      });
    }

    // Check 2FA if enabled
    if (user.twoFactorEnabled) {
      if (!dto.totp) {
        return {
          requires2FA: true,
          message: 'Two-factor authentication code required',
        };
      }

      if (!user.twoFactorSecret) {
        throw new UnauthorizedException({
          error: { code: '2FA_ERROR', message: '2FA secret not configured' },
        });
      }

      const decryptedSecret = decrypt(user.twoFactorSecret);
      const isTotpValid = speakeasy.totp.verify({
        secret: decryptedSecret,
        encoding: 'base32',
        token: dto.totp,
        window: 1,
      });
      if (!isTotpValid) {
        throw new UnauthorizedException({
          error: { code: 'INVALID_TOTP', message: 'Invalid two-factor authentication code' },
        });
      }
    }

    // Successful login -> reset failed attempts and update lastLoginAt
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    // Create tokens
    const accessToken = await this.generateAccessToken(user.id, user.email);
    const refreshToken = await this.createRefreshToken(user.id, userAgent, ip);

    const userProfile = await this.getMe(user.id);

    return {
      accessToken,
      refreshToken,
      user: userProfile,
    };
  }

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        isSuperAdmin: true,
        twoFactorEnabled: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const memberships = await prisma.siteMembership.findMany({
      where: { userId: user.id },
      include: {
        site: { select: { id: true, key: true, name: true } },
        role: { select: { id: true, name: true, permissions: true } },
      },
    });

    const userMemberships = memberships.map((m) => ({
      siteId: m.siteId,
      siteKey: m.site.key,
      siteName: m.site.name,
      roleName: m.role.name,
      permissions: m.role.permissions,
    }));

    if (user.isSuperAdmin) {
      const allSites = await prisma.site.findMany({
        select: { id: true, key: true, name: true },
        orderBy: { name: 'asc' },
      });
      const existingSiteIds = new Set(userMemberships.map((m) => m.siteId));
      for (const s of allSites) {
        if (!existingSiteIds.has(s.id)) {
          userMemberships.push({
            siteId: s.id,
            siteKey: s.key,
            siteName: s.name,
            roleName: 'Super Administrator',
            permissions: ['*'],
          });
        }
      }
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      isSuperAdmin: user.isSuperAdmin,
      twoFactorEnabled: user.twoFactorEnabled,
      memberships: userMemberships,
    };
  }

  /**
   * Refreshes access token and rotates the refresh token.
   */
  async refresh(rawRefreshToken: string, ip?: string, userAgent?: string) {
    if (!rawRefreshToken) {
      throw new UnauthorizedException({
        error: { code: 'MISSING_REFRESH_TOKEN', message: 'Refresh token cookie required' },
      });
    }

    const tokenHash = hashToken(rawRefreshToken);
    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!storedToken || storedToken.revokedAt || storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException({
        error: { code: 'INVALID_REFRESH_TOKEN', message: 'Invalid or expired refresh token' },
      });
    }

    if (!storedToken.user.isActive) {
      throw new UnauthorizedException({
        error: { code: 'USER_INACTIVE', message: 'Account is deactivated' },
      });
    }

    // Revoke old refresh token (rotation)
    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    // Issue new pair
    const accessToken = await this.generateAccessToken(
      storedToken.user.id,
      storedToken.user.email,
    );
    const newRefreshToken = await this.createRefreshToken(
      storedToken.user.id,
      userAgent,
      ip,
    );

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  /**
   * Logs out user by revoking the refresh token.
   */
  async logout(rawRefreshToken: string) {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /**
   * Initiates password reset flow.
   */
  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    // Even if user not found, respond with success to prevent user enumeration
    if (!user || !user.isActive) {
      return { message: 'If this email is registered, a password reset link has been sent.' };
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 30); // 30-min expiration

    await prisma.passwordReset.create({
      data: {
        id: randomBytes(16).toString('hex'),
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    // In local dev, log the reset token / link
    console.log(`[PASSWORD RESET] Token for ${user.email}: ${rawToken}`);

    return {
      message: 'If this email is registered, a password reset link has been sent.',
      // For local testing convenience only
      resetToken: process.env.NODE_ENV !== 'production' ? rawToken : undefined,
    };
  }

  /**
   * Resets password using a valid single-use reset token.
   */
  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = hashToken(dto.token);
    const resetRecord = await prisma.passwordReset.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!resetRecord || resetRecord.usedAt || resetRecord.expiresAt < new Date()) {
      throw new BadRequestException({
        error: { code: 'INVALID_RESET_TOKEN', message: 'Password reset link is invalid or has expired' },
      });
    }

    const passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: {
          passwordHash,
          failedLoginCount: 0,
          lockedUntil: null,
        },
      }),
      prisma.passwordReset.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
      // Revoke all existing refresh tokens for security
      prisma.refreshToken.updateMany({
        where: { userId: resetRecord.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { message: 'Password has been successfully updated' };
  }

  /**
   * Generates a new TOTP secret for 2FA setup.
   */
  async setup2FA(userId: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const secretObj = speakeasy.generateSecret({ length: 20 });
    const secret = secretObj.base32;
    const encryptedSecret = encrypt(secret);

    await prisma.user.update({
      where: { id: userId },
      data: { twoFactorSecret: encryptedSecret },
    });

    const otpauthUrl = speakeasy.otpauthURL({
      secret,
      label: encodeURIComponent(user.email),
      issuer: 'CITC Sapphire',
      encoding: 'base32',
    });

    return {
      secret,
      otpauthUrl,
    };
  }

  /**
   * Verifies TOTP code and activates 2FA.
   */
  async verify2FA(userId: string, code: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.twoFactorSecret) {
      throw new BadRequestException({
        error: { code: 'NO_2FA_SETUP', message: '2FA has not been set up' },
      });
    }

    const decryptedSecret = decrypt(user.twoFactorSecret);
    const isValid = speakeasy.totp.verify({
      secret: decryptedSecret,
      encoding: 'base32',
      token: code,
      window: 1,
    });

    if (!isValid) {
      throw new BadRequestException({
        error: { code: 'INVALID_CODE', message: 'Invalid authentication code' },
      });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: true },
    });

    return { message: 'Two-factor authentication successfully enabled' };
  }

  /**
   * Disables 2FA after password confirmation.
   */
  async disable2FA(userId: string, password: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const passwordValid = await argon2.verify(user.passwordHash, password);

    if (!passwordValid) {
      throw new UnauthorizedException({
        error: { code: 'INVALID_PASSWORD', message: 'Incorrect password' },
      });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: false, twoFactorSecret: null },
    });

    return { message: 'Two-factor authentication disabled' };
  }
}

