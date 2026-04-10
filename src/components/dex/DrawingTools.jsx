import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  Minus,
  Type,
  Trash2,
  Move,
  Save,
  FolderOpen,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useBackend } from "@/hooks/useBackend";

export default function DrawingTools({
  drawingMode,
  setDrawingMode,
  drawings,
  onClearDrawings,
  onSaveTemplate,
  onLoadTemplate,
  indicators,
}) {
  const base44 = useBackend();
  const [templateName, setTemplateName] = useState("");
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [savedTemplates, setSavedTemplates] = useState([]);

  const drawingTools = [
    { id: "none", icon: Move, label: "Pan", color: "bg-gray-500" },
    { id: "trendline", icon: TrendingUp, label: "Trend Line", color: "bg-blue-500" },
    { id: "horizontal", icon: Minus, label: "Horizontal", color: "bg-purple-500" },
    { id: "annotation", icon: Type, label: "Text", color: "bg-green-500" },
  ];

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      alert("Please enter a template name");
      return;
    }

    try {
      const template = {
        name: templateName,
        indicators,
        drawings,
        created_at: new Date().toISOString(),
      };

      // Save to localStorage
      const templates = JSON.parse(localStorage.getItem("chartTemplates") || "[]");
      templates.push(template);
      localStorage.setItem("chartTemplates", JSON.stringify(templates));

      if (onSaveTemplate) onSaveTemplate(template);

      setTemplateName("");
      setShowSaveDialog(false);
      alert(`✅ Template "${templateName}" saved successfully!`);
    } catch (error) {
      alert("Failed to save template: " + error.message);
    }
  };

  const handleLoadTemplates = () => {
    try {
      const templates = JSON.parse(localStorage.getItem("chartTemplates") || "[]");
      setSavedTemplates(templates);
      setShowLoadDialog(true);
    } catch (error) {
      alert("Failed to load templates: " + error.message);
    }
  };

  const handleLoadTemplate = (template) => {
    if (onLoadTemplate) onLoadTemplate(template);
    setShowLoadDialog(false);
  };

  const handleDeleteTemplate = (index) => {
    if (!confirm("Delete this template?")) return;

    try {
      const templates = JSON.parse(localStorage.getItem("chartTemplates") || "[]");
      templates.splice(index, 1);
      localStorage.setItem("chartTemplates", JSON.stringify(templates));
      setSavedTemplates(templates);
    } catch (error) {
      alert("Failed to delete template: " + error.message);
    }
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs theme-text-tertiary mr-1">Drawing:</span>

      {drawingTools.map((tool) => (
        <Button
          key={tool.id}
          variant="outline"
          size="sm"
          onClick={() => setDrawingMode(tool.id)}
          className={`h-7 px-3 text-[11px] flex items-center gap-1.5 ${
            drawingMode === tool.id
              ? `${tool.color} border-transparent text-white hover:opacity-90`
              : "border-gray-700 text-gray-400 hover:text-gray-200"
          }`}
        >
          <tool.icon className="w-3.5 h-3.5" />
          {tool.label}
        </Button>
      ))}

      {drawings.length > 0 && (
        <Button
          variant="outline"
          size="sm"
          onClick={onClearDrawings}
          className="h-7 px-3 text-[11px] border-red-700 text-red-400 hover:bg-red-500/10"
        >
          <Trash2 className="w-3.5 h-3.5 mr-1" />
          Clear ({drawings.length})
        </Button>
      )}

      <div className="h-5 w-px bg-gray-700 mx-1" />

      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-3 text-[11px] border-blue-700 text-blue-400 hover:bg-blue-500/10"
          >
            <Save className="w-3.5 h-3.5 mr-1" />
            Save Template
          </Button>
        </DialogTrigger>
        <DialogContent className="theme-card border-white/10">
          <DialogHeader>
            <DialogTitle className="theme-text">Save Chart Template</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm theme-text-secondary mb-2 block">Template Name</label>
              <Input
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="My Trading Setup"
                className="bg-white/5 border-white/10"
              />
            </div>
            <div className="bg-white/5 rounded-lg p-3 text-sm">
              <p className="theme-text-tertiary mb-2">Will save:</p>
              <ul className="space-y-1 text-xs theme-text-secondary">
                <li>✓ {Object.values(indicators).filter(Boolean).length} Active Indicators</li>
                <li>✓ {drawings.length} Drawing Objects</li>
                <li>✓ Current Chart Settings</li>
              </ul>
            </div>
            <Button
              onClick={handleSaveTemplate}
              className="w-full gradient-primary"
              disabled={!templateName.trim()}
            >
              <Save className="w-4 h-4 mr-2" />
              Save Template
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showLoadDialog} onOpenChange={setShowLoadDialog}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLoadTemplates}
            className="h-7 px-3 text-[11px] border-purple-700 text-purple-400 hover:bg-purple-500/10"
          >
            <FolderOpen className="w-3.5 h-3.5 mr-1" />
            Load Template
          </Button>
        </DialogTrigger>
        <DialogContent className="theme-card border-white/10 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="theme-text">Load Chart Template</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {savedTemplates.length === 0 ? (
              <div className="text-center py-8">
                <FolderOpen className="w-12 h-12 mx-auto theme-text-tertiary mb-2" />
                <p className="theme-text-secondary">No saved templates</p>
                <p className="text-xs theme-text-tertiary mt-1">
                  Save your first template to get started
                </p>
              </div>
            ) : (
              savedTemplates.map((template, index) => (
                <div
                  key={index}
                  className="bg-white/5 rounded-lg p-4 border border-white/10 hover:bg-white/10 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-bold theme-text">{template.name}</h4>
                      <p className="text-xs theme-text-tertiary mt-1">
                        {new Date(template.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteTemplate(index)}
                      className="text-red-400 hover:text-red-300 h-7 px-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-3 mb-3 text-xs">
                    <Badge variant="outline" className="text-[10px]">
                      {Object.values(template.indicators || {}).filter(Boolean).length} Indicators
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      {(template.drawings || []).length} Drawings
                    </Badge>
                  </div>
                  <Button
                    onClick={() => handleLoadTemplate(template)}
                    className="w-full gradient-secondary"
                    size="sm"
                  >
                    Load Template
                  </Button>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}