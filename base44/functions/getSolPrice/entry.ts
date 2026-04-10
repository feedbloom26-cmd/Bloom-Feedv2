import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    // Fetch SOL price from Jupiter Price API
    const response = await fetch('https://price.jup.ag/v4/price?ids=SOL');
    
    if (!response.ok) {
      throw new Error('Failed to fetch SOL price');
    }

    const data = await response.json();
    const solPrice = data?.data?.SOL?.price || 200; // Fallback to $200

    console.log('💰 Current SOL price:', solPrice);

    return Response.json({
      success: true,
      price: solPrice,
      source: 'Jupiter',
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('❌ Error fetching SOL price:', error);
    
    // Return fallback price
    return Response.json({
      success: true,
      price: 200,
      source: 'fallback',
      timestamp: new Date().toISOString(),
    });
  }
});