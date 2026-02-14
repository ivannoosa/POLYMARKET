import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API, useAuth, useTheme } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { 
  User, 
  Palette, 
  DollarSign, 
  Shield,
  Save
} from 'lucide-react';
import { toast } from 'sonner';

const Settings = () => {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState({
    risk_profile: 'balanced',
    bankroll: 10000,
    target_daily_profit: 500
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/settings`, { withCredentials: true });
      setSettings(response.data);
      if (response.data.theme) {
        setTheme(response.data.theme);
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/settings`, {
        risk_profile: settings.risk_profile,
        bankroll: settings.bankroll,
        target_daily_profit: settings.target_daily_profit
      }, { withCredentials: true });
      toast.success('Settings saved');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateTheme = async (newTheme) => {
    setTheme(newTheme);
    try {
      await axios.put(`${API}/settings/theme`, null, {
        withCredentials: true,
        params: { theme: newTheme }
      });
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4" data-testid="settings-loading">
        <div className="skeleton h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="settings-page">
      {/* Header */}
      <div>
        <h1 className="font-heading text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure your trading preferences
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile */}
        <Card className="terminal-card">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <User className="w-4 h-4" />
              Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              {user?.picture && (
                <img 
                  src={user.picture} 
                  alt={user.name} 
                  className="w-16 h-16 rounded-full"
                />
              )}
              <div>
                <p className="font-medium">{user?.name}</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="terminal-card">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Palette className="w-4 h-4" />
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Theme</Label>
              <div className="flex gap-2">
                <Button
                  variant={theme === 'dark' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateTheme('dark')}
                  data-testid="theme-dark"
                >
                  Dark
                </Button>
                <Button
                  variant={theme === 'light' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateTheme('light')}
                  data-testid="theme-light"
                >
                  Light
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Capital */}
        <Card className="terminal-card">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Capital Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="bankroll">Bankroll (€)</Label>
              <Input
                id="bankroll"
                type="number"
                value={settings.bankroll}
                onChange={(e) => setSettings({ ...settings, bankroll: parseInt(e.target.value) || 0 })}
                data-testid="bankroll-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="target">Daily Profit Target (€)</Label>
              <Input
                id="target"
                type="number"
                value={settings.target_daily_profit}
                onChange={(e) => setSettings({ ...settings, target_daily_profit: parseInt(e.target.value) || 0 })}
                data-testid="target-input"
              />
            </div>
          </CardContent>
        </Card>

        {/* Risk Profile */}
        <Card className="terminal-card">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Risk Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Trading Profile</Label>
              <Select
                value={settings.risk_profile}
                onValueChange={(value) => setSettings({ ...settings, risk_profile: value })}
              >
                <SelectTrigger data-testid="profile-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="conservative">Conservative</SelectItem>
                  <SelectItem value="balanced">Balanced</SelectItem>
                  <SelectItem value="aggressive">Aggressive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="p-3 bg-muted/30 rounded-sm text-sm">
              {settings.risk_profile === 'conservative' && (
                <p>Strict thresholds, lower stake sizes, focus on capital preservation.</p>
              )}
              {settings.risk_profile === 'balanced' && (
                <p>Moderate thresholds balancing risk and return. Default configuration.</p>
              )}
              {settings.risk_profile === 'aggressive' && (
                <p>Relaxed thresholds, higher stake sizes, seeking maximum returns.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={saveSettings} disabled={saving} data-testid="save-settings">
          <Save className="w-4 h-4 mr-2" />
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
};

export default Settings;
