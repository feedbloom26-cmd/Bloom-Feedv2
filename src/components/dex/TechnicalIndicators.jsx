// Technical Indicators Calculations

export const calculateSMA = (data, period = 20) => {
  if (!data || data.length < period) return data;
  
  return data.map((item, index) => {
    if (index < period - 1) return { ...item, sma: null };
    
    const slice = data.slice(index - period + 1, index + 1);
    const sum = slice.reduce((acc, d) => acc + (d.close || 0), 0);
    const sma = sum / period;
    
    return { ...item, sma: isNaN(sma) ? null : sma };
  });
};

export const calculateEMA = (data, period = 12) => {
  if (!data || data.length === 0) return data;
  
  const multiplier = 2 / (period + 1);
  let ema = data[0]?.close || 0;
  
  return data.map((item, index) => {
    if (index === 0) {
      return { ...item, ema: isNaN(ema) ? null : ema };
    }
    ema = (item.close - ema) * multiplier + ema;
    return { ...item, ema: isNaN(ema) ? null : ema };
  });
};

export const calculateRSI = (data, period = 14) => {
  if (!data || data.length < period + 1) return data;
  
  return data.map((item, index) => {
    if (index < period) return { ...item, rsi: null };
    
    const slice = data.slice(index - period, index);
    let gains = 0;
    let losses = 0;
    
    for (let i = 1; i < slice.length; i++) {
      const change = slice[i].close - slice[i - 1].close;
      if (change > 0) gains += change;
      else losses -= change;
    }
    
    const avgGain = gains / period;
    const avgLoss = losses / period;
    
    if (avgLoss === 0) return { ...item, rsi: 100 };
    
    const rs = avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));
    
    return { ...item, rsi: isNaN(rsi) ? null : rsi };
  });
};

export const calculateMACD = (data, fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) => {
  if (!data || data.length < slowPeriod) return data;
  
  const fastEMA = calculateEMA(data, fastPeriod);
  const slowEMA = calculateEMA(data, slowPeriod);
  
  const macdLine = fastEMA.map((item, i) => {
    const macd = (item.ema || 0) - (slowEMA[i]?.ema || 0);
    return {
      ...item,
      macd: isNaN(macd) ? 0 : macd
    };
  });
  
  const macdValues = macdLine.map(d => ({ close: d.macd }));
  const signalLine = calculateEMA(macdValues, signalPeriod);
  
  return macdLine.map((item, i) => {
    const macdSignal = signalLine[i]?.ema || 0;
    const macdHistogram = item.macd - macdSignal;
    return {
      ...item,
      macdSignal: isNaN(macdSignal) ? 0 : macdSignal,
      macdHistogram: isNaN(macdHistogram) ? 0 : macdHistogram
    };
  });
};

export const calculateBollingerBands = (data, period = 20, stdDev = 2) => {
  if (!data || data.length < period) return data;
  
  return data.map((item, index) => {
    if (index < period - 1) return { ...item, bbUpper: null, bbMiddle: null, bbLower: null };
    
    const slice = data.slice(index - period + 1, index + 1);
    const sum = slice.reduce((acc, d) => acc + (d.close || 0), 0);
    const sma = sum / period;
    
    // Calculate standard deviation
    const squaredDiffs = slice.map(d => Math.pow((d.close || 0) - sma, 2));
    const variance = squaredDiffs.reduce((acc, val) => acc + val, 0) / period;
    const sd = Math.sqrt(variance);
    
    const bbUpper = sma + (stdDev * sd);
    const bbLower = sma - (stdDev * sd);

    return {
      ...item,
      bbMiddle: isNaN(sma) ? null : sma,
      bbUpper: isNaN(bbUpper) ? null : bbUpper,
      bbLower: isNaN(bbLower) ? null : bbLower
    };
  });
};

export const calculateStochastic = (data, period = 14) => {
  if (!data || data.length < period) return data;
  
  return data.map((item, index) => {
    if (index < period - 1) return { ...item, stochK: null, stochD: null };
    
    const slice = data.slice(index - period + 1, index + 1);
    const lowest = Math.min(...slice.map(d => d.low || 0));
    const highest = Math.max(...slice.map(d => d.high || 0));
    
    const stochK = highest !== lowest 
      ? ((item.close - lowest) / (highest - lowest)) * 100 
      : 50;
    
    return { ...item, stochK: isNaN(stochK) ? 50 : stochK };
  });
};

export const calculateFibonacciLevels = (data) => {
  if (!data || data.length < 2) return null;
  
  const prices = data.map(d => d.close || 0);
  const high = Math.max(...prices);
  const low = Math.min(...prices);
  const diff = high - low;
  
  return {
    level0: high,
    level236: high - (diff * 0.236),
    level382: high - (diff * 0.382),
    level500: high - (diff * 0.5),
    level618: high - (diff * 0.618),
    level786: high - (diff * 0.786),
    level100: low
  };
};

export const applyIndicators = (data, indicators) => {
  let result = [...data];
  
  if (indicators.sma) {
    result = calculateSMA(result, indicators.smaPeriod || 20);
  }
  
  if (indicators.ema) {
    result = calculateEMA(result, indicators.emaPeriod || 12);
  }
  
  if (indicators.rsi) {
    result = calculateRSI(result, indicators.rsiPeriod || 14);
  }
  
  if (indicators.macd) {
    result = calculateMACD(result, 12, 26, 9);
  }
  
  if (indicators.bb) {
    result = calculateBollingerBands(result, indicators.bbPeriod || 20, indicators.bbStdDev || 2);
  }
  
  if (indicators.stoch) {
    result = calculateStochastic(result, indicators.stochPeriod || 14);
  }
  
  return result;
};