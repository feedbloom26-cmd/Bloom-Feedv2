import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, Loader2, AlertTriangle, CheckCircle } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";

export default function UploadCarModelModal({ open, onClose, onModelUploaded }) {
  const base44 = useBackend();
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [physics, setPhysics] = useState({
    weight: 1200,
    friction: 0.1,
    suspension_stiffness: 50,
    suspension_damping: 30,
    drag_coefficient: 0.3,
    downforce: 0.5,
    center_of_mass_height: 0.5
  });

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    if (!(selectedFile.name.endsWith('.glb') || selectedFile.name.endsWith('.gltf'))) {
      alert('Please select a GLB or GLTF file');
      return;
    }
    
    // File size check (50MB max)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (selectedFile.size > maxSize) {
      alert('File too large! Maximum size is 50MB.');
      return;
    }
    
    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) return;

    try {
      setUploading(true);
      
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      const fileName = file.name.replace(/\.(glb|gltf)$/i, '');
      onModelUploaded(file_url, fileName, physics);
      onClose();
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Failed to upload model: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent 
        className="theme-card max-w-md p-0 gap-0" 
        style={{ 
          position: 'fixed', 
          top: '50%', 
          left: '50%', 
          transform: 'translate(-50%, -50%)',
          transition: 'none'
        }}
        onMouseEnter={(e) => e.currentTarget.style.transform = 'translate(-50%, -50%)'}
      >
        <div className="p-6 pb-0">
          <DialogHeader>
            <DialogTitle className="theme-text">Upload 3D Car Model</DialogTitle>
          </DialogHeader>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-4 max-h-[60vh]">
          {/* Naming Convention Guide */}
          <Alert className="bg-purple-900/20 border-purple-500/30">
            <AlertTriangle className="w-4 h-4 text-purple-400" />
            <AlertDescription className="text-purple-200 text-xs">
              <strong>Naming Convention:</strong> Use format: brs_[type]_[variant].glb<br/>
              Example: brs_car_supercar_neon.glb, brs_track_underground_straight.glb
            </AlertDescription>
          </Alert>

          {/* Performance Guidelines */}
          <Alert className="bg-blue-900/20 border-blue-500/30">
            <CheckCircle className="w-4 h-4 text-blue-400" />
            <AlertDescription className="text-blue-200 text-xs">
              <strong>Performance:</strong> Keep under 5,000 polygons for smooth rendering
            </AlertDescription>
          </Alert>

          <div>
            <Label className="theme-text-secondary">3D Model File (GLB/GLTF)</Label>
            <Input
              type="file"
              accept=".glb,.gltf"
              onChange={handleFileChange}
              className="theme-card mt-2"
            />
            <p className="text-xs theme-text-tertiary mt-1">
              Max 50MB • Low-poly recommended (&lt;5K triangles)
            </p>
          </div>

          {/* Optimization Tips */}
          <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-3 space-y-2">
            <p className="text-xs font-semibold text-purple-300">🚀 Optimization Tips:</p>
            <ul className="text-xs text-gray-300 space-y-1 list-disc list-inside">
              <li>Use Blender's Decimate modifier to reduce poly count</li>
              <li>Compress textures to 512x512 or 1024x1024</li>
              <li>Remove hidden geometry and merge vertices</li>
              <li>Export as GLB (binary) for smaller file size</li>
            </ul>
          </div>

          {file && (
            <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-3 space-y-1">
              <p className="text-sm text-green-400 font-semibold">✓ Ready to upload</p>
              <p className="text-xs text-green-300">{file.name}</p>
              <p className="text-xs text-gray-400">
                Size: {(file.size / 1024 / 1024).toFixed(2)} MB
                {file.size < 5 * 1024 * 1024 && ' • Excellent for performance!'}
              </p>
            </div>
          )}

          {/* Physics Properties */}
          <div className="space-y-3 bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
            <p className="text-sm font-semibold text-purple-300">⚙️ Physics Properties</p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs theme-text-secondary">Weight (kg)</Label>
                <Input
                  type="number"
                  value={physics.weight}
                  onChange={(e) => setPhysics({...physics, weight: parseFloat(e.target.value)})}
                  className="theme-card mt-1"
                />
              </div>
              <div>
                <Label className="text-xs theme-text-secondary">Friction</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={physics.friction}
                  onChange={(e) => setPhysics({...physics, friction: parseFloat(e.target.value)})}
                  className="theme-card mt-1"
                />
              </div>
              <div>
                <Label className="text-xs theme-text-secondary">Suspension</Label>
                <Input
                  type="number"
                  value={physics.suspension_stiffness}
                  onChange={(e) => setPhysics({...physics, suspension_stiffness: parseFloat(e.target.value)})}
                  className="theme-card mt-1"
                />
              </div>
              <div>
                <Label className="text-xs theme-text-secondary">Damping</Label>
                <Input
                  type="number"
                  value={physics.suspension_damping}
                  onChange={(e) => setPhysics({...physics, suspension_damping: parseFloat(e.target.value)})}
                  className="theme-card mt-1"
                />
              </div>
              <div>
                <Label className="text-xs theme-text-secondary">Drag</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={physics.drag_coefficient}
                  onChange={(e) => setPhysics({...physics, drag_coefficient: parseFloat(e.target.value)})}
                  className="theme-card mt-1"
                />
              </div>
              <div>
                <Label className="text-xs theme-text-secondary">Downforce</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={physics.downforce}
                  onChange={(e) => setPhysics({...physics, downforce: parseFloat(e.target.value)})}
                  className="theme-card mt-1"
                />
              </div>
            </div>
          </div>

          </div>
        
        <div className="flex gap-3 p-6 pt-4 border-t border-white/10 bg-black/20">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1"
            disabled={uploading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleUpload}
            className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600"
            disabled={!file || uploading}
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Upload Model
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}