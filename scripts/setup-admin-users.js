#!/usr/bin/env node

/**
 * Setup script to create admin users in Supabase
 * This script helps you create the initial admin users for your documentation system
 */

const { createClient } = require('@supabase/supabase-js');
const readline = require('readline');

// Load environment variables
require('dotenv').config();

// Supabase configuration
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase configuration. Please check your environment variables.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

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
 * Create a new user in Supabase Auth and add to users table
 */
async function createUser(email, password, name, role = 'editor') {
  try {
    console.log(`\n🔄 Creating user: ${email}`);

    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email
    });

    if (authError) {
      throw authError;
    }

    console.log(`✅ User created in Auth: ${authData.user.id}`);

    // Add user to users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email,
        name,
        role,
      })
      .select()
      .single();

    if (userError) {
      throw userError;
    }

    console.log(`✅ User added to users table: ${userData.name} (${userData.role})`);
    return userData;

  } catch (error) {
    console.error(`❌ Error creating user ${email}:`, error.message);
    return null;
  }
}

/**
 * List existing users
 */
async function listUsers() {
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    console.log('\n📋 Existing users:');
    console.log('==================');
    
    if (users.length === 0) {
      console.log('No users found.');
    } else {
      users.forEach((user, index) => {
        console.log(`${index + 1}. ${user.name} (${user.email}) - ${user.role}`);
        console.log(`   Created: ${new Date(user.created_at).toLocaleDateString()}`);
        console.log(`   Last Login: ${user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}`);
        console.log('');
      });
    }

    return users;
  } catch (error) {
    console.error('❌ Error listing users:', error.message);
    return [];
  }
}

/**
 * Update user role
 */
async function updateUserRole(email, newRole) {
  try {
    const { data, error } = await supabase
      .from('users')
      .update({ role: newRole })
      .eq('email', email)
      .select()
      .single();

    if (error) {
      throw error;
    }

    console.log(`✅ Updated ${data.name}'s role to ${newRole}`);
    return data;
  } catch (error) {
    console.error(`❌ Error updating user role:`, error.message);
    return null;
  }
}

/**
 * Main setup function
 */
async function main() {
  console.log('🚀 Supabase Admin User Setup');
  console.log('============================\n');

  while (true) {
    console.log('\nWhat would you like to do?');
    console.log('1. List existing users');
    console.log('2. Create a new user');
    console.log('3. Update user role');
    console.log('4. Exit');

    const choice = await askQuestion('\nEnter your choice (1-4): ');

    switch (choice.trim()) {
      case '1':
        await listUsers();
        break;

      case '2':
        console.log('\n📝 Create New User');
        console.log('==================');
        
        const email = await askQuestion('Email: ');
        const password = await askQuestion('Password: ');
        const name = await askQuestion('Full Name: ');
        
        console.log('\nUser Roles:');
        console.log('- admin: Full access to all features');
        console.log('- editor: Can create/edit documentation');
        console.log('- viewer: Read-only access');
        
        const role = await askQuestion('Role (admin/editor/viewer) [editor]: ') || 'editor';
        
        if (!['admin', 'editor', 'viewer'].includes(role)) {
          console.log('❌ Invalid role. Please use admin, editor, or viewer.');
          break;
        }

        await createUser(email, password, name, role);
        break;

      case '3':
        console.log('\n🔄 Update User Role');
        console.log('===================');
        
        const updateEmail = await askQuestion('User email: ');
        console.log('\nUser Roles:');
        console.log('- admin: Full access to all features');
        console.log('- editor: Can create/edit documentation');
        console.log('- viewer: Read-only access');
        
        const newRole = await askQuestion('New role (admin/editor/viewer): ');
        
        if (!['admin', 'editor', 'viewer'].includes(newRole)) {
          console.log('❌ Invalid role. Please use admin, editor, or viewer.');
          break;
        }

        await updateUserRole(updateEmail, newRole);
        break;

      case '4':
        console.log('\n👋 Goodbye!');
        rl.close();
        process.exit(0);
        break;

      default:
        console.log('❌ Invalid choice. Please enter 1-4.');
    }
  }
}

// Handle Ctrl+C
rl.on('SIGINT', () => {
  console.log('\n\n👋 Goodbye!');
  rl.close();
  process.exit(0);
});

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  createUser,
  listUsers,
  updateUserRole,
};
