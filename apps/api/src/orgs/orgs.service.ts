import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateOrgDto } from './dto/create-org.dto';
import { UpdateOrgDto } from './dto/update-org.dto';
import { AddMemberDto } from './dto/add-member.dto';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

@Injectable()
export class OrgsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.organization.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { members: true, projects: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateOrgDto) {
    let slug = slugify(dto.name);

    // Ensure unique slug
    const existing = await this.prisma.organization.findUnique({ where: { slug } });
    if (existing) {
      slug = `${slug}-${Date.now()}`;
    }

    return this.prisma.organization.create({
      data: {
        name: dto.name,
        slug,
        logoUrl: dto.logoUrl,
      },
    });
  }

  async findOne(orgId: string) {
    const org = await this.prisma.organization.findFirst({
      where: { id: orgId, deletedAt: null },
      include: {
        _count: { select: { members: true, projects: true, teams: true } },
      },
    });

    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  async update(orgId: string, dto: UpdateOrgDto) {
    const org = await this.prisma.organization.findFirst({
      where: { id: orgId, deletedAt: null },
    });
    if (!org) throw new NotFoundException('Organization not found');

    const updateData: { name?: string; logoUrl?: string; slug?: string } = {};

    if (dto.name) {
      updateData.name = dto.name;
      const newSlug = slugify(dto.name);
      const conflict = await this.prisma.organization.findFirst({
        where: { slug: newSlug, id: { not: orgId } },
      });
      updateData.slug = conflict ? `${newSlug}-${Date.now()}` : newSlug;
    }

    if (dto.logoUrl !== undefined) {
      updateData.logoUrl = dto.logoUrl;
    }

    return this.prisma.organization.update({
      where: { id: orgId },
      data: updateData,
    });
  }

  async archive(orgId: string) {
    const org = await this.prisma.organization.findFirst({
      where: { id: orgId, deletedAt: null },
    });
    if (!org) throw new NotFoundException('Organization not found');

    return this.prisma.organization.update({
      where: { id: orgId },
      data: { deletedAt: new Date() },
    });
  }

  async listMembers(orgId: string) {
    const org = await this.prisma.organization.findFirst({
      where: { id: orgId, deletedAt: null },
    });
    if (!org) throw new NotFoundException('Organization not found');

    return this.prisma.organizationMember.findMany({
      where: { organizationId: orgId },
      include: {
        user: {
          select: { id: true, email: true, name: true, avatarUrl: true, role: true, deletedAt: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async addMember(orgId: string, dto: AddMemberDto) {
    const org = await this.prisma.organization.findFirst({
      where: { id: orgId, deletedAt: null },
    });
    if (!org) throw new NotFoundException('Organization not found');

    const user = await this.prisma.user.findFirst({
      where: { id: dto.userId, deletedAt: null },
    });
    if (!user) throw new NotFoundException('User not found');

    const existing = await this.prisma.organizationMember.findUnique({
      where: { userId_organizationId: { userId: dto.userId, organizationId: orgId } },
    });

    if (existing) {
      throw new ConflictException('User is already a member of this organization');
    }

    return this.prisma.organizationMember.create({
      data: {
        userId: dto.userId,
        organizationId: orgId,
        role: dto.role,
      },
      include: {
        user: { select: { id: true, email: true, name: true, avatarUrl: true } },
      },
    });
  }

  async removeMember(orgId: string, userId: string) {
    const membership = await this.prisma.organizationMember.findUnique({
      where: { userId_organizationId: { userId, organizationId: orgId } },
    });

    if (!membership) throw new NotFoundException('Member not found');

    await this.prisma.organizationMember.delete({
      where: { userId_organizationId: { userId, organizationId: orgId } },
    });
  }

  async getAuditLog(orgId: string, page = 1, limit = 50) {
    const skip = (page - 1) * limit;
    const [logs, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where: { organizationId: orgId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, email: true, name: true } },
        },
      }),
      this.prisma.auditLog.count({ where: { organizationId: orgId } }),
    ]);

    return {
      data: logs,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }
}
