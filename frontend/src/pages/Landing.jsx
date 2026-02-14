import React from 'react';
import { useAuth } from '../App';
import { Button } from '../components/ui/button';
import { Shield, TrendingDown, BarChart3, Lock, Zap } from 'lucide-react';

const Landing = () => {
  const { user, login } = useAuth();

  if (user) {
    window.location.href = '/dashboard';
    return null;
  }

  return (
    <div className="min-h-screen bg-background" data-testid="landing-page">
      {/* Hero Section */}
      <div className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Shield className="w-12 h-12 text-green-500" />
            <h1 className="font-heading text-4xl md:text-5xl font-bold tracking-tight">
              Negative Certainty
            </h1>
          </div>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Professional prediction market trading focused on near-certain NO outcomes. 
            Systematic, disciplined, mathematically justified.
          </p>
          
          <Button 
            onClick={login}
            className="btn-terminal text-lg px-8 py-6"
            data-testid="get-started-btn"
          >
            Get Started with Google
          </Button>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-20">
          <div className="bento-cell">
            <TrendingDown className="w-8 h-8 text-green-500 mb-3" />
            <h3 className="font-heading font-semibold mb-2">Near-Certain Bets</h3>
            <p className="text-sm text-muted-foreground">
              Target markets where NO probability exceeds 99%. Minimize risk, maximize consistency.
            </p>
          </div>
          
          <div className="bento-cell">
            <BarChart3 className="w-8 h-8 text-blue-500 mb-3" />
            <h3 className="font-heading font-semibold mb-2">Bayesian Scoring</h3>
            <p className="text-sm text-muted-foreground">
              Advanced probability models with category-specific base rates and liquidity adjustments.
            </p>
          </div>
          
          <div className="bento-cell">
            <Lock className="w-8 h-8 text-yellow-500 mb-3" />
            <h3 className="font-heading font-semibold mb-2">AI Risk Detection</h3>
            <p className="text-sm text-muted-foreground">
              GPT-powered narrative risk analysis detects black swan scenarios before they happen.
            </p>
          </div>
          
          <div className="bento-cell">
            <Zap className="w-8 h-8 text-purple-500 mb-3" />
            <h3 className="font-heading font-semibold mb-2">Kelly Sizing</h3>
            <p className="text-sm text-muted-foreground">
              Fractional Kelly criterion with position limits and correlation controls.
            </p>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="terminal-card">
          <div className="terminal-header">
            <span className="text-xs font-mono text-muted-foreground">IMPORTANT DISCLAIMER</span>
          </div>
          <div className="terminal-body text-sm text-muted-foreground">
            <p className="mb-2">
              <strong className="text-foreground">No Guaranteed Profits.</strong> This system provides analysis tools and trading recommendations based on mathematical models. 
              Past performance does not guarantee future results.
            </p>
            <p className="mb-2">
              <strong className="text-foreground">Risk of Loss.</strong> All trading involves risk. The "near-certain" designation refers to model probability estimates, 
              not guaranteed outcomes. Black swan events can and do occur.
            </p>
            <p>
              <strong className="text-foreground">Capital Preservation Priority.</strong> This system is designed to prioritize risk limits over growth. 
              Always trade within your means and never risk more than you can afford to lose.
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border py-6 text-center text-sm text-muted-foreground">
        <p>Built for disciplined traders. Real-time data from Polymarket.</p>
      </footer>
    </div>
  );
};

export default Landing;
