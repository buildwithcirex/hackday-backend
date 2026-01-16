// Script to create an admin user
// Run with: node scripts/createAdmin.js

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    const email = process.argv[2] || 'admin@hackday.com';
    const password = process.argv[3] || 'admin123';

    // Check if admin already exists
    const existing = await prisma.user.findUnique({
      where: { email }
    });

    if (existing) {
      console.log('❌ User with this email already exists!');
      console.log(`   Email: ${email}`);
      console.log('\n💡 Try a different email or delete the existing user.');
      process.exit(1);
    }

    // Hash password
    console.log('🔐 Hashing password...');
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create admin user
    console.log('👤 Creating admin user...');
    const admin = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: 'ADMIN'
      }
    });

    console.log('\n✅ Admin user created successfully!\n');
    console.log('📧 Email:', email);
    console.log('🔑 Password:', password);
    console.log('👑 Role: ADMIN');
    console.log('\n🚀 You can now login at http://localhost:3000\n');

  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Show usage
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
📖 Usage:
  node scripts/createAdmin.js [email] [password]

📋 Examples:
  node scripts/createAdmin.js
  node scripts/createAdmin.js admin@example.com mypassword123

🔧 Default values:
  Email: admin@hackday.com
  Password: admin123
  `);
  process.exit(0);
}

createAdmin();
