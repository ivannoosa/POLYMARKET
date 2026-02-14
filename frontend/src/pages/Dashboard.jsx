import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { 
  TrendingUp, 
  Wallet, 
  Target, 
  AlertTriangle, 
  ArrowUpRight,
  RefreshCw,
  Shield
} from 'lucide-react';
import { toast } from 'sonner';

const Dashboard = () => {
  const [dailyPlan, setDailyPlan] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [riskHealth, setRiskHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [planRes, portfolioRes, perfRes, riskRes] = await Promise.all([
        axios.get(`${API}/daily-plan`, { withCredentials: true }),
        axios.get(`${API}/portfolio`, { withCredentials: true }),
        axios.get(`${API}/performance`, { withCredentials: true }),
        axios.get(`${API}/risk/health`, { withCredentials: true })
      ]);
      
      setDailyPlan(planRes.data);
      setPortfolio(portfolioRes.data);
      setPerformance(perfRes.data);
      setRiskHealth(riskRes.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value || 0);
  };

  const formatPercent = (value) => {
    return `${((value || 0) * 100).toFixed(2)}%`;
  };

  if (loading) {
    return (
      <div className="space-y-4" data-testid="dashboard-loading">
        <div className="skeleton h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground font-mono">
            {dailyPlan?.date || new Date().toISOString().split('T')[0]}
          </p>
        </div>
        <Button onClick={fetchData} variant="outline" size="sm" data-testid="refresh-btn">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Today's Plan */}
      <div className="terminal-card">
        <div className="terminal-header">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-green-500" />
            <span className="text-sm font-medium">Today's Plan</span>
          </div>
          <Badge variant="outline" className="font-mono">
            {dailyPlan?.opportunities_count || 0} opportunities
          </Badge>
        </div>
        <div className="terminal-body">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="metric-label">Expected Profit (Base)</p>
              <p className="metric-value text-green-500 font-mono">
                {formatCurrency(dailyPlan?.expected_profit_base)}
              </p>
            </div>
            <div>
              <p className="metric-label">Weighted Expected</p>
              <p className="metric-value font-mono">
                {formatCurrency(dailyPlan?.expected_profit_weighted)}
              </p>
            </div>
            <div>
              <p className="metric-label">Target</p>
              <p className="metric-value text-muted-foreground font-mono">
                {formatCurrency(dailyPlan?.target_profit || 500)}
              </p>
            </div>
            <div>
              <p className="metric-label">Recommended Deploy</p>
              <p className="metric-value font-mono">
                {formatCurrency(dailyPlan?.recommended_deployment)}
              </p>
            </div>
          </div>

          {dailyPlan?.top_opportunities?.length > 0 && (
            <div className="mt-6">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">Top Opportunities</p>
              <div className="space-y-2">
                {dailyPlan.top_opportunities.slice(0, 3).map((opp, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-muted/30 rounded-sm">
                    <span className="text-sm truncate max-w-md">{opp.question}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm text-green-500">
                        {formatPercent(opp.ev_percent)} EV
                      </span>
                      <span className={`risk-flag ${opp.tail_risk_flag}`}>
                        {opp.tail_risk_flag}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <Link to="/opportunities" className="block mt-3">
                <Button variant="ghost" size="sm" className="w-full" data-testid="view-all-opportunities">
                  View All Opportunities <ArrowUpRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Portfolio */}
        <Card className="terminal-card" data-testid="portfolio-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              Portfolio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-muted-foreground">Total Capital</p>
                <p className="text-xl font-mono font-medium">
                  {formatCurrency(portfolio?.total_capital)}
                </p>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">At Risk</span>
                <span className="font-mono">{formatCurrency(portfolio?.capital_at_risk)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Available</span>
                <span className="font-mono text-green-500">{formatCurrency(portfolio?.available_capital)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Positions</span>
                <span className="font-mono">{portfolio?.active_positions || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance */}
        <Card className="terminal-card" data-testid="performance-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-muted-foreground">Total P&L</p>
                <p className={`text-xl font-mono font-medium ${(portfolio?.total_pnl || 0) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {formatCurrency(portfolio?.total_pnl)}
                </p>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Win Rate (30d)</span>
                <span className="font-mono">{formatPercent(performance?.win_rate_30d)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Max Drawdown</span>
                <span className="font-mono text-yellow-500">{formatPercent(performance?.max_drawdown)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Sharpe Ratio</span>
                <span className="font-mono">{(performance?.sharpe_ratio || 0).toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Risk Health */}
        <Card className="terminal-card" data-testid="risk-health-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Risk Health
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-muted-foreground">Tail Risk Index</p>
                <div className="flex items-center gap-2">
                  <p className={`text-xl font-mono font-medium ${
                    (riskHealth?.tail_risk_index || 0) > 60 ? 'text-red-500' : 
                    (riskHealth?.tail_risk_index || 0) > 30 ? 'text-yellow-500' : 'text-green-500'
                  }`}>
                    {riskHealth?.tail_risk_index || 0}
                  </p>
                  <span className="text-xs text-muted-foreground">/ 100</span>
                </div>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Kill Switch</span>
                <Badge 
                  variant={riskHealth?.kill_switch_status === 'triggered' ? 'destructive' : 'secondary'}
                  className="font-mono text-xs"
                >
                  {riskHealth?.kill_switch_status || 'disabled'}
                </Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Cooldown</span>
                <span className="font-mono">{riskHealth?.cooldown_status || 'inactive'}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Warnings */}
        <Card className="terminal-card" data-testid="warnings-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Warnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            {riskHealth?.correlation_warnings?.length > 0 ? (
              <div className="space-y-2">
                {riskHealth.correlation_warnings.map((warning, i) => (
                  <div key={i} className="text-sm text-yellow-500 flex items-start gap-2">
                    <AlertTriangle className="w-3 h-3 mt-1 flex-shrink-0" />
                    <span>{warning}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <span className="status-dot active" />
                  No active warnings
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Exposure by Category */}
      {portfolio?.exposure_by_category && Object.keys(portfolio.exposure_by_category).length > 0 && (
        <div className="terminal-card">
          <div className="terminal-header">
            <span className="text-sm font-medium">Exposure by Category</span>
          </div>
          <div className="terminal-body">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {Object.entries(portfolio.exposure_by_category).map(([category, amount]) => (
                <div key={category} className="p-3 bg-muted/30 rounded-sm">
                  <p className="text-xs text-muted-foreground capitalize">{category}</p>
                  <p className="font-mono text-sm">{formatCurrency(amount)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
