import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { createUmi } from 'npm:@metaplex-foundation/umi-bundle-defaults';
import { keypairIdentity, publicKey } from 'npm:@metaplex-foundation/umi';
import { mintV1 } from 'npm:@metaplex-foundation/mpl-bubblegum';
import { base58 } from 'npm:@metaplex-foundation/umi/serializers';

const SOLANA_RPC_URL = Deno.env.get("SOLANA_RPC_URL") || "https://api.mainnet-beta.solana.com";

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
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { 
      treeAddress,
      metadata,
      recipientAddress 
    } = await req.json();

    if (!treeAddress || !metadata) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    console.log('Minting cNFT to tree:', treeAddress);

    // Initialize UMI
    const umi = createUmi(SOLANA_RPC_URL);
    
    // Get platform wallet private key (for paying mint fees)
    const platformPrivateKey = Deno.env.get("PLATFORM_WALLET_PRIVATE_KEY");
    if (!platformPrivateKey) {
      return Response.json({ error: 'Platform wallet not configured' }, { status: 500 });
    }

    const secretKey = base58.serialize(platformPrivateKey);
    const keypair = umi.eddsa.createKeypairFromSecretKey(secretKey);
    umi.use(keypairIdentity(keypair));

    // Prepare metadata
    const nftMetadata = {
      name: metadata.name,
      symbol: metadata.symbol || 'CNFT',
      uri: metadata.uri,
      sellerFeeBasisPoints: metadata.royalty || 500, // 5% default
      creators: [
        {
          address: publicKey(user.wallet_address),
          verified: false,
          share: 100,
        },
      ],
      collection: metadata.collection ? { 
        key: publicKey(metadata.collection), 
        verified: false 
      } : null,
    };

    // Mint the compressed NFT
    const result = await mintV1(umi, {
      leafOwner: publicKey(recipientAddress || user.wallet_address),
      merkleTree: publicKey(treeAddress),
      metadata: nftMetadata,
    }).sendAndConfirm(umi);

    console.log('cNFT minted successfully');

    // Update tree minted count
    const trees = await base44.asServiceRole.entities.MerkleTree.filter({
      tree_address: treeAddress
    });
    
    if (trees.length > 0) {
      const tree = trees[0];
      await base44.asServiceRole.entities.MerkleTree.update(tree.id, {
        minted_count: (tree.minted_count || 0) + 1
      });
    }

    // Create NFT record (marked as compressed)
    const nft = await base44.entities.NFT.create({
      title: metadata.name,
      description: metadata.description,
      image_url: metadata.image,
      metadata_uri: metadata.uri,
      creator: user.wallet_address,
      creator_name: user.full_name,
      owner: recipientAddress || user.wallet_address,
      owner_name: user.full_name,
      price: 0,
      is_compressed: true,
      tree_address: treeAddress,
      category: metadata.category || 'art',
      is_listed: false,
    });

    return Response.json({
      success: true,
      signature: base58.deserialize(result.signature)[0],
      nftId: nft.id,
      assetId: `${treeAddress}_${nft.id}` // Simplified asset ID
    }, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    console.error('Error minting compressed NFT:', error);
    return Response.json({
      success: false,
      error: error.message
    }, {
      status: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });
  }
});