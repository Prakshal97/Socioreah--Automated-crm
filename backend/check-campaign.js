const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  // Get the template used in the campaign
  const campaign = await prisma.campaign.findFirst({
    orderBy: { createdAt: 'desc' },
    include: {
      template: true,
      leads: { include: { lead: true } }
    }
  });

  console.log('\n=== Template Body (first 500 chars) ===');
  console.log(campaign.template?.body?.substring(0, 500));
  console.log('\n=== Template Subject ===');
  console.log(campaign.template?.subject);

  // Try to simulate what campaign.service does
  const lead = campaign.leads[0]?.lead;
  if (!lead) { console.log('No leads!'); return; }

  console.log('\n=== Testing sendEmailDirect for first lead ===');
  console.log('Lead:', lead.doctorName, '|', lead.email);

  // Require the compiled dist or use ts-node
  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: { rejectUnauthorized: false }
    });

    const subject = campaign.template.subject || 'Hello from Sociocraft';
    const body = campaign.template.body || '<p>Hello</p>';

    console.log('Sending to:', lead.email);
    const info = await transporter.sendMail({
      from: `"Sociocraft" <${process.env.SMTP_FROM_EMAIL}>`,
      to: `"${lead.doctorName}" <${lead.email}>`,
      subject,
      html: body,
    });
    console.log('✅ SENT! MessageId:', info.messageId);
  } catch (err) {
    console.error('❌ ERROR:', err.message);
    console.error('Code:', err.code, '| Response:', err.response);
  }

  await prisma.$disconnect();
}

require('dotenv').config();
check().catch(e => { console.error(e); process.exit(1); });
