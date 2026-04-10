import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, 
  Loader2, 
  Copy, 
  RefreshCw, 
  Hash,
  Type,
  Wand2,
  MessageSquare,
  TrendingUp,
  Target,
} from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { motion, AnimatePresence } from "framer-motion";

export default function AIContentAssistant({ 
  onApplyCaption, 
  onApplyHashtags,
  contentType = "post", // "post", "reel", "nft"
  existingCaption = "",
  imageUrl = null,
}) {
  const base44 = useBackend();
  const [generating, setGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState("caption");
  const [generatedCaption, setGeneratedCaption] = useState("");
  const [generatedHashtags, setGeneratedHashtags] = useState([]);
  const [customPrompt, setCustomPrompt] = useState("");
  const [tone, setTone] = useState("casual");
  const [length, setLength] = useState("medium");

  const tones = [
    { value: "casual", label: "Casual 😊", emoji: "😊" },
    { value: "professional", label: "Professional 💼", emoji: "💼" },
    { value: "funny", label: "Funny 😂", emoji: "😂" },
    { value: "inspirational", label: "Inspirational ✨", emoji: "✨" },
    { value: "mysterious", label: "Mysterious 🔮", emoji: "🔮" },
    { value: "hype", label: "Hype 🔥", emoji: "🔥" },
  ];

  const lengths = [
    { value: "short", label: "Short", desc: "1-2 lines" },
    { value: "medium", label: "Medium", desc: "3-4 lines" },
    { value: "long", label: "Long", desc: "5+ lines" },
  ];

  const generateCaption = async () => {
    setGenerating(true);
    try {
      const contextInfo = existingCaption ? `\nCurrent caption: "${existingCaption}"` : "";
      const imageContext = imageUrl ? `\nImage URL provided: ${imageUrl}` : "";
      const customContext = customPrompt ? `\nSpecial instructions: ${customPrompt}` : "";

      let prompt = `Generate a ${tone} ${length}-length caption for a ${contentType} on a Web3/NFT social media platform called BloomFeed.`;
      
      if (contentType === "post") {
        prompt += `\n\nThis is a social media post featuring visual content (image or video).`;
      } else if (contentType === "reel") {
        prompt += `\n\nThis is a short-form video reel (like TikTok/Instagram Reels).`;
      } else if (contentType === "nft") {
        prompt += `\n\nThis is an NFT artwork description.`;
      }

      prompt += contextInfo + imageContext + customContext;
      prompt += `\n\nRequirements:
- Tone: ${tone}
- Length: ${length === "short" ? "1-2 lines" : length === "medium" ? "3-4 lines" : "5+ lines"}
- Include relevant emojis
- Make it engaging and authentic
- Focus on Web3, NFT, and crypto culture
- Don't use hashtags (they'll be generated separately)
- Be creative and unique

Generate only the caption text, nothing else.`;

      console.log('Generating caption with AI...');
      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: false,
      });

      const caption = result?.trim() || "Check out this amazing content! 🚀";
      setGeneratedCaption(caption);
      console.log('Caption generated:', caption);

    } catch (error) {
      console.error('Error generating caption:', error);
      setGeneratedCaption("✨ Check out this amazing content! Perfect for the Web3 community. 🚀");
    }
    setGenerating(false);
  };

  const generateHashtags = async () => {
    setGenerating(true);
    try {
      const contextInfo = existingCaption ? `\nCaption: "${existingCaption}"` : "";
      const generatedContext = generatedCaption ? `\nGenerated caption: "${generatedCaption}"` : "";
      const customContext = customPrompt ? `\nContent about: ${customPrompt}` : "";

      const prompt = `Generate 8-12 relevant hashtags for a ${contentType} on BloomFeed (Web3/NFT platform).
      
${contextInfo}${generatedContext}${customContext}

Requirements:
- Mix of popular and niche hashtags
- Include Web3/NFT/crypto related tags
- Include content-specific tags
- Make them discoverable
- No spaces, use camelCase for multi-word tags
- Return as a comma-separated list

Examples: NFT, Web3, CryptoArt, DigitalArt, Blockchain, Solana, BloomFeed

Generate only the hashtags separated by commas, no explanations.`;

      console.log('Generating hashtags with AI...');
      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: false,
      });

      const hashtags = result
        ?.split(',')
        .map(tag => tag.trim().replace(/^#/, ''))
        .filter(tag => tag.length > 0)
        .slice(0, 12) || [];

      setGeneratedHashtags(hashtags);
      console.log('Hashtags generated:', hashtags);

    } catch (error) {
      console.error('Error generating hashtags:', error);
      setGeneratedHashtags(['NFT', 'Web3', 'CryptoArt', 'DigitalArt', 'Blockchain', 'Solana', 'BloomFeed']);
    }
    setGenerating(false);
  };

  const generateBoth = async () => {
    setGenerating(true);
    await generateCaption();
    await generateHashtags();
    setGenerating(false);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-500" />
          <h3 className="font-bold theme-text">AI Content Assistant</h3>
        </div>
        <Badge className="bg-purple-500/20 text-purple-300">Powered by AI</Badge>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        <Button
          size="sm"
          variant={activeTab === "caption" ? "default" : "outline"}
          onClick={() => setActiveTab("caption")}
          className={activeTab === "caption" ? "gradient-primary" : "border-white/20"}
        >
          <Type className="w-4 h-4 mr-2" />
          Caption
        </Button>
        <Button
          size="sm"
          variant={activeTab === "hashtags" ? "default" : "outline"}
          onClick={() => setActiveTab("hashtags")}
          className={activeTab === "hashtags" ? "gradient-primary" : "border-white/20"}
        >
          <Hash className="w-4 h-4 mr-2" />
          Hashtags
        </Button>
        <Button
          size="sm"
          variant={activeTab === "both" ? "default" : "outline"}
          onClick={() => setActiveTab("both")}
          className={activeTab === "both" ? "gradient-primary" : "border-white/20"}
        >
          <Wand2 className="w-4 h-4 mr-2" />
          Generate All
        </Button>
      </div>

      {/* Settings */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4 space-y-4">
          {/* Tone Selection */}
          <div>
            <label className="text-sm theme-text-tertiary mb-2 block">Tone</label>
            <div className="grid grid-cols-3 gap-2">
              {tones.map((t) => (
                <Button
                  key={t.value}
                  size="sm"
                  variant={tone === t.value ? "default" : "outline"}
                  onClick={() => setTone(t.value)}
                  className={tone === t.value ? "gradient-secondary" : "border-white/20"}
                >
                  <span className="mr-1">{t.emoji}</span>
                  {t.value}
                </Button>
              ))}
            </div>
          </div>

          {/* Length Selection */}
          <div>
            <label className="text-sm theme-text-tertiary mb-2 block">Length</label>
            <div className="grid grid-cols-3 gap-2">
              {lengths.map((l) => (
                <Button
                  key={l.value}
                  size="sm"
                  variant={length === l.value ? "default" : "outline"}
                  onClick={() => setLength(l.value)}
                  className={length === l.value ? "gradient-secondary" : "border-white/20"}
                >
                  <div className="text-center">
                    <div className="font-semibold">{l.label}</div>
                    <div className="text-xs opacity-70">{l.desc}</div>
                  </div>
                </Button>
              ))}
            </div>
          </div>

          {/* Custom Prompt */}
          <div>
            <label className="text-sm theme-text-tertiary mb-2 block flex items-center gap-2">
              <Target className="w-4 h-4" />
              Custom Instructions (optional)
            </label>
            <Textarea
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="E.g., 'Focus on the futuristic theme' or 'Mention the limited edition'"
              className="bg-white/5 border-white/10 theme-text text-sm h-20"
            />
          </div>

          {/* Generate Button */}
          <Button
            onClick={activeTab === "caption" ? generateCaption : activeTab === "hashtags" ? generateHashtags : generateBoth}
            disabled={generating}
            className="w-full gradient-primary"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating with AI...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate {activeTab === "both" ? "Caption & Hashtags" : activeTab === "caption" ? "Caption" : "Hashtags"}
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      <AnimatePresence>
        {/* Caption Result */}
        {generatedCaption && (activeTab === "caption" || activeTab === "both") && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/30">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-purple-400" />
                    <span className="font-semibold text-purple-300">Generated Caption</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={generateCaption}
                    className="text-purple-300 hover:text-purple-200"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>

                <p className="theme-text text-sm leading-relaxed">{generatedCaption}</p>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => onApplyCaption?.(generatedCaption)}
                    className="flex-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300"
                  >
                    <Wand2 className="w-4 h-4 mr-2" />
                    Apply Caption
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(generatedCaption)}
                    className="border-purple-500/30"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Hashtags Result */}
        {generatedHashtags.length > 0 && (activeTab === "hashtags" || activeTab === "both") && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/30">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-blue-400" />
                    <span className="font-semibold text-blue-300">Generated Hashtags</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={generateHashtags}
                    className="text-blue-300 hover:text-blue-200"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {generatedHashtags.map((tag, index) => (
                    <Badge
                      key={index}
                      className="bg-blue-500/20 text-blue-300 cursor-pointer hover:bg-blue-500/30 transition-colors"
                      onClick={() => copyToClipboard(`#${tag}`)}
                    >
                      #{tag}
                    </Badge>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => onApplyHashtags?.(generatedHashtags.map(t => `#${t}`).join(' '))}
                    className="flex-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300"
                  >
                    <Wand2 className="w-4 h-4 mr-2" />
                    Apply Hashtags
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(generatedHashtags.map(t => `#${t}`).join(' '))}
                    className="border-blue-500/30"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tips */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-3">
          <p className="text-xs theme-text-tertiary">
            💡 <strong>Pro Tip:</strong> Try different tones and lengths to find what resonates best with your audience. You can regenerate as many times as you want!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}