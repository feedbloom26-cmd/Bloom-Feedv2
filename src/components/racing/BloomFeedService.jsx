import { Connection, Transaction, PublicKey } from '@solana/web3.js';
import { 
  getAssociatedTokenAddress, 
  createTransferInstruction, 
  TOKEN_PROGRAM_ID 
} from '@solana/spl-token';

const BLOOMFEED_API_BASE = 'https://bloom-feed.com/api';
const SOLANA_RPC = 'https://api.mainnet-beta.solana.com';

export class BloomFeedService {
  constructor(wallet) {
    this.wallet = wallet;
    this.connection = new Connection(SOLANA_RPC, 'confirmed');
  }

  /**
   * Mint car NFT on Solana via BloomFeed API
   */
  async mintCarNFT(carData) {
    try {
      const response = await fetch(`${BLOOMFEED_API_BASE}/mint-nft`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: this.wallet.publicKey.toString(),
          asset: 'car-nft',
          metadata: {
            name: carData.car_name,
            symbol: 'BCAR',
            description: `${carData.car_model} racing car`,
            attributes: {
              model: carData.car_model,
              rarity: carData.rarity,
              performance: carData.performance_rating,
              stats: carData.base_stats,
            },
          },
        }),
      });

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('BloomFeed mint error:', error);
      throw error;
    }
  }

  /**
   * Claim $BLOOM rewards after race completion
   */
  async claimRaceRewards(raceData, bloomAmount) {
    try {
      // Step 1: Submit race data for verification
      const verifyResponse = await fetch(`${BLOOMFEED_API_BASE}/verify-race`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player: this.wallet.publicKey.toString(),
          race: {
            track: raceData.track,
            distance: raceData.distance_meters,
            time: raceData.time_seconds,
            topSpeed: raceData.top_speed,
            timestamp: Date.now(),
          },
          bloomEarned: bloomAmount,
        }),
      });

      const { verified, transactionData } = await verifyResponse.json();

      if (!verified) {
        throw new Error('Race verification failed');
      }

      // Step 2: Build and sign transaction for $BLOOM transfer
      const claimResponse = await fetch(`${BLOOMFEED_API_BASE}/claim-rewards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player: this.wallet.publicKey.toString(),
          amount: bloomAmount,
          raceId: transactionData.raceId,
        }),
      });

      const { transaction: serializedTx } = await claimResponse.json();

      // Step 3: Sign and send transaction via Phantom
      const transaction = Transaction.from(Buffer.from(serializedTx, 'base64'));
      const signed = await this.wallet.signTransaction(transaction);
      const signature = await this.connection.sendRawTransaction(signed.serialize());
      
      // Step 4: Confirm transaction
      await this.connection.confirmTransaction(signature, 'confirmed');

      return {
        success: true,
        signature,
        amount: bloomAmount,
      };
    } catch (error) {
      console.error('BloomFeed claim error:', error);
      throw error;
    }
  }

  /**
   * Mint car part NFT
   */
  async mintCarPart(partData) {
    try {
      const response = await fetch(`${BLOOMFEED_API_BASE}/mint-nft`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: this.wallet.publicKey.toString(),
          asset: 'car-part-nft',
          metadata: {
            name: partData.part_name,
            symbol: 'BPART',
            description: `${partData.part_type} upgrade`,
            attributes: {
              type: partData.part_type,
              rarity: partData.rarity,
              stats: partData.stats,
            },
          },
        }),
      });

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('BloomFeed mint part error:', error);
      throw error;
    }
  }

  /**
   * Stake $BLOOM tokens for yield
   */
  async stakeBloom(amount, duration) {
    try {
      const response = await fetch(`${BLOOMFEED_API_BASE}/stake`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: this.wallet.publicKey.toString(),
          amount,
          duration, // in days
        }),
      });

      const { transaction: serializedTx } = await response.json();
      
      const transaction = Transaction.from(Buffer.from(serializedTx, 'base64'));
      const signed = await this.wallet.signTransaction(transaction);
      const signature = await this.connection.sendRawTransaction(signed.serialize());
      
      await this.connection.confirmTransaction(signature, 'confirmed');

      return {
        success: true,
        signature,
        amount,
        duration,
      };
    } catch (error) {
      console.error('BloomFeed stake error:', error);
      throw error;
    }
  }

  /**
   * Swap tokens via BloomFeed DEX
   */
  async swapTokens(fromToken, toToken, amount) {
    try {
      const response = await fetch(`${BLOOMFEED_API_BASE}/dex/swap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: this.wallet.publicKey.toString(),
          fromToken,
          toToken,
          amount,
          slippage: 100, // 1%
        }),
      });

      const { transaction: serializedTx, expectedOutput } = await response.json();
      
      const transaction = Transaction.from(Buffer.from(serializedTx, 'base64'));
      const signed = await this.wallet.signTransaction(transaction);
      const signature = await this.connection.sendRawTransaction(signed.serialize());
      
      await this.connection.confirmTransaction(signature, 'confirmed');

      return {
        success: true,
        signature,
        fromAmount: amount,
        toAmount: expectedOutput,
      };
    } catch (error) {
      console.error('BloomFeed swap error:', error);
      throw error;
    }
  }

  /**
   * Get staking yields and stats
   */
  async getStakingStats() {
    try {
      const response = await fetch(
        `${BLOOMFEED_API_BASE}/staking/stats?user=${this.wallet.publicKey.toString()}`
      );
      return await response.json();
    } catch (error) {
      console.error('BloomFeed staking stats error:', error);
      return null;
    }
  }

  /**
   * Verify on-chain race completion
   */
  async verifyRaceOnChain(signature) {
    try {
      const tx = await this.connection.getTransaction(signature, {
        commitment: 'confirmed',
      });
      
      return {
        verified: !!tx,
        blockTime: tx?.blockTime,
        slot: tx?.slot,
      };
    } catch (error) {
      console.error('On-chain verification error:', error);
      return { verified: false };
    }
  }
}

export default BloomFeedService;