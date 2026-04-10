import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Play, Users, Trophy, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function GameCard({ game }) {
  const navigate = useNavigate();

  return (
    <motion.div
      whileHover={{ y: -8 }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="group h-full"
    >
      <Card className="glass-panel border-white/5 overflow-hidden h-full flex flex-col hover:border-purple-500/30 transition-all duration-300 relative">
        {/* Glow effect on hover */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Banner Image Area */}
        <div className={`h-40 w-full bg-gradient-to-br ${game.color} relative overflow-hidden flex items-center justify-center`}>
          <div className="absolute inset-0 bg-black/20" />
          {game.icon && (
            <game.icon className="w-16 h-16 text-white/80 relative z-10 drop-shadow-lg" />
          )}
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {game.isNew && (
              <Badge className="bg-purple-500 text-white border-0 shadow-lg font-bold uppercase tracking-wider text-[10px]">
                New
              </Badge>
            )}
            {game.isHot && (
              <Badge className="bg-orange-500 text-white border-0 shadow-lg font-bold uppercase tracking-wider text-[10px]">
                Hot
              </Badge>
            )}
          </div>
          <div className="absolute top-3 right-3 glass-panel border-white/20 px-2 py-1 rounded-full flex items-center gap-1 backdrop-blur-md">
            <Users className="w-3 h-3 text-white" />
            <span className="text-white text-xs font-bold">{game.players}</span>
          </div>
        </div>

        <CardContent className="p-6 flex flex-col flex-grow relative z-10">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xl font-bold theme-text group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-purple-400 group-hover:to-pink-400 transition-all">
              {game.title}
            </h3>
            <div className="flex items-center gap-1 bg-yellow-500/10 px-2 py-1 rounded-full border border-yellow-500/20">
              <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
              <span className="text-yellow-500 text-xs font-bold">{game.rating}</span>
            </div>
          </div>
          
          <p className="theme-text-secondary text-sm mb-4 flex-grow line-clamp-2">
            {game.description}
          </p>

          <div className="space-y-4 mt-auto">
            <div className="flex flex-wrap gap-2">
              {game.tags.map(tag => (
                <span key={tag} className="text-[10px] uppercase tracking-wider font-bold text-gray-400 bg-white/5 border border-white/5 rounded-full px-2 py-1">
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-white/5 pt-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-purple-400" />
                <div className="flex flex-col">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider">Earn</span>
                  <span className="text-sm font-bold theme-text">{game.earnCurrency}</span>
                </div>
              </div>
              
              <Button 
                onClick={() => navigate(game.link)}
                className="gradient-primary text-white border-0 shadow-lg shadow-purple-500/20 group-hover:shadow-purple-500/40 transition-all hover:scale-105"
                size="sm"
              >
                <Play className="w-4 h-4 mr-1.5" />
                Play Now
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
