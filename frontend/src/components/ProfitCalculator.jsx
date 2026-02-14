import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { 
  Calculator, 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  Percent,
  Info
} from 'lucide-react';

const ProfitCalculator = ({ 
  noPrice, 
  modelProbNo = 0.95,
  defaultStake = 100,
  onStakeChange 
}) => {
  const [stake, setStake] = useState(defaultStake);
  const [calculation, setCalculation] = useState(null);
  const [loading, setLoading] = useState(false);

  const calculate = async (stakeAmount) => {
    if (!stakeAmount || stakeAmount <= 0 || !noPrice) return;
    
    setLoading(true);
    try {
      const response = await axios.get(`${API}/calculator`, {
        withCredentials: true,
        params: {
          stake: stakeAmount,
          no_price: noPrice,
          model_prob_no: modelProbNo
        }
      });
      setCalculation(response.data);
      if (onStakeChange) {
        onStakeChange(stakeAmount);
      }
    } catch (error) {
      console.error('Calculation error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calculate(stake);
  }, [stake, noPrice, modelProbNo]);

  const handleStakeChange = (e) => {
    const value = parseFloat(e.target.value) || 0;
    setStake(value);
  };

  if (!noPrice) return null;

  return (
    <div className="bg-muted/30 p-4 rounded-sm space-y-4" data-testid="profit-calculator">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Calculator className="w-4 h-4 text-blue-500" />
        <span>Profit Calculator</span>
      </div>

      {/* Stake Input */}
      <div className="space-y-2">
        <Label htmlFor="stake-input" className="text-xs text-muted-foreground">
          How much do you want to stake?
        </Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
          <Input
            id="stake-input"
            type="number"
            value={stake}
            onChange={handleStakeChange}
            className="pl-8 font-mono"
            min="1"
            step="10"
            data-testid="stake-input"
          />
        </div>
        {/* Quick stake buttons */}
        <div className="flex gap-1">
          {[50, 100, 200, 500].map((amount) => (
            <button
              key={amount}
              onClick={() => setStake(amount)}
              className={`px-3 py-1 text-xs rounded-sm border transition-colors ${
                stake === amount 
                  ? 'bg-primary text-primary-foreground border-primary' 
                  : 'border-border hover:bg-muted'
              }`}
            >
              €{amount}
            </button>
          ))}
        </div>
      </div>

      {calculation && !loading && (
        <>
          {/* Results Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* If Win */}
            <div className="bg-green-500/10 border border-green-500/20 p-3 rounded-sm">
              <div className="flex items-center gap-1 text-xs text-green-500 mb-2">
                <TrendingUp className="w-3 h-3" />
                <span>If NO Wins</span>
              </div>
              <p className="text-2xl font-mono font-bold text-green-500">
                +€{calculation.if_win.net_profit.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {calculation.if_win.roi_percent.toFixed(1)}% return
              </p>
            </div>

            {/* If Lose */}
            <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-sm">
              <div className="flex items-center gap-1 text-xs text-red-500 mb-2">
                <TrendingDown className="w-3 h-3" />
                <span>If YES Wins</span>
              </div>
              <p className="text-2xl font-mono font-bold text-red-500">
                €{calculation.if_lose.loss.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Lose entire stake
              </p>
            </div>
          </div>

          {/* Expected Value */}
          <div className="bg-blue-500/10 border border-blue-500/20 p-3 rounded-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs text-blue-500">
                <Percent className="w-3 h-3" />
                <span>Expected Value (EV)</span>
              </div>
              <span className={`text-lg font-mono font-bold ${
                calculation.expected_value.ev >= 0 ? 'text-green-500' : 'text-red-500'
              }`}>
                {calculation.expected_value.ev >= 0 ? '+' : ''}€{calculation.expected_value.ev.toFixed(2)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Based on {(modelProbNo * 100).toFixed(1)}% model probability of NO winning
            </p>
          </div>

          {/* Detailed Breakdown */}
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shares you'd get</span>
              <span className="font-mono">{calculation.shares.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Polymarket fee (2%)</span>
              <span className="font-mono">€{calculation.if_win.fee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Risk/Reward ratio</span>
              <span className="font-mono">{calculation.risk_metrics.risk_reward_ratio.toFixed(2)}:1</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Break-even probability</span>
              <span className="font-mono">{calculation.risk_metrics.break_even_probability.toFixed(1)}%</span>
            </div>
          </div>

          {/* Summary */}
          <div className="p-3 bg-muted/50 rounded-sm text-sm">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
              <p className="text-muted-foreground">
                Stake <strong className="text-foreground">€{stake}</strong> at ${noPrice.toFixed(3)} NO price. 
                {calculation.expected_value.ev >= 0 ? (
                  <span className="text-green-500"> This is a +EV bet with {calculation.expected_value.ev_percent.toFixed(2)}% edge.</span>
                ) : (
                  <span className="text-red-500"> This is a -EV bet, proceed with caution.</span>
                )}
              </p>
            </div>
          </div>
        </>
      )}

      {loading && (
        <div className="text-center py-4">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      )}
    </div>
  );
};

export default ProfitCalculator;
