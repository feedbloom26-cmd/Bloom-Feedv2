/**
 * Direct API integration with bloom-feed.com
 * Handles wallet connect, $BLOOM rewards, and NFT minting
 */

const BLOOM_FEED_API = 'https://bloom-feed.com/api';

export class BloomFeedAPI {
  /**
   * Connect wallet to bloom-feed.com platform
   */
  static async connectWallet(walletAddress, walletType = 'phantom') {
    try {
      const response = await fetch(`${BLOOM_FEED_API}/wallet/connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          wallet_address: walletAddress,
          wallet_type: walletType,
          platform: 'bloom-rush-racing',
        }),
      });

      return await response.json();
    } catch (error) {
      console.error('Wallet connect failed:', error);
      throw error;
    }
  }

  /**
   * Award $BLOOM tokens after race completion
   */
  static async awardBloomTokens(walletAddress, amount, raceData) {
    try {
      const response = await fetch(`${BLOOM_FEED_API}/rewards/bloom`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          wallet_address: walletAddress,
          amount: amount,
          race_data: raceData,
          timestamp: Date.now(),
        }),
      });

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to award tokens');
      }

      return result;
    } catch (error) {
      console.error('Token award failed:', error);
      throw error;
    }
  }

  /**
   * Mint car NFT on bloom-feed.com
   */
  static async mintCarNFT(walletAddress, carData) {
    try {
      const response = await fetch(`${BLOOM_FEED_API}/nft/mint-car`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          wallet_address: walletAddress,
          car_data: {
            name: carData.car_name,
            model: carData.car_model,
            rarity: carData.rarity,
            stats: carData.base_stats,
            visual_config: carData.visual_config,
          },
          metadata: {
            collection: 'bloom-rush-cars',
            game: 'bloom-rush-racing',
          },
        }),
      });

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'NFT minting failed');
      }

      return {
        mintAddress: result.mint_address,
        signature: result.signature,
        metadataUri: result.metadata_uri,
      };
    } catch (error) {
      console.error('NFT minting failed:', error);
      throw error;
    }
  }

  /**
   * Mint car part NFT upgrade
   */
  static async mintCarPartNFT(walletAddress, partData) {
    try {
      const response = await fetch(`${BLOOM_FEED_API}/nft/mint-part`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          wallet_address: walletAddress,
          part_data: {
            name: partData.part_name,
            type: partData.part_type,
            rarity: partData.rarity,
            stats: partData.stats,
          },
        }),
      });

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Part NFT minting failed');
      }

      return result;
    } catch (error) {
      console.error('Part NFT minting failed:', error);
      throw error;
    }
  }

  /**
   * Get player's wallet balance from bloom-feed.com
   */
  static async getWalletBalance(walletAddress) {
    try {
      const response = await fetch(
        `${BLOOM_FEED_API}/wallet/balance?address=${walletAddress}`
      );

      const result = await response.json();
      
      return {
        sol: result.sol_balance || 0,
        bloom: result.bloom_balance || 0,
        nfts: result.nft_count || 0,
      };
    } catch (error) {
      console.error('Failed to fetch balance:', error);
      return { sol: 0, bloom: 0, nfts: 0 };
    }
  }

  /**
   * Submit race results to bloom-feed.com leaderboard
   */
  static async submitRaceResults(walletAddress, raceResults) {
    try {
      const response = await fetch(`${BLOOM_FEED_API}/racing/submit-results`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          wallet_address: walletAddress,
          results: raceResults,
        }),
      });

      return await response.json();
    } catch (error) {
      console.error('Failed to submit race results:', error);
      throw error;
    }
  }

  /**
   * Get racing leaderboard from bloom-feed.com
   */
  static async getLeaderboard(track = null, limit = 100) {
    try {
      const url = track 
        ? `${BLOOM_FEED_API}/racing/leaderboard?track=${track}&limit=${limit}`
        : `${BLOOM_FEED_API}/racing/leaderboard?limit=${limit}`;
      
      const response = await fetch(url);
      const result = await response.json();
      
      return result.leaderboard || [];
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
      return [];
    }
  }
}

export default BloomFeedAPI;