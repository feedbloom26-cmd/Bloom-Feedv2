import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, Loader2, Sparkles, FileText, Hash } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import AIContentAssistant from "../ai/AIContentAssistant";

export default function CreateBlogPostModal({ open, onClose, onSuccess }) {
  const base44 = useBackend();
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Updates");
  const [readTime, setReadTime] = useState("5 min read");
  const [featured, setFeatured] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [aiSection, setAiSection] = useState("title"); // title, excerpt, content

  const categories = ["NFTs", "Web3", "Tutorials", "Updates", "Community"];

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!title || !excerpt || !content) {
      alert("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await base44.auth.me();
      
      let imageUrl = "";
      if (imageFile) {
        const uploadResult = await base44.integrations.Core.UploadFile({ file: imageFile });
        imageUrl = uploadResult.file_url;
      }

      await base44.entities.BlogPost.create({
        title,
        excerpt,
        content,
        category,
        author: user.wallet_address || user.email,
        author_name: user.full_name || "Anonymous",
        read_time: readTime,
        image: imageUrl,
        featured,
        published: true,
        views: 0,
        likes: []
      });

      alert("✅ Blog post published successfully!");
      onSuccess?.();
      handleClose();
    } catch (error) {
      console.error("Error creating blog post:", error);
      alert(`Failed to create blog post: ${error.message}`);
    }
    setIsSubmitting(false);
  };

  const handleClose = () => {
    setTitle("");
    setExcerpt("");
    setContent("");
    setCategory("Updates");
    setReadTime("5 min read");
    setFeatured(false);
    setImageFile(null);
    setImagePreview(null);
    onClose();
  };

  const handleApplyTitle = (generatedContent) => {
    setTitle(generatedContent);
    alert("✨ Title applied! You can edit it before publishing.");
  };

  const handleApplyExcerpt = (generatedContent) => {
    setExcerpt(generatedContent);
    alert("✨ Excerpt applied! You can edit it before publishing.");
  };

  const handleApplyContent = (generatedContent) => {
    setContent(generatedContent);
    alert("✨ Content applied! You can edit it before publishing.");
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <FileText className="w-6 h-6 text-purple-500" />
            Create Blog Post
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="content" className="space-y-4">
          <TabsList className="bg-white/5 border-white/10">
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              AI Writing Assistant
            </TabsTrigger>
          </TabsList>

          <TabsContent value="content" className="space-y-4">
            {/* Featured Image */}
            {!imagePreview ? (
              <div className="border-2 border-dashed border-white/20 rounded-lg p-8 text-center">
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                  id="image-upload"
                  disabled={isSubmitting}
                />
                <label htmlFor="image-upload" className="cursor-pointer">
                  <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-400 mb-2">Click to upload featured image</p>
                  <p className="text-sm text-gray-500">PNG, JPG (recommended: 1200x630px)</p>
                </label>
              </div>
            ) : (
              <div className="relative rounded-lg overflow-hidden">
                <img src={imagePreview} alt="Preview" className="w-full max-h-64 object-cover" />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                  className="absolute top-2 right-2 bg-black/50 hover:bg-black/70"
                >
                  ×
                </Button>
              </div>
            )}

            <div className="grid lg:grid-cols-2 gap-4">
              {/* Left Column */}
              <div className="space-y-4">
                {/* Title */}
                <div>
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter blog post title"
                    className="bg-white/5 border-white/10 text-white"
                    disabled={isSubmitting}
                  />
                </div>

                {/* Excerpt */}
                <div>
                  <Label htmlFor="excerpt">Excerpt *</Label>
                  <Textarea
                    id="excerpt"
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="Short summary (shown in blog list)"
                    className="bg-white/5 border-white/10 text-white min-h-24"
                    disabled={isSubmitting}
                  />
                </div>

                {/* Category & Read Time */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="category">Category *</Label>
                    <Select value={category} onValueChange={setCategory} disabled={isSubmitting}>
                      <SelectTrigger className="bg-white/5 border-white/10 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#15161A] border-white/10">
                        {categories.map((cat) => (
                          <SelectItem key={cat} value={cat} className="text-white">
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="readTime">Read Time</Label>
                    <Input
                      id="readTime"
                      value={readTime}
                      onChange={(e) => setReadTime(e.target.value)}
                      placeholder="e.g. 5 min read"
                      className="bg-white/5 border-white/10 text-white"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                {/* Featured Toggle */}
                <div className="flex items-center gap-2">
                  <Input
                    type="checkbox"
                    id="featured"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4"
                    disabled={isSubmitting}
                  />
                  <Label htmlFor="featured" className="cursor-pointer">
                    Feature this post (show at top of blog page)
                  </Label>
                </div>
              </div>

              {/* Right Column - Content */}
              <div>
                <Label htmlFor="content">Content * (Markdown supported)</Label>
                <Textarea
                  id="content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your blog post content here. You can use Markdown formatting."
                  className="bg-white/5 border-white/10 text-white min-h-96 font-mono text-sm"
                  disabled={isSubmitting}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Supports: **bold**, *italic*, # headings, - lists, [links](url), etc.
                </p>
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end gap-3 pt-4">
              <Button 
                variant="outline" 
                onClick={handleClose} 
                className="border-white/20"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={!title || !excerpt || !content || isSubmitting}
                className="gradient-primary"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Publishing...
                  </>
                ) : (
                  "Publish Post"
                )}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="ai" className="space-y-4">
            {/* AI Section Selector */}
            <div className="flex gap-2 flex-wrap">
              <Button
                size="sm"
                variant={aiSection === "title" ? "default" : "outline"}
                onClick={() => setAiSection("title")}
                className={aiSection === "title" ? "gradient-primary" : "border-white/20"}
              >
                <Hash className="w-4 h-4 mr-2" />
                Generate Title
              </Button>
              <Button
                size="sm"
                variant={aiSection === "excerpt" ? "default" : "outline"}
                onClick={() => setAiSection("excerpt")}
                className={aiSection === "excerpt" ? "gradient-primary" : "border-white/20"}
              >
                <FileText className="w-4 h-4 mr-2" />
                Generate Excerpt
              </Button>
              <Button
                size="sm"
                variant={aiSection === "content" ? "default" : "outline"}
                onClick={() => setAiSection("content")}
                className={aiSection === "content" ? "gradient-primary" : "border-white/20"}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Content
              </Button>
            </div>

            {/* AI Content Generator based on section */}
            {aiSection === "title" && (
              <BlogTitleGenerator
                onApply={handleApplyTitle}
                category={category}
                existingTitle={title}
              />
            )}

            {aiSection === "excerpt" && (
              <BlogExcerptGenerator
                onApply={handleApplyExcerpt}
                title={title}
                existingExcerpt={excerpt}
              />
            )}

            {aiSection === "content" && (
              <BlogContentGenerator
                onApply={handleApplyContent}
                title={title}
                excerpt={excerpt}
                category={category}
                existingContent={content}
              />
            )}

            <div className="flex justify-end mt-4">
              <Button
                variant="outline"
                onClick={() => document.querySelector('[value="content"]').click()}
                className="border-white/20"
              >
                Back to Content
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

// Blog Title Generator Component
function BlogTitleGenerator({ onApply, category, existingTitle }) {
  const [generating, setGenerating] = useState(false);
  const [titles, setTitles] = useState([]);
  const [customPrompt, setCustomPrompt] = useState("");

  const generateTitles = async () => {
    setGenerating(true);
    try {
      const prompt = `Generate 5 engaging blog post titles for the "${category}" category on a Web3/NFT platform called BloomFeed.

${customPrompt ? `Focus: ${customPrompt}` : ""}
${existingTitle ? `Current title: "${existingTitle}"` : ""}

Requirements:
- Catchy and click-worthy
- SEO-friendly
- Web3/NFT/crypto themed
- Clear and informative
- Between 40-60 characters

Return only the 5 titles, numbered 1-5, one per line.`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: false,
      });

      const titlesList = result
        .split('\n')
        .filter(line => line.trim())
        .map(line => line.replace(/^\d+\.?\s*/, '').trim())
        .slice(0, 5);

      setTitles(titlesList);
    } catch (error) {
      console.error('Error generating titles:', error);
      setTitles([
        "The Ultimate Guide to NFT Creation in 2025",
        "5 Web3 Trends Every Creator Should Know",
        "How to Build Your NFT Community from Scratch",
        "Blockchain Basics: A Beginner's Guide",
        "Maximizing Your NFT Earnings: Pro Tips"
      ]);
    }
    setGenerating(false);
  };

  return (
    <div className="space-y-4">
      <div>
        <Label>Custom Instructions (optional)</Label>
        <Textarea
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          placeholder="E.g., 'Focus on beginner-friendly tips' or 'Make it about NFT art'"
          className="bg-white/5 border-white/10 text-white text-sm h-20"
        />
      </div>

      <Button
        onClick={generateTitles}
        disabled={generating}
        className="w-full gradient-primary"
      >
        {generating ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Generating Titles...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 mr-2" />
            Generate 5 Title Ideas
          </>
        )}
      </Button>

      {titles.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-gray-400">Select a title:</p>
          {titles.map((title, index) => (
            <div
              key={index}
              className="bg-white/5 border border-white/10 rounded-lg p-3 hover:bg-white/10 cursor-pointer transition-colors"
              onClick={() => onApply(title)}
            >
              <p className="text-white">{title}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Blog Excerpt Generator Component
function BlogExcerptGenerator({ onApply, title, existingExcerpt }) {
  const [generating, setGenerating] = useState(false);
  const [excerpts, setExcerpts] = useState([]);

  const generateExcerpts = async () => {
    if (!title) {
      alert("Please enter a title first");
      return;
    }

    setGenerating(true);
    try {
      const prompt = `Generate 3 different excerpt options for a blog post titled: "${title}"

${existingExcerpt ? `Current excerpt: "${existingExcerpt}"` : ""}

Requirements:
- 1-2 sentences each
- Compelling and informative
- Make readers want to click
- Web3/NFT focused
- 120-160 characters

Return only the 3 excerpts, numbered 1-3, one per line.`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: false,
      });

      const excerptsList = result
        .split('\n')
        .filter(line => line.trim())
        .map(line => line.replace(/^\d+\.?\s*/, '').trim())
        .slice(0, 3);

      setExcerpts(excerptsList);
    } catch (error) {
      console.error('Error generating excerpts:', error);
      setExcerpts([
        "Discover the essential strategies for succeeding in the Web3 space. Learn from industry experts.",
        "Everything you need to know about NFTs, blockchain, and digital ownership in one comprehensive guide.",
        "Join us as we explore the future of digital art and decentralized communities."
      ]);
    }
    setGenerating(false);
  };

  return (
    <div className="space-y-4">
      <Button
        onClick={generateExcerpts}
        disabled={generating || !title}
        className="w-full gradient-primary"
      >
        {generating ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Generating Excerpts...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 mr-2" />
            Generate 3 Excerpt Options
          </>
        )}
      </Button>

      {!title && (
        <p className="text-sm text-yellow-400">⚠️ Please enter a title first</p>
      )}

      {excerpts.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-gray-400">Select an excerpt:</p>
          {excerpts.map((excerpt, index) => (
            <div
              key={index}
              className="bg-white/5 border border-white/10 rounded-lg p-3 hover:bg-white/10 cursor-pointer transition-colors"
              onClick={() => onApply(excerpt)}
            >
              <p className="text-white text-sm">{excerpt}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Blog Content Generator Component
function BlogContentGenerator({ onApply, title, excerpt, category, existingContent }) {
  const [generating, setGenerating] = useState(false);
  const [length, setLength] = useState("medium");

  const lengths = [
    { value: "short", label: "Short", desc: "~500 words" },
    { value: "medium", label: "Medium", desc: "~1000 words" },
    { value: "long", label: "Long", desc: "~2000 words" },
  ];

  const generateContent = async () => {
    if (!title) {
      alert("Please enter a title first");
      return;
    }

    setGenerating(true);
    try {
      const wordCount = length === "short" ? 500 : length === "medium" ? 1000 : 2000;
      
      const prompt = `Write a complete blog post for BloomFeed (Web3/NFT platform).

Title: "${title}"
${excerpt ? `Excerpt: "${excerpt}"` : ""}
Category: ${category}
Target Length: ${wordCount} words

Requirements:
- Use Markdown formatting (headings, lists, bold, etc.)
- Include multiple sections with ## headings
- Add actionable insights and tips
- Use engaging storytelling
- Include examples and use cases
- End with a strong conclusion
- Web3/NFT/crypto focused
- Professional yet approachable tone

Write the full blog post content in Markdown format:`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: false,
      });

      onApply(result.trim());
      alert("✨ Content generated! Review and edit as needed.");
    } catch (error) {
      console.error('Error generating content:', error);
      alert("Failed to generate content. Please try again.");
    }
    setGenerating(false);
  };

  return (
    <div className="space-y-4">
      <div>
        <Label className="mb-2 block">Content Length</Label>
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

      <Button
        onClick={generateContent}
        disabled={generating || !title}
        className="w-full gradient-primary"
      >
        {generating ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Generating Content... (may take 30-60 seconds)
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 mr-2" />
            Generate Full Blog Post
          </>
        )}
      </Button>

      {!title && (
        <p className="text-sm text-yellow-400">⚠️ Please enter a title first</p>
      )}

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
        <p className="text-sm text-blue-300">
          💡 <strong>Tip:</strong> AI will generate a complete blog post with proper structure, headings, and formatting. You can always edit the result!
        </p>
      </div>
    </div>
  );
}