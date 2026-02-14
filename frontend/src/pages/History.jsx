import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  History as HistoryIcon, 
  TrendingUp, 
  TrendingDown,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Trophy,
  Target,
  Flame,
  ExternalLink
} from 'lucide-react';
import { toast } from 'sonner';

const History = () => {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [resolveModalOpen, setResolveModalOpen] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const [historyRes, statsRes] = await Promise.all([
        axios.get(`${API}/history`, { 
          withCredentials: true,
          params: filter !== 'all' ? { status: filter } : {}
        }),
        axios.get(`${API}/history/stats`, { 
          withCredentials: true,
          params: { days: 30 }
        })
      ]);
      setHistory(historyRes.data.history || []);
      setStats(statsRes.data);
    } catch (error) {
      toast.error('Failed to fetch history');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [filter]);

  const resolveBet = async (betId, outcome) => {
    try {
      await axios.put(`${API}/history/${betId}/resolve`, null, {
        withCredentials: true,
        params: { outcome }
      });
      toast.success(`Bet marked as ${outcome === 'NO' ? 'WON' : 'LOST'}`);
      setResolveModalOpen(null);
      fetchHistory();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to resolve bet');
    }
  };

  const formatCurrency = (value) => {
    const prefix = value >= 0 ? '+' : '';
    return `${prefix}€${Math.abs(value).toFixed(2)}`;
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'won':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'lost':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'won':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">Won</Badge>;
      case 'lost':
        return <Badge className="bg-red-500/10 text-red-500 border-red-500/20">Lost</Badge>;
      default:
        return <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-6" data-testid="history-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Bet History</h1>
          <p className="text-sm text-muted-foreground">
            Track your bets and actual outcomes
          </p>
        </div>
        <Button onClick={fetchHistory} variant="outline" size="sm" data-testid="refresh-history">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <Card className="terminal-card">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-4 h-4 text-blue-500" />
                <span className="text-xs text-muted-foreground">Total Bets</span>
              </div>
              <p className="text-2xl font-mono font-bold">{stats.total_bets}</p>
            </CardContent>
          </Card>

          <Card className="terminal-card">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-2">
                <Trophy className="w-4 h-4 text-green-500" />
                <span className="text-xs text-muted-foreground">Win Rate</span>
              </div>
              <p className="text-2xl font-mono font-bold text-green-500">
                {(stats.win_rate * 100).toFixed(1)}%
              </p>
            </CardContent>
          </Card>

          <Card className="terminal-card">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-xs text-muted-foreground">Net P&L</span>
              </div>
              <p className={`text-2xl font-mono font-bold ${stats.net_pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {formatCurrency(stats.net_pnl)}
              </p>
            </CardContent>
          </Card>

          <Card className="terminal-card">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-2">
                <Flame className="w-4 h-4 text-orange-500" />
                <span className="text-xs text-muted-foreground">Current Streak</span>
              </div>
              <p className={`text-2xl font-mono font-bold ${
                stats.streak_type === 'won' ? 'text-green-500' : 
                stats.streak_type === 'lost' ? 'text-red-500' : ''
              }`}>
                {stats.current_streak} {stats.streak_type === 'won' ? 'W' : stats.streak_type === 'lost' ? 'L' : '-'}
              </p>
            </CardContent>
          </Card>

          <Card className="terminal-card">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-xs text-muted-foreground">Won/Lost</span>
              </div>
              <p className="text-2xl font-mono">
                <span className="text-green-500">{stats.won}</span>
                <span className="text-muted-foreground">/</span>
                <span className="text-red-500">{stats.lost}</span>
              </p>
            </CardContent>
          </Card>

          <Card className="terminal-card">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4" />
                <span className="text-xs text-muted-foreground">ROI</span>
              </div>
              <p className={`text-2xl font-mono font-bold ${stats.roi >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {(stats.roi * 100).toFixed(1)}%
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-2">
        {['all', 'pending', 'won', 'lost'].map((f) => (
          <Button
            key={f}
            variant={filter === f ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter(f)}
            className="capitalize"
            data-testid={`filter-${f}`}
          >
            {f}
          </Button>
        ))}
      </div>

      {/* History List */}
      <div className="space-y-3">
        {loading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-24" />
          ))
        ) : history.length === 0 ? (
          <div className="terminal-card p-12 text-center">
            <HistoryIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-heading font-semibold mb-2">No Bet History</h3>
            <p className="text-sm text-muted-foreground">
              Your recorded bets will appear here. Use "Record Bet" after placing bets on Polymarket.
            </p>
          </div>
        ) : (
          history.map((bet) => (
            <div 
              key={bet.bet_id}
              className={`terminal-card ${
                bet.status === 'won' ? 'border-green-500/30' :
                bet.status === 'lost' ? 'border-red-500/30' : ''
              }`}
              data-testid={`bet-${bet.bet_id}`}
            >
              <div className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(bet.status)}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        {getStatusBadge(bet.status)}
                        <span className="text-xs text-muted-foreground font-mono">
                          {bet.bet_id}
                        </span>
                      </div>
                      <h4 className="font-medium mb-2">{bet.question}</h4>
                      <div className="flex flex-wrap gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Stake: </span>
                          <span className="font-mono">€{bet.stake?.toFixed(2)}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Entry: </span>
                          <span className="font-mono">${bet.entry_price?.toFixed(3)}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Potential: </span>
                          <span className="font-mono text-green-500">+€{bet.potential_profit?.toFixed(2)}</span>
                        </div>
                        {bet.status !== 'pending' && (
                          <div>
                            <span className="text-muted-foreground">Actual P&L: </span>
                            <span className={`font-mono ${bet.actual_pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                              {formatCurrency(bet.actual_pnl)}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-2">
                        Placed: {new Date(bet.placed_at).toLocaleDateString()}
                        {bet.resolved_at && ` | Resolved: ${new Date(bet.resolved_at).toLocaleDateString()}`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {bet.status === 'pending' && (
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-green-500/50 text-green-500 hover:bg-green-500/10"
                          onClick={() => resolveBet(bet.bet_id, 'NO')}
                          data-testid={`resolve-won-${bet.bet_id}`}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Won
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-500/50 text-red-500 hover:bg-red-500/10"
                          onClick={() => resolveBet(bet.bet_id, 'YES')}
                          data-testid={`resolve-lost-${bet.bet_id}`}
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Lost
                        </Button>
                      </div>
                    )}
                    {bet.polymarket_url && (
                      <a href={bet.polymarket_url} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="ghost">
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default History;
