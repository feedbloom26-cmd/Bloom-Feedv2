import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Settings, 
  Image, 
  Type, 
  Upload, 
  CheckCircle2,
  ArrowRight 
} from "lucide-react";

export default function SetupGuide() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0A0B0D] p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">
            🎨 Platform Branding Setup
          </h1>
          <p className="text-gray-400 text-lg">
            Customize your platform's logo and name in 3 easy steps
          </p>
        </div>

        {/* Step 1 */}
        <Card className="bg-[#15161A] border-white/10 mb-6">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 gradient-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">1</span>
              </div>
              <CardTitle className="text-white">Navigate to Settings</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-gray-400">
              Click on the <Badge className="bg-purple-500">Settings</Badge> menu item in the navigation bar (top of the page)
            </p>
            <Button 
              onClick={() => navigate(createPageUrl("AdminSettings"))}
              className="gradient-primary w-full sm:w-auto"
            >
              <Settings className="w-4 h-4 mr-2" />
              Go to Settings
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>

        {/* Step 2 */}
        <Card className="bg-[#15161A] border-white/10 mb-6">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 gradient-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">2</span>
              </div>
              <CardTitle className="text-white">Customize Logo Letter & Name</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="glass-effect p-4 rounded-lg space-y-3">
              <div className="flex items-start gap-3">
                <Type className="w-5 h-5 text-purple-400 mt-1" />
                <div>
                  <p className="text-white font-semibold mb-1">Logo Letter/Icon</p>
                  <p className="text-gray-400 text-sm">
                    Enter 1-2 characters (e.g., "B", "BF", or emoji like "🔥", "🌸")
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <Type className="w-5 h-5 text-purple-400 mt-1" />
                <div>
                  <p className="text-white font-semibold mb-1">Platform Name</p>
                  <p className="text-gray-400 text-sm">
                    Change "BloomFeed" to your custom platform name
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
              <div className="flex items-center gap-2 text-green-400 mb-2">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-semibold">Click "Save Branding Changes"</span>
              </div>
              <p className="text-gray-400 text-sm">
                After saving, refresh your page to see the changes in the navigation bar
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Step 3 */}
        <Card className="bg-[#15161A] border-white/10">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 gradient-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">3</span>
              </div>
              <CardTitle className="text-white">Upload Custom Logo (Optional)</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-gray-400">
              Want to use your own logo image instead of a letter? Upload a PNG or JPG file!
            </p>
            
            <div className="glass-effect p-4 rounded-lg space-y-3">
              <div className="flex items-start gap-3">
                <Image className="w-5 h-5 text-purple-400 mt-1" />
                <div>
                  <p className="text-white font-semibold mb-1">Recommended specs:</p>
                  <ul className="text-gray-400 text-sm space-y-1">
                    <li>• Square format (1:1 ratio)</li>
                    <li>• Transparent background (PNG)</li>
                    <li>• Minimum 200x200px</li>
                    <li>• Maximum 5MB file size</li>
                  </ul>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <Upload className="w-5 h-5 text-purple-400 mt-1" />
                <div>
                  <p className="text-white font-semibold mb-1">How to upload:</p>
                  <p className="text-gray-400 text-sm">
                    Scroll down to "Custom Logo Image" section → Click upload → Select your logo → Save Logo
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <p className="text-blue-400 text-sm">
                💡 <strong>Tip:</strong> If you upload a custom logo image, it will replace the letter icon completely
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Quick Action */}
        <div className="mt-8 text-center">
          <Button 
            onClick={() => navigate(createPageUrl("AdminSettings"))}
            size="lg"
            className="gradient-primary glow-border"
          >
            <Settings className="w-5 h-5 mr-2" />
            Start Customizing Now
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}