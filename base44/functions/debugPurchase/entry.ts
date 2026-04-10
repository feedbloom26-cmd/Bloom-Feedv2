import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

// Debug endpoint to identify exactly where User permission errors occur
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

  const results = {
    steps: [],
    errors: [],
    success: true,
  };

  try {
    const base44 = createClientFromRequest(req);
    const { nft_id, buyer_wallet, action } = await req.json();

    results.steps.push({ step: 1, message: 'Created base44 client', success: true });

    // Step 2: Try auth.isAuthenticated()
    try {
      const isAuth = await base44.auth.isAuthenticated();
      results.steps.push({ step: 2, message: `isAuthenticated: ${isAuth}`, success: true });
    } catch (e) {
      results.steps.push({ step: 2, message: `isAuthenticated failed: ${e.message}`, success: false });
      results.errors.push({ step: 2, error: e.message, stack: e.stack });
    }

    // Step 3: Try auth.me()
    try {
      const user = await base44.auth.me();
      results.steps.push({ step: 3, message: `auth.me: ${user?.email || 'null'}`, success: true, data: { email: user?.email, wallet: user?.wallet_address } });
    } catch (e) {
      results.steps.push({ step: 3, message: `auth.me failed: ${e.message}`, success: false });
      results.errors.push({ step: 3, error: e.message, stack: e.stack });
    }

    // Step 4: Try NFT.list() with service role
    try {
      const nftList = await base44.asServiceRole.entities.NFT.list();
      const nft = nftList.find(n => n.id === nft_id);
      results.steps.push({ step: 4, message: `NFT.list: found ${nftList.length} NFTs, target NFT: ${nft ? 'found' : 'not found'}`, success: true });
      
      if (nft) {
        results.nft = {
          id: nft.id,
          title: nft.title,
          owner: nft.owner,
          in_escrow: nft.in_escrow,
          is_listed: nft.is_listed,
        };
      }
    } catch (e) {
      results.steps.push({ step: 4, message: `NFT.list failed: ${e.message}`, success: false });
      results.errors.push({ step: 4, error: e.message, stack: e.stack });
    }

    // Step 5: Try NFT.filter() with service role (this might be the problematic call)
    try {
      const nftFiltered = await base44.asServiceRole.entities.NFT.filter({ id: nft_id });
      results.steps.push({ step: 5, message: `NFT.filter: found ${nftFiltered.length} NFTs`, success: true });
    } catch (e) {
      results.steps.push({ step: 5, message: `NFT.filter failed: ${e.message}`, success: false });
      results.errors.push({ step: 5, error: e.message, stack: e.stack });
    }

    // Step 6: Try User.list() with service role (this is what's forbidden)
    try {
      const userList = await base44.asServiceRole.entities.User.list();
      results.steps.push({ step: 6, message: `User.list (service role): found ${userList.length} users`, success: true });
    } catch (e) {
      results.steps.push({ step: 6, message: `User.list failed: ${e.message}`, success: false });
      results.errors.push({ step: 6, error: e.message, stack: e.stack });
    }

    // Step 7: Try User.filter() with service role
    try {
      const userFiltered = await base44.asServiceRole.entities.User.filter({ wallet_address: buyer_wallet });
      results.steps.push({ step: 7, message: `User.filter (service role): found ${userFiltered.length} users`, success: true });
    } catch (e) {
      results.steps.push({ step: 7, message: `User.filter failed: ${e.message}`, success: false });
      results.errors.push({ step: 7, error: e.message, stack: e.stack });
    }

    // Step 8: Try regular entities (non-service role)
    try {
      const nftRegular = await base44.entities.NFT.list();
      results.steps.push({ step: 8, message: `Regular NFT.list: found ${nftRegular.length} NFTs`, success: true });
    } catch (e) {
      results.steps.push({ step: 8, message: `Regular NFT.list failed: ${e.message}`, success: false });
      results.errors.push({ step: 8, error: e.message, stack: e.stack });
    }

    // Step 9: Try regular User.list (should fail for non-admin)
    try {
      const userRegular = await base44.entities.User.list();
      results.steps.push({ step: 9, message: `Regular User.list: found ${userRegular.length} users`, success: true });
    } catch (e) {
      results.steps.push({ step: 9, message: `Regular User.list failed: ${e.message}`, success: false });
      results.errors.push({ step: 9, error: e.message, stack: e.stack });
    }

    // Check if any step failed
    results.success = results.errors.length === 0;

    return Response.json(results, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    results.success = false;
    results.errors.push({ step: 'global', error: error.message, stack: error.stack });
    
    return Response.json(results, {
      status: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });
  }
});