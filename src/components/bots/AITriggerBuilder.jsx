import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Zap } from "lucide-react";

export default function AITriggerBuilder({ triggers, setTriggers }) {
  const addTrigger = () => {
    setTriggers([...triggers, {
      name: `Trigger ${triggers.length + 1}`,
      conditions: [{ indicator: 'rsi', operator: '>', value: 70 }],
      logic: 'AND',
      action: 'buy',
      sentiment_filter: false,
      min_sentiment_score: 50
    }]);
  };

  const removeTrigger = (index) => {
    setTriggers(triggers.filter((_, i) => i !== index));
  };

  const updateTrigger = (index, field, value) => {
    const updated = [...triggers];
    updated[index] = { ...updated[index], [field]: value };
    setTriggers(updated);
  };

  const addCondition = (triggerIndex) => {
    const updated = [...triggers];
    updated[triggerIndex].conditions.push({ 
      indicator: 'price', 
      operator: '>', 
      value: 0 
    });
    setTriggers(updated);
  };

  const removeCondition = (triggerIndex, conditionIndex) => {
    const updated = [...triggers];
    updated[triggerIndex].conditions = updated[triggerIndex].conditions.filter((_, i) => i !== conditionIndex);
    setTriggers(updated);
  };

  const updateCondition = (triggerIndex, conditionIndex, field, value) => {
    const updated = [...triggers];
    updated[triggerIndex].conditions[conditionIndex][field] = value;
    setTriggers(updated);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-yellow-400" />
          <h4 className="font-semibold text-white">AI Custom Triggers</h4>
        </div>
        <Button onClick={addTrigger} size="sm" className="bg-purple-600 hover:bg-purple-700">
          <Plus className="w-4 h-4 mr-2" />
          Add Trigger
        </Button>
      </div>

      {triggers.length === 0 ? (
        <Card className="theme-card border-white/10">
          <CardContent className="p-8 text-center">
            <Zap className="w-12 h-12 theme-text-tertiary mx-auto mb-3" />
            <p className="theme-text-secondary text-sm">
              No custom triggers defined. Click "Add Trigger" to create one.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {triggers.map((trigger, tIndex) => (
            <Card key={tIndex} className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border-purple-500/30">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Input
                    value={trigger.name}
                    onChange={(e) => updateTrigger(tIndex, 'name', e.target.value)}
                    className="bg-white/5 border-white/10 max-w-xs font-semibold"
                  />
                  <Button
                    onClick={() => removeTrigger(tIndex)}
                    variant="ghost"
                    size="sm"
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Conditions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold theme-text">Conditions</label>
                    <Button
                      onClick={() => addCondition(tIndex)}
                      size="sm"
                      variant="outline"
                      className="border-purple-500/30 h-7 text-xs"
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Add
                    </Button>
                  </div>
                  
                  {trigger.conditions.map((condition, cIndex) => (
                    <div key={cIndex} className="bg-black/30 rounded-lg p-3 border border-white/10">
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <select
                          value={condition.indicator}
                          onChange={(e) => updateCondition(tIndex, cIndex, 'indicator', e.target.value)}
                          className="col-span-4 bg-white/5 border border-white/10 rounded px-2 py-1.5 text-sm text-white"
                        >
                          <option value="rsi">RSI</option>
                          <option value="macd">MACD</option>
                          <option value="sma">SMA</option>
                          <option value="ema">EMA</option>
                          <option value="price">Price</option>
                          <option value="volume">Volume</option>
                        </select>
                        
                        <select
                          value={condition.operator}
                          onChange={(e) => updateCondition(tIndex, cIndex, 'operator', e.target.value)}
                          className="col-span-3 bg-white/5 border border-white/10 rounded px-2 py-1.5 text-sm text-white"
                        >
                          <option value=">">{'>'}</option>
                          <option value="<">{'<'}</option>
                          <option value=">=">{'>='}</option>
                          <option value="<=">{'<='}</option>
                          <option value="==">{'=='}</option>
                        </select>
                        
                        <Input
                          type="number"
                          value={condition.value}
                          onChange={(e) => updateCondition(tIndex, cIndex, 'value', parseFloat(e.target.value))}
                          className="col-span-4 bg-white/5 border-white/10 h-8 text-sm"
                        />
                        
                        <Button
                          onClick={() => removeCondition(tIndex, cIndex)}
                          variant="ghost"
                          size="sm"
                          className="col-span-1 h-8 w-8 p-0 text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  
                  {trigger.conditions.length > 1 && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs theme-text-tertiary">Combine with:</span>
                      <div className="flex gap-2">
                        <Button variant="ghost"
                          onClick={() => updateTrigger(tIndex, 'logic', 'AND')}
                          className={`px-3 py-1 rounded text-xs font-semibold ${
                            trigger.logic === 'AND' 
                              ? 'bg-purple-600 text-white' 
                              : 'bg-white/5 text-white/50'
                          }`}
                        >
                          AND
                        </Button>
                        <Button variant="ghost"
                          onClick={() => updateTrigger(tIndex, 'logic', 'OR')}
                          className={`px-3 py-1 rounded text-xs font-semibold ${
                            trigger.logic === 'OR' 
                              ? 'bg-purple-600 text-white' 
                              : 'bg-white/5 text-white/50'
                          }`}
                        >
                          OR
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Action & Sentiment */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs theme-text-tertiary mb-2 block">Action</label>
                    <select
                      value={trigger.action}
                      onChange={(e) => updateTrigger(tIndex, 'action', e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-sm text-white"
                    >
                      <option value="buy">Buy</option>
                      <option value="sell">Sell</option>
                      <option value="alert">Alert Only</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-xs theme-text-tertiary mb-2 block">Sentiment Filter</label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="checkbox"
                        checked={trigger.sentiment_filter}
                        onChange={(e) => updateTrigger(tIndex, 'sentiment_filter', e.target.checked)}
                        className="w-4 h-4"
                      />
                      <span className="text-sm theme-text">Check sentiment</span>
                    </div>
                  </div>
                </div>

                {trigger.sentiment_filter && (
                  <div>
                    <label className="text-xs theme-text-tertiary mb-2 block">
                      Min Sentiment Score (0-100)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={trigger.min_sentiment_score}
                      onChange={(e) => updateTrigger(tIndex, 'min_sentiment_score', parseFloat(e.target.value))}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                )}

                {/* Preview */}
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                  <p className="text-xs font-semibold text-blue-300 mb-1">Trigger Preview:</p>
                  <p className="text-xs theme-text">
                    {trigger.action.toUpperCase()} when{' '}
                    {trigger.conditions.map((c, i) => (
                      <span key={i}>
                        {i > 0 && ` ${trigger.logic} `}
                        <strong>{c.indicator}</strong> {c.operator} {c.value}
                      </span>
                    ))}
                    {trigger.sentiment_filter && ` AND sentiment ≥ ${trigger.min_sentiment_score}`}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}