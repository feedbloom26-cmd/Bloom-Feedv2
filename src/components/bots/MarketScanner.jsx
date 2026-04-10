import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useBackend } from "@/hooks/useBackend";
import { 
  Radar, 
  TrendingUp, 
  Volume2, 
  Sparkles, 
  RefreshCw, 
  Loader2, 
  Bell,
  BellOff,
  Play,
  Filter,
  ChevronDown,
  ChevronUp,
  Zap,
  AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function MarketScanner({ onCreateBot, userAddress, userName }) {
  const base44 = useBackend();
  const [scanning, setScanning] = useState(false);
  const [opportunities, setOpportunities] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [autoScan, setAutoScan] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showAlertConfig, setShowAlertConfig] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [presets, setPresets] = useState([]);
  const [currentPreset, setCurrentPreset] = useState(null);
  
  // Scanner criteria
  const [criteria, setCriteria] = useState({
    minVolumeSpike: 200, // % increase
    minPriceChange: 10, // % change
    minLiquidity: 10000,
    minVolume24h: 5000,
    maxTokenAge: 7, // days
    includeNewListings: true,
    includeTrending: true,
    excludeRugPull: true,
  });

  // Alert thresholds
  const [alertThresholds, setAlertThresholds] = useState({
    enableAlerts: true,
    highPriorityOnly: true,
    minVolumeSpikeAlert: 300,
    minPriceChangeAlert: 20,
    notifyInApp: true,
    notifyEmail: false,
    notifyDiscord: false,
    discordWebhook: '',
  });

  useEffect(() => {
    // Initial scan and load presets
    handleScan();
    loadPresets();
    loadScannerAlerts();
  }, []);

  const loadPresets = async () => {
    if (!userAddress) return;
    try {
      
      const userPresets = await base44.entities.ScannerPreset.filter({ user_address: userAddress });
      setPresets(userPresets || []);
      
      // Load default preset if exists
      const defaultPreset = userPresets?.find(p => p.is_default);
      if (defaultPreset) {
        setCriteria(defaultPreset.criteria);
        setAlertThresholds(defaultPreset.alert_thresholds || alertThresholds);
        setCurrentPreset(defaultPreset);
      }
    } catch (err) {
      console.error('Error loading presets:', err);
    }
  };

  const loadScannerAlerts = async () => {
    if (!userAddress) return;
    try {
      
      const recentAlerts = await base44.entities.ScannerAlert.filter(
        { user_address: userAddress, status: 'new' },
        '-created_date',
        10
      );
      if (recentAlerts?.length > 0) {
        setAlerts(recentAlerts.map(a => ({
          id: a.id,
          type: 'scanner_alert',
          title: `${a.priority.toUpperCase()} Priority Alert!`,
          opportunities: [a.opportunity],
          timestamp: new Date(a.created_date),
          alertData: a,
        })));
      }
    } catch (err) {
      console.error('Error loading scanner alerts:', err);
    }
  };

  useEffect(() => {
    if (!autoScan) return;

    const interval = setInterval(() => {
      handleScan(true); // Silent scan
    }, 60000); // Every minute

    return () => clearInterval(interval);
  }, [autoScan, criteria]);

  const handleScan = async (silent = false) => {
    if (!silent) setScanning(true);
    
    try {
      const { data } = await base44.functions.invoke('scanMarketOpportunities', {
        criteria,
        userAddress,
        presetId: currentPreset?.id,
        alertThresholds: alertThresholds.enableAlerts ? alertThresholds : null,
      });

      if (data?.success) {
        const newOpps = data.opportunities || [];
        
        // Check for new high-priority opportunities
        if (silent && autoScan) {
          const highPriority = newOpps.filter(o => o.priority === 'high');
          if (highPriority.length > 0) {
            const newAlert = {
              id: Date.now(),
              type: 'opportunity',
              title: `${highPriority.length} High-Priority Opportunities Found!`,
              opportunities: highPriority,
              timestamp: new Date(),
            };
            setAlerts(prev => [newAlert, ...prev.slice(0, 9)]);
          }
        }

        setOpportunities(newOpps);
      }
    } catch (error) {
      console.error('Scanner error:', error);
    } finally {
      if (!silent) setScanning(false);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'low': return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high': return <Zap className="w-4 h-4" />;
      case 'medium': return <TrendingUp className="w-4 h-4" />;
      default: return <Sparkles className="w-4 h-4" />;
    }
  };

  const dismissAlert = async (id) => {
    const alert = alerts.find(a => a.id === id);
    if (alert?.alertData) {
      try {
        
        await base44.entities.ScannerAlert.update(alert.alertData.id, { status: 'dismissed' });
      } catch (err) {
        console.error('Error dismissing alert:', err);
      }
    }
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  const savePreset = async (name, setAsDefault = false) => {
    if (!userAddress) return;
    try {
      
      
      // If setting as default, remove default from others
      if (setAsDefault) {
        const defaultPresets = presets.filter(p => p.is_default);
        for (const p of defaultPresets) {
          await base44.entities.ScannerPreset.update(p.id, { is_default: false });
        }
      }

      const preset = await base44.entities.ScannerPreset.create({
        user_address: userAddress,
        preset_name: name,
        criteria,
        alert_thresholds: alertThresholds,
        is_default: setAsDefault,
      });

      setPresets([...presets, preset]);
      setCurrentPreset(preset);
      alert(`Preset "${name}" saved successfully!`);
    } catch (err) {
      console.error('Error saving preset:', err);
      alert('Failed to save preset');
    }
  };

  const loadPreset = async (preset) => {
    setCriteria(preset.criteria);
    setAlertThresholds(preset.alert_thresholds || alertThresholds);
    setCurrentPreset(preset);
    setShowPresets(false);
  };

  const deletePreset = async (presetId) => {
    try {
      
      await base44.entities.ScannerPreset.delete(presetId);
      setPresets(presets.filter(p => p.id !== presetId));
      if (currentPreset?.id === presetId) setCurrentPreset(null);
    } catch (err) {
      console.error('Error deleting preset:', err);
    }
  };

  const createBotFromAlert = async (alert) => {
    const opp = alert.opportunities[0];
    onCreateBot(opp);
    
    // Mark alert as bot created
    if (alert.alertData) {
      try {
        
        await base44.entities.ScannerAlert.update(alert.alertData.id, { status: 'bot_created' });
      } catch (err) {
        console.error('Error updating alert:', err);
      }
    }
    dismissAlert(alert.id);
  };

  return (
    <div className="space-y-4">
      {/* Alerts */}
      <AnimatePresence>
        {alerts.map(alert => (
          <motion.div
          key={alert.id}
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 100 }}
          >
          <Alert className="bg-purple-500/10 border-purple-500/30">
            <Bell className="w-4 h-4 text-purple-400" />
            <AlertDescription>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <strong className="text-purple-300">{alert.title}</strong>
                  {alert.opportunities?.[0] && (
                    <p className="text-sm text-purple-200 mt-1">
                      {alert.opportunities[0].symbol} - {alert.opportunities[0].name}
                    </p>
                  )}
                  <p className="text-xs text-purple-200/70 mt-1">
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => createBotFromAlert(alert)}
                    className="bg-green-600 hover:bg-green-700 text-xs"
                  >
                    <Zap className="w-3 h-3 mr-1" />
                    Create Bot
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => dismissAlert(alert.id)}
                    className="text-purple-300 hover:text-purple-200"
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            </AlertDescription>
          </Alert>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Scanner Card */}
      <Card className="theme-card border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 theme-text">
              <Radar className="w-5 h-5 text-green-400" />
              Market Scanner
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="border-white/20"
              >
                <Filter className="w-4 h-4 mr-1" />
                Filters
                {showFilters ? <ChevronUp className="w-3 h-3 ml-1" /> : <ChevronDown className="w-3 h-3 ml-1" />}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPresets(!showPresets)}
                className="border-white/20"
              >
                Presets
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAlertConfig(!showAlertConfig)}
                className="border-white/20"
              >
                <Bell className="w-4 h-4 mr-1" />
                Alerts
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAutoScan(!autoScan)}
                className={autoScan ? "border-green-500/30 bg-green-500/10 text-green-400" : "border-white/20"}
              >
                {autoScan ? <Bell className="w-4 h-4 mr-1" /> : <BellOff className="w-4 h-4 mr-1" />}
                Auto-Scan
              </Button>
              <Button
                onClick={() => handleScan()}
                disabled={scanning}
                size="sm"
                className="bg-green-600 hover:bg-green-700"
              >
                {scanning ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Scan Now
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Presets Panel */}
          {showPresets && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="bg-white/5 rounded-lg p-4 border border-white/10 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-semibold theme-text">Scanner Presets</h4>
                <Button
                  size="sm"
                  onClick={() => {
                    const name = prompt('Enter preset name:');
                    if (name) {
                      const setDefault = confirm('Set as default preset?');
                      savePreset(name, setDefault);
                    }
                  }}
                  className="bg-purple-600 hover:bg-purple-700 text-xs"
                >
                  Save Current
                </Button>
              </div>
              
              {presets.length === 0 ? (
                <p className="text-sm theme-text-tertiary text-center py-3">No presets saved yet</p>
              ) : (
                <div className="grid gap-2">
                  {presets.map(preset => (
                    <div
                      key={preset.id}
                      className={`bg-black/20 rounded p-3 flex items-center justify-between ${
                        currentPreset?.id === preset.id ? 'border-2 border-purple-500' : ''
                      }`}
                    >
                      <div>
                        <p className="font-semibold theme-text">{preset.preset_name}</p>
                        {preset.is_default && (
                          <Badge className="bg-green-500/20 text-green-400 text-xs mt-1">Default</Badge>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => loadPreset(preset)}
                          className="text-xs"
                        >
                          Load
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (confirm('Delete this preset?')) deletePreset(preset.id);
                          }}
                          className="text-red-400 hover:text-red-300 text-xs"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* Alert Configuration Panel */}
          {showAlertConfig && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="bg-blue-500/10 rounded-lg p-4 border border-blue-500/30 space-y-4"
            >
              <h4 className="font-semibold text-blue-300 flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Alert Configuration
              </h4>

              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Input
                    type="checkbox"
                    checked={alertThresholds.enableAlerts}
                    onChange={(e) => setAlertThresholds({...alertThresholds, enableAlerts: e.target.checked})}
                    className="w-4 h-4"
                  />
                  <span className="text-sm theme-text">Enable Smart Alerts</span>
                </label>

                {alertThresholds.enableAlerts && (
                  <>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Input
                        type="checkbox"
                        checked={alertThresholds.highPriorityOnly}
                        onChange={(e) => setAlertThresholds({...alertThresholds, highPriorityOnly: e.target.checked})}
                        className="w-4 h-4"
                      />
                      <span className="text-sm theme-text">High Priority Only</span>
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm theme-text-secondary mb-2 block">Alert Volume Spike (%)</label>
                        <Input
                          type="number"
                          value={alertThresholds.minVolumeSpikeAlert}
                          onChange={(e) => setAlertThresholds({...alertThresholds, minVolumeSpikeAlert: parseFloat(e.target.value)})}
                          className="bg-white/5 border-white/10"
                        />
                      </div>
                      <div>
                        <label className="text-sm theme-text-secondary mb-2 block">Alert Price Change (%)</label>
                        <Input
                          type="number"
                          value={alertThresholds.minPriceChangeAlert}
                          onChange={(e) => setAlertThresholds({...alertThresholds, minPriceChangeAlert: parseFloat(e.target.value)})}
                          className="bg-white/5 border-white/10"
                        />
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-3 space-y-2">
                      <p className="text-sm font-semibold theme-text">Notification Channels</p>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Input
                          type="checkbox"
                          checked={alertThresholds.notifyInApp}
                          onChange={(e) => setAlertThresholds({...alertThresholds, notifyInApp: e.target.checked})}
                          className="w-4 h-4"
                        />
                        <span className="text-sm theme-text">In-App Notifications</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Input
                          type="checkbox"
                          checked={alertThresholds.notifyEmail}
                          onChange={(e) => setAlertThresholds({...alertThresholds, notifyEmail: e.target.checked})}
                          className="w-4 h-4"
                        />
                        <span className="text-sm theme-text">Email Notifications</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Input
                          type="checkbox"
                          checked={alertThresholds.notifyDiscord}
                          onChange={(e) => setAlertThresholds({...alertThresholds, notifyDiscord: e.target.checked})}
                          className="w-4 h-4"
                        />
                        <span className="text-sm theme-text">Discord Webhook</span>
                      </label>
                      {alertThresholds.notifyDiscord && (
                        <Input
                          type="text"
                          placeholder="Discord webhook URL"
                          value={alertThresholds.discordWebhook}
                          onChange={(e) => setAlertThresholds({...alertThresholds, discordWebhook: e.target.value})}
                          className="bg-white/5 border-white/10 text-xs"
                        />
                      )}
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}

          {/* Filters Panel */}
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-white/5 rounded-lg p-4 border border-white/10 space-y-4"
            >
              <h4 className="font-semibold theme-text mb-3">Scanner Criteria</h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Min Volume Spike (%)</label>
                  <Input
                    type="number"
                    value={criteria.minVolumeSpike}
                    onChange={(e) => setCriteria({...criteria, minVolumeSpike: parseFloat(e.target.value)})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Min Price Change (%)</label>
                  <Input
                    type="number"
                    value={criteria.minPriceChange}
                    onChange={(e) => setCriteria({...criteria, minPriceChange: parseFloat(e.target.value)})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Min Liquidity ($)</label>
                  <Input
                    type="number"
                    value={criteria.minLiquidity}
                    onChange={(e) => setCriteria({...criteria, minLiquidity: parseFloat(e.target.value)})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Min 24h Volume ($)</label>
                  <Input
                    type="number"
                    value={criteria.minVolume24h}
                    onChange={(e) => setCriteria({...criteria, minVolume24h: parseFloat(e.target.value)})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Max Token Age (days)</label>
                  <Input
                    type="number"
                    value={criteria.maxTokenAge}
                    onChange={(e) => setCriteria({...criteria, maxTokenAge: parseInt(e.target.value)})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Input
                    type="checkbox"
                    checked={criteria.includeNewListings}
                    onChange={(e) => setCriteria({...criteria, includeNewListings: e.target.checked})}
                    className="w-4 h-4"
                  />
                  <span className="text-sm theme-text">Include New Listings</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Input
                    type="checkbox"
                    checked={criteria.includeTrending}
                    onChange={(e) => setCriteria({...criteria, includeTrending: e.target.checked})}
                    className="w-4 h-4"
                  />
                  <span className="text-sm theme-text">Include Trending</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Input
                    type="checkbox"
                    checked={criteria.excludeRugPull}
                    onChange={(e) => setCriteria({...criteria, excludeRugPull: e.target.checked})}
                    className="w-4 h-4"
                  />
                  <span className="text-sm theme-text">Exclude Rug-Pull Risk</span>
                </label>
              </div>
            </motion.div>
          )}

          {/* Opportunities List */}
          {opportunities.length === 0 ? (
            <div className="text-center py-12">
              <Radar className="w-12 h-12 theme-text-tertiary mx-auto mb-3" />
              <p className="theme-text-secondary">No opportunities found</p>
              <p className="text-xs theme-text-tertiary mt-1">
                {scanning ? "Scanning markets..." : "Click 'Scan Now' to find opportunities"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm theme-text-secondary">{opportunities.length} opportunities found</p>
                {autoScan && (
                  <Badge className="bg-green-500/20 text-green-300 text-xs">
                    <Bell className="w-3 h-3 mr-1" />
                    Auto-scan active
                  </Badge>
                )}
              </div>

              {opportunities.map((opp, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white/5 rounded-lg p-4 border border-white/10 hover:border-purple-500/30 transition-all"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {opp.logo && (
                        <img 
                          src={opp.logo} 
                          alt={opp.symbol} 
                          className="w-10 h-10 rounded-full" 
                          onError={(e) => {
                            e.target.style.display = 'none'; // Hide broken images silently
                          }}
                        />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold theme-text">{opp.symbol}</h4>
                          <Badge className={`${getPriorityColor(opp.priority)} text-xs border`}>
                            {getPriorityIcon(opp.priority)}
                            {opp.priority}
                          </Badge>
                        </div>
                        <p className="text-xs theme-text-tertiary">{opp.name}</p>
                      </div>
                    </div>
                    <Button
                      onClick={() => onCreateBot(opp)}
                      size="sm"
                      className="bg-purple-600 hover:bg-purple-700"
                    >
                      <Play className="w-3 h-3 mr-1" />
                      Create Bot
                    </Button>
                  </div>

                  {/* Opportunity Signals */}
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {opp.signals.map((signal, i) => (
                      <div key={i} className="bg-black/20 rounded p-2">
                        <p className="text-xs theme-text-tertiary">{signal.label}</p>
                        <p className={`text-sm font-bold ${signal.positive ? 'text-green-400' : 'text-red-400'}`}>
                          {signal.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Metrics */}
                  <div className="flex items-center gap-4 text-xs theme-text-tertiary">
                    <div className="flex items-center gap-1">
                      <Volume2 className="w-3 h-3" />
                      Vol: ${(opp.volume24h / 1000).toFixed(1)}K
                    </div>
                    <div className="flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      Liq: ${(opp.liquidity / 1000).toFixed(1)}K
                    </div>
                    {opp.age && (
                      <div className="flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        {opp.age}
                      </div>
                    )}
                  </div>

                  {/* Warning if any */}
                  {opp.warning && (
                    <Alert className="mt-3 bg-yellow-500/10 border-yellow-500/30">
                      <AlertTriangle className="w-3 h-3 text-yellow-400" />
                      <AlertDescription className="text-yellow-200 text-xs">
                        {opp.warning}
                      </AlertDescription>
                    </Alert>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}