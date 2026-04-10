import React, { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy, Check, Code, ExternalLink, Zap, ArrowLeft } from "lucide-react";
import { createPageUrl } from "@/utils";
import { Link } from "react-router-dom";

export default function IntegrationGuide() {
  const [copied, setCopied] = useState(false);
  const [embedType, setEmbedType] = useState("full");

  const baseUrl = window.location.origin;

  const embedCodes = {
    full: `<!-- Bloom Rush Syndicate - Full Game -->
<iframe 
  src="${baseUrl}/racing" 
  width="100%" 
  height="800" 
  frameborder="0"
  allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
  allowfullscreen
  style="border-radius: 16px; box-shadow: 0 10px 40px rgba(168, 85, 247, 0.3);"
></iframe>`,

    button: `<!-- Bloom Rush Syndicate - Play Button -->
<a 
  href="${baseUrl}/racing" 
  target="_blank"
  style="
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 16px 32px;
    background: linear-gradient(135deg, #A855F7 0%, #EC4899 100%);
    color: white;
    font-weight: bold;
    text-decoration: none;
    border-radius: 12px;
    box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
    transition: transform 0.2s;
  "
  onmouseover="this.style.transform='translateY(-2px)'"
  onmouseout="this.style.transform='translateY(0)'"
>
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d="M5 3l14 9-14 9V3z"/>
  </svg>
  Play Bloom Rush Syndicate - Earn $BLOOM
</a>`,

    widget: `<!-- Bloom Rush Syndicate - Compact Widget -->
<div style="
  max-width: 400px;
  background: linear-gradient(135deg, #1a1a2e 0%, #0f0f1a 100%);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  border: 2px solid rgba(168, 85, 247, 0.3);
">
  <h3 style="color: white; margin: 0 0 12px 0; font-size: 24px;">
    🏎️ Bloom Rush Syndicate
  </h3>
  <p style="color: #aaa; margin: 0 0 16px 0; font-size: 14px;">
    P2E racing game on Solana. Race, earn $BLOOM, mint NFT cars!
  </p>
  <a 
    href="${baseUrl}/racing" 
    target="_blank"
    style="
      display: block;
      text-align: center;
      padding: 12px;
      background: linear-gradient(135deg, #A855F7 0%, #EC4899 100%);
      color: white;
      font-weight: bold;
      text-decoration: none;
      border-radius: 8px;
    "
  >
    Play Now
  </a>
</div>`,
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-purple-900/20 to-black p-8">
      <div className="max-w-6xl mx-auto">
        <Link to={createPageUrl("Racing")}>
          <Button variant="ghost" className="mb-6 text-white hover:text-purple-400">
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Game
          </Button>
        </Link>

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white mb-4">
            <Code className="w-4 h-4 mr-2" />
            Integration Guide
          </Badge>
          <h1 className="text-5xl font-black text-white mb-4">
            Embed Bloom Rush on Your Site
          </h1>
          <p className="text-xl text-gray-300">
            Add play-to-earn racing to your platform with one line of code
          </p>
        </motion.div>

        <Card className="glass-effect border-purple-500/30 mb-8">
          <CardHeader>
            <CardTitle className="text-2xl text-white flex items-center gap-2">
              <Zap className="w-6 h-6 text-yellow-400" />
              Embed Options
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={embedType} onValueChange={setEmbedType}>
              <TabsList className="grid w-full grid-cols-3 bg-white/5">
                <TabsTrigger value="full">Full Game</TabsTrigger>
                <TabsTrigger value="button">Play Button</TabsTrigger>
                <TabsTrigger value="widget">Widget</TabsTrigger>
              </TabsList>

              <TabsContent value={embedType} className="mt-6 space-y-4">
                <div className="bg-black/40 rounded-xl p-6 border border-white/10">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-white font-semibold">Embed Code</h3>
                    <Button
                      onClick={() => copyToClipboard(embedCodes[embedType])}
                      size="sm"
                      variant="outline"
                      className="border-purple-500/30"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 mr-2 text-green-400" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-2" />
                          Copy Code
                        </>
                      )}
                    </Button>
                  </div>
                  <pre className="bg-black/60 rounded-lg p-4 overflow-x-auto">
                    <code className="text-sm text-cyan-400 whitespace-pre">
                      {embedCodes[embedType]}
                    </code>
                  </pre>
                </div>

                <div className="bg-gradient-to-r from-purple-900/20 to-pink-900/20 rounded-xl p-6 border border-purple-500/30">
                  <h3 className="text-white font-semibold mb-4">Preview</h3>
                  <div 
                    className="bg-black/40 rounded-lg p-8 flex items-center justify-center min-h-[200px]"
                    dangerouslySetInnerHTML={{ __html: embedCodes[embedType] }}
                  />
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="glass-effect border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Features Included</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full mt-2" />
                <div>
                  <p className="text-white font-semibold">Solana P2E Integration</p>
                  <p className="text-sm text-gray-400">Phantom wallet auto-connect, $BLOOM rewards</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full mt-2" />
                <div>
                  <p className="text-white font-semibold">NFT Car System</p>
                  <p className="text-sm text-gray-400">Mint & trade cars as NFTs on bloom-feed.com</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full mt-2" />
                <div>
                  <p className="text-white font-semibold">Multiplayer 1v1</p>
                  <p className="text-sm text-gray-400">Real-time PvP races with WebSocket</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full mt-2" />
                <div>
                  <p className="text-white font-semibold">Mobile Optimized</p>
                  <p className="text-sm text-gray-400">Touch controls & responsive design</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Integration Benefits</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2" />
                <div>
                  <p className="text-white font-semibold">Increase User Engagement</p>
                  <p className="text-sm text-gray-400">Keep users on your site longer with P2E gaming</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2" />
                <div>
                  <p className="text-white font-semibold">Drive Token Adoption</p>
                  <p className="text-sm text-gray-400">Players earn & spend $BLOOM in your ecosystem</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2" />
                <div>
                  <p className="text-white font-semibold">Zero Setup Required</p>
                  <p className="text-sm text-gray-400">Just paste the code, no API keys needed</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2" />
                <div>
                  <p className="text-white font-semibold">Fast Load Times</p>
                  <p className="text-sm text-gray-400">Progressive asset loading, optimized WebGL</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="glass-effect border-yellow-500/30 mt-8">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <ExternalLink className="w-8 h-8 text-yellow-400" />
              <div className="flex-1">
                <h3 className="text-white font-bold text-lg mb-1">Need Customization?</h3>
                <p className="text-gray-400">Contact us for white-label solutions and custom game modes</p>
              </div>
              <Button className="bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold">
                Contact Us
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}