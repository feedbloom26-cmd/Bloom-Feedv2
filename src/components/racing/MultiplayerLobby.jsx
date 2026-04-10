import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Zap, Trophy, Radio, X, Loader2 } from "lucide-react";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function MultiplayerLobby({ onStartRace, onCancel }) {
  const [status, setStatus] = useState("idle"); // idle, searching, matched, connecting
  const [opponent, setOpponent] = useState(null);
  const [gameMode, setGameMode] = useState("surface_sprint");
  const [roomId, setRoomId] = useState(null);
  const wsRef = useRef(null);
  const { publicKey } = useSolanaWallet();

  useEffect(() => {
    // Initialize WebSocket connection
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/racing`;
    
    try {
      wsRef.current = new WebSocket(wsUrl);
      
      wsRef.current.onopen = () => {
        console.log('WebSocket connected');
      };

      wsRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleWebSocketMessage(data);
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setStatus('idle');
      };

      wsRef.current.onclose = () => {
        console.log('WebSocket disconnected');
      };
    } catch (error) {
      console.error('WebSocket connection failed:', error);
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const handleWebSocketMessage = (data) => {
    switch (data.type) {
      case 'match_found':
        setOpponent(data.opponent);
        setRoomId(data.roomId);
        setStatus('matched');
        break;
      case 'opponent_ready':
        setStatus('connecting');
        setTimeout(() => {
          onStartRace({
            mode: gameMode,
            opponent: opponent || data.opponent,
            roomId: roomId || data.roomId,
            isMultiplayer: true,
          });
        }, 2000);
        break;
      case 'opponent_disconnected':
        setStatus('idle');
        setOpponent(null);
        alert('Opponent disconnected');
        break;
    }
  };

  const handleSearchMatch = () => {
    if (status === "searching") return;

    setStatus("searching");

    // Send matchmaking request
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'find_match',
        player: {
          pubkey: publicKey,
          mode: gameMode,
        },
      }));
    }

    // Fallback: Match with AI after 10 seconds
    setTimeout(() => {
      if (status === "searching") {
        setOpponent({
          name: "AI Racer",
          pubkey: "AI",
          avatar: "🤖",
          rating: 1200 + Math.floor(Math.random() * 400),
        });
        setStatus("matched");
      }
    }, 10000);
  };

  const handleReady = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'player_ready',
        roomId,
      }));
    }
    
    // Start race with opponent
    onStartRace({
      mode: gameMode,
      opponent,
      roomId,
      isMultiplayer: opponent?.pubkey !== "AI",
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        className="bg-gradient-to-br from-gray-900 to-black border-2 border-purple-500 rounded-2xl w-full max-w-2xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Radio className="w-8 h-8 text-purple-400" />
            <h2 className="text-3xl font-bold text-white">1v1 Matchmaking</h2>
          </div>
          <Button
            onClick={onCancel}
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10"
          >
            <X className="w-6 h-6" />
          </Button>
        </div>

        {/* Game Mode Selection */}
        {status === "idle" && (
          <div className="space-y-4 mb-6">
            <p className="text-gray-400">Select a game mode:</p>
            <div className="grid grid-cols-2 gap-4">
              <Card
                className={`cursor-pointer transition-all ${
                  gameMode === "surface_sprint"
                    ? "border-2 border-purple-500 bg-purple-500/20"
                    : "border border-white/10 hover:border-white/30"
                }`}
                onClick={() => setGameMode("surface_sprint")}
              >
                <CardContent className="p-4">
                  <Zap className="w-8 h-8 text-cyan-400 mb-2" />
                  <h3 className="font-bold text-white mb-1">Surface Sprint</h3>
                  <p className="text-sm text-gray-400">Fast-paced street racing</p>
                </CardContent>
              </Card>

              <Card
                className={`cursor-pointer transition-all ${
                  gameMode === "underground_heist"
                    ? "border-2 border-purple-500 bg-purple-500/20"
                    : "border border-white/10 hover:border-white/30"
                }`}
                onClick={() => setGameMode("underground_heist")}
              >
                <CardContent className="p-4">
                  <Trophy className="w-8 h-8 text-yellow-400 mb-2" />
                  <h3 className="font-bold text-white mb-1">Underground Heist</h3>
                  <p className="text-sm text-gray-400">Evade drones & escape</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Searching Status */}
        {status === "searching" && (
          <div className="text-center py-12">
            <Loader2 className="w-16 h-16 text-purple-400 mx-auto mb-4 animate-spin" />
            <p className="text-xl text-white font-bold mb-2">Searching for opponent...</p>
            <p className="text-gray-400">Finding a player with similar skill level</p>
            <Badge className="mt-4 bg-purple-500">
              {gameMode === "surface_sprint" ? "Surface Sprint" : "Underground Heist"}
            </Badge>
          </div>
        )}

        {/* Matched */}
        {status === "matched" && opponent && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-gradient-to-r from-purple-900/40 to-pink-900/40 rounded-xl p-6 border border-purple-500/30">
              <p className="text-center text-green-400 font-bold text-xl mb-4">
                ✓ Opponent Found!
              </p>
              <div className="flex items-center justify-between">
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center text-3xl mx-auto mb-2">
                    👤
                  </div>
                  <p className="text-white font-semibold">You</p>
                  <p className="text-sm text-gray-400">{publicKey?.slice(0, 8)}...</p>
                </div>

                <div className="text-4xl text-yellow-400">⚔️</div>

                <div className="text-center">
                  <div className="w-16 h-16 bg-pink-500 rounded-full flex items-center justify-center text-3xl mx-auto mb-2">
                    {opponent.avatar || "🤖"}
                  </div>
                  <p className="text-white font-semibold">{opponent.name}</p>
                  <Badge className="bg-yellow-500 text-black">
                    Rating: {opponent.rating || 1500}
                  </Badge>
                </div>
              </div>
            </div>

            <Button
              onClick={handleReady}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold text-lg py-6"
            >
              <Trophy className="w-5 h-5 mr-2" />
              I'm Ready - Start Race!
            </Button>
          </motion.div>
        )}

        {/* Connecting */}
        {status === "connecting" && (
          <div className="text-center py-12">
            <Loader2 className="w-16 h-16 text-green-400 mx-auto mb-4 animate-spin" />
            <p className="text-xl text-white font-bold">Starting race...</p>
          </div>
        )}

        {/* Search Button */}
        {status === "idle" && (
          <Button
            onClick={handleSearchMatch}
            className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold text-lg py-6"
          >
            <Users className="w-5 h-5 mr-2" />
            Find Opponent
          </Button>
        )}
      </motion.div>
    </motion.div>
  );
}