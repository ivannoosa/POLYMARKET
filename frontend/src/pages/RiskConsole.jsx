import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
import { 
  Shield, 
  AlertTriangle, 
  Power,
  RefreshCw,
  TrendingUp,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';

const RiskConsole = () => {
  const [riskHealth, setRiskHealth] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [riskRes, settingsRes] = await Promise.all([
        axios.get(`${API}/risk/health`, { withCredentials: true }),
        axios.get(`${API}/settings`, { withCredentials: true })
      ]);
      setRiskHealth(riskRes.data);
      setSettings(settingsRes.data);
    } catch (error) {
      toast.error('Failed to load risk data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const toggleKillSwitch = async (enabled) => {
    try {
      await axios.post(`${API}/risk/kill-switch`, null, {
        withCredentials: true,
        params: { enabled }
      });
      toast.success(enabled ? 'Kill switch activated' : 'Kill switch deactivated');
      fetchData();
    } catch (error) {
      toast.error('Failed to toggle kill switch');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4" data-testid="risk-console-loading">
        <div className="skeleton h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-48" />
          ))}
        </div>
      </div>
    );
  }

  const tailRiskColor = 
    riskHealth?.tail_risk_index >= 60 ? 'text-red-500' :
    riskHealth?.tail_risk_index >= 30 ? 'text-yellow-500' : 'text-green-500';

  return (
    <div className="space-y-6" data-testid="risk-console">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Risk Console</h1>
          <p className="text-sm text-muted-foreground">
            Monitor and control trading risk
          </p>
        </div>
        <Button onClick={fetchData} variant="outline" size="sm" data-testid="refresh-risk">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Kill Switch */}
      <div className={`terminal-card ${settings?.kill_switch_enabled ? 'border-red-500' : ''}`}>
        <div className="terminal-header">
          <div className="flex items-center gap-2">
            <Power className={`w-4 h-4 ${settings?.kill_switch_enabled ? 'text-red-500' : ''}`} />
            <span className="text-sm font-medium">Kill Switch</span>
          </div>
          <Switch
            checked={settings?.kill_switch_enabled || false}
            onCheckedChange={toggleKillSwitch}
            data-testid="kill-switch-toggle"
          />
        </div>
        <div className="terminal-body">
          <p className="text-sm text-muted-foreground">
            {settings?.kill_switch_enabled ? (
              <span className="text-red-500 font-medium">
                ACTIVE - All trading is disabled. No new tickets can be created.
              </span>
            ) : (
              'Enable to immediately halt all trading activity. Use in emergencies or when risk thresholds are breached.'
            )}
          </p>
        </div>
      </div>

      {/* Risk Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Tail Risk Index */}
        <Card className="terminal-card" data-testid="tail-risk-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Tail Risk Index
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className={`text-5xl font-mono font-bold ${tailRiskColor}`}>
                {riskHealth?.tail_risk_index || 0}
              </span>
              <span className="text-muted-foreground">/ 100</span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {riskHealth?.tail_risk_index >= 60 
                ? 'High risk - consider reducing exposure'
                : riskHealth?.tail_risk_index >= 30
                ? 'Moderate risk - monitor closely'
                : 'Low risk - within acceptable limits'}
            </p>
            <div className="mt-4 h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all ${
                  riskHealth?.tail_risk_index >= 60 ? 'bg-red-500' :
                  riskHealth?.tail_risk_index >= 30 ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${riskHealth?.tail_risk_index || 0}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* System Status */}
        <Card className="terminal-card" data-testid="system-status-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              System Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Kill Switch</span>
              <Badge variant={settings?.kill_switch_enabled ? 'destructive' : 'secondary'}>
                {settings?.kill_switch_enabled ? 'Triggered' : 'Disabled'}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Cooldown</span>
              <Badge variant={riskHealth?.cooldown_status === 'active' ? 'warning' : 'secondary'}>
                {riskHealth?.cooldown_status || 'Inactive'}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Profile</span>
              <Badge variant="outline" className="capitalize">
                {settings?.risk_profile || 'balanced'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Cooldown Timer */}
        <Card className="terminal-card" data-testid="cooldown-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Cooldown Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {settings?.cooldown_active ? (
              <div>
                <p className="text-2xl font-mono text-yellow-500">Active</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Cooldown triggered after recent loss. Kelly multiplier reduced.
                </p>
              </div>
            ) : (
              <div>
                <p className="text-2xl font-mono text-green-500">Clear</p>
                <p className="text-xs text-muted-foreground mt-2">
                  No active cooldown. Trading at normal capacity.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Correlation Warnings */}
      <div className="terminal-card">
        <div className="terminal-header">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-yellow-500" />
            <span className="text-sm font-medium">Correlation Warnings</span>
          </div>
          <Badge variant="outline">{riskHealth?.correlation_warnings?.length || 0} warnings</Badge>
        </div>
        <div className="terminal-body">
          {riskHealth?.correlation_warnings?.length > 0 ? (
            <div className="space-y-2">
              {riskHealth.correlation_warnings.map((warning, i) => (
                <div key={i} className="flex items-start gap-2 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-sm">
                  <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
                  <span className="text-sm">{warning}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="status-dot active" />
              No correlation warnings. Exposure is well-diversified.
            </div>
          )}
        </div>
      </div>

      {/* Risk Governance Rules */}
      <div className="terminal-card">
        <div className="terminal-header">
          <span className="text-sm font-medium">Active Risk Governance Rules</span>
        </div>
        <div className="terminal-body">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-3 bg-muted/30 rounded-sm">
              <p className="text-muted-foreground mb-1">Max Stake per Market</p>
              <p className="font-mono">2% of bankroll</p>
            </div>
            <div className="p-3 bg-muted/30 rounded-sm">
              <p className="text-muted-foreground mb-1">Max Daily Deployment</p>
              <p className="font-mono">10% of bankroll</p>
            </div>
            <div className="p-3 bg-muted/30 rounded-sm">
              <p className="text-muted-foreground mb-1">Max Category Exposure</p>
              <p className="font-mono">5% of bankroll</p>
            </div>
            <div className="p-3 bg-muted/30 rounded-sm">
              <p className="text-muted-foreground mb-1">Kelly Multiplier</p>
              <p className="font-mono">0.25 (fractional)</p>
            </div>
            <div className="p-3 bg-muted/30 rounded-sm">
              <p className="text-muted-foreground mb-1">Min Model P(NO)</p>
              <p className="font-mono">99.5%</p>
            </div>
            <div className="p-3 bg-muted/30 rounded-sm">
              <p className="text-muted-foreground mb-1">Min EV%</p>
              <p className="font-mono">0.30%</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiskConsole;
