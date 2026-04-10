import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Radio, Upload, X, Loader2, Copy, Check, ExternalLink, Video, Smartphone, Sparkles, Wand2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Badge } from "@/components/ui/badge";
import BrowserStreaming from "./BrowserStreaming";

export default function GoLiveModal({ open, onClose }) {
  const base44 = useBackend();
  const [step, setStep] = useState(1); // 1: Setup, 2: Choose Method, 3: Streaming
  const [streamingMethod, setStreamingMethod] = useState(null); // 'browser' or 'obs'
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Art");
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [isStarting, setIsStarting] = useState(false);
  const [user, setUser] = useState(null);
  const [streamData, setStreamData] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const [generatingAI, setGeneratingAI] = useState(false);

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) {
      loadUser();
      setStep(1);
      setStreamData(null);
      setStreamingMethod(null);
    }
  }, [open]);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
      alert("Please log in to go live");
    }
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setThumbnailFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setThumbnailPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const copyToClipboard = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  // AI-powered title generation
  const generateAITitle = async () => {
    setGeneratingAI(true);
    try {
      const { data: aiResponse } = await base44.functions.invoke('invokeAI', {
        prompt: `Generate 5 catchy, engaging live stream titles for a ${category} stream. 
        
        Requirements:
        - Each title should be unique and attention-grabbing
        - Include relevant emojis
        - Keep titles between 30-60 characters
        - Make them exciting and clickable
        
        Return only the titles as a JSON array.`,
        response_json_schema: {
          type: "object",
          properties: {
            titles: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      });

      if (aiResponse?.titles && aiResponse.titles.length > 0) {
        // Show selection dialog
        const selectedTitle = await new Promise((resolve) => {
          const titles = aiResponse.titles;
          const titleList = titles.map((t, i) => `${i + 1}. ${t}`).join('\n');
          const choice = prompt(
            `🤖 AI Generated Titles:\n\n${titleList}\n\nEnter number (1-5) to use, or Cancel:`
          );
          if (choice && parseInt(choice) >= 1 && parseInt(choice) <= 5) {
            resolve(titles[parseInt(choice) - 1]);
          } else {
            resolve(null);
          }
        });

        if (selectedTitle) {
          setTitle(selectedTitle);
        }
      }
    } catch (error) {
      console.error("Error generating title:", error);
      alert("Failed to generate titles. Please try again.");
    }
    setGeneratingAI(false);
  };

  // AI-powered description generation
  const generateAIDescription = async () => {
    if (!title) {
      alert("Please enter a stream title first!");
      return;
    }

    setGeneratingAI(true);
    try {
      const { data: aiResponse } = await base44.functions.invoke('invokeAI', {
        prompt: `Generate an engaging, professional stream description for this live stream:

Title: "${title}"
Category: ${category}

Requirements:
- Write 2-3 sentences
- Make it exciting and informative
- Include what viewers will see/learn
- Add relevant hashtags at the end
- Professional but friendly tone

Return just the description text.`,
        response_json_schema: {
          type: "object",
          properties: {
            description: { type: "string" }
          }
        }
      });

      if (aiResponse?.description) {
        setDescription(aiResponse.description);
      }
    } catch (error) {
      console.error("Error generating description:", error);
      alert("Failed to generate description. Please try again.");
    }
    setGeneratingAI(false);
  };

  const handleStartStream = async () => {
    if (!title.trim()) {
      alert("Please enter a stream title");
      return;
    }

    if (!user) {
      alert("Please log in to go live");
      return;
    }

    setIsStarting(true);
    try {
      // Upload thumbnail
      let thumbnailUrl = "https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?w=800";
      if (thumbnailFile) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file: thumbnailFile });
        thumbnailUrl = file_url;
      }

      // Create Livepeer stream
      console.log("Creating Livepeer stream...");
      const { data: livepeerData } = await base44.functions.invoke('createLivepeerStream', {
        stream_title: title
      });

      if (!livepeerData.success) {
        throw new Error(livepeerData.error || "Failed to create stream");
      }

      console.log("Livepeer stream created:", livepeerData.stream);

      // Create live stream in database
      const stream = await base44.entities.LiveStream.create({
        title,
        description,
        streamer: user.wallet_address || user.email,
        streamer_name: user.full_name || "Anonymous",
        streamer_avatar: user.avatar_url || "",
        thumbnail_url: thumbnailUrl,
        stream_url: livepeerData.stream.playbackUrl,
        livepeer_stream_id: livepeerData.stream.id,
        livepeer_playback_id: livepeerData.stream.playbackId,
        stream_key: livepeerData.stream.streamKey,
        rtmp_url: livepeerData.stream.rtmpIngestUrl,
        category,
        viewers: 0,
        total_views: 0,
        is_live: true,
        started_at: new Date().toISOString(),
        tips_received: 0,
        tags: [],
      });

      // Award $BLOOM tokens (pending, not direct balance)
      await base44.auth.updateMe({
        pending_bloom: (user.pending_bloom || 0) + 10,
        total_earned: (user.total_earned || 0) + 10,
      });

      // Refresh queries
      await queryClient.invalidateQueries({ queryKey: ['live-streams'] });

      setStreamData({
        ...livepeerData.stream,
        streamId: stream.id
      });
      setStep(2); // Go to method selection

      console.log("Stream setup complete!");

    } catch (error) {
      console.error("Error starting stream:", error);
      alert(`Failed to start stream: ${error.message}\n\nPlease try again.`);
    }
    setIsStarting(false);
  };

  const handleMethodSelect = (method) => {
    setStreamingMethod(method);
    setStep(3);
  };

  const handleClose = () => {
    setTitle("");
    setDescription("");
    setCategory("Art");
    setThumbnailFile(null);
    setThumbnailPreview(null);
    setStep(1);
    setStreamData(null);
    setStreamingMethod(null);
    onClose();
  };

  const handleGoToLive = () => {
    handleClose();
    navigate(createPageUrl("Live"));
    window.location.reload();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Radio className="w-6 h-6 text-red-500" />
            {step === 1 ? "Go Live" : step === 2 ? "Choose Streaming Method" : "You're Live!"}
          </DialogTitle>
        </DialogHeader>

        {step === 1 ? (
          <div className="space-y-4">
            {/* AI Assistant Badge */}
            <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-3 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <p className="text-sm text-purple-300">
                <strong>AI Assistant</strong> - Let AI help you create engaging stream titles and descriptions!
              </p>
            </div>

            {/* Thumbnail Upload */}
            {!thumbnailPreview ? (
              <div className="border-2 border-dashed border-purple-500/30 rounded-lg p-8 text-center bg-purple-500/5">
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailChange}
                  className="hidden"
                  id="thumbnail-upload"
                />
                <label htmlFor="thumbnail-upload" className="cursor-pointer">
                  <Upload className="w-12 h-12 mx-auto mb-4 text-purple-400" />
                  <p className="text-white mb-2 font-semibold">Upload Stream Thumbnail</p>
                  <p className="text-sm text-gray-400">PNG, JPG up to 10MB</p>
                </label>
              </div>
            ) : (
              <div className="relative rounded-lg overflow-hidden">
                <img src={thumbnailPreview} alt="Thumbnail" className="w-full h-48 object-cover" />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setThumbnailFile(null);
                    setThumbnailPreview(null);
                  }}
                  className="absolute top-2 right-2 bg-black/50 hover:bg-black/70"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}

            {/* Stream Title with AI */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="title">Stream Title *</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={generateAITitle}
                  disabled={generatingAI}
                  className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10"
                >
                  {generatingAI ? (
                    <>
                      <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-3 h-3 mr-1" />
                      AI Suggest
                    </>
                  )}
                </Button>
              </div>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Creating Digital Art Live 🎨"
                className="bg-white/5 border-white/10 text-white"
              />
            </div>

            {/* Description with AI */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="description">Description</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={generateAIDescription}
                  disabled={generatingAI || !title}
                  className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10"
                >
                  {generatingAI ? (
                    <>
                      <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-3 h-3 mr-1" />
                      AI Generate
                    </>
                  )}
                </Button>
              </div>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell viewers what your stream is about..."
                className="bg-white/5 border-white/10 text-white min-h-24"
              />
            </div>

            {/* Category */}
            <div>
              <Label htmlFor="category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#15161A] border-white/10">
                  <SelectItem value="Art">Art</SelectItem>
                  <SelectItem value="NFTs">NFTs</SelectItem>
                  <SelectItem value="Gaming">Gaming</SelectItem>
                  <SelectItem value="Music">Music</SelectItem>
                  <SelectItem value="Photography">Photography</SelectItem>
                  <SelectItem value="Talk Show">Talk Show</SelectItem>
                  <SelectItem value="Tutorial">Tutorial</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Info Box */}
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Radio className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="text-white font-semibold mb-1">Going Live Rewards</p>
                  <p className="text-gray-300">
                    • Earn <span className="text-purple-400 font-semibold">10 $BLOOM</span> tokens instantly<br />
                    • Real live streaming via Livepeer (Web3)<br />
                    • Stream from OBS, Streamlabs, or browser<br />
                    • Receive tips from viewers
                  </p>
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end gap-3 pt-4">
              <Button 
                variant="outline" 
                onClick={handleClose}
                disabled={isStarting}
                className="border-white/20"
              >
                Cancel
              </Button>
              <Button
                onClick={handleStartStream}
                disabled={!title.trim() || isStarting || !user}
                className="gradient-primary"
              >
                {isStarting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating Stream...
                  </>
                ) : (
                  <>
                    <Radio className="w-4 h-4 mr-2" />
                    Setup Stream (+10 $BLOOM)
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : step === 2 ? (
          <div className="space-y-6">
            {/* Success Message */}
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="text-white font-semibold mb-1">✅ Stream Created Successfully!</p>
                  <p className="text-gray-300">
                    You earned 10 $BLOOM tokens! Now choose how you want to stream:
                  </p>
                </div>
              </div>
            </div>

            {/* Streaming Method Selection */}
            <div className="grid md:grid-cols-2 gap-4">
              {/* Browser Streaming */}
              <Button variant="ghost"
                onClick={() => handleMethodSelect('browser')}
                className="bg-white/5 border-2 border-white/10 hover:border-purple-500/50 rounded-xl p-6 text-left transition-all hover:bg-white/10"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                    <Video className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">Browser Camera</h3>
                    <p className="text-gray-400 text-sm">Quick & Easy</p>
                  </div>
                </div>
                
                <ul className="text-sm text-gray-300 space-y-2">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-400" />
                    No software needed
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-400" />
                    Stream from webcam instantly
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-400" />
                    Perfect for quick streams
                  </li>
                </ul>

                <Badge className="bg-purple-500/20 text-purple-400 mt-4">
                  Recommended for Beginners
                </Badge>
              </Button>

              {/* OBS Streaming */}
              <Button variant="ghost"
                onClick={() => handleMethodSelect('obs')}
                className="bg-white/5 border-2 border-white/10 hover:border-blue-500/50 rounded-xl p-6 text-left transition-all hover:bg-white/10"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                    <Smartphone className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">OBS / Streamlabs</h3>
                    <p className="text-gray-400 text-sm">Professional Quality</p>
                  </div>
                </div>
                
                <ul className="text-sm text-gray-300 space-y-2">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-400" />
                    Professional streaming
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-400" />
                    Multiple scenes & overlays
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-400" />
                    Better video quality
                  </li>
                </ul>

                <Badge className="bg-blue-500/20 text-blue-400 mt-4">
                  Best for Creators
                </Badge>
              </Button>
            </div>

            {/* Back Button */}
            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={handleClose}
                className="border-white/20"
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : streamingMethod === 'browser' ? (
          <div className="space-y-6">
            <BrowserStreaming 
              streamData={streamData}
              onStreamStart={() => {
                console.log("Browser stream started");
              }}
              onStreamEnd={handleGoToLive}
            />

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setStep(2)}
                className="border-white/20"
              >
                Back
              </Button>
              <Button
                onClick={handleGoToLive}
                className="gradient-primary"
              >
                <Radio className="w-4 h-4 mr-2" />
                View Live Page
              </Button>
            </div>
          </div>
        ) : ( // streamingMethod === 'obs' (or default if step is 3 and method not set)
          <div className="space-y-6">
            {/* Desktop Streaming (OBS) */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <Video className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Desktop Streaming</h3>
                  <p className="text-gray-400 text-sm">OBS Studio / Streamlabs</p>
                </div>
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label className="text-xs text-gray-400">Server URL</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="flex-1 bg-black/30 text-green-400 text-xs p-2 rounded">
                      {streamData?.rtmpIngestUrl?.split('/')[0] + '//' + streamData?.rtmpIngestUrl?.split('/')[2] + '/live'}
                    </code>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => copyToClipboard(
                        streamData?.rtmpIngestUrl?.split('/').slice(0, -1).join('/'),
                        'server'
                      )}
                    >
                      {copiedField === 'server' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                <div>
                  <Label className="text-xs text-gray-400">Stream Key</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="flex-1 bg-black/30 text-green-400 text-xs p-2 rounded truncate">
                      {streamData?.streamKey}
                    </code>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => copyToClipboard(streamData?.streamKey, 'key')}
                    >
                      {copiedField === 'key' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-white/20"
                  onClick={() => window.open('https://obsproject.com/', '_blank')}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Download OBS Studio
                </Button>
              </div>
            </div>

            {/* Mobile Streaming */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <Smartphone className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Mobile Streaming</h3>
                  <p className="text-gray-400 text-sm">Streamlabs Mobile App</p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-sm text-gray-300">
                  Stream directly from your phone using Streamlabs mobile app.
                </p>

                <div>
                  <Label className="text-xs text-gray-400">Copy Stream Settings</Label>
                  <Badge className="bg-green-500/20 text-green-400 mt-2 w-full justify-center py-2">
                    Use same Server URL + Stream Key
                  </Badge>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-white/20"
                  onClick={() => window.open('https://streamlabs.com/mobile-app', '_blank')}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Get Streamlabs Mobile
                </Button>
              </div>
            </div>

            {/* Quick Setup Guide */}
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-3">📖 Quick Setup Guide:</h4>
              <ol className="text-sm text-gray-300 space-y-2 list-decimal list-inside">
                <li>Copy the Server URL and Stream Key above</li>
                <li>Open OBS Studio or Streamlabs</li>
                <li>Go to Settings → Stream</li>
                <li>Select "Custom" as service</li>
                <li>Paste Server URL and Stream Key</li>
                <li>Click "Start Streaming"</li>
                <li>Your stream will appear live on BloomFeed!</li>
              </ol>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setStep(2)}
                className="border-white/20"
              >
                Back
              </Button>
              <Button
                onClick={handleGoToLive}
                className="gradient-primary"
              >
                <Radio className="w-4 h-4 mr-2" />
                View Your Stream
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}