#!/usr/bin/env node

/**
 * Initial setup script for the documentation admin system
 * This script helps you set up the environment and database
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Create readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Helper function to ask questions
function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

/**
 * Create .env file with Supabase configuration
 */
async function createEnvFile() {
  console.log('\n🔧 Setting up environment configuration...');
  
  const envPath = path.join(__dirname, '../.env');
  
  // Check if .env already exists
  if (fs.existsSync(envPath)) {
    const overwrite = await askQuestion('⚠️  .env file already exists. Overwrite? (y/N): ');
    if (overwrite.toLowerCase() !== 'y') {
      console.log('✅ Keeping existing .env file');
      return;
    }
  }

  console.log('\n📝 Please provide your Supabase configuration:');
  
  const supabaseUrl = await askQuestion('Supabase Project URL: ');
  const anonKey = await askQuestion('Supabase Anon Key: ');
  const serviceKey = await askQuestion('Supabase Service Role Key: ');

  const envContent = `# Supabase Configuration
REACT_APP_SUPABASE_URL=${supabaseUrl}
REACT_APP_SUPABASE_ANON_KEY=${anonKey}
SUPABASE_SERVICE_ROLE_KEY=${serviceKey}
`;

  try {
    fs.writeFileSync(envPath, envContent);
    console.log('✅ .env file created successfully!');
  } catch (error) {
    console.error('❌ Error creating .env file:', error.message);
  }
}

/**
 * Display database setup instructions
 */
function showDatabaseSetup() {
  console.log('\n🗄️  Database Setup Instructions');
  console.log('================================');
  console.log('\n1. Go to your Supabase project dashboard');
  console.log('2. Navigate to the SQL Editor');
  console.log('3. Copy and paste the contents of supabase-schema.sql');
  console.log('4. Click "Run" to execute the SQL');
  console.log('\n📄 The SQL file is located at: docs/supabase-schema.sql');
  console.log('\nThis will create:');
  console.log('• Users table for tech team members');
  console.log('• Documentation tables with version history');
  console.log('• Categories for organizing content');
  console.log('• Row Level Security policies');
  console.log('• Default categories and settings');
}

/**
 * Display next steps
 */
function showNextSteps() {
  console.log('\n🚀 Next Steps');
  console.log('=============');
  console.log('\n1. ✅ Environment configured');
  console.log('2. ⏳ Set up database (see instructions above)');
  console.log('3. 👥 Create admin users: npm run setup-users');
  console.log('4. 🔄 Sync documentation: npm run sync-docs');
  console.log('5. 🚀 Start development: npm run dev');
  console.log('\n📚 Access the admin interface at: http://localhost:3000/admin');
  console.log('\n📖 For detailed setup instructions, see: ADMIN_SETUP.md');
}

/**
 * Main setup function
 */
async function main() {
  console.log('🎉 Welcome to the Documentation Admin System Setup!');
  console.log('==================================================\n');

  try {
    await createEnvFile();
    showDatabaseSetup();
    showNextSteps();
    
    console.log('\n✨ Setup complete! You\'re ready to start managing your documentation.');
    
  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
  } finally {
    rl.close();
  }
}

// Handle Ctrl+C
rl.on('SIGINT', () => {
  console.log('\n\n👋 Setup cancelled. Run this script again when ready.');
  rl.close();
  process.exit(0);
});

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  createEnvFile,
  showDatabaseSetup,
  showNextSteps,
};
