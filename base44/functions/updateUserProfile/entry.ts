import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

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
    
    // Get current user
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ success: false, error: 'Not authenticated' }, { 
        status: 401,
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    }

    // Get profile data from request
    const { full_name, bio, avatar_url, cover_url, wallet_address } = await req.json();

    console.log("Updating profile for user:", user.email);
    console.log("Data to save:", { full_name, bio, avatar_url, cover_url, wallet_address });

    // Use updateMe to save profile data
    const updateData = {};
    if (full_name !== undefined) updateData.full_name = full_name;
    if (bio !== undefined) updateData.bio = bio;
    if (avatar_url !== undefined) updateData.avatar_url = avatar_url;
    if (cover_url !== undefined) updateData.cover_url = cover_url;
    if (wallet_address !== undefined) updateData.wallet_address = wallet_address;

    console.log("Final update data:", updateData);

    // Update user profile
    await base44.auth.updateMe(updateData);

    // Fetch updated user to confirm
    const updatedUser = await base44.auth.me();

    console.log("Updated user:", updatedUser);

    return Response.json({ 
      success: true, 
      message: 'Profile updated successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        full_name: updatedUser.full_name,
        bio: updatedUser.bio,
        avatar_url: updatedUser.avatar_url,
        cover_url: updatedUser.cover_url,
        wallet_address: updatedUser.wallet_address,
        is_verified: updatedUser.is_verified,
      }
    }, {
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  } catch (error) {
    console.error('updateUserProfile error:', error);
    return Response.json({ success: false, error: error.message }, { 
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  }
});