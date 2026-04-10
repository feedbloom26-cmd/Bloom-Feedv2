import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, PublicKey, Keypair, Transaction } from 'npm:@solana/web3.js@1.95.8';
import { getAssociatedTokenAddress, createTransferInstruction, TOKEN_PROGRAM_ID } from 'npm:@solana/spl-token@0.3.8';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { raceData } = await req.json();
    
    // Validate race data
    if (!raceData?.distance_meters || !raceData?.time_seconds) {
      return Response.json({ error: 'Invalid race data' }, { status: 400 });
    }

    // Calculate $BLOOM rewards based on performance
    const distanceBonus = Math.floor(raceData.distance_meters / 1000) * 10;
    const speedBonus = raceData.top_speed > 200 ? 50 : 0;
    const timeBonus = raceData.time_seconds > 60 ? Math.floor(raceData.time_seconds / 10) * 5 : 0;
    
    const bloomEarned = distanceBonus + speedBonus + timeBonus;

    // Save race record
    const race = await base44.asServiceRole.entities.Race.create({
      player_wallet: user.wallet_address || user.email,
      car_id: raceData.car_id || null,
      track: raceData.track,
      distance_meters: raceData.distance_meters,
      time_seconds: raceData.time_seconds,
      top_speed: raceData.top_speed || 0,
      bloom_earned: bloomEarned,
      race_type: raceData.race_type || 'free_roam',
      completed: true
    });

    // Transfer actual $BLOOM tokens to user's Phantom wallet
    let transferSignature = null;
    if (user.wallet_address && bloomEarned > 0) {
      try {
        const platformPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
        const bloomMint = Deno.env.get('BLOOM_TOKEN_MINT_ADDRESS');
        const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
        
        if (platformPrivateKey && bloomMint) {
          const connection = new Connection(rpcUrl, 'confirmed');
          const platformWallet = Keypair.fromSecretKey(
            new Uint8Array(JSON.parse(platformPrivateKey))
          );
          
          const bloomMintPubkey = new PublicKey(bloomMint);
          const userPubkey = new PublicKey(user.wallet_address);
          
          const platformTokenAccount = await getAssociatedTokenAddress(
            bloomMintPubkey,
            platformWallet.publicKey
          );
          
          const userTokenAccount = await getAssociatedTokenAddress(
            bloomMintPubkey,
            userPubkey
          );
          
          const decimals = parseInt(Deno.env.get('BLOOM_TOKEN_DECIMALS') || '9');
          const amount = Math.floor(bloomEarned * Math.pow(10, decimals));
          
          const transaction = new Transaction().add(
            createTransferInstruction(
              platformTokenAccount,
              userTokenAccount,
              platformWallet.publicKey,
              amount,
              [],
              TOKEN_PROGRAM_ID
            )
          );
          
          transaction.feePayer = platformWallet.publicKey;
          transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
          transaction.sign(platformWallet);
          
          transferSignature = await connection.sendRawTransaction(transaction.serialize());
          await connection.confirmTransaction(transferSignature);
        }
      } catch (transferError) {
        console.error('Token transfer error:', transferError);
      }
    }
    
    return Response.json({ 
      success: true,
      race,
      bloomEarned,
      signature: transferSignature,
      tokensTransferred: !!transferSignature,
      message: `Race completed! ${transferSignature ? 'Earned' : 'Tracked'} ${bloomEarned} $BLOOM`
    });

  } catch (error) {
    console.error('Complete race error:', error);
    return Response.json({ 
      error: error.message || 'Failed to complete race' 
    }, { status: 500 });
  }
});