import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface RefreshPayload {
  sub: string;
  email: string;
  tokenId: string;
}

@Injectable()
export class RefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          // Try HTTP-only cookie first
          const cookieToken = request?.cookies?.['refresh_token'] as string | undefined;
          if (cookieToken) return cookieToken;
          // Fallback to Authorization header
          const authHeader = request?.headers?.authorization;
          if (authHeader?.startsWith('Bearer ')) {
            return authHeader.substring(7);
          }
          return null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_REFRESH_SECRET', 'fallback-refresh-secret'),
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: RefreshPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, deletedAt: true },
    });

    if (!user || user.deletedAt !== null) {
      throw new UnauthorizedException('User not found');
    }

    // Verify the specific refresh token record is valid
    const tokenRecord = await this.prisma.refreshToken.findFirst({
      where: {
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { gte: new Date() },
      },
    });

    if (!tokenRecord) {
      throw new UnauthorizedException('Refresh token invalid or expired');
    }

    return { ...user, refreshTokenId: tokenRecord.id };
  }
}
