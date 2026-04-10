import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Verify user is authenticated
    const user = await base44.auth.me();
    if (!user || !user.wallet_address) {
      return Response.json({ 
        success: false,
        error: 'Please connect your wallet to go live' 
      }, { status: 401 });
    }

    const { stream_title } = await req.json();

    if (!stream_title) {
      return Response.json({ 
        success: false,
        error: 'Stream title is required' 
      }, { status: 400 });
    }

    const LIVEPEER_API_KEY = Deno.env.get('LIVEPEER_API_KEY');
    
    if (!LIVEPEER_API_KEY) {
      return Response.json({ 
        success: false,
        error: 'Livepeer not configured. Please contact support.' 
      }, { status: 500 });
    }

    console.log('Creating Livepeer stream for:', user.email);

    // Create stream via Livepeer API
    const livepeerResponse = await fetch('https://livepeer.studio/api/stream', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LIVEPEER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: stream_title,
        profiles: [
          {
            name: '720p',
            bitrate: 2000000,
            fps: 30,
            width: 1280,
            height: 720,
          },
          {
            name: '480p',
            bitrate: 1000000,
            fps: 30,
            width: 854,
            height: 480,
          },
          {
            name: '360p',
            bitrate: 500000,
            fps: 30,
            width: 640,
            height: 360,
          },
        ],
      }),
    });

    if (!livepeerResponse.ok) {
      const errorText = await livepeerResponse.text();
      console.error('Livepeer API error:', errorText);
      return Response.json({ 
        success: false,
        error: 'Failed to create stream on Livepeer',
        details: errorText
      }, { status: 500 });
    }

    const streamData = await livepeerResponse.json();

    console.log('Livepeer stream created:', streamData.id);

    // Return stream information
    return Response.json({
      success: true,
      stream: {
        id: streamData.id,
        streamKey: streamData.streamKey,
        playbackId: streamData.playbackId,
        rtmpIngestUrl: `rtmp://rtmp.livepeer.studio/live/${streamData.streamKey}`,
        playbackUrl: `https://livepeer.studio/api/playback/${streamData.playbackId}/index.m3u8`,
        webrtcUrl: `https://livepeer.studio/webrtc/${streamData.playbackId}`,
      },
      message: 'Stream created successfully on Livepeer'
    });

  } catch (error) {
    console.error('Error creating Livepeer stream:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to create stream', 
      details: error.message 
    }, { status: 500 });
  }
});