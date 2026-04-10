import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings, X, RotateCcw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const defaultSettings = {
  smaPeriod: 20,
  emaPeriod: 12,
  rsiPeriod: 14,
  bbPeriod: 20,
  bbStdDev: 2,
  stochPeriod: 14,
  macdFast: 12,
  macdSlow: 26,
  macdSignal: 9,
  showVolume: true,
  showGrid: true,
  candleColors: {
    up: "#10b981",
    down: "#ef4444",
  },
};

export default function ChartSettings({ indicators, onIndicatorsChange, chartSettings, onChartSettingsChange }) {
  const [open, setOpen] = useState(false);
  const [localIndicators, setLocalIndicators] = useState(indicators);

  const handleSave = () => {
    onIndicatorsChange(localIndicators);
    setOpen(false);
  };

  const handleReset = () => {
    const resetIndicators = {
      ...localIndicators,
      smaPeriod: defaultSettings.smaPeriod,
      emaPeriod: defaultSettings.emaPeriod,
      rsiPeriod: defaultSettings.rsiPeriod,
      bbPeriod: defaultSettings.bbPeriod,
      bbStdDev: defaultSettings.bbStdDev,
      stochPeriod: defaultSettings.stochPeriod,
    };
    setLocalIndicators(resetIndicators);
  };

  const updatePeriod = (key, value) => {
    const numValue = parseInt(value) || 0;
    setLocalIndicators({ ...localIndicators, [key]: numValue });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-[10px] text-gray-500 hover:text-gray-300"
        >
          <Settings className="w-3.5 h-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="theme-card border-white/10 max-w-lg">
        <DialogHeader>
          <DialogTitle className="theme-text flex items-center justify-between">
            Chart Settings
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="text-xs text-gray-400 hover:text-white"
            >
              <RotateCcw className="w-3 h-3 mr-1" />
              Reset
            </Button>
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="indicators">
          <TabsList className="bg-white/5 border border-white/10 w-full">
            <TabsTrigger value="indicators" className="flex-1 data-[state=active]:bg-purple-500">
              Indicators
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex-1 data-[state=active]:bg-purple-500">
              Appearance
            </TabsTrigger>
          </TabsList>

          <TabsContent value="indicators" className="space-y-4 mt-4">
            {/* Moving Averages */}
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-sm font-semibold theme-text mb-3">Moving Averages</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs theme-text-secondary">SMA Period</Label>
                  <Input
                    type="number"
                    value={localIndicators.smaPeriod}
                    onChange={(e) => updatePeriod("smaPeriod", e.target.value)}
                    className="bg-white/5 border-white/10 h-8 text-sm mt-1"
                    min={1}
                    max={200}
                  />
                </div>
                <div>
                  <Label className="text-xs theme-text-secondary">EMA Period</Label>
                  <Input
                    type="number"
                    value={localIndicators.emaPeriod}
                    onChange={(e) => updatePeriod("emaPeriod", e.target.value)}
                    className="bg-white/5 border-white/10 h-8 text-sm mt-1"
                    min={1}
                    max={200}
                  />
                </div>
              </div>
            </div>

            {/* RSI */}
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-sm font-semibold theme-text mb-3">RSI</h4>
              <div>
                <Label className="text-xs theme-text-secondary">Period</Label>
                <Input
                  type="number"
                  value={localIndicators.rsiPeriod}
                  onChange={(e) => updatePeriod("rsiPeriod", e.target.value)}
                  className="bg-white/5 border-white/10 h-8 text-sm mt-1"
                  min={1}
                  max={100}
                />
              </div>
            </div>

            {/* Bollinger Bands */}
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-sm font-semibold theme-text mb-3">Bollinger Bands</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs theme-text-secondary">Period</Label>
                  <Input
                    type="number"
                    value={localIndicators.bbPeriod}
                    onChange={(e) => updatePeriod("bbPeriod", e.target.value)}
                    className="bg-white/5 border-white/10 h-8 text-sm mt-1"
                    min={1}
                    max={100}
                  />
                </div>
                <div>
                  <Label className="text-xs theme-text-secondary">Std Deviation</Label>
                  <Input
                    type="number"
                    value={localIndicators.bbStdDev}
                    onChange={(e) => updatePeriod("bbStdDev", e.target.value)}
                    className="bg-white/5 border-white/10 h-8 text-sm mt-1"
                    min={1}
                    max={5}
                    step={0.5}
                  />
                </div>
              </div>
            </div>

            {/* Stochastic */}
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-sm font-semibold theme-text mb-3">Stochastic</h4>
              <div>
                <Label className="text-xs theme-text-secondary">Period</Label>
                <Input
                  type="number"
                  value={localIndicators.stochPeriod}
                  onChange={(e) => updatePeriod("stochPeriod", e.target.value)}
                  className="bg-white/5 border-white/10 h-8 text-sm mt-1"
                  min={1}
                  max={100}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="appearance" className="space-y-4 mt-4">
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-sm font-semibold theme-text mb-3">Chart Display</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm theme-text-secondary">Show Volume</Label>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-sm theme-text-secondary">Show Grid Lines</Label>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-sm theme-text-secondary">Auto-Scale</Label>
                  <Switch defaultChecked />
                </div>
              </div>
            </div>

            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-sm font-semibold theme-text mb-3">Candle Colors</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs theme-text-secondary">Bullish</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-6 h-6 rounded bg-green-500 border border-white/20" />
                    <span className="text-xs theme-text-tertiary">#10b981</span>
                  </div>
                </div>
                <div>
                  <Label className="text-xs theme-text-secondary">Bearish</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-6 h-6 rounded bg-red-500 border border-white/20" />
                    <span className="text-xs theme-text-tertiary">#ef4444</span>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex gap-3 mt-4">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            className="flex-1 border-white/20"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            className="flex-1 gradient-primary"
          >
            Apply Settings
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}