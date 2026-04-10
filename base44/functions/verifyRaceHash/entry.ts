import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, PublicKey } from 'npm:@solana/web3.js@1.95.8';
import * as crypto from 'node:crypto';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { raceData, signature } = await req.json();

    if (!raceData || !signature) {
      return Response.json({ 
        error: 'Missing raceData or signature' 
      }, { status: 400 });
    }

    // Generate race hash for verification
    const raceHash = crypto
      .createHash('sha256')
      .update(JSON.stringify({
        player: user.email,
        timestamp: raceData.timestamp,
        distance: raceData.distance_meters,
        time: raceData.time_seconds,
        topSpeed: raceData.top_speed,
        track: raceData.track,
      }))
      .digest('hex');

    // Verify on Solana blockchain
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const connection = new Connection(rpcUrl, 'confirmed');

    try {
      // Fetch transaction from blockchain
      const tx = await connection.getTransaction(signature, {
        maxSupportedTransactionVersion: 0,
      });

      if (!tx) {
        return Response.json({
          verified: false,
          error: 'Transaction not found on blockchain',
        }, { status: 404 });
      }

      // Verify transaction is confirmed
      if (!tx.meta || tx.meta.err) {
        return Response.json({
          verified: false,
          error: 'Transaction failed or not confirmed',
        }, { status: 400 });
      }

      // Check memo in transaction for race hash
      const memoInstruction = tx.transaction.message.instructions.find(
        (ix) => {
          try {
            // Memo program ID: MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr
            const programId = tx.transaction.message.staticAccountKeys[ix.programIdIndex];
            return programId.toString() === 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
          } catch (e) {
            return false;
          }
        }
      );

      let memoData = null;
      if (memoInstruction) {
        const data = Buffer.from(memoInstruction.data, 'base64').toString('utf-8');
        memoData = data;
      }

      // Verify race hash matches memo
      const verified = memoData && memoData.includes(raceHash);

      // Save verification to database
      await base44.asServiceRole.entities.Race.create({
        player_address: user.email,
        race_hash: raceHash,
        blockchain_signature: signature,
        verified: verified,
        race_data: raceData,
        verified_at: new Date().toISOString(),
      });

      return Response.json({
        verified,
        raceHash,
        signature,
        timestamp: tx.blockTime,
        message: verified 
          ? 'Race verified on-chain successfully' 
          : 'Race hash verification failed',
      });

    } catch (error) {
      console.error('Blockchain verification error:', error);
      return Response.json({
        verified: false,
        error: 'Failed to verify on blockchain',
        details: error.message,
      }, { status: 500 });
    }

  } catch (error) {
    console.error('Race verification error:', error);
    return Response.json({ 
      error: 'Verification failed', 
      details: error.message 
    }, { status: 500 });
  }
});