import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');
  
  const hashedPassword = await bcrypt.hash('Admin@123', 10);

  // Upsert Organization
  const org = await prisma.organization.upsert({
    where: { id: 'org_sociocraft' },
    update: {},
    create: {
      id: 'org_sociocraft',
      name: 'Sociocraft',
      email: 'hello@sociocraft.in',
    },
  });

  // Upsert Admin User
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@sociocraft.in' },
    update: {
      password: hashedPassword, // Reset password to default just in case
    },
    create: {
      email: 'admin@sociocraft.in',
      password: hashedPassword,
      name: 'Sociocraft Admin',
      role: 'ADMIN',
      organizationId: org.id,
      isActive: true,
    },
  });

  console.log(`Created default admin user: ${adminUser.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
