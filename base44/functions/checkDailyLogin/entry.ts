import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      }
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { wallet_address, today } = await req.json();

    if (!wallet_address || !today) {
      return Response.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    // Check if already logged in today using service role
    const existingLogins = await base44.asServiceRole.entities.DailyLogin.filter({
      user_address: wallet_address,
      login_date: today
    });

    if (existingLogins.length > 0) {
      return Response.json({
        success: true,
        already_logged_in: true,
      }, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Content-Type': 'application/json',
        },
      });
    }

    // Check yesterday's login for streak calculation
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const yesterdayLogins = await base44.asServiceRole.entities.DailyLogin.filter({
      user_address: wallet_address,
      login_date: yesterdayStr
    });

    const currentStreak = yesterdayLogins.length > 0 
      ? (yesterdayLogins[0].streak_count || 0) + 1 
      : 1;

    // Create daily login record using service role
    await base44.asServiceRole.entities.DailyLogin.create({
      user_address: wallet_address,
      login_date: today,
      streak_count: currentStreak,
      bloom_earned: 1,
    });

    return Response.json({
      success: true,
      already_logged_in: false,
      streak: currentStreak,
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Error checking daily login:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to check daily login' 
    }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});