/**
 * Script to create test users in Supabase Auth
 * Run this with Node.js: node create_test_users.js
 * 
 * Setup:
 * 1. Set environment variables:
 *    Windows PowerShell: $env:SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
 *    Windows CMD: set SUPABASE_URL=https://YOUR_PROJECT.supabase.co
 *    Mac/Linux: export SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
 * 
 * 2. Same for SUPABASE_SERVICE_ROLE_KEY
 * 
 * 3. Run: node create_test_users.js
 * 
 * Or modify the constants below with your values directly
 */

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://YOUR_PROJECT.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'YOUR_SERVICE_ROLE_KEY';

// Validate that credentials are set
if (SUPABASE_URL === 'https://YOUR_PROJECT.supabase.co' || SUPABASE_SERVICE_ROLE_KEY === 'YOUR_SERVICE_ROLE_KEY') {
  console.error('❌ Error: Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables');
  console.error('\nWindows PowerShell:');
  console.error('  $env:SUPABASE_URL = "https://YOUR_PROJECT.supabase.co"');
  console.error('  $env:SUPABASE_SERVICE_ROLE_KEY = "your_service_role_key"');
  console.error('\nWindows CMD:');
  console.error('  set SUPABASE_URL=https://YOUR_PROJECT.supabase.co');
  console.error('  set SUPABASE_SERVICE_ROLE_KEY=your_service_role_key');
  console.error('\nMac/Linux:');
  console.error('  export SUPABASE_URL="https://YOUR_PROJECT.supabase.co"');
  console.error('  export SUPABASE_SERVICE_ROLE_KEY="your_service_role_key"');
  process.exit(1);
}

const testUsers = [
  { username: 'DriftKing', email: 'driftking@yopmail.com', password: 'Test123!' },
  { username: 'SpeedDemon', email: 'speeddemon@yopmail.com', password: 'Test123!' },
  { username: 'AngleMaster', email: 'anglemaster@yopmail.com', password: 'Test123!' },
  { username: 'SlidePro', email: 'slidepro@yopmail.com', password: 'Test123!' },
  { username: 'DriftQueen', email: 'driftqueen@yopmail.com', password: 'Test123!' },
  { username: 'SmokeShow', email: 'smokeshow@yopmail.com', password: 'Test123!' },
  { username: 'TireBurner', email: 'tireburner@yopmail.com', password: 'Test123!' },
  { username: 'DriftLord', email: 'driftlord@yopmail.com', password: 'Test123!' },
  { username: 'SidewaysSam', email: 'sidewayssam@yopmail.com', password: 'Test123!' },
  { username: 'DriftNinja', email: 'driftninja@yopmail.com', password: 'Test123!' },
];

async function createUser(user) {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: {
          username: user.username,
        },
      }),
    });

    const responseText = await response.text();
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${responseText}`);
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      throw new Error(`Invalid JSON response: ${responseText}`);
    }

    // Handle different response formats
    const userId = data.user?.id || data.id || data.data?.id;
    
    if (!userId) {
      console.error(`⚠️  Unexpected response format for ${user.email}:`, JSON.stringify(data, null, 2));
      throw new Error('User ID not found in response');
    }

    console.log(`✅ Created user: ${user.username} (${user.email}) - ID: ${userId}`);
    return userId;
  } catch (error) {
    console.error(`❌ Error creating user ${user.email}:`, error.message);
    return null;
  }
}

async function getUserByEmail(email) {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?email=${encodeURIComponent(email)}`, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      if (data.users && data.users.length > 0) {
        return data.users[0].id;
      }
    }
    return null;
  } catch (error) {
    console.error(`Error fetching user ${email}:`, error.message);
    return null;
  }
}

async function createAllUsers() {
  console.log('🚀 Starting to create test users...\n');
  
  const userIds = [];
  for (const user of testUsers) {
    let userId = await createUser(user);
    // If creation failed but user exists, try to get their ID
    if (!userId) {
      userId = await getUserByEmail(user.email);
      if (userId) {
        console.log(`✅ Found existing user: ${user.username} (${user.email}) - ID: ${userId}`);
      }
    }
    if (userId) {
      userIds.push({ ...user, id: userId });
    }
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log(`\n✅ Created ${userIds.length} users successfully!`);
  console.log('\n📋 User IDs for reference:');
  userIds.forEach(u => {
    console.log(`  ${u.username}: ${u.id}`);
  });

  console.log('\n⚠️  Next step: Run the test_data.sql script in Supabase SQL Editor');
  console.log('   The script will create profiles and test data for these users.');
}

// Run if executed directly
if (require.main === module) {
  createAllUsers().catch(console.error);
}

module.exports = { createUser, createAllUsers, testUsers };

