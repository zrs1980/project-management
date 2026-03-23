import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Role hierarchy: higher index = more privileged.
 * A role satisfies a required role if it is at least as privileged.
 */
const ROLE_HIERARCHY: Role[] = [
  Role.GUEST,
  Role.CUSTOMER_MEMBER,
  Role.CUSTOMER_ADMIN,
  Role.INTERNAL_CONSULTANT,
  Role.PROJECT_MANAGER,
  Role.INTERNAL_ADMIN,
  Role.SUPER_ADMIN,
];

function getRoleLevel(role: Role): number {
  const index = ROLE_HIERARCHY.indexOf(role);
  return index === -1 ? -1 : index;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('No authenticated user');
    }

    const userLevel = getRoleLevel(user.role);
    const hasAccess = requiredRoles.some((required) => userLevel >= getRoleLevel(required));

    if (!hasAccess) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
