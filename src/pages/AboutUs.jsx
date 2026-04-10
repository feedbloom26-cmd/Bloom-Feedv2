import React from "react";
import { motion } from "framer-motion";
import { Sparkles, Target, Users, Zap, Heart, Shield } from "lucide-react";

export default function AboutUs() {
  const values = [
    {
      icon: Users,
      title: "Community First",
      description: "We build for creators and collectors, putting the community at the heart of everything we do."
    },
    {
      icon: Shield,
      title: "Trust & Security",
      description: "Your assets and data are protected with industry-leading security measures."
    },
    {
      icon: Zap,
      title: "Innovation",
      description: "We're constantly pushing boundaries to create the future of Web3 social commerce."
    },
    {
      icon: Heart,
      title: "Creator Empowerment",
      description: "We empower creators to monetize their work and build meaningful connections with fans."
    }
  ];

  const stats = [
    { number: "100K+", label: "Active Users" },
    { number: "500K+", label: "NFTs Traded" },
    { number: "$50M+", label: "Trading Volume" },
    { number: "10K+", label: "Creators" }
  ];

  return (
    <div className="min-h-screen bg-[#0A0B0D] py-12 px-4 md:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-6 glow-border">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 glow-text">
            About BloomFeed
          </h1>
          <p className="text-xl text-gray-400 max-w-3xl mx-auto leading-relaxed">
            The futuristic Web3 NFT marketplace and social media platform where creators thrive and communities flourish.
          </p>
        </motion.div>

        {/* Mission Statement */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-3xl p-8 md:p-12 mb-16"
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 gradient-secondary rounded-xl flex items-center justify-center flex-shrink-0">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-white mb-4">Our Mission</h2>
              <p className="text-gray-300 leading-relaxed text-lg mb-4">
                BloomFeed is on a mission to revolutionize how creators and collectors interact in the Web3 ecosystem. 
                We're building more than just an NFT marketplace – we're creating a vibrant social platform where art, 
                culture, and community converge.
              </p>
              <p className="text-gray-300 leading-relaxed text-lg">
                By combining the power of blockchain technology with intuitive social features, we enable creators to 
                monetize their work, connect with fans, and build sustainable careers in the digital economy.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + index * 0.1 }}
              className="glass-effect rounded-2xl p-6 text-center"
            >
              <p className="text-3xl md:text-4xl font-bold gradient-primary bg-clip-text text-transparent mb-2">
                {stat.number}
              </p>
              <p className="text-gray-400">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Our Story */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-3xl p-8 md:p-12 mb-16"
        >
          <h2 className="text-3xl font-bold text-white mb-6">Our Story</h2>
          <div className="space-y-4 text-gray-300 leading-relaxed">
            <p>
              BloomFeed was born from a simple observation: the NFT space was missing a platform that truly understood 
              both creators and collectors. While existing marketplaces focused solely on transactions, we saw an 
              opportunity to build something more – a place where community, creativity, and commerce could thrive together.
            </p>
            <p>
              Founded in 2024 by a team of Web3 enthusiasts, artists, and technologists, BloomFeed set out to solve 
              the biggest challenges facing digital creators: discoverability, monetization, and community building. 
              We combined cutting-edge blockchain technology with familiar social media features to create a platform 
              that feels both innovative and intuitive.
            </p>
            <p>
              Today, BloomFeed is home to thousands of creators and collectors from around the world. From digital artists 
              and photographers to musicians and gamers, our community represents the full spectrum of creative expression 
              in the Web3 era. We're proud to be building the future of creative commerce, one NFT at a time.
            </p>
          </div>
        </motion.div>

        {/* Core Values */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-white text-center mb-12">Our Core Values</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {values.map((value, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + index * 0.1 }}
                className="glass-effect rounded-2xl p-6 md:p-8"
              >
                <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center mb-4">
                  <value.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{value.title}</h3>
                <p className="text-gray-300 leading-relaxed">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* What Makes Us Different */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-effect rounded-3xl p-8 md:p-12 mb-16"
        >
          <h2 className="text-3xl font-bold text-white mb-8">What Makes BloomFeed Different</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <h3 className="text-xl font-semibold text-purple-400 mb-3">Social First</h3>
              <p className="text-gray-300">
                Unlike traditional marketplaces, BloomFeed integrates social features like feeds, reels, 
                and live streams, making it easy to discover and connect with creators.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-pink-400 mb-3">Creator Rewards</h3>
              <p className="text-gray-300">
                Our $BLOOM token rewards creators for engagement, allowing them to earn from their 
                activity beyond just NFT sales.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-blue-400 mb-3">Multi-Chain Support</h3>
              <p className="text-gray-300">
                Trade NFTs across multiple blockchains including Solana, Ethereum, and Polygon, 
                all from one unified platform.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Join Us CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="glass-effect rounded-3xl p-8 md:p-12 text-center border-2 border-purple-500/30"
        >
          <h2 className="text-3xl font-bold text-white mb-4">Join the BloomFeed Community</h2>
          <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
            Whether you're a creator looking to showcase your work or a collector searching for extraordinary NFTs, 
            BloomFeed is your home in the Web3 universe.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <button className="px-8 py-4 gradient-primary rounded-xl font-semibold text-lg glow-border hover:opacity-90 transition-opacity">
              Get Started
            </button>
            <button className="px-8 py-4 border-2 border-white/20 rounded-xl font-semibold text-lg text-white hover:bg-white/5 transition-all">
              View Careers
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}