export class CreateAuditLogDto {
  organizationId?: string;
  projectId?: string;
  userId?: string;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata?: Record<string, unknown>;
}
