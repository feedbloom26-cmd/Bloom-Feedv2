import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { X, ShoppingCart, Coins, Zap, Gauge, Shield, Star, Crown, Sparkles } from "lucide-react";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";

const CAR_SHOP_INVENTORY = [
  {
    model: "street_racer",
    name: "Street Racer",
    icon: "🏎️",
    price: 0,
    rarity: "common",
    description: "Your trusty starter car",
    baseStats: { speed: 60, acceleration: 70, handling: 65, nitro_capacity: 100 },
    isFree: true,
  },
  {
    model: "drift_king",
    name: "Drift King",
    icon: "🚗",
    price: 500,
    rarity: "common",
    description: "Perfect for sharp turns",
    baseStats: { speed: 55, acceleration: 65, handling: 80, nitro_capacity: 100 },
  },
  {
    model: "speed_demon",
    name: "Speed Demon",
    icon: "⚡",
    price: 1000,
    rarity: "rare",
    description: "Built for raw speed",
    baseStats: { speed: 85, acceleration: 60, handling: 55, nitro_capacity: 100 },
  },
  {
    model: "muscle_car",
    name: "Muscle Car",
    icon: "💪",
    price: 1500,
    rarity: "rare",
    description: "Pure American power",
    baseStats: { speed: 70, acceleration: 80, handling: 50, nitro_capacity: 100 },
  },
  {
    model: "super_car",
    name: "Super Car",
    icon: "🔥",
    price: 3000,
    rarity: "epic",
    description: "Elite performance",
    baseStats: { speed: 90, acceleration: 85, handling: 70, nitro_capacity: 100 },
  },
  {
    model: "hyper_car",
    name: "Hyper Car",
    icon: "👑",
    price: 5000,
    rarity: "legendary",
    description: "The ultimate racing machine",
    baseStats: { speed: 95, acceleration: 90, handling: 85, nitro_capacity: 100 },
  },
];

const RARITY_COLORS = {
  common: "border-gray-500 bg-gray-500/10",
  rare: "border-blue-500 bg-blue-500/10",
  epic: "border-purple-500 bg-purple-500/10",
  legendary: "border-yellow-500 bg-yellow-500/10",
};

const RARITY_BADGES = {
  common: "bg-gray-500",
  rare: "bg-blue-500",
  epic: "bg-purple-500",
  legendary: "bg-yellow-500",
};

export default function CarShop({ onClose, onPurchase }) {
  const base44 = useBackend();
  const [selectedCar, setSelectedCar] = useState(null);
  const [carName, setCarName] = useState("");
  const { publicKey, bloomBalance } = useSolanaWallet();
  const queryClient = useQueryClient();

  const purchaseCarMutation = useMutation({
    mutationFn: async ({ carModel, price, isFree }) => {
      if (!publicKey) throw new Error("Wallet not connected");
      
      const carData = CAR_SHOP_INVENTORY.find(c => c.model === carModel);
      const performanceRating = Math.round(
        (carData.baseStats.speed + carData.baseStats.acceleration + carData.baseStats.handling) / 3
      );

      // Create car
      const newCar = await base44.entities.PlayerCar.create({
        owner: publicKey,
        car_name: carName || carData.name,
        car_model: carModel,
        rarity: carData.rarity,
        base_stats: carData.baseStats,
        equipped_parts: {},
        total_stats: carData.baseStats,
        performance_rating: performanceRating,
        visual_config: {
          primary_color: "#e91e63",
          secondary_color: "#c2185b",
          metallic: 0.6,
          decals: [],
        },
        is_active: false,
      });

      // Deduct $BLOOM if not free
      if (!isFree && price > 0) {
        await base44.integrations.Core.InvokeLLM({
          prompt: `Transfer ${price} $BLOOM tokens from user ${publicKey} for car purchase`,
        });
      }

      return newCar;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['player-cars']);
      onPurchase?.();
      onClose();
    },
  });

  const handlePurchase = (car) => {
    if (!carName && !car.isFree) {
      alert("Please enter a name for your car!");
      return;
    }

    if (!car.isFree && bloomBalance < car.price) {
      alert(`Not enough $BLOOM! You need ${car.price} but only have ${bloomBalance.toFixed(0)}`);
      return;
    }

    if (window.confirm(
      car.isFree 
        ? `Claim free ${car.name}?` 
        : `Purchase ${car.name} for ${car.price} $BLOOM?`
    )) {
      purchaseCarMutation.mutate({
        carModel: car.model,
        price: car.price,
        isFree: car.isFree,
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 z-50 overflow-y-auto">
      <div className="min-h-screen p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">Car Shop</h2>
              <p className="text-gray-400">Buy new cars with $BLOOM tokens</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-yellow-500/20 px-4 py-2 rounded-lg border border-yellow-500/30">
                <Coins className="w-5 h-5 text-yellow-400" />
                <span className="text-yellow-400 font-bold">{bloomBalance?.toFixed(0) || 0} $BLOOM</span>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose} className="text-white">
                <X className="w-6 h-6" />
              </Button>
            </div>
          </div>

          {/* Car Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CAR_SHOP_INVENTORY.map((car) => (
              <motion.div
                key={car.model}
                whileHover={{ y: -5 }}
                className={`${
                  selectedCar?.model === car.model ? 'ring-2 ring-purple-500' : ''
                }`}
              >
                <Card className={`glass-effect border-2 ${RARITY_COLORS[car.rarity]} overflow-hidden cursor-pointer`}
                  onClick={() => setSelectedCar(car)}
                >
                  <CardContent className="p-6">
                    {/* Icon & Badge */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="text-6xl">{car.icon}</div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge className={RARITY_BADGES[car.rarity]}>
                          {car.rarity}
                        </Badge>
                        {car.isFree && (
                          <Badge className="bg-green-500">
                            <Sparkles className="w-3 h-3 mr-1" />
                            FREE
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Info */}
                    <h3 className="text-xl font-bold text-white mb-1">{car.name}</h3>
                    <p className="text-sm text-gray-400 mb-4">{car.description}</p>

                    {/* Stats */}
                    <div className="space-y-2 mb-4">
                      <StatBar label="Speed" value={car.baseStats.speed} icon={Zap} />
                      <StatBar label="Acceleration" value={car.baseStats.acceleration} icon={Gauge} />
                      <StatBar label="Handling" value={car.baseStats.handling} icon={Shield} />
                    </div>

                    {/* Price */}
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-gray-400">Price</span>
                      <div className="flex items-center gap-2">
                        {car.isFree ? (
                          <span className="text-green-400 font-bold text-lg">FREE</span>
                        ) : (
                          <>
                            <Coins className="w-5 h-5 text-yellow-400" />
                            <span className="text-yellow-400 font-bold text-lg">{car.price}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Buy Button */}
                    {selectedCar?.model === car.model && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="space-y-3"
                      >
                        {!car.isFree && (
                          <Input
                            placeholder="Enter car name..."
                            value={carName}
                            onChange={(e) => setCarName(e.target.value)}
                            className="bg-white/5 border-white/20 text-white"
                          />
                        )}
                        <Button
                          onClick={() => handlePurchase(car)}
                          disabled={purchaseCarMutation.isPending}
                          className={`w-full ${
                            car.isFree 
                              ? 'bg-green-500 hover:bg-green-600' 
                              : 'bg-gradient-to-r from-purple-500 to-pink-500'
                          }`}
                        >
                          {purchaseCarMutation.isPending ? (
                            "Processing..."
                          ) : car.isFree ? (
                            <>
                              <Sparkles className="w-4 h-4 mr-2" />
                              Claim Free Car
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="w-4 h-4 mr-2" />
                              Buy for {car.price} $BLOOM
                            </>
                          )}
                        </Button>
                      </motion.div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatBar({ label, value, icon: Icon }) {
  const percentage = (value / 100) * 100;
  return (
    <div className="flex items-center gap-2">
      <Icon className="w-4 h-4 text-gray-400" />
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-400">{label}</span>
          <span className="text-xs text-white font-bold">{value}</span>
        </div>
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}