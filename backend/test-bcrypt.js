const bcrypt = require('bcryptjs'); // Assuming they use bcryptjs

async function test() {
  const hash = '$2a$12$bqUfQ5BbfcMVAoA5ffwpBemBf9GAr3MqoIim/BDixpRXBdI0xaIH.';
  const pw = 'Admin@123';
  const isValid = await bcrypt.compare(pw, hash);
  console.log('IsValid:', isValid);
}

test();
