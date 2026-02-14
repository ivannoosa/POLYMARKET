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
  Shield,
  Clock,
  CheckCircle,
  ExternalLink,
  Ticket
} from 'lucide-react';
import { toast } from 'sonner';

const Dashboard = () => {
  const [todayPicks, setTodayPicks] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [riskHealth, setRiskHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [picksRes, portfolioRes, riskRes] = await Promise.all([
        axios.get(`${API}/daily-picks`, { 
          withCredentials: true,
          params: { timeframe: 'month', top_n: 5 }
        }),
        axios.get(`${API}/portfolio`, { withCredentials: true }),
        axios.get(`${API}/risk/health`, { withCredentials: true })
      ]);
      
      setTodayPicks(picksRes.data.picks || []);
      setSummary({
        count: picksRes.data.count,
        totalStake: picksRes.data.total_recommended_stake,
        totalProfit: picksRes.data.total_potential_profit
      });
      setPortfolio(portfolioRes.data);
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

  const formatCurrency = (value) => `€${Math.round(value || 0).toLocaleString()}`;
  const formatTime = (days) => {
    if (days < 1) return `${Math.round(days * 24)}h`;
    return `${Math.round(days)}d`;
  };

  if (loading) {
    return (
      <div className="space-y-4" data-testid="dashboard-loading">
        <div className="skeleton h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-32" />
          ))}
        </div>
        <div className="skeleton h-64" />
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
            {new Date().toISOString().split('T')[0]}
          </p>
        </div>
        <Button onClick={fetchData} variant="outline" size="sm" data-testid="refresh-btn">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="terminal-card" data-testid="picks-card">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-green-500" />
              <span className="text-sm text-muted-foreground">Today's Picks</span>
            </div>
            <p className="text-3xl font-mono font-bold">{summary?.count || 0}</p>
            <p className="text-xs text-muted-foreground">bets found this week</p>
          </CardContent>
        </Card>

        <Card className="terminal-card" data-testid="stake-card">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="w-4 h-4 text-blue-500" />
              <span className="text-sm text-muted-foreground">Suggested Stake</span>
            </div>
            <p className="text-3xl font-mono font-bold">{formatCurrency(summary?.totalStake)}</p>
            <p className="text-xs text-muted-foreground">total deployment</p>
          </CardContent>
        </Card>

        <Card className="terminal-card" data-testid="profit-card">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-green-500" />
              <span className="text-sm text-muted-foreground">Potential Profit</span>
            </div>
            <p className="text-3xl font-mono font-bold text-green-500">+{formatCurrency(summary?.totalProfit)}</p>
            <p className="text-xs text-muted-foreground">if all picks win</p>
          </CardContent>
        </Card>

        <Card className="terminal-card" data-testid="risk-card">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4" />
              <span className="text-sm text-muted-foreground">Risk Status</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`status-dot ${
                (riskHealth?.tail_risk_index || 0) < 30 ? 'active' : 
                (riskHealth?.tail_risk_index || 0) < 60 ? 'warning' : 'danger'
              }`} />
              <p className="text-xl font-mono">
                {(riskHealth?.tail_risk_index || 0) < 30 ? 'Low Risk' : 
                 (riskHealth?.tail_risk_index || 0) < 60 ? 'Moderate' : 'High Risk'}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              Kill switch: {riskHealth?.kill_switch_status || 'disabled'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Top Picks for Today */}
      <div className="terminal-card">
        <div className="terminal-header">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span className="text-sm font-medium">Top Picks This Week</span>
          </div>
          <Link to="/opportunities">
            <Button variant="ghost" size="sm">
              View All <ArrowUpRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>
        <div className="terminal-body">
          {todayPicks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
              <p>No near-certain picks found for this week.</p>
              <p className="text-sm">Markets may not have low-probability YES outcomes right now.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayPicks.map((pick, index) => (
                <div 
                  key={pick.market_id}
                  className={`p-4 rounded-sm border ${
                    index === 0 ? 'border-green-500/50 bg-green-500/5' : 'border-border/50 bg-muted/20'
                  }`}
                  data-testid={`dashboard-pick-${pick.market_id}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`w-6 h-6 rounded-sm flex items-center justify-center text-xs font-mono font-bold ${
                          index === 0 ? 'bg-green-500 text-black' : 'bg-muted text-muted-foreground'
                        }`}>
                          {index + 1}
                        </span>
                        <Badge variant="outline" className="text-xs capitalize">{pick.category}</Badge>
                        <span className={`risk-flag ${pick.tail_risk_flag}`}>{pick.tail_risk_flag}</span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {formatTime(pick.days_to_resolution)}
                        </span>
                      </div>
                      <h4 className="font-medium mb-2">{pick.question}</h4>
                      <p className="text-sm text-muted-foreground line-clamp-2">{pick.win_explanation}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="mb-2">
                        <p className="text-xs text-muted-foreground">Profit if NO wins</p>
                        <p className="text-xl font-mono text-green-500">+{formatCurrency(pick.potential_profit)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          size="sm" 
                          onClick={() => createTicket(pick)}
                          data-testid={`quick-ticket-${pick.market_id}`}
                        >
                          <Ticket className="w-4 h-4" />
                        </Button>
                        {pick.polymarket_url && (
                          <a href={pick.polymarket_url} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="outline">
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Portfolio Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="terminal-card" data-testid="portfolio-summary">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              Your Portfolio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Capital</span>
                <span className="font-mono text-lg">{formatCurrency(portfolio?.total_capital)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Available</span>
                <span className="font-mono text-green-500">{formatCurrency(portfolio?.available_capital)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">At Risk</span>
                <span className="font-mono">{formatCurrency(portfolio?.capital_at_risk)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Active Positions</span>
                <span className="font-mono">{portfolio?.active_positions || 0}</span>
              </div>
              <div className="pt-2 border-t border-border">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total P&L</span>
                  <span className={`font-mono text-lg ${(portfolio?.total_pnl || 0) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {(portfolio?.total_pnl || 0) >= 0 ? '+' : ''}{formatCurrency(portfolio?.total_pnl)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="terminal-card" data-testid="warnings-summary">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Risk Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {riskHealth?.correlation_warnings?.length > 0 ? (
              <div className="space-y-2">
                {riskHealth.correlation_warnings.slice(0, 3).map((warning, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
                    <span className="text-yellow-500">{warning}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span>No active warnings. All systems normal.</span>
              </div>
            )}
            <Link to="/risk" className="block mt-4">
              <Button variant="outline" size="sm" className="w-full">
                Open Risk Console
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Quick Disclaimer */}
      <div className="text-xs text-muted-foreground text-center p-4 border-t border-border">
        <strong>Reminder:</strong> Model-based recommendations, not guaranteed outcomes. 
        Always verify on Polymarket before placing bets. Never risk more than you can afford to lose.
      </div>
    </div>
  );
};

export default Dashboard;
