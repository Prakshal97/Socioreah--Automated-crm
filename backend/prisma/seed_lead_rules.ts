import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const defaultRules = [
  // Website Rules
  { name: 'Has Website', condition: 'HAS_WEBSITE', weight: 15, category: 'website', description: 'Clinic has a valid website' },
  { name: 'No Website', condition: 'NO_WEBSITE', weight: -10, category: 'website', description: 'Clinic does not have a website' },
  { name: 'Has SSL', condition: 'HAS_SSL', weight: 5, category: 'website', description: 'Website is secure (HTTPS)' },
  { name: 'No SSL', condition: 'NO_SSL', weight: -5, category: 'website', description: 'Website is not secure (HTTP)' },
  { name: 'Mobile Responsive', condition: 'MOBILE_RESPONSIVE', weight: 10, category: 'website', description: 'Website works well on mobile' },
  
  // Social Rules
  { name: 'Has Instagram', condition: 'HAS_INSTAGRAM', weight: 10, category: 'social', description: 'Clinic has an Instagram account' },
  { name: 'Has Facebook', condition: 'HAS_FACEBOOK', weight: 10, category: 'social', description: 'Clinic has a Facebook page' },
  { name: 'Active on Social', condition: 'ACTIVE_SOCIAL', weight: 15, category: 'social', description: 'Recent posts on social media' },
  
  // GMB Rules
  { name: 'High Google Rating', condition: 'HIGH_GOOGLE_RATING', weight: 10, category: 'gmb', description: 'Rating > 4.5' },
  { name: 'Low Google Rating', condition: 'LOW_GOOGLE_RATING', weight: -5, category: 'gmb', description: 'Rating < 3.5' },
  { name: 'Many Reviews', condition: 'MANY_REVIEWS', weight: 15, category: 'gmb', description: 'More than 100 reviews' },
  { name: 'Few Reviews', condition: 'FEW_REVIEWS', weight: -5, category: 'gmb', description: 'Less than 10 reviews' },
];

async function main() {
  console.log('Seeding lead scoring rules...');
  
  for (const rule of defaultRules) {
    await prisma.leadScoringRule.upsert({
      where: { condition: rule.condition },
      update: {},
      create: rule,
    });
  }
  
  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
