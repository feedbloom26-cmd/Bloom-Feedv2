import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ThumbsUp, ThumbsDown, TrendingUp } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function TokenSentimentVote({ token, onVoteChange }) {
  const base44 = useBackend();
  const [userVote, setUserVote] = useState(null); // 'up' or 'down'
  const [voting, setVoting] = useState(false);
  const { connected, publicKey } = useSolanaWallet();

  useEffect(() => {
    if (connected && publicKey && token) {
      checkUserVote();
    }
  }, [connected, publicKey, token?.id]);

  const checkUserVote = () => {
    if (!token || !publicKey) return;
    
    const userAddress = publicKey.toString();
    if (token.upvotes?.includes(userAddress)) {
      setUserVote('up');
    } else if (token.downvotes?.includes(userAddress)) {
      setUserVote('down');
    } else {
      setUserVote(null);
    }
  };

  const handleVote = async (voteType) => {
    if (!connected) {
      alert("Please connect your wallet to vote");
      return;
    }

    setVoting(true);
    try {
      const userAddress = publicKey.toString();
      let newUpvotes = [...(token.upvotes || [])];
      let newDownvotes = [...(token.downvotes || [])];

      // Remove from both arrays first
      newUpvotes = newUpvotes.filter(addr => addr !== userAddress);
      newDownvotes = newDownvotes.filter(addr => addr !== userAddress);

      // Add to appropriate array if not removing vote
      if (voteType === 'up' && userVote !== 'up') {
        newUpvotes.push(userAddress);
        setUserVote('up');
      } else if (voteType === 'down' && userVote !== 'down') {
        newDownvotes.push(userAddress);
        setUserVote('down');
      } else {
        // Removing vote
        setUserVote(null);
      }

      const newSentimentScore = newUpvotes.length - newDownvotes.length;

      await base44.entities.Token.update(token.id, {
        upvotes: newUpvotes,
        downvotes: newDownvotes,
        sentiment_score: newSentimentScore
      });

      onVoteChange?.();
    } catch (error) {
      console.error("Voting error:", error);
      alert("Failed to submit vote");
    } finally {
      setVoting(false);
    }
  };

  const upvoteCount = token?.upvotes?.length || 0;
  const downvoteCount = token?.downvotes?.length || 0;
  const sentimentScore = (token?.sentiment_score || 0);

  return (
    <div className="flex items-center gap-2">
      <Button
        onClick={() => handleVote('up')}
        disabled={voting || !connected}
        variant="ghost"
        size="sm"
        className={`${userVote === 'up' ? 'text-green-400 bg-green-500/10' : 'text-gray-400 hover:text-green-400'}`}
      >
        <ThumbsUp className={`w-4 h-4 ${userVote === 'up' ? 'fill-green-400' : ''}`} />
        <span className="ml-1 text-xs">{upvoteCount}</span>
      </Button>
      
      <Button
        onClick={() => handleVote('down')}
        disabled={voting || !connected}
        variant="ghost"
        size="sm"
        className={`${userVote === 'down' ? 'text-red-400 bg-red-500/10' : 'text-gray-400 hover:text-red-400'}`}
      >
        <ThumbsDown className={`w-4 h-4 ${userVote === 'down' ? 'fill-red-400' : ''}`} />
        <span className="ml-1 text-xs">{downvoteCount}</span>
      </Button>

      <div className={`flex items-center gap-1 text-xs font-semibold ${
        sentimentScore > 0 ? 'text-green-400' : sentimentScore < 0 ? 'text-red-400' : 'text-gray-400'
      }`}>
        <TrendingUp className="w-3 h-3" />
        {sentimentScore > 0 ? '+' : ''}{sentimentScore}
      </div>
    </div>
  );
}