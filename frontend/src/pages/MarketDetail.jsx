import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { 
  ArrowLeft, 
  ExternalLink, 
  RefreshCw, 
  Ticket,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Brain
} from 'lucide-react';
import { toast } from 'sonner';

const MarketDetail = () => {
  const { marketId } = useParams();
  const [market, setMarket] = useState(null);
  const [narrativeRisk, setNarrativeRisk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzingRisk, setAnalyzingRisk] = useState(false);

  const fetchMarket = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/markets/${marketId}`, {
        withCredentials: true
      });
      setMarket(response.data);
    } catch (error) {
      toast.error('Failed to fetch market');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const analyzeNarrativeRisk = async () => {
    setAnalyzingRisk(true);
    try {
      const response = await axios.post(`${API}/risk/narrative/${marketId}`, {}, {
        withCredentials: true
      });
      setNarrativeRisk(response.data);
      toast.success('Risk analysis complete');
    } catch (error) {
      toast.error('Failed to analyze risk');
      console.error(error);
    } finally {
      setAnalyzingRisk(false);
    }
  };

  const createTicket = async () => {
    try {
      await axios.post(`${API}/tickets`, null, {
        withCredentials: true,
        params: {
          market_id: marketId,
          stake: market.scoring.recommended_stake
        }
      });
      toast.success('Trade ticket created');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create ticket');
    }
  };

  useEffect(() => {
    fetchMarket();
  }, [marketId]);

  const formatPercent = (value) => `${((value || 0) * 100).toFixed(3)}%`;
  const formatPrice = (value) => `$${(value || 0).toFixed(4)}`;
  const formatCurrency = (value) => `€${Math.round(value || 0)}`;

  if (loading) {
    return (
      <div className="space-y-4" data-testid="market-detail-loading">
        <div className="skeleton h-8 w-64" />
        <div className="skeleton h-64" />
      </div>
    );
  }

  if (!market) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Market not found</p>
        <Link to="/opportunities">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Opportunities
          </Button>
        </Link>
      </div>
    );
  }

  const { market: m, scoring: s, orderbook } = market;

  return (
    <div className="space-y-6" data-testid="market-detail">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link to="/opportunities" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-2">
            <ArrowLeft className="w-4 h-4" /> Back to Opportunities
          </Link>
          <h1 className="font-heading text-xl font-bold max-w-3xl">{m.question}</h1>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="secondary" className="capitalize">{s.category?.value || 'unknown'}</Badge>
            {s.passes_thresholds ? (
              <Badge className="bg-green-500/10 text-green-500 border-green-500/20">
                <CheckCircle className="w-3 h-3 mr-1" /> Passes Thresholds
              </Badge>
            ) : (
              <Badge className="bg-red-500/10 text-red-500 border-red-500/20">
                <XCircle className="w-3 h-3 mr-1" /> Below Thresholds
              </Badge>
            )}
            <span className={`risk-flag ${s.tail_risk_flag}`}>
              {s.tail_risk_flag} risk
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={fetchMarket} variant="outline" size="sm">
            <RefreshCw className="w-4 h-4" />
          </Button>
          {m.polymarket_url && (
            <a href={m.polymarket_url} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm">
                <ExternalLink className="w-4 h-4 mr-2" /> View on Polymarket
              </Button>
            </a>
          )}
        </div>
      </div>

      {/* Description */}
      {m.description && (
        <div className="terminal-card">
          <div className="terminal-body text-sm text-muted-foreground">
            {m.description}
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Prices */}
        <Card className="terminal-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Market Prices</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-red-500/10 rounded-sm border border-red-500/20">
                <p className="text-xs text-muted-foreground">YES Price</p>
                <p className="text-2xl font-mono text-red-500">{formatPrice(m.yes_price)}</p>
              </div>
              <div className="p-4 bg-green-500/10 rounded-sm border border-green-500/20">
                <p className="text-xs text-muted-foreground">NO Price</p>
                <p className="text-2xl font-mono text-green-500">{formatPrice(m.no_price)}</p>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Spread</span>
                <span className="font-mono">{formatPercent(m.spread)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Volume</span>
                <span className="font-mono">${Math.round(m.volume || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Liquidity</span>
                <span className="font-mono">${Math.round(m.liquidity || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Resolution</span>
                <span className="font-mono">{s.days_to_resolution?.toFixed(1)}d</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Model Scoring */}
        <Card className="terminal-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Model Scoring</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Implied P(NO)</p>
                <p className="text-xl font-mono">{formatPercent(s.implied_prob_no)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Model P(NO)</p>
                <p className="text-xl font-mono text-green-500">{formatPercent(s.model_prob_no)}</p>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Edge</span>
                <span className={`font-mono ${s.edge > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {formatPercent(s.edge)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">EV (Gross)</span>
                <span className="font-mono">{formatCurrency(s.ev_gross)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">EV (Net)</span>
                <span className={`font-mono ${s.ev_net > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {formatCurrency(s.ev_net)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">EV %</span>
                <span className={`font-mono ${s.ev_percent > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {formatPercent(s.ev_percent)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Confidence</span>
                <span className="font-mono">{Math.round(s.confidence_score)}/100</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Position Sizing */}
        <Card className="terminal-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Position Sizing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-muted-foreground">Recommended Stake</p>
              <p className="text-2xl font-mono text-green-500">{formatCurrency(s.recommended_stake)}</p>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Kelly Fraction</span>
                <span className="font-mono">{formatPercent(s.kelly_fraction)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Adjusted Fraction</span>
                <span className="font-mono">{formatPercent(s.recommended_stake_fraction)}</span>
              </div>
            </div>
            
            <div className="pt-4 space-y-2">
              <Button 
                className="w-full"
                onClick={createTicket}
                disabled={!s.passes_thresholds}
                data-testid="create-ticket-btn"
              >
                <Ticket className="w-4 h-4 mr-2" />
                Create Trade Ticket
              </Button>
              {m.polymarket_url && (
                <a href={m.polymarket_url} target="_blank" rel="noopener noreferrer" className="block">
                  <Button variant="outline" className="w-full">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Trade on Polymarket
                  </Button>
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rejection Reasons */}
      {s.rejection_reasons?.length > 0 && (
        <div className="terminal-card border-yellow-500/20">
          <div className="terminal-header">
            <span className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-yellow-500" />
              Threshold Failures
            </span>
          </div>
          <div className="terminal-body">
            <ul className="space-y-1 text-sm">
              {s.rejection_reasons.map((reason, i) => (
                <li key={i} className="text-yellow-500 font-mono">• {reason}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Orderbook */}
      {orderbook && (
        <div className="terminal-card">
          <div className="terminal-header">
            <span className="text-sm font-medium">Orderbook (NO)</span>
            <span className="text-xs font-mono text-muted-foreground">
              Spread: {formatPercent(orderbook.spread)} | Depth: ${Math.round(orderbook.depth_bid + orderbook.depth_ask)}
            </span>
          </div>
          <div className="terminal-body">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground mb-2">Bids</p>
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="text-muted-foreground">
                      <th className="text-left">Price</th>
                      <th className="text-right">Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderbook.bids?.slice(0, 5).map((level, i) => (
                      <tr key={i} className="text-green-500">
                        <td>{formatPrice(level.price)}</td>
                        <td className="text-right">${Math.round(level.size)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-2">Asks</p>
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="text-muted-foreground">
                      <th className="text-left">Price</th>
                      <th className="text-right">Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderbook.asks?.slice(0, 5).map((level, i) => (
                      <tr key={i} className="text-red-500">
                        <td>{formatPrice(level.price)}</td>
                        <td className="text-right">${Math.round(level.size)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Narrative Risk Analysis */}
      <div className="terminal-card">
        <div className="terminal-header">
          <span className="text-sm font-medium flex items-center gap-2">
            <Brain className="w-4 h-4" />
            AI Narrative Risk Analysis
          </span>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={analyzeNarrativeRisk}
            disabled={analyzingRisk}
            data-testid="analyze-risk-btn"
          >
            {analyzingRisk ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              'Run Analysis'
            )}
          </Button>
        </div>
        <div className="terminal-body">
          {narrativeRisk ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Risk Score</p>
                  <p className={`text-2xl font-mono ${
                    narrativeRisk.risk_score >= 60 ? 'text-red-500' :
                    narrativeRisk.risk_score >= 30 ? 'text-yellow-500' : 'text-green-500'
                  }`}>
                    {narrativeRisk.risk_score}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Risk Label</p>
                  <span className={`risk-flag ${narrativeRisk.risk_label}`}>
                    {narrativeRisk.risk_label}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Action</p>
                  <Badge variant={
                    narrativeRisk.recommended_action === 'proceed' ? 'secondary' :
                    narrativeRisk.recommended_action === 'reduce_stake' ? 'warning' : 'destructive'
                  }>
                    {narrativeRisk.recommended_action}
                  </Badge>
                </div>
              </div>
              
              <div>
                <p className="text-xs text-muted-foreground mb-2">Explanation</p>
                <p className="text-sm">{narrativeRisk.explanation}</p>
              </div>
              
              {narrativeRisk.drivers?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Risk Drivers</p>
                  <div className="space-y-2">
                    {narrativeRisk.drivers.map((driver, i) => (
                      <div key={i} className="p-2 bg-muted/30 rounded-sm">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className={`text-xs ${
                            driver.severity === 'high' ? 'border-red-500 text-red-500' :
                            driver.severity === 'medium' ? 'border-yellow-500 text-yellow-500' : ''
                          }`}>
                            {driver.severity}
                          </Badge>
                          <span className="font-medium text-sm">{driver.factor}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{driver.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Click "Run Analysis" to perform AI-powered narrative risk detection for this market.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default MarketDetail;
