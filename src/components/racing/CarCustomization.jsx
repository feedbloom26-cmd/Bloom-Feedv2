import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Settings, Zap, TrendingUp, Shield, Gauge, Wrench, 
  Paintbrush, Sticker, ChevronRight, Check, X, Lock, 
  ShoppingCart, Coins, Star, ArrowUp, ArrowDown
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";

const PART_ICONS = {
  engine: Gauge,
  tires: Shield,
  suspension: TrendingUp,
  nitro: Zap,
  transmission: Settings,
  spoiler: ChevronRight,
  body_kit: Wrench,
  paint: Paintbrush,
  decal: Sticker,
};

const RARITY_COLORS = {
  common: "bg-gray-500",
  rare: "bg-blue-500",
  epic: "bg-purple-500",
  legendary: "bg-yellow-500",
};

export default function CarCustomization({ car, onClose, onUpdate }) {
  const base44 = useBackend();
  const [selectedPart, setSelectedPart] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const queryClient = useQueryClient();

  // Fetch player's parts inventory
  const { data: playerParts = [] } = useQuery({
    queryKey: ['player-parts', car.owner],
    queryFn: async () => {
      const parts = await base44.entities.CarPart.filter({ owner: car.owner });
      return parts || [];
    },
  });

  // Calculate total stats
  const calculateTotalStats = (equippedParts) => {
    const baseStats = car.base_stats || {};
    const totalStats = { ...baseStats };

    Object.values(equippedParts).forEach(partId => {
      if (partId) {
        const part = playerParts.find(p => p.id === partId);
        if (part?.stats) {
          Object.keys(part.stats).forEach(stat => {
            if (totalStats[stat] !== undefined) {
              totalStats[stat] = (totalStats[stat] || 0) + (part.stats[stat] || 0);
            }
          });
        }
      }
    });

    return totalStats;
  };

  // Equip part mutation
  const equipPartMutation = useMutation({
    mutationFn: async ({ partId, slot }) => {
      const equippedParts = { ...car.equipped_parts, [slot]: partId };
      const totalStats = calculateTotalStats(equippedParts);
      const performanceRating = Math.round(
        (totalStats.speed + totalStats.acceleration + totalStats.handling + totalStats.nitro_capacity) / 4
      );

      await base44.entities.PlayerCar.update(car.id, {
        equipped_parts: equippedParts,
        total_stats: totalStats,
        performance_rating: performanceRating,
      });

      // Update part status
      if (partId) {
        await base44.entities.CarPart.update(partId, {
          is_equipped: true,
          equipped_to_car: car.id,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['player-cars']);
      queryClient.invalidateQueries(['player-parts']);
      onUpdate?.();
    },
  });

  // Unequip part mutation
  const unequipPartMutation = useMutation({
    mutationFn: async ({ slot }) => {
      const currentPartId = car.equipped_parts[slot];
      const equippedParts = { ...car.equipped_parts };
      delete equippedParts[slot];

      const totalStats = calculateTotalStats(equippedParts);
      const performanceRating = Math.round(
        (totalStats.speed + totalStats.acceleration + totalStats.handling + totalStats.nitro_capacity) / 4
      );

      await base44.entities.PlayerCar.update(car.id, {
        equipped_parts: equippedParts,
        total_stats: totalStats,
        performance_rating: performanceRating,
      });

      if (currentPartId) {
        await base44.entities.CarPart.update(currentPartId, {
          is_equipped: false,
          equipped_to_car: null,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['player-cars']);
      queryClient.invalidateQueries(['player-parts']);
      onUpdate?.();
    },
  });

  const handleEquipPart = (partId, slot) => {
    equipPartMutation.mutate({ partId, slot });
    setSelectedPart(null);
    setSelectedSlot(null);
  };

  const handleUnequipPart = (slot) => {
    unequipPartMutation.mutate({ slot });
  };

  const totalStats = calculateTotalStats(car.equipped_parts || {});
  const performanceRating = Math.round(
    (totalStats.speed + totalStats.acceleration + totalStats.handling + totalStats.nitro_capacity) / 4
  );

  const partSlots = ['engine', 'tires', 'suspension', 'nitro', 'transmission', 'spoiler', 'body_kit'];

  return (
    <div className="fixed inset-0 bg-black/90 z-50 overflow-y-auto">
      <div className="min-h-screen p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Customize {car.car_name}</h1>
              <p className="text-gray-400">Equip parts to boost performance</p>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="text-white">
              <X className="w-6 h-6" />
            </Button>
          </div>

          {/* Performance Overview */}
          <Card className="glass-effect border-white/10 mb-6">
            <CardContent className="p-6">
              <div className="grid md:grid-cols-5 gap-6">
                <div className="text-center">
                  <div className="text-4xl font-bold text-purple-400 mb-1">{performanceRating}</div>
                  <p className="text-sm text-gray-400">Performance</p>
                </div>
                <StatBar label="Speed" value={totalStats.speed} max={200} />
                <StatBar label="Acceleration" value={totalStats.acceleration} max={200} />
                <StatBar label="Handling" value={totalStats.handling} max={200} />
                <StatBar label="Nitro" value={totalStats.nitro_capacity} max={200} />
              </div>
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Part Slots */}
            <Card className="glass-effect border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Equipment Slots
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {partSlots.map(slot => {
                  const equippedPartId = car.equipped_parts?.[slot];
                  const equippedPart = equippedPartId ? playerParts.find(p => p.id === equippedPartId) : null;
                  const Icon = PART_ICONS[slot];

                  return (
                    <motion.div
                      key={slot}
                      whileHover={{ scale: 1.01 }}
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedSlot === slot
                          ? 'border-purple-500 bg-purple-500/10'
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                      }`}
                      onClick={() => setSelectedSlot(slot)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                            <Icon className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="font-semibold text-white capitalize">{slot.replace('_', ' ')}</p>
                            {equippedPart ? (
                              <p className="text-sm text-green-400">{equippedPart.part_name}</p>
                            ) : (
                              <p className="text-sm text-gray-500">Empty</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {equippedPart && (
                            <>
                              <Badge className={RARITY_COLORS[equippedPart.rarity]}>
                                {equippedPart.rarity}
                              </Badge>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUnequipPart(slot);
                                }}
                                className="text-red-400 hover:text-red-300"
                              >
                                Unequip
                              </Button>
                            </>
                          )}
                          <ChevronRight className="w-5 h-5 text-gray-400" />
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Available Parts */}
            <Card className="glass-effect border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Wrench className="w-5 h-5" />
                  {selectedSlot ? `${selectedSlot.replace('_', ' ')} Parts` : 'Your Parts'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!selectedSlot ? (
                  <div className="text-center py-12">
                    <Settings className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400">Select a slot to view available parts</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto">
                    {playerParts
                      .filter(part => part.part_type === selectedSlot && !part.is_equipped)
                      .map(part => (
                        <PartCard
                          key={part.id}
                          part={part}
                          onEquip={() => handleEquipPart(part.id, selectedSlot)}
                          isSelected={selectedPart?.id === part.id}
                          onClick={() => setSelectedPart(part)}
                        />
                      ))}
                    {playerParts.filter(part => part.part_type === selectedSlot && !part.is_equipped).length === 0 && (
                      <div className="text-center py-12">
                        <Lock className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                        <p className="text-gray-400">No {selectedSlot} parts available</p>
                        <Button className="mt-4 bg-purple-500 hover:bg-purple-600">
                          <ShoppingCart className="w-4 h-4 mr-2" />
                          Buy Parts
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatBar({ label, value, max }) {
  const percentage = Math.min((value / max) * 100, 100);
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-gray-400">{label}</span>
        <span className="text-sm font-bold text-white">{value}</span>
      </div>
      <Progress value={percentage} className="h-2" />
    </div>
  );
}

function PartCard({ part, onEquip, isSelected, onClick }) {
  const Icon = PART_ICONS[part.part_type];
  
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
        isSelected
          ? 'border-purple-500 bg-purple-500/10'
          : 'border-white/10 bg-white/5 hover:border-white/20'
      }`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
            <Icon className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="font-semibold text-white">{part.part_name}</p>
            <Badge className={`${RARITY_COLORS[part.rarity]} mt-1`}>
              {part.rarity}
            </Badge>
          </div>
        </div>
        <Button size="sm" onClick={onEquip} className="bg-green-500 hover:bg-green-600">
          <Check className="w-4 h-4 mr-1" />
          Equip
        </Button>
      </div>
      
      {/* Stats */}
      {part.stats && (
        <div className="grid grid-cols-2 gap-2 text-sm">
          {Object.entries(part.stats).map(([stat, value]) => (
            value !== 0 && (
              <div key={stat} className="flex items-center gap-1">
                {value > 0 ? (
                  <ArrowUp className="w-3 h-3 text-green-400" />
                ) : (
                  <ArrowDown className="w-3 h-3 text-red-400" />
                )}
                <span className={value > 0 ? 'text-green-400' : 'text-red-400'}>
                  {stat.replace('_', ' ')}: +{value}
                </span>
              </div>
            )
          ))}
        </div>
      )}
    </motion.div>
  );
}