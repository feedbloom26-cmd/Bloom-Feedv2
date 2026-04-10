import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    
    // Verify user is authenticated
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ 
        success: false,
        error: 'Unauthorized' 
      }, { 
        status: 401,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    const { prompt, response_json_schema } = await req.json();

    if (!prompt) {
      return Response.json({ 
        success: false,
        error: 'Prompt is required' 
      }, { 
        status: 400,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    console.log('Invoking AI for user:', user.email);

    // Call the Core integration to invoke LLM
    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: response_json_schema || null,
      add_context_from_internet: false,
    });

    return Response.json({
      success: true,
      result: result
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error invoking AI:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to invoke AI', 
      details: error.message 
    }, { 
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});