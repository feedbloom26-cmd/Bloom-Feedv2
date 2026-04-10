import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

// Debug endpoint to help identify User entity permission issues
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { wallet_address } = await req.json();

    console.log('Debug: Testing User entity access...');
    console.log('Wallet address:', wallet_address);

    // Test 1: auth.me() - should work
    let authUser = null;
    try {
      authUser = await base44.auth.me();
      console.log('✅ auth.me() succeeded:', authUser?.email);
    } catch (e) {
      console.log('❌ auth.me() failed:', e.message);
    }

    // Test 2: User.filter with service role - should work
    let serviceRoleUsers = null;
    try {
      serviceRoleUsers = await base44.asServiceRole.entities.User.filter({ wallet_address });
      console.log('✅ asServiceRole.User.filter succeeded:', serviceRoleUsers?.length);
    } catch (e) {
      console.log('❌ asServiceRole.User.filter failed:', e.message);
    }

    // Test 3: Regular User.filter - may fail due to permissions
    let regularUsers = null;
    try {
      regularUsers = await base44.entities.User.filter({ wallet_address });
      console.log('✅ Regular User.filter succeeded:', regularUsers?.length);
    } catch (e) {
      console.log('❌ Regular User.filter failed:', e.message);
    }

    return Response.json({
      success: true,
      authUser: authUser ? { email: authUser.email, wallet: authUser.wallet_address } : null,
      serviceRoleUsersCount: serviceRoleUsers?.length || 0,
      regularUsersCount: regularUsers?.length || 0,
      message: 'Debug complete - check server logs for details'
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Debug error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, {
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});