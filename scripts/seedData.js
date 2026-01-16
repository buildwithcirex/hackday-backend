// Script to seed the database with sample data for testing
// Run with: node scripts/seedData.js

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seedData() {
  try {
    console.log('🌱 Starting database seed...\n');

    // Create Admin
    console.log('👑 Creating admin user...');
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = await prisma.user.upsert({
      where: { email: 'admin@hackday.com' },
      update: {},
      create: {
        email: 'admin@hackday.com',
        password: adminPassword,
        role: 'ADMIN'
      }
    });
    console.log('✅ Admin created: admin@hackday.com / admin123');

    // Create Problem Statements
    console.log('\n📝 Creating problem statements...');
    const problems = [
      {
        title: 'AI-Powered Healthcare Assistant',
        description: 'Build an AI agent that helps patients manage their health records, schedule appointments, and get preliminary health advice using LLMs.',
        trackType: 'AGENTIC_AI'
      },
      {
        title: 'Smart Customer Service Bot',
        description: 'Create an intelligent customer service agent that can handle queries, process returns, and escalate complex issues using natural language understanding.',
        trackType: 'AGENTIC_AI'
      },
      {
        title: 'Code Review Assistant',
        description: 'Develop an AI agent that reviews code, suggests improvements, detects bugs, and ensures best practices are followed.',
        trackType: 'AGENTIC_AI'
      }
    ];

    for (const problem of problems) {
      await prisma.problemStatement.upsert({
        where: { title: problem.title },
        update: {},
        create: problem
      });
    }
    console.log(`✅ Created ${problems.length} problem statements`);

    // Create Sample Teams
    console.log('\n👥 Creating sample teams...');
    const teams = [
      { name: 'CodeMasters', email: 'team1@hackday.com', track: 'AGENTIC_AI' },
      { name: 'InnoVentures', email: 'team2@hackday.com', track: 'OPEN_INNOVATION' },
      { name: 'TechTitans', email: 'team3@hackday.com', track: 'AGENTIC_AI' }
    ];

    for (const teamData of teams) {
      const password = await bcrypt.hash('team123', 10);
      const user = await prisma.user.upsert({
        where: { email: teamData.email },
        update: {},
        create: {
          email: teamData.email,
          password,
          role: 'TEAM'
        }
      });

      await prisma.team.upsert({
        where: { leaderId: user.id },
        update: {},
        create: {
          name: teamData.name,
          leaderId: user.id
        }
      });
    }
    console.log(`✅ Created ${teams.length} teams (password: team123)`);

    // Create Sample Judges
    console.log('\n⚖️  Creating sample judges...');
    const judges = [
      { email: 'judge1@hackday.com', name: 'Dr. Sarah Johnson' },
      { email: 'judge2@hackday.com', name: 'Prof. Michael Chen' }
    ];

    for (const judge of judges) {
      const password = await bcrypt.hash('judge123', 10);
      await prisma.user.upsert({
        where: { email: judge.email },
        update: {},
        create: {
          email: judge.email,
          password,
          role: 'JUDGE'
        }
      });
    }
    console.log(`✅ Created ${judges.length} judges (password: judge123)`);

    // Initialize System Config
    console.log('\n⚙️  Initializing system config...');
    await prisma.systemConfig.upsert({
      where: { id: 'system-config' },
      update: {},
      create: {
        id: 'system-config',
        submissionsOpen: true,
        leaderboardVisible: false
      }
    });
    console.log('✅ System config initialized');

    console.log('\n✨ Database seeded successfully!\n');
    console.log('📝 You can now login with these accounts:');
    console.log('\n👑 Admin:');
    console.log('   Email: admin@hackday.com');
    console.log('   Password: admin123');
    console.log('\n👥 Teams (password: team123):');
    teams.forEach(t => console.log(`   - ${t.email}`));
    console.log('\n⚖️  Judges (password: judge123):');
    judges.forEach(j => console.log(`   - ${j.email}`));
    console.log('');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seedData();
