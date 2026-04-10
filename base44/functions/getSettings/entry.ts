import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  // Handle CORS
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
    
    console.log('📋 Fetching settings...');
    
    let settings = [];
    try {
      settings = await base44.asServiceRole.entities.Settings.list();
      console.log('✅ Settings fetched:', settings?.length || 0, 'items');
    } catch (e) {
      console.error('❌ Could not fetch settings:', e.message);
      settings = [];
    }

    return Response.json({
      success: true,
      settings: settings || []
    }, {
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  } catch (error) {
    console.error('❌ getSettings error:', error);
    return Response.json({
      success: false,
      error: error.message,
      settings: []
    }, {
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  }
});