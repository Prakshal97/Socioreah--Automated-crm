const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function reset() {
  const result = await prisma.campaign.updateMany({
    where: { name: 'Udaipur-Batch of 10' },
    data: { status: 'DRAFT', startedAt: null, completedAt: null }
  });
  console.log('✅ Campaign reset to DRAFT. Updated:', result.count);
  await prisma.$disconnect();
}

reset().catch(e => { console.error(e); process.exit(1); });
