import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { 
  Play, 
  RefreshCw,
  TrendingUp,
  Target,
  AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';

const Backtest = () => {
  const [backtestResult, setBacktestResult] = useState(null);
  const [optimizationResults, setOptimizationResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [days, setDays] = useState(90);
  const [initialCapital, setInitialCapital] = useState(10000);

  const runBacktest = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/backtest/run`, null, {
        withCredentials: true,
        params: { days, initial_capital: initialCapital }
      });
      setBacktestResult(response.data);
      toast.success('Backtest complete');
    } catch (error) {
      toast.error('Failed to run backtest');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOptimization = async () => {
    setOptimizing(true);
    try {
      const response = await axios.get(`${API}/backtest/optimize`, {
        withCredentials: true
      });
      setOptimizationResults(response.data);
    } catch (error) {
      toast.error('Failed to fetch optimization');
      console.error(error);
    } finally {
      setOptimizing(false);
    }
  };

  useEffect(() => {
    fetchOptimization();
  }, []);

  const formatCurrency = (value) => `€${Math.round(value || 0).toLocaleString()}`;
  const formatPercent = (value) => `${((value || 0) * 100).toFixed(2)}%`;

  // Prepare chart data
  const equityData = backtestResult?.equity_curve?.map(([date, equity]) => ({
    date: date.split('T')[0],
    equity
  })) || [];

  const pnlData = backtestResult?.daily_pnl?.map((pnl, i) => ({
    day: i + 1,
    pnl
  })) || [];

  return (
    <div className="space-y-6" data-testid="backtest-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Backtesting</h1>
          <p className="text-sm text-muted-foreground">
            Simulate strategy performance on historical data
          </p>
        </div>
      </div>

      {/* Run Backtest */}
      <div className="terminal-card">
        <div className="terminal-header">
          <span className="text-sm font-medium">Run Simulation</span>
        </div>
        <div className="terminal-body">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-2">
              <Label htmlFor="days">Simulation Days</Label>
              <Input
                id="days"
                type="number"
                value={days}
                onChange={(e) => setDays(parseInt(e.target.value))}
                className="w-32"
                data-testid="days-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="capital">Initial Capital (€)</Label>
              <Input
                id="capital"
                type="number"
                value={initialCapital}
                onChange={(e) => setInitialCapital(parseInt(e.target.value))}
                className="w-40"
                data-testid="capital-input"
              />
            </div>
            <Button onClick={runBacktest} disabled={loading} data-testid="run-backtest-btn">
              {loading ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Play className="w-4 h-4 mr-2" />
              )}
              Run Backtest
            </Button>
          </div>
        </div>
      </div>

      {/* Backtest Results */}
      {backtestResult && (
        <>
          {/* Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <Card className="terminal-card">
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Final Capital</p>
                <p className={`text-xl font-mono ${
                  backtestResult.final_capital >= backtestResult.initial_capital ? 'text-green-500' : 'text-red-500'
                }`}>
                  {formatCurrency(backtestResult.final_capital)}
                </p>
              </CardContent>
            </Card>
            <Card className="terminal-card">
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Total P&L</p>
                <p className={`text-xl font-mono ${backtestResult.total_pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {formatCurrency(backtestResult.total_pnl)}
                </p>
              </CardContent>
            </Card>
            <Card className="terminal-card">
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Win Rate</p>
                <p className="text-xl font-mono">{formatPercent(backtestResult.win_rate)}</p>
              </CardContent>
            </Card>
            <Card className="terminal-card">
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Max Drawdown</p>
                <p className="text-xl font-mono text-yellow-500">{formatPercent(backtestResult.max_drawdown)}</p>
              </CardContent>
            </Card>
            <Card className="terminal-card">
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Sharpe Ratio</p>
                <p className="text-xl font-mono">{(backtestResult.sharpe_ratio || 0).toFixed(2)}</p>
              </CardContent>
            </Card>
            <Card className="terminal-card">
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Total Trades</p>
                <p className="text-xl font-mono">{backtestResult.total_trades}</p>
              </CardContent>
            </Card>
          </div>

          {/* Equity Curve */}
          <div className="terminal-card">
            <div className="terminal-header">
              <span className="text-sm font-medium">Equity Curve</span>
            </div>
            <div className="terminal-body">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={equityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 10, fill: '#71717A' }}
                      tickLine={{ stroke: '#27272A' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 10, fill: '#71717A' }}
                      tickFormatter={(v) => `€${v/1000}k`}
                      tickLine={{ stroke: '#27272A' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#0A0A0A', 
                        border: '1px solid #27272A',
                        borderRadius: '2px'
                      }}
                      labelStyle={{ color: '#A1A1AA' }}
                      formatter={(value) => [formatCurrency(value), 'Equity']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="equity" 
                      stroke="#22C55E" 
                      fill="#22C55E20"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Daily P&L */}
          <div className="terminal-card">
            <div className="terminal-header">
              <span className="text-sm font-medium">Daily P&L Distribution</span>
            </div>
            <div className="terminal-body">
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={pnlData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                    <XAxis 
                      dataKey="day" 
                      tick={{ fontSize: 10, fill: '#71717A' }}
                      tickLine={{ stroke: '#27272A' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 10, fill: '#71717A' }}
                      tickFormatter={(v) => `€${v}`}
                      tickLine={{ stroke: '#27272A' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#0A0A0A', 
                        border: '1px solid #27272A',
                        borderRadius: '2px'
                      }}
                      formatter={(value) => [formatCurrency(value), 'P&L']}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="pnl" 
                      stroke="#FFFFFF" 
                      strokeWidth={1}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Threshold Optimization */}
      <div className="terminal-card">
        <div className="terminal-header">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4" />
            <span className="text-sm font-medium">Threshold Optimization</span>
          </div>
          <Badge variant="outline">Target: €500/day</Badge>
        </div>
        <div className="terminal-body">
          {optimizing ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : optimizationResults ? (
            <div className="space-y-6">
              {/* Profile Recommendations */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(optimizationResults.profiles || {}).map(([profile, data]) => (
                  <Card key={profile} className="terminal-card">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm capitalize flex items-center justify-between">
                        {profile}
                        {data.target_achievable ? (
                          <Badge className="bg-green-500/10 text-green-500 border-green-500/20">
                            Achievable
                          </Badge>
                        ) : (
                          <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
                            Challenging
                          </Badge>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Expected Daily</span>
                        <span className="font-mono text-green-500">
                          {formatCurrency(data.expected_daily_profit)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Required Bankroll</span>
                        <span className="font-mono">{formatCurrency(data.required_bankroll)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Win Rate</span>
                        <span className="font-mono">{formatPercent(data.win_rate)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Max Drawdown</span>
                        <span className="font-mono">{formatPercent(data.max_drawdown)}</span>
                      </div>
                      <div className="pt-2 border-t border-border">
                        <p className="text-xs text-muted-foreground mb-1">Thresholds:</p>
                        <div className="grid grid-cols-2 gap-1 text-xs font-mono">
                          <span>P(NO) ≥ {formatPercent(data.min_model_prob_no)}</span>
                          <span>EV ≥ {formatPercent(data.min_ev_percent)}</span>
                          <span>Days ≤ {data.max_days_to_resolution}</span>
                          <span>Kelly: {data.kelly_multiplier}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Feasibility Warning */}
              <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-sm">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-yellow-500">€500/day Feasibility Analysis</p>
                    <p className="text-muted-foreground mt-1">
                      The €500/day target requires significant capital (€50,000-€100,000+) and consistent market opportunities. 
                      Actual returns depend on market availability, edge persistence, and execution quality. 
                      This analysis uses simulated data and past performance does not guarantee future results.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Loading optimization results...</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Backtest;
