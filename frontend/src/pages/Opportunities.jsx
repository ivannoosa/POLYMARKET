import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { useWallet } from '../components/WalletProvider';
import { usePriceWebSocket } from '../hooks/usePriceWebSocket';
import ProfitCalculator from '../components/ProfitCalculator';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Calendar } from '../components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../components/ui/popover';
import { 
  RefreshCw, 
  ExternalLink, 
  Ticket,
  Clock,
  CheckCircle,
  AlertTriangle,
  Calendar as CalendarIcon,
  Wallet,
  ChevronDown,
  ChevronUp,
  Calculator,
  Plus,
  Wifi,
  WifiOff
} from 'lucide-react';
import { toast } from 'sonner';
import { format, addDays, differenceInDays } from 'date-fns';

const Opportunities = () => {
  const [picks, setPicks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('month');
  const [summary, setSummary] = useState(null);
  const [expandedPick, setExpandedPick] = useState(null);
  
  // Custom date range
  const [customDateFrom, setCustomDateFrom] = useState(null);
  const [customDateTo, setCustomDateTo] = useState(addDays(new Date(), 30));
  const [showCustomPicker, setShowCustomPicker] = useState(false);

  // Wallet
  const { address, isConnected, connect, formatAddress, isPolygon } = useWallet();

  const timeframes = [
    { value: 'today', label: 'Today', description: 'Within 24 hours' },
    { value: 'tomorrow', label: 'Tomorrow', description: 'Within 48 hours' },
    { value: 'week', label: 'This Week', description: 'Within 7 days' },
    { value: 'month', label: 'This Month', description: 'Within 30 days' },
    { value: 'custom', label: 'Custom', description: 'Choose dates' },
  ];

  const fetchPicks = async () => {
    setLoading(true);
    try {
      let params = { top_n: 8 };
      
      if (timeframe === 'custom' && customDateTo) {
        const minDays = customDateFrom ? differenceInDays(customDateFrom, new Date()) : 0;
        const maxDays = differenceInDays(customDateTo, new Date());
        params = {
          ...params,
          timeframe: 'custom',
          min_days: Math.max(0, minDays),
          max_days: Math.max(1, maxDays)
        };
      } else {
        params.timeframe = timeframe;
      }
      
      const response = await axios.get(`${API}/daily-picks`, {
        withCredentials: true,
        params
      });
      setPicks(response.data.picks || []);
      setSummary({
        count: response.data.count,
        totalStake: response.data.total_recommended_stake,
        totalProfit: response.data.total_potential_profit,
        date: response.data.date
      });
    } catch (error) {
      toast.error('Failed to fetch picks');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPicks();
  }, [timeframe, customDateTo]);

  const createTicket = async (pick) => {
    try {
      await axios.post(`${API}/tickets`, null, {
        withCredentials: true,
        params: {
          market_id: pick.market_id,
          stake: pick.recommended_stake
        }
      });
      toast.success('Trade ticket created!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create ticket');
    }
  };

  const recordBet = async (pick, stake) => {
    try {
      await axios.post(`${API}/history/record`, null, {
        withCredentials: true,
        params: {
          market_id: pick.market_id,
          stake: stake,
          entry_price: pick.no_price
        }
      });
      toast.success('Bet recorded! Track it in History.');
    } catch (error) {
      toast.error('Failed to record bet');
    }
  };

  const formatCurrency = (value) => `€${Math.round(value || 0).toLocaleString()}`;
  const formatTime = (days) => {
    if (days < 1) return `${Math.round(days * 24)}h`;
    if (days < 2) return `${Math.round(days * 24)}h`;
    return `${Math.round(days)}d`;
  };

  const toggleExpand = (marketId) => {
    setExpandedPick(expandedPick === marketId ? null : marketId);
  };

  return (
    <div className="space-y-6" data-testid="opportunities-page">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Daily Picks</h1>
          <p className="text-sm text-muted-foreground mt-1">
            The easiest near-certain NO bets to win
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Wallet Connect */}
          {isConnected ? (
            <Button variant="outline" size="sm" className="gap-2">
              <Wallet className="w-4 h-4 text-green-500" />
              <span className="font-mono">{formatAddress(address)}</span>
              {!isPolygon && (
                <Badge variant="destructive" className="text-xs">Wrong Network</Badge>
              )}
            </Button>
          ) : (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => connect('metamask')}
              data-testid="connect-wallet"
            >
              <Wallet className="w-4 h-4 mr-2" />
              Connect Wallet
            </Button>
          )}
          <Button onClick={fetchPicks} variant="outline" size="sm" data-testid="refresh-picks">
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Timeframe Selector */}
      <div className="flex flex-wrap gap-2 items-center">
        {timeframes.map((tf) => (
          <Button
            key={tf.value}
            variant={timeframe === tf.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setTimeframe(tf.value);
              if (tf.value === 'custom') {
                setShowCustomPicker(true);
              }
            }}
            className="gap-2"
            data-testid={`timeframe-${tf.value}`}
          >
            {tf.value === 'custom' ? <CalendarIcon className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
            {tf.label}
          </Button>
        ))}

        {/* Custom Date Picker */}
        {timeframe === 'custom' && (
          <Popover open={showCustomPicker} onOpenChange={setShowCustomPicker}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <CalendarIcon className="w-4 h-4" />
                {customDateTo ? format(customDateTo, 'MMM dd, yyyy') : 'Select date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <div className="p-4 space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs">Resolution by (max)</Label>
                  <Calendar
                    mode="single"
                    selected={customDateTo}
                    onSelect={(date) => {
                      setCustomDateTo(date);
                      setShowCustomPicker(false);
                    }}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </div>
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>

      {/* Summary */}
      {summary && !loading && (
        <div className="grid grid-cols-3 gap-4">
          <div className="terminal-card p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Picks Found</p>
            <p className="text-2xl font-mono font-bold mt-1">{summary.count}</p>
          </div>
          <div className="terminal-card p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Stake</p>
            <p className="text-2xl font-mono font-bold mt-1">{formatCurrency(summary.totalStake)}</p>
          </div>
          <div className="terminal-card p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Potential Profit</p>
            <p className="text-2xl font-mono font-bold text-green-500 mt-1">{formatCurrency(summary.totalProfit)}</p>
          </div>
        </div>
      )}

      {/* Picks List */}
      <div className="space-y-4">
        {loading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-48 rounded-sm" />
          ))
        ) : picks.length === 0 ? (
          <div className="terminal-card p-12 text-center">
            <AlertTriangle className="w-12 h-12 mx-auto text-yellow-500 mb-4" />
            <h3 className="font-heading font-semibold mb-2">No Picks for This Timeframe</h3>
            <p className="text-sm text-muted-foreground">
              No near-certain NO bets found resolving in this period. Try a longer timeframe or custom dates.
            </p>
          </div>
        ) : (
          picks.map((pick, index) => (
            <Card 
              key={pick.market_id} 
              className={`terminal-card overflow-hidden ${index === 0 ? 'border-green-500/50' : ''}`}
              data-testid={`pick-${pick.market_id}`}
            >
              <CardContent className="p-0">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-border/50">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-sm flex items-center justify-center font-mono font-bold ${
                      index === 0 ? 'bg-green-500 text-black' : 'bg-muted text-muted-foreground'
                    }`}>
                      {index + 1}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs capitalize">
                        {pick.category}
                      </Badge>
                      <span className={`risk-flag ${pick.tail_risk_flag}`}>
                        {pick.tail_risk_flag}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span className="font-mono">{formatTime(pick.days_to_resolution)}</span>
                    <span className="text-muted-foreground">to resolution</span>
                  </div>
                </div>

                {/* Main Content */}
                <div className="p-4">
                  <h3 className="font-medium text-lg mb-4">{pick.question}</h3>
                  
                  {/* Key Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div className="bg-red-500/10 p-3 rounded-sm">
                      <p className="text-xs text-muted-foreground">YES Price</p>
                      <p className="text-xl font-mono text-red-500">${pick.yes_price.toFixed(3)}</p>
                      <p className="text-xs text-muted-foreground">{(pick.yes_price * 100).toFixed(1)}% chance</p>
                    </div>
                    <div className="bg-green-500/10 p-3 rounded-sm">
                      <p className="text-xs text-muted-foreground">NO Price (Buy)</p>
                      <p className="text-xl font-mono text-green-500">${pick.no_price.toFixed(3)}</p>
                      <p className="text-xs text-muted-foreground">{(pick.model_prob_no * 100).toFixed(1)}% win chance</p>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-sm">
                      <p className="text-xs text-muted-foreground">Suggested Stake</p>
                      <p className="text-xl font-mono">{formatCurrency(pick.recommended_stake)}</p>
                    </div>
                    <div className="bg-green-500/10 p-3 rounded-sm">
                      <p className="text-xs text-muted-foreground">Potential Profit</p>
                      <p className="text-xl font-mono text-green-500">+{formatCurrency(pick.potential_profit)}</p>
                    </div>
                  </div>

                  {/* Why This is a Winner */}
                  <div className="bg-muted/30 p-4 rounded-sm mb-4">
                    <div className="flex items-start gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-green-500 mb-1">Why this is likely to win:</p>
                        <p className="text-sm text-muted-foreground">{pick.win_explanation}</p>
                      </div>
                    </div>
                  </div>

                  {/* Confidence Bar */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-muted-foreground">Confidence Score</span>
                      <span className="font-mono">{Math.round(pick.confidence_score)}/100</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all ${
                          pick.confidence_score >= 70 ? 'bg-green-500' :
                          pick.confidence_score >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${pick.confidence_score}%` }}
                      />
                    </div>
                  </div>

                  {/* Expand for Calculator */}
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => toggleExpand(pick.market_id)}
                    className="w-full mb-4"
                    data-testid={`toggle-calculator-${pick.market_id}`}
                  >
                    <Calculator className="w-4 h-4 mr-2" />
                    Profit Calculator
                    {expandedPick === pick.market_id ? (
                      <ChevronUp className="w-4 h-4 ml-2" />
                    ) : (
                      <ChevronDown className="w-4 h-4 ml-2" />
                    )}
                  </Button>

                  {/* Calculator (Expanded) */}
                  {expandedPick === pick.market_id && (
                    <div className="mb-4">
                      <ProfitCalculator 
                        noPrice={pick.no_price}
                        modelProbNo={pick.model_prob_no}
                        defaultStake={pick.recommended_stake}
                        onStakeChange={(stake) => {
                          // Could update recommended stake
                        }}
                      />
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <Button 
                      onClick={() => createTicket(pick)}
                      className="flex-1"
                      data-testid={`create-ticket-${pick.market_id}`}
                    >
                      <Ticket className="w-4 h-4 mr-2" />
                      Create Trade Ticket
                    </Button>
                    {pick.polymarket_url && (
                      <a 
                        href={pick.polymarket_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        onClick={() => recordBet(pick, pick.recommended_stake)}
                      >
                        <Button variant="outline">
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Bet on Polymarket
                        </Button>
                      </a>
                    )}
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => recordBet(pick, pick.recommended_stake)}
                      title="Record this bet in history"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Disclaimer */}
      <div className="terminal-card p-4 border-yellow-500/20">
        <div className="flex items-start gap-2 text-sm">
          <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div className="text-muted-foreground">
            <strong className="text-yellow-500">Risk Notice:</strong> These are model-based recommendations, not guaranteed outcomes. 
            "Near-certain" refers to our probability estimate. Black swan events can occur. 
            Never invest more than you can afford to lose.
          </div>
        </div>
      </div>
    </div>
  );
};

export default Opportunities;
