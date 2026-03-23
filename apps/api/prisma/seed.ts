import { PrismaClient, Role, ProjectStatus, TaskStatus, TaskPriority } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const BCRYPT_ROUNDS = 12;

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

const netsuitPhases = [
  {
    name: 'Discovery',
    order: 1,
    tasks: [
      { title: 'Kickoff meeting with stakeholders', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Document current business processes', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Internal gap analysis review', priority: TaskPriority.MEDIUM, isInternal: true },
    ],
    milestone: { name: 'Discovery Sign-Off', requiresSignOff: true, isCritical: true },
  },
  {
    name: 'Solution Design',
    order: 2,
    tasks: [
      { title: 'Define chart of accounts structure', priority: TaskPriority.CRITICAL, isInternal: false },
      { title: 'Design workflow automations', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Internal solution architecture review', priority: TaskPriority.HIGH, isInternal: true },
    ],
    milestone: { name: 'Solution Design Approved', requiresSignOff: true, isCritical: true },
  },
  {
    name: 'Configuration & Build',
    order: 3,
    tasks: [
      { title: 'Configure subsidiary and legal entities', priority: TaskPriority.HIGH, isInternal: true },
      { title: 'Build custom forms and workflows', priority: TaskPriority.HIGH, isInternal: true },
      { title: 'Review configuration with client team', priority: TaskPriority.MEDIUM, isInternal: false },
    ],
    milestone: { name: 'Build Complete', requiresSignOff: false, isCritical: false },
  },
  {
    name: 'Data Migration',
    order: 4,
    tasks: [
      { title: 'Provide data extract templates to client', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Client completes legacy data extraction', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Data cleansing and transformation', priority: TaskPriority.CRITICAL, isInternal: true },
    ],
    milestone: { name: 'Data Migration Validated', requiresSignOff: true, isCritical: true },
  },
  {
    name: 'UAT',
    order: 5,
    tasks: [
      { title: 'Prepare UAT test scripts', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Execute UAT cycles', priority: TaskPriority.CRITICAL, isInternal: false },
      { title: 'Resolve UAT defects', priority: TaskPriority.HIGH, isInternal: true },
    ],
    milestone: { name: 'UAT Sign-Off', requiresSignOff: true, isCritical: true },
  },
  {
    name: 'Go-Live',
    order: 6,
    tasks: [
      { title: 'Final data cutover preparation', priority: TaskPriority.CRITICAL, isInternal: true },
      { title: 'Go-live checklist review', priority: TaskPriority.CRITICAL, isInternal: false },
      { title: 'Production environment cutover', priority: TaskPriority.CRITICAL, isInternal: true },
    ],
    milestone: { name: 'Go-Live Complete', requiresSignOff: true, isCritical: true },
  },
  {
    name: 'Hypercare',
    order: 7,
    tasks: [
      { title: 'Daily hypercare stand-up calls', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Monitor system performance and errors', priority: TaskPriority.HIGH, isInternal: true },
      { title: 'Hypercare issue resolution', priority: TaskPriority.MEDIUM, isInternal: false },
    ],
    milestone: { name: 'Hypercare Period Complete', requiresSignOff: true, isCritical: false },
  },
];

async function main() {
  console.log('Seeding database...');

  // Create internal users
  const adminHash = await hashPassword('password');
  const pmHash = await hashPassword('password');
  const customerAdminHash = await hashPassword('password');
  const memberHash = await hashPassword('password');

  const internalAdmin = await prisma.user.upsert({
    where: { email: 'admin@internal.com' },
    update: {},
    create: {
      email: 'admin@internal.com',
      name: 'Internal Admin',
      passwordHash: adminHash,
      role: Role.INTERNAL_ADMIN,
    },
  });

  const projectManager = await prisma.user.upsert({
    where: { email: 'pm@internal.com' },
    update: {},
    create: {
      email: 'pm@internal.com',
      name: 'Project Manager',
      passwordHash: pmHash,
      role: Role.PROJECT_MANAGER,
    },
  });

  // Create Acme Corp organization
  const acmeOrg = await prisma.organization.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: {
      name: 'Acme Corp',
      slug: 'acme-corp',
    },
  });

  // Create customer users
  const customerAdmin = await prisma.user.upsert({
    where: { email: 'customer-admin@acme.com' },
    update: {},
    create: {
      email: 'customer-admin@acme.com',
      name: 'Acme Admin',
      passwordHash: customerAdminHash,
      role: Role.CUSTOMER_ADMIN,
    },
  });

  const customerMember = await prisma.user.upsert({
    where: { email: 'member@acme.com' },
    update: {},
    create: {
      email: 'member@acme.com',
      name: 'Acme Member',
      passwordHash: memberHash,
      role: Role.CUSTOMER_MEMBER,
    },
  });

  // Add org members
  await prisma.organizationMember.upsert({
    where: { userId_organizationId: { userId: internalAdmin.id, organizationId: acmeOrg.id } },
    update: {},
    create: { userId: internalAdmin.id, organizationId: acmeOrg.id, role: Role.INTERNAL_ADMIN },
  });

  await prisma.organizationMember.upsert({
    where: { userId_organizationId: { userId: projectManager.id, organizationId: acmeOrg.id } },
    update: {},
    create: { userId: projectManager.id, organizationId: acmeOrg.id, role: Role.PROJECT_MANAGER },
  });

  await prisma.organizationMember.upsert({
    where: { userId_organizationId: { userId: customerAdmin.id, organizationId: acmeOrg.id } },
    update: {},
    create: { userId: customerAdmin.id, organizationId: acmeOrg.id, role: Role.CUSTOMER_ADMIN },
  });

  await prisma.organizationMember.upsert({
    where: { userId_organizationId: { userId: customerMember.id, organizationId: acmeOrg.id } },
    update: {},
    create: { userId: customerMember.id, organizationId: acmeOrg.id, role: Role.CUSTOMER_MEMBER },
  });

  // Create NetSuite Implementation project
  const existingProject = await prisma.project.findFirst({
    where: { organizationId: acmeOrg.id, name: 'Acme Corp NetSuite Implementation' },
  });

  let project = existingProject;
  if (!project) {
    project = await prisma.project.create({
      data: {
        organizationId: acmeOrg.id,
        name: 'Acme Corp NetSuite Implementation',
        description: 'Full NetSuite ERP implementation for Acme Corp covering financials, inventory, and CRM modules.',
        status: ProjectStatus.ACTIVE,
        startDate: new Date('2026-01-15'),
        targetGoLiveDate: new Date('2026-09-30'),
      },
    });
  }

  // Add project members
  await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId: project.id, userId: projectManager.id } },
    update: {},
    create: { projectId: project.id, userId: projectManager.id, role: Role.PROJECT_MANAGER },
  });

  await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId: project.id, userId: customerAdmin.id } },
    update: {},
    create: { projectId: project.id, userId: customerAdmin.id, role: Role.CUSTOMER_ADMIN },
  });

  await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId: project.id, userId: customerMember.id } },
    update: {},
    create: { projectId: project.id, userId: customerMember.id, role: Role.CUSTOMER_MEMBER },
  });

  // Create phases, tasks, milestones
  for (const phaseData of netsuitPhases) {
    const existingPhase = await prisma.phase.findFirst({
      where: { projectId: project.id, name: phaseData.name },
    });

    let phase = existingPhase;
    if (!phase) {
      phase = await prisma.phase.create({
        data: {
          projectId: project.id,
          name: phaseData.name,
          order: phaseData.order,
        },
      });
    }

    // Create tasks
    for (const taskData of phaseData.tasks) {
      const existingTask = await prisma.task.findFirst({
        where: { phaseId: phase.id, title: taskData.title, deletedAt: null },
      });

      if (!existingTask) {
        await prisma.task.create({
          data: {
            phaseId: phase.id,
            organizationId: acmeOrg.id,
            title: taskData.title,
            status: TaskStatus.NOT_STARTED,
            priority: taskData.priority,
            isInternal: taskData.isInternal,
          },
        });
      }
    }

    // Create milestone
    const existingMilestone = await prisma.milestone.findFirst({
      where: { phaseId: phase.id, name: phaseData.milestone.name },
    });

    if (!existingMilestone) {
      await prisma.milestone.create({
        data: {
          phaseId: phase.id,
          name: phaseData.milestone.name,
          requiresSignOff: phaseData.milestone.requiresSignOff,
          isCritical: phaseData.milestone.isCritical,
        },
      });
    }
  }

  console.log('Seeding complete.');
  console.log('Users created:');
  console.log('  admin@internal.com / password (INTERNAL_ADMIN)');
  console.log('  pm@internal.com / password (PROJECT_MANAGER)');
  console.log('  customer-admin@acme.com / password (CUSTOMER_ADMIN)');
  console.log('  member@acme.com / password (CUSTOMER_MEMBER)');
  console.log(`Organization: Acme Corp (id: ${acmeOrg.id})`);
  console.log(`Project: Acme Corp NetSuite Implementation (id: ${project.id})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
