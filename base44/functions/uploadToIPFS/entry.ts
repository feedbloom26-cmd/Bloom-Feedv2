import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || !user.wallet_address) {
      return Response.json({ error: 'User not authenticated or wallet not connected' }, { status: 401 });
    }

    const { 
      image_url,
      title, 
      description,
      attributes = [],
      royalty = 5,
      creator_name
    } = await req.json();

    if (!image_url || !title) {
      return Response.json({ error: 'Missing required fields: image_url, title' }, { status: 400 });
    }

    const PINATA_API_KEY = Deno.env.get('PINATA_API_KEY');
    const PINATA_API_SECRET = Deno.env.get('PINATA_API_SECRET');

    if (!PINATA_API_KEY || !PINATA_API_SECRET) {
      return Response.json({ error: 'Pinata API credentials not configured' }, { status: 500 });
    }

    console.log('Fetching image from URL...');

    // Step 1: Download the image from the provided URL
    const imageResponse = await fetch(image_url);
    if (!imageResponse.ok) {
      throw new Error('Failed to fetch image');
    }
    const imageBlob = await imageResponse.blob();
    const imageBuffer = await imageBlob.arrayBuffer();

    console.log('Uploading image to IPFS...');

    // Step 2: Upload image to Pinata IPFS
    const imageFormData = new FormData();
    imageFormData.append('file', new Blob([imageBuffer]), 'nft-image.png');
    
    const pinataMetadata = JSON.stringify({
      name: `${title} - Image`,
    });
    imageFormData.append('pinataMetadata', pinataMetadata);

    const imageUploadResponse = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: {
        'pinata_api_key': PINATA_API_KEY,
        'pinata_secret_api_key': PINATA_API_SECRET,
      },
      body: imageFormData,
    });

    if (!imageUploadResponse.ok) {
      const errorText = await imageUploadResponse.text();
      throw new Error(`Failed to upload image to IPFS: ${errorText}`);
    }

    const imageResult = await imageUploadResponse.json();
    const imageIpfsHash = imageResult.IpfsHash;
    const imageIpfsUrl = `https://gateway.pinata.cloud/ipfs/${imageIpfsHash}`;

    console.log('Image uploaded to IPFS:', imageIpfsUrl);

    // Step 3: Create NFT metadata JSON (OpenSea/Metaplex standard)
    const metadata = {
      name: title,
      description: description || "",
      image: imageIpfsUrl,
      external_url: `https://bloomfeed.app/nft/${user.wallet_address}`,
      attributes: attributes.map(attr => ({
        trait_type: attr.trait_type || "Property",
        value: attr.value,
      })),
      properties: {
        creators: [
          {
            address: user.wallet_address,
            share: 100,
          }
        ],
        files: [
          {
            uri: imageIpfsUrl,
            type: imageBlob.type || "image/png",
          }
        ],
      },
      seller_fee_basis_points: royalty * 100, // Convert percentage to basis points
      symbol: "BLOOM",
      collection: {
        name: "BloomFeed",
        family: "BloomFeed NFTs",
      },
    };

    console.log('Uploading metadata to IPFS...');

    // Step 4: Upload metadata JSON to Pinata IPFS
    const metadataUploadResponse = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'pinata_api_key': PINATA_API_KEY,
        'pinata_secret_api_key': PINATA_API_SECRET,
      },
      body: JSON.stringify({
        pinataContent: metadata,
        pinataMetadata: {
          name: `${title} - Metadata`,
        },
      }),
    });

    if (!metadataUploadResponse.ok) {
      const errorText = await metadataUploadResponse.text();
      throw new Error(`Failed to upload metadata to IPFS: ${errorText}`);
    }

    const metadataResult = await metadataUploadResponse.json();
    const metadataIpfsHash = metadataResult.IpfsHash;
    const metadataUri = `https://gateway.pinata.cloud/ipfs/${metadataIpfsHash}`;

    console.log('Metadata uploaded to IPFS:', metadataUri);

    return Response.json({
      success: true,
      image_ipfs_url: imageIpfsUrl,
      metadata_uri: metadataUri,
      ipfs_hash: metadataIpfsHash,
      message: 'NFT data successfully uploaded to IPFS',
    });

  } catch (error) {
    console.error('Error uploading to IPFS:', error);
    return Response.json({ 
      error: 'Failed to upload to IPFS', 
      details: error.message 
    }, { status: 500 });
  }
});