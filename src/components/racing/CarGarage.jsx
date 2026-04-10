import { Input } from "@/components/ui/input";
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  X, Plus, Settings, Trophy, TrendingUp, Star, 
  CheckCircle, Coins, Gauge, Zap, Shield, Wrench, ArrowLeft, Upload,
  Car, Boxes, MapPin, Building2, User, Edit2
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";
import CarCustomization from "./CarCustomization";
import CarShop from "./CarShop";
import UploadCarModelModal from "./UploadCarModelModal";
import BloomFeedService from "./BloomFeedService";
import WebGLScene from "../WebGLScene";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const CAR_MODELS = {
  street_racer: { name: "Street Racer", icon: "🏎️", brsName: "brs_car_starter_basic", baseStats: { speed: 60, acceleration: 70, handling: 65, nitro_capacity: 100 } },
  drift_king: { name: "Drift King", icon: "🚗", brsName: "brs_car_drift_king", baseStats: { speed: 55, acceleration: 65, handling: 80, nitro_capacity: 100 } },
  speed_demon: { name: "Speed Demon", icon: "⚡", brsName: "brs_car_speed_demon", baseStats: { speed: 85, acceleration: 60, handling: 55, nitro_capacity: 100 } },
  muscle_car: { name: "Muscle Car", icon: "💪", brsName: "brs_car_muscle_vine", baseStats: { speed: 70, acceleration: 80, handling: 50, nitro_capacity: 100 } },
  super_car: { name: "Super Car", icon: "🔥", brsName: "brs_car_supercar_neon", baseStats: { speed: 90, acceleration: 85, handling: 70, nitro_capacity: 100 } },
  hyper_car: { name: "Hyper Car", icon: "👑", brsName: "brs_car_hyper_plasma", baseStats: { speed: 95, acceleration: 90, handling: 85, nitro_capacity: 100 } },
};

const RARITY_COLORS = {
  common: "bg-gray-500",
  rare: "bg-blue-500",
  epic: "bg-purple-500",
  legendary: "bg-yellow-500",
};

export default function CarGarage({ onBack, user }) {
  const base44 = useBackend();
  const [selectedCar, setSelectedCar] = useState(null);
  const [showCustomization, setShowCustomization] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadingFor, setUploadingFor] = useState(null);
  const [assetType, setAssetType] = useState('cars'); // cars, tracks, cities, props
  const { publicKey } = useSolanaWallet();
  const queryClient = useQueryClient();

  const { data: playerCars = [], isLoading } = useQuery({
    queryKey: ['player-cars', publicKey],
    queryFn: async () => {
      if (!publicKey) return [];
      const cars = await base44.entities.PlayerCar.filter({ owner: publicKey });
      return cars || [];
    },
    enabled: !!publicKey,
  });

  const { data: trackAssets = [] } = useQuery({
    queryKey: ['track-assets', publicKey],
    queryFn: async () => {
      if (!publicKey) return [];
      return await base44.entities.TrackAsset.filter({ owner: publicKey });
    },
    enabled: !!publicKey,
  });

  const { data: cityAssets = [] } = useQuery({
    queryKey: ['city-assets', publicKey],
    queryFn: async () => {
      if (!publicKey) return [];
      return await base44.entities.CityAsset.filter({ owner: publicKey });
    },
    enabled: !!publicKey,
  });

  const { data: propAssets = [] } = useQuery({
    queryKey: ['prop-assets', publicKey],
    queryFn: async () => {
      if (!publicKey) return [];
      return await base44.entities.PropAsset.filter({ owner: publicKey });
    },
    enabled: !!publicKey,
  });

  const { data: avatarAssets = [] } = useQuery({
    queryKey: ['avatar-assets', publicKey],
    queryFn: async () => {
      if (!publicKey) return [];
      return await base44.entities.DriverAvatar.filter({ owner: publicKey });
    },
    enabled: !!publicKey,
  });

  const { data: garageModules = [] } = useQuery({
    queryKey: ['garage-modules', publicKey],
    queryFn: async () => {
      if (!publicKey) return [];
      return await base44.entities.GarageModule.filter({ owner: publicKey });
    },
    enabled: !!publicKey,
  });

  const setActiveCarMutation = useMutation({
    mutationFn: async (carId) => {
      await Promise.all(
        playerCars.map(car => 
          base44.entities.PlayerCar.update(car.id, { is_active: false })
        )
      );
      await base44.entities.PlayerCar.update(carId, { is_active: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['player-cars']);
    },
  });

  const createStarterCarMutation = useMutation({
    mutationFn: async () => {
      const carData = {
        owner: publicKey,
        car_name: "My First Car",
        car_model: "street_racer",
        rarity: "common",
        base_stats: CAR_MODELS.street_racer.baseStats,
        equipped_parts: {},
        total_stats: CAR_MODELS.street_racer.baseStats,
        performance_rating: 65,
        visual_config: {
          primary_color: "#e91e63",
          secondary_color: "#c2185b",
          metallic: 0.6,
          decals: [],
        },
        is_active: true,
      };
      
      // Mint via BloomFeed API
      const adapter = window.phantomAdapter;
      if (adapter) {
        const bloomFeed = new BloomFeedService(adapter);
        const nftResult = await bloomFeed.mintCarNFT(carData);
        
        // Save to database with NFT mint address
        const response = await base44.entities.PlayerCar.create({
          ...carData,
          mint_address: nftResult.mintAddress,
          image_url: nftResult.metadataUri,
        });
        
        return response;
      }
      
      throw new Error('Wallet not connected');
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['player-cars']);
    },
  });

  const createCarFromModelMutation = useMutation({
    mutationFn: async ({ modelUrl, modelName, physics }) => {
      const carData = {
        owner: publicKey,
        car_name: modelName || "Custom Car",
        car_model: "super_car",
        rarity: "epic",
        base_stats: CAR_MODELS.super_car.baseStats,
        physics: physics || {},
        equipped_parts: {},
        total_stats: CAR_MODELS.super_car.baseStats,
        performance_rating: 85,
        visual_config: {
          primary_color: "#e91e63",
          secondary_color: "#c2185b",
          metallic: 0.6,
          decals: [],
        },
        image_url: modelUrl,
        is_active: false,
      };
      
      const response = await base44.entities.PlayerCar.create(carData);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['player-cars']);
      setUploadingFor(null);
    },
  });

  const createAssetMutation = useMutation({
    mutationFn: async ({ modelUrl, modelName, type }) => {
      const assetData = {
        owner: publicKey,
        asset_name: modelName || `New ${type}`,
        model_url: modelUrl,
      };

      if (type === 'tracks') {
        return await base44.entities.TrackAsset.create(assetData);
      } else if (type === 'cities') {
        return await base44.entities.CityAsset.create(assetData);
      } else if (type === 'props') {
        return await base44.entities.PropAsset.create(assetData);
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries([`${variables.type === 'tracks' ? 'track' : variables.type === 'cities' ? 'city' : 'prop'}-assets`]);
      setShowUploadModal(false);
    },
  });

  const createAvatarMutation = useMutation({
    mutationFn: async ({ modelUrl, modelName }) => {
      const avatarData = {
        owner: publicKey,
        avatar_name: modelName || "Custom Avatar",
        model_url: modelUrl,
        avatar_type: "full_body",
        customization: {
          helmet_style: "cyberpunk",
          tattoos: ["bloom_logo"],
          has_pbr: true
        },
        is_active: false,
      };
      
      return await base44.entities.DriverAvatar.create(avatarData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['avatar-assets']);
      setShowUploadModal(false);
    },
  });

  const renameCarMutation = useMutation({
    mutationFn: async ({ carId, newName }) => {
      return await base44.entities.PlayerCar.update(carId, { car_name: newName });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['player-cars']);
    },
  });

  const deleteAssetMutation = useMutation({
    mutationFn: async ({ id, type }) => {
      if (type === 'cars') {
        return await base44.entities.PlayerCar.delete(id);
      } else if (type === 'tracks') {
        return await base44.entities.TrackAsset.delete(id);
      } else if (type === 'cities') {
        return await base44.entities.CityAsset.delete(id);
      } else if (type === 'props') {
        return await base44.entities.PropAsset.delete(id);
      } else if (type === 'avatars') {
        return await base44.entities.DriverAvatar.delete(id);
      } else if (type === 'garage') {
        return await base44.entities.GarageModule.delete(id);
      }
    },
    onSuccess: (_, variables) => {
      if (variables.type === 'cars') {
        queryClient.invalidateQueries(['player-cars']);
      } else if (variables.type === 'avatars') {
        queryClient.invalidateQueries(['avatar-assets']);
      } else if (variables.type === 'garage') {
        queryClient.invalidateQueries(['garage-modules']);
      } else {
        queryClient.invalidateQueries([`${variables.type === 'tracks' ? 'track' : variables.type === 'cities' ? 'city' : 'prop'}-assets`]);
      }
    },
  });

  const createGarageModuleMutation = useMutation({
    mutationFn: async ({ modelUrl, modelName }) => {
      const moduleData = {
        owner: publicKey,
        module_name: modelName || "Custom Module",
        model_url: modelUrl,
        module_type: "floor",
        style: {
          theme: "industrial_cyberpunk",
          has_neon_trim: true,
          neon_color: "#00ffff",
          has_holographic_signs: false
        },
        snap_points: {
          grid_size: 5,
          connection_points: []
        },
        expansion_level: 1
      };
      
      return await base44.entities.GarageModule.create(moduleData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['garage-modules']);
      setShowUploadModal(false);
    },
  });

  const activeCar = playerCars.find(car => car.is_active);

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-purple-900/20 to-black p-8">
      <div className="max-w-7xl mx-auto">
        <Button
          onClick={onBack}
          variant="ghost"
          className="mb-6 text-white hover:text-purple-400"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Menu
        </Button>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">🏎️ Bloom Rush Syndicate Assets</h1>
            <p className="text-gray-400">Upload BRS-named assets: brs_car_*, brs_track_*, brs_city_*, brs_prop_*, brs_avatar_*, brs_garage_*</p>
          </div>
        </div>

        {/* Tabs for Cars vs Assets */}
        <Tabs defaultValue="cars" className="mb-8" onValueChange={(v) => setAssetType(v)}>
          <TabsList className="glass-effect border border-white/10">
            <TabsTrigger value="cars" className="data-[state=active]:bg-purple-500">
              <Car className="w-4 h-4 mr-2" />
              Cars
            </TabsTrigger>
            <TabsTrigger value="tracks" className="data-[state=active]:bg-cyan-500">
              <MapPin className="w-4 h-4 mr-2" />
              Tracks
            </TabsTrigger>
            <TabsTrigger value="cities" className="data-[state=active]:bg-blue-500">
              <Building2 className="w-4 h-4 mr-2" />
              Cities
            </TabsTrigger>
            <TabsTrigger value="props" className="data-[state=active]:bg-green-500">
              <Boxes className="w-4 h-4 mr-2" />
              Props
            </TabsTrigger>
            <TabsTrigger value="avatars" className="data-[state=active]:bg-pink-500">
              <User className="w-4 h-4 mr-2" />
              Avatars
            </TabsTrigger>
            <TabsTrigger value="garage" className="data-[state=active]:bg-orange-500">
              <Wrench className="w-4 h-4 mr-2" />
              Garage
            </TabsTrigger>
          </TabsList>

          <TabsContent value="cars" className="mt-6">
            {renderCarsSection()}
          </TabsContent>

          <TabsContent value="tracks" className="mt-6">
            {renderAssetsSection('tracks', '🛣️ Modular Track Pieces', renderTrackExamples())}
          </TabsContent>

          <TabsContent value="cities" className="mt-6">
            {renderAssetsSection('cities', '🏙️ Bloomara City Assets', renderCityExamples())}
          </TabsContent>

          <TabsContent value="props" className="mt-6">
            {renderAssetsSection('props', '📦 Underground Props', renderPropExamples())}
          </TabsContent>

          <TabsContent value="avatars" className="mt-6">
            {renderAvatarsSection()}
          </TabsContent>

          <TabsContent value="garage" className="mt-6">
            {renderGarageModulesSection()}
          </TabsContent>

          <TabsContent value="ui" className="mt-6">
            {renderUIAssetsSection()}
          </TabsContent>
          </Tabs>
      </div>

      {/* Customization Modal */}
      <AnimatePresence>
        {showCustomization && selectedCar && (
          <CarCustomization
            car={selectedCar}
            onClose={() => {
              setShowCustomization(false);
              setSelectedCar(null);
            }}
            onUpdate={() => queryClient.invalidateQueries(['player-cars'])}
          />
        )}
      </AnimatePresence>

      {/* Car Shop Modal */}
      <AnimatePresence>
        {showShop && (
          <CarShop
            onClose={() => setShowShop(false)}
            onPurchase={() => queryClient.invalidateQueries(['player-cars'])}
          />
        )}
      </AnimatePresence>

      {/* Upload Model Modal */}
      <UploadCarModelModal
        open={showUploadModal}
        onClose={() => {
          setShowUploadModal(false);
          setUploadingFor(null);
        }}
        onModelUploaded={(url, fileName, physics) => {
          if (assetType === 'cars') {
            createCarFromModelMutation.mutate({ 
              modelUrl: url,
              modelName: fileName || "Custom Car",
              physics: physics
            });
          } else if (assetType === 'avatars') {
            createAvatarMutation.mutate({
              modelUrl: url,
              modelName: fileName || "Custom Avatar"
            });
          } else if (assetType === 'garage') {
            createGarageModuleMutation.mutate({
              modelUrl: url,
              modelName: fileName || "Garage Module"
            });
          } else {
            createAssetMutation.mutate({
              modelUrl: url,
              modelName: fileName,
              type: assetType
            });
          }
        }}
      />
    </div>
  );

  function renderCarsSection() {
    return (
      <>

        {/* Active Car 3D Viewer */}
        {activeCar && (
          <Card className="glass-effect border-purple-500/30 mb-8 overflow-hidden">
            <CardContent className="p-0">
              <div className="grid md:grid-cols-2">
                {/* 3D Viewer */}
                <div className="relative h-[300px] md:h-[400px] bg-black/40">
                  <WebGLScene 
                    modelUrl={activeCar.image_url}
                    enableOrbitControls={true}
                    autoRotate={true}
                  />
                  <div className="absolute top-4 left-4 bg-black/60 backdrop-blur px-3 py-2 rounded-lg">
                    <Badge className="bg-purple-500">3D Preview</Badge>
                  </div>
                  <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur px-3 py-2 rounded-lg">
                    <p className="text-xs text-gray-300">🖱️ Drag to rotate • Scroll to zoom</p>
                  </div>
                </div>
                
                {/* Car Info */}
                <div className="p-6 flex flex-col justify-center">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="text-6xl">{CAR_MODELS[activeCar.car_model].icon}</div>
                    <div>
                      <Badge className="mb-2">Active Car</Badge>
                      <h2 className="text-2xl font-bold text-white">{activeCar.car_name}</h2>
                      <p className="text-gray-400">{CAR_MODELS[activeCar.car_model].name}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-purple-400">{activeCar.performance_rating}</div>
                      <p className="text-sm text-gray-400">Performance</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-400">{activeCar.total_wins || 0}</div>
                      <p className="text-sm text-gray-400">Wins</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-yellow-400">{activeCar.total_earnings || 0}</div>
                      <p className="text-sm text-gray-400">$BLOOM</p>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={() => {
                      setSelectedCar(activeCar);
                      setShowCustomization(true);
                    }}
                    className="bg-purple-500 hover:bg-purple-600 w-full"
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    Customize Car
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {playerCars.length === 0 ? (
          <Card className="glass-effect border-white/10">
            <CardContent className="p-12 text-center">
              <div className="text-6xl mb-4">🏁</div>
              <h3 className="text-2xl font-bold text-white mb-4">No Cars Yet</h3>
              <p className="text-gray-400 mb-2">Upload BRS car models or claim starter car</p>
              <p className="text-xs text-purple-400 mb-6">brs_car_starter_basic.glb • brs_car_drift_king.glb • brs_car_supercar_neon.glb</p>
              <div className="flex gap-4">
                <Button 
                  onClick={() => createStarterCarMutation.mutate()}
                  disabled={createStarterCarMutation.isPending}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-lg px-8 py-6"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Claim Free Starter Car
                </Button>
                <Button 
                  onClick={() => {
                    setAssetType('cars');
                    setShowUploadModal(true);
                  }}
                  className="bg-gradient-to-r from-cyan-500 to-blue-500 text-lg px-8 py-6"
                >
                  <Upload className="w-5 h-5 mr-2" />
                  Upload Custom Car
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {playerCars.map(car => (
              <CarCard
                key={car.id}
                car={car}
                isActive={car.is_active}
                onSetActive={() => setActiveCarMutation.mutate(car.id)}
                onCustomize={() => {
                  setSelectedCar(car);
                  setShowCustomization(true);
                }}
                onUploadModel={() => {
                  setUploadingFor(car);
                  setShowUploadModal(true);
                }}
                onRename={(newName) => {
                  renameCarMutation.mutate({ carId: car.id, newName });
                }}
                onDelete={() => {
                  if (window.confirm('Delete this car? This cannot be undone.')) {
                    deleteAssetMutation.mutate({ id: car.id, type: 'cars' });
                  }
                }}
                />
            ))}

            {/* Add New Car Button */}
            <Card 
              className="glass-effect border-2 border-dashed border-white/20 hover:border-purple-500/50 transition-all cursor-pointer"
              onClick={() => setShowShop(true)}
            >
              <CardContent className="h-full flex flex-col items-center justify-center p-8 text-center">
                <Plus className="w-16 h-16 text-purple-400 mb-4" />
                <p className="text-white font-semibold mb-2 text-lg">Buy New Car</p>
                <p className="text-sm text-gray-400">Shop available cars</p>
                <Button className="mt-4 bg-gradient-to-r from-purple-500 to-pink-500">
                  Open Shop
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </>
    );
  }

  function renderGarageModulesSection() {
    return (
      <>
        {garageModules.length === 0 ? (
          <Card className="glass-effect border-white/10">
            <CardContent className="p-12 text-center">
              <div className="text-6xl mb-4">🏗️</div>
              <h3 className="text-2xl font-bold text-white mb-2">Modular Garage Structure</h3>
              <p className="text-gray-400 mb-4">
                Upload garage modules: brs_garage_[type].glb
              </p>
              <ul className="text-sm text-gray-400 mb-6 space-y-1 text-left max-w-md mx-auto">
                <li>✨ brs_garage_floor_tile.glb</li>
                <li>✨ brs_garage_wall_neon.glb</li>
                <li>✨ brs_garage_wall_glass.glb</li>
                <li>✨ brs_garage_ceiling_light.glb</li>
                <li>✨ brs_garage_workbench.glb</li>
                <li>✨ brs_garage_holo_display.glb</li>
              </ul>
              <Button 
                onClick={() => {
                  setAssetType('garage');
                  setShowUploadModal(true);
                }}
                className="bg-gradient-to-r from-orange-500 to-red-500 text-lg px-8 py-6"
              >
                <Upload className="w-5 h-5 mr-2" />
                Upload Garage Module
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {garageModules.map(module => (
              <GarageModuleCard
                key={module.id}
                module={module}
                onDelete={() => {
                  if (window.confirm('Delete this garage module?')) {
                    deleteAssetMutation.mutate({ id: module.id, type: 'garage' });
                  }
                }}
              />
            ))}

            {/* Add New Module Button */}
            <Card 
              className="glass-effect border-2 border-dashed border-white/20 hover:border-orange-500/50 transition-all cursor-pointer"
              onClick={() => {
                setAssetType('garage');
                setShowUploadModal(true);
              }}
            >
              <CardContent className="h-full flex flex-col items-center justify-center p-8 text-center">
                <Plus className="w-16 h-16 text-orange-400 mb-4" />
                <p className="text-white font-semibold mb-2 text-lg">Add Module</p>
                <p className="text-sm text-gray-400">Upload garage piece</p>
                <Button className="mt-4 bg-gradient-to-r from-orange-500 to-red-500">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </>
    );
  }

  function renderAvatarsSection() {
    return (
      <>
        {avatarAssets.length === 0 ? (
          <Card className="glass-effect border-white/10">
            <CardContent className="p-12 text-center">
              <div className="text-6xl mb-4">🏍️</div>
              <h3 className="text-2xl font-bold text-white mb-2">Driver Avatars</h3>
              <p className="text-gray-400 mb-4">Upload driver avatars: brs_avatar_[style].glb</p>
              <ul className="text-sm text-gray-400 mb-6 space-y-1 text-left max-w-md mx-auto">
                <li>✨ brs_avatar_cyberpunk_female.glb</li>
                <li>✨ brs_avatar_cyberpunk_male.glb</li>
                <li>✨ brs_avatar_helmet_bloom.glb</li>
                <li>✨ brs_avatar_racer_classic.glb</li>
              </ul>
              <Button 
                onClick={() => {
                  setAssetType('avatars');
                  setShowUploadModal(true);
                }}
                className="bg-gradient-to-r from-pink-500 to-purple-500 text-lg px-8 py-6"
              >
                <Upload className="w-5 h-5 mr-2" />
                Upload Avatar
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {avatarAssets.map(avatar => (
              <AvatarCard
                key={avatar.id}
                avatar={avatar}
                onDelete={() => {
                  if (window.confirm('Delete this avatar?')) {
                    deleteAssetMutation.mutate({ id: avatar.id, type: 'avatars' });
                  }
                }}
              />
            ))}

            {/* Add New Avatar Button */}
            <Card 
              className="glass-effect border-2 border-dashed border-white/20 hover:border-pink-500/50 transition-all cursor-pointer"
              onClick={() => {
                setAssetType('avatars');
                setShowUploadModal(true);
              }}
            >
              <CardContent className="h-full flex flex-col items-center justify-center p-8 text-center">
                <Plus className="w-16 h-16 text-pink-400 mb-4" />
                <p className="text-white font-semibold mb-2 text-lg">Add New Avatar</p>
                <p className="text-sm text-gray-400">Upload 3D character</p>
                <Button className="mt-4 bg-gradient-to-r from-pink-500 to-purple-500">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </>
    );
  }

  function renderTrackExamples() {
    return (
      <ul className="text-sm text-gray-400 mb-6 space-y-1 text-left max-w-2xl mx-auto">
        <li>✨ brs_track_underground_straight.glb</li>
        <li>✨ brs_track_underground_curve.glb</li>
        <li>✨ brs_track_underground_jump.glb</li>
        <li>✨ brs_track_underground_tunnel_end.glb</li>
        <li>✨ brs_track_city_straight.glb / brs_track_city_curve.glb / brs_track_city_highway.glb</li>
        <li>✨ brs_track_desert_straight.glb / brs_track_desert_dune_jump.glb</li>
      </ul>
    );
  }

  function renderCityExamples() {
    return (
      <ul className="text-sm text-gray-400 mb-6 space-y-1 text-left max-w-2xl mx-auto">
        <li>✨ brs_city_skyscraper_tall.glb / brs_city_skyscraper_neon.glb / brs_city_skyscraper_holo.glb</li>
        <li>✨ brs_city_billboard_bloom.glb</li>
        <li>✨ brs_city_bridge_section.glb</li>
        <li>✨ brs_city_road_barrier.glb</li>
        <li>✨ brs_city_neon_sign.glb</li>
        <li>✨ brs_city_overpass.glb</li>
      </ul>
    );
  }

  function renderPropExamples() {
    return (
      <ul className="text-sm text-gray-400 mb-6 space-y-1 text-left max-w-2xl mx-auto">
        <li>✨ brs_prop_graffiti_wall.glb</li>
        <li>✨ brs_prop_drone_enforcer.glb</li>
        <li>✨ brs_prop_barrel_exploding.glb</li>
        <li>✨ brs_prop_neon_sign_syndicate.glb</li>
        <li>✨ brs_prop_vine_cluster.glb</li>
        <li>✨ brs_prop_laser_barrier.glb</li>
      </ul>
    );
  }

  function renderAssetsSection(type, title, examplesContent) {
    const assets = type === 'tracks' ? trackAssets : type === 'cities' ? cityAssets : propAssets;
    
    return (
      <>
        {assets.length === 0 ? (
          <Card className="glass-effect border-white/10">
            <CardContent className="p-12 text-center">
              <div className="text-6xl mb-4">
                {type === 'tracks' && '🛣️'}
                {type === 'cities' && '🏙️'}
                {type === 'props' && '📦'}
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">{title}</h3>
              {examplesContent}
              <Button 
                onClick={() => {
                  setAssetType(type);
                  setShowUploadModal(true);
                }}
                className="bg-gradient-to-r from-cyan-500 to-blue-500 text-lg px-8 py-6"
              >
                <Upload className="w-5 h-5 mr-2" />
                Upload {type === 'tracks' ? 'Track Assets' : type === 'cities' ? 'City Assets' : 'Props'}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {assets.map(asset => (
              <AssetCard
                key={asset.id}
                asset={asset}
                type={type}
                onDelete={() => {
                  if (window.confirm('Delete this asset?')) {
                    deleteAssetMutation.mutate({ id: asset.id, type });
                  }
                }}
              />
            ))}

            {/* Add New Asset Button */}
            <Card 
              className="glass-effect border-2 border-dashed border-white/20 hover:border-cyan-500/50 transition-all cursor-pointer"
              onClick={() => {
                setAssetType(type);
                setShowUploadModal(true);
              }}
            >
              <CardContent className="h-full flex flex-col items-center justify-center p-8 text-center">
                <Plus className="w-16 h-16 text-cyan-400 mb-4" />
                <p className="text-white font-semibold mb-2 text-lg">Add New Model</p>
                <p className="text-sm text-gray-400">Upload 3D asset</p>
                <Button className="mt-4 bg-gradient-to-r from-cyan-500 to-blue-500">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </>
    );
  }

  function renderUIAssetsSection() {
    return (
      <Card className="glass-effect border-white/10">
        <CardContent className="p-12 text-center">
          <div className="text-6xl mb-4">🎮</div>
          <h3 className="text-2xl font-bold text-white mb-2">UI Elements (3D HUD)</h3>
          <p className="text-gray-400 mb-4">
            Optional 3D UI elements: brs_ui_[element].glb
          </p>
          <ul className="text-sm text-gray-400 mb-6 space-y-1 text-left max-w-md mx-auto">
            <li>✨ brs_ui_speedometer.glb</li>
            <li>✨ brs_ui_nitro_gauge.glb</li>
            <li>✨ brs_ui_trophy.glb</li>
          </ul>
          <p className="text-xs text-gray-500 italic">Coming soon - UI assets not yet implemented</p>
        </CardContent>
      </Card>
    );
  }
}

function CarCard({ car, isActive, onSetActive, onCustomize, onUploadModel, onRename, onDelete }) {
  const model = CAR_MODELS[car.car_model];
  const [isEditing, setIsEditing] = React.useState(false);
  const [newName, setNewName] = React.useState(car.car_name);
  
  const handleRename = () => {
    if (newName.trim() && newName !== car.car_name) {
      onRename(newName.trim());
    }
    setIsEditing(false);
  };

  return (
    <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.2 }}>
      <Card className={`glass-effect border-2 overflow-hidden ${
        isActive ? 'border-purple-500 shadow-lg shadow-purple-500/20' : 'border-white/10'
      }`}>
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="text-5xl">{model.icon}</div>
            <div className="flex flex-col items-end gap-2">
              <Badge className={RARITY_COLORS[car.rarity]}>
                {car.rarity}
              </Badge>
              {isActive && (
                <Badge className="bg-green-500">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Active
                </Badge>
              )}
            </div>
          </div>

          {isEditing ? (
            <div className="mb-4">
              <Input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onBlur={handleRename}
                onKeyPress={(e) => e.key === 'Enter' && handleRename()}
                autoFocus
                className="w-full bg-black/40 border border-purple-500 rounded px-3 py-2 text-white font-bold text-xl mb-1"
              />
              <p className="text-xs text-gray-400">Press Enter to save</p>
            </div>
          ) : (
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-xl font-bold text-white">{car.car_name}</h3>
              <Button variant="ghost"
                onClick={() => setIsEditing(true)}
                className="text-gray-400 hover:text-purple-400 transition-colors"
                title="Rename car"
              >
                <Edit2 className="w-4 h-4" />
              </Button>
            </div>
          )}
          <p className="text-sm text-gray-400 mb-4">{model.name}</p>

          <div className="space-y-2 mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400 flex items-center gap-1">
                <Gauge className="w-4 h-4" />
                Performance
              </span>
              <span className="text-purple-400 font-bold">{car.performance_rating}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400 flex items-center gap-1">
                <Trophy className="w-4 h-4" />
                Wins
              </span>
              <span className="text-green-400 font-bold">{car.total_wins || 0}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400 flex items-center gap-1">
                <Coins className="w-4 h-4" />
                Earned
              </span>
              <span className="text-yellow-400 font-bold">{car.total_earnings || 0} $BLOOM</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex gap-2">
              {!isActive && (
                <Button 
                  onClick={onSetActive}
                  variant="outline" 
                  className="flex-1 border-white/20 text-white hover:bg-white/10"
                >
                  Set Active
                </Button>
              )}
              <Button 
                onClick={onCustomize}
                className="flex-1 bg-purple-500 hover:bg-purple-600"
              >
                <Settings className="w-4 h-4 mr-2" />
                Customize
              </Button>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={onUploadModel}
                variant="outline"
                size="sm"
                className="flex-1 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
              >
                <Upload className="w-3 h-3 mr-2" />
                Add New Model
              </Button>
              <Button 
                onClick={onDelete}
                variant="outline"
                size="icon"
                className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                title="Delete car"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function AssetCard({ asset, type, onDelete }) {
  const icons = {
    tracks: '🛣️',
    cities: '🏙️',
    props: '📦'
  };

  return (
    <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.2 }}>
      <Card className="glass-effect border-2 border-white/10 overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="text-5xl">{icons[type]}</div>
            <Badge className="bg-cyan-500">3D Asset</Badge>
          </div>

          <h3 className="text-xl font-bold text-white mb-1">{asset.asset_name}</h3>
          <p className="text-sm text-gray-400 mb-4">{asset.asset_type || 'Custom'}</p>

          <div className="space-y-2 mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Model</span>
              <span className="text-cyan-400 font-mono text-xs">GLB/GLTF</span>
            </div>
          </div>

          <div className="flex gap-2">
            <Button 
              onClick={() => window.open(asset.model_url, '_blank')}
              variant="outline"
              className="flex-1 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
            >
              View
            </Button>
            <Button 
              onClick={onDelete}
              variant="outline"
              size="icon"
              className="border-red-500/30 text-red-400 hover:bg-red-500/10"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function GarageModuleCard({ module, onDelete }) {
  const typeIcons = {
    floor: '⬜',
    wall_flat: '🧱',
    wall_curved: '〰️',
    wall_glass: '🪟',
    ceiling: '🔲',
    light_hanging: '💡'
  };

  return (
    <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.2 }}>
      <Card className="glass-effect border-2 border-white/10 overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="text-5xl">{typeIcons[module.module_type] || '🏗️'}</div>
            <div className="flex flex-col gap-2">
              <Badge className="bg-orange-500">Module</Badge>
              {module.style?.has_neon_trim && (
                <Badge className="bg-cyan-500">Neon</Badge>
              )}
            </div>
          </div>

          <h3 className="text-xl font-bold text-white mb-1">{module.module_name}</h3>
          <p className="text-sm text-gray-400 mb-4">{module.module_type.replace('_', ' ')}</p>

          <div className="space-y-2 mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Grid Size</span>
              <span className="text-orange-400 font-bold">{module.snap_points?.grid_size || 5}m</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Style</span>
              <span className="text-purple-400">{module.style?.theme || 'Cyberpunk'}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <Button 
              onClick={() => window.open(module.model_url, '_blank')}
              variant="outline"
              className="flex-1 border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
            >
              View
            </Button>
            <Button 
              onClick={onDelete}
              variant="outline"
              size="icon"
              className="border-red-500/30 text-red-400 hover:bg-red-500/10"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function AvatarCard({ avatar, onDelete }) {
  return (
    <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.2 }}>
      <Card className="glass-effect border-2 border-white/10 overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="text-5xl">🏍️</div>
            <div className="flex flex-col gap-2">
              <Badge className="bg-pink-500">Avatar</Badge>
              {avatar.customization?.has_pbr && (
                <Badge className="bg-purple-500">PBR</Badge>
              )}
            </div>
          </div>

          <h3 className="text-xl font-bold text-white mb-1">{avatar.avatar_name}</h3>
          <p className="text-sm text-gray-400 mb-4">{avatar.customization?.helmet_style || 'Custom'}</p>

          <div className="space-y-2 mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Type</span>
              <span className="text-pink-400 font-bold">{avatar.avatar_type}</span>
            </div>
            {avatar.customization?.tattoos && avatar.customization.tattoos.length > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">Tattoos</span>
                <span className="text-purple-400">{avatar.customization.tattoos.length}</span>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button 
              onClick={() => window.open(avatar.model_url, '_blank')}
              variant="outline"
              className="flex-1 border-pink-500/30 text-pink-400 hover:bg-pink-500/10"
            >
              View
            </Button>
            <Button 
              onClick={onDelete}
              variant="outline"
              size="icon"
              className="border-red-500/30 text-red-400 hover:bg-red-500/10"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}