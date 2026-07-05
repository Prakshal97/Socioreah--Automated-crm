const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: 'sociokraft@gmail.com',
    pass: 'tjff tazz behu dzzp'
  },
  tls: { rejectUnauthorized: false }
});

async function test() {
  try {
    console.log('Testing SMTP connection...');
    await transporter.verify();
    console.log('✅ SMTP connection verified!');

    console.log('Sending test email...');
    const info = await transporter.sendMail({
      from: '"Sociocraft" <sociokraft@gmail.com>',
      to: 'sociokraft@gmail.com',
      subject: 'Test email from SocioReach',
      html: '<p>Test email - SMTP working!</p>'
    });
    console.log('✅ Email sent! MessageId:', info.messageId);
    console.log('Response:', info.response);
  } catch (err) {
    console.error('❌ SMTP ERROR:', err.message);
    console.error('Code:', err.code);
    console.error('Response code:', err.responseCode);
    console.error('Response:', err.response);
  }
}

test();
