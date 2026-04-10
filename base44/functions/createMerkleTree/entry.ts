// v4.0 - User pays with their own wallet
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, Keypair, PublicKey, Transaction, SystemProgram } from 'npm:@solana/web3.js@1.95.8';
import { 
  getConcurrentMerkleTreeAccountSize,
  SPL_ACCOUNT_COMPRESSION_PROGRAM_ID,
  SPL_NOOP_PROGRAM_ID,
} from 'npm:@solana/spl-account-compression@0.1.8';
import { 
  PROGRAM_ID as BUBBLEGUM_PROGRAM_ID,
  createCreateTreeInstruction,
} from 'npm:@metaplex-foundation/mpl-bubblegum@0.7.0';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { "Access-Control-Allow-Origin": "*" } });
  }

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || !user.wallet_address) {
      return Response.json({ error: 'Wallet not connected' }, { status: 401 });
    }

    const { maxDepth = 14, maxBufferSize = 64, canopyDepth = 11, collectionName, collectionSymbol, signedTransaction } = await req.json();

    // Setup connection
    const connection = new Connection(Deno.env.get("SOLANA_RPC_URL"), 'confirmed');
    
    // If transaction is already signed, submit it
    if (signedTransaction) {
      const txBuffer = Buffer.from(signedTransaction, 'base64');
      const signature = await connection.sendRawTransaction(txBuffer, {
        skipPreflight: false,
        preflightCommitment: 'confirmed'
      });
      await connection.confirmTransaction(signature, 'confirmed');

      // Extract tree address from transaction (it's the second signer)
      const tx = Transaction.from(txBuffer);
      const treeAddress = tx.signatures[1].publicKey.toString();

      // Save to DB
      await base44.entities.MerkleTree.create({
        tree_address: treeAddress,
        owner: user.wallet_address,
        collection_name: collectionName,
        collection_symbol: collectionSymbol,
        max_depth: maxDepth,
        max_buffer_size: maxBufferSize,
        canopy_depth: canopyDepth,
        minted_count: 0,
        max_capacity: Math.pow(2, maxDepth),
        status: 'active'
      });

      return Response.json({
        success: true,
        treeAddress,
        signature,
        maxCapacity: Math.pow(2, maxDepth)
      }, { headers: { "Access-Control-Allow-Origin": "*" } });
    }

    // Generate unsigned transaction for user to sign
    const userPublicKey = new PublicKey(user.wallet_address);

    // Generate tree keypair
    const treeKeypair = Keypair.generate();

    // Get space and rent
    const space = getConcurrentMerkleTreeAccountSize(maxDepth, maxBufferSize, canopyDepth);
    const rent = await connection.getMinimumBalanceForRentExemption(space);

    // Create tree authority PDA
    const [treeAuthority] = PublicKey.findProgramAddressSync(
      [treeKeypair.publicKey.toBuffer()],
      BUBBLEGUM_PROGRAM_ID,
    );

    // Build transaction
    const tx = new Transaction();

    // 1. Create account for the tree
    tx.add(
      SystemProgram.createAccount({
        fromPubkey: userPublicKey,
        newAccountPubkey: treeKeypair.publicKey,
        lamports: rent,
        space: space,
        programId: SPL_ACCOUNT_COMPRESSION_PROGRAM_ID,
      })
    );

    // 2. Initialize the tree with Bubblegum
    tx.add(
      createCreateTreeInstruction(
        {
          treeAuthority,
          merkleTree: treeKeypair.publicKey,
          payer: userPublicKey,
          treeCreator: userPublicKey,
          logWrapper: SPL_NOOP_PROGRAM_ID,
          compressionProgram: SPL_ACCOUNT_COMPRESSION_PROGRAM_ID,
        },
        {
          maxDepth,
          maxBufferSize,
          public: false,
        },
      )
    );

    // Prepare transaction for user to sign
    tx.feePayer = userPublicKey;
    const { blockhash } = await connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;
    
    // Partially sign with tree keypair (tree account creation requires this)
    tx.partialSign(treeKeypair);

    // Return unsigned transaction + tree keypair for user to sign
    const serializedTx = tx.serialize({ requireAllSignatures: false }).toString('base64');

    return Response.json({
      success: true,
      unsignedTransaction: serializedTx,
      treeAddress: treeKeypair.publicKey.toString(),
      estimatedCost: (rent / 1e9).toFixed(4) + ' SOL',
      message: 'Please sign this transaction in your wallet'
    }, { headers: { "Access-Control-Allow-Origin": "*" } });

  } catch (error) {
    console.error('Error:', error);
    return Response.json({
      success: false,
      error: error.message,
      details: error.stack
    }, { status: 500, headers: { "Access-Control-Allow-Origin": "*" } });
  }
});