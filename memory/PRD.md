# Negative Certainty Trading System - PRD

## Original Problem Statement
Build a production-ready web app that trades Polymarket-like prediction markets using a disciplined, mathematically justified strategy focused on "near-certain NO outcomes" (negative certainty). The system targets markets where the true probability of "NO" is extremely high (e.g., absurd, physically impossible, or civilization-ending "YES" events). Target: €500/day average profit with strict risk controls.

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Recharts + shadcn/ui
- **Backend**: FastAPI + Motor (async MongoDB)
- **Database**: MongoDB
- **AI Integration**: OpenAI GPT-5.2 via emergentintegrations
- **Data Source**: Polymarket CLOB + Gamma APIs (real-time)
- **Authentication**: Emergent Google OAuth
- **Wallet**: MetaMask integration for Polygon network

## User Personas
1. **Professional Trader**: Seeks systematic approach to prediction markets with risk controls
2. **Quant Enthusiast**: Interested in Bayesian probability models and Kelly criterion
3. **Risk-Averse Investor**: Wants near-certain returns with capital preservation

## Core Requirements (Static)
- [x] Real-time market data from Polymarket
- [x] Bayesian probability scoring engine
- [x] Kelly criterion position sizing with fractional multipliers
- [x] AI-powered narrative risk detection (GPT-5.2)
- [x] Kill switch and risk governance controls
- [x] Trade ticket system with Polymarket integration
- [x] Backtesting and simulation module
- [x] Threshold optimization with profile presets
- [x] Dark/light theme support
- [x] Google OAuth authentication
- [x] Wallet connect (MetaMask)
- [x] Custom timeframe date picker
- [x] Bet history tracking with outcomes
- [x] Profit calculator per bet

## What's Been Implemented (Feb 14, 2026)

### Backend Modules
- `server.py` - Main FastAPI application with 25+ API endpoints
- `polymarket_client.py` - Real-time Polymarket CLOB/Gamma API client
- `scoring_engine.py` - Bayesian probability, EV, Kelly calculations
- `narrative_risk.py` - GPT-5.2 AI risk analysis
- `threshold_optimizer.py` - Grid search optimization
- `auth.py` - Emergent Google OAuth integration

### Frontend Pages
- Landing page with feature overview
- Dashboard with Today's Plan, Top Picks, Portfolio
- **Daily Picks** with timeframe filters and profit calculator
- Market detail with scoring breakdown and orderbook
- Risk Console with kill switch and correlation warnings
- Backtest page with equity curves and P&L charts
- Tickets page for trade order management
- **History page** for tracking bet outcomes
- Settings page with profile and theme configuration

### Key Features
1. **Daily Picks System**
   - Short list of top 5-8 actionable bets
   - Timeframe filters: Today, Tomorrow, Week, Month, Custom
   - Clear "Why this is a winner" explanations
   - Confidence score visualization

2. **Profit Calculator**
   - Input any stake amount (€50, €100, €200, €500 quick buttons)
   - Shows: If Win profit, If Lose loss, Expected Value
   - Risk/Reward ratio and break-even probability
   - Real-time calculation via API

3. **Bet History & Tracking**
   - Record bets after placing on Polymarket
   - Mark outcomes as Won/Lost when resolved
   - Stats: Win Rate, Net P&L, Current Streak, ROI
   - Filter by: All, Pending, Won, Lost

4. **Wallet Connect**
   - MetaMask integration
   - Auto-switch to Polygon network
   - Address display in sidebar

5. **Risk Management**
   - Fractional Kelly sizing with position limits
   - AI narrative risk scoring (0-100)
   - Kill switch for emergency trading halt

## Prioritized Backlog

### P0 (Critical) - Completed
- [x] Core trading terminal UI
- [x] Real-time Polymarket integration
- [x] Scoring engine with probability models
- [x] Authentication and user settings
- [x] Risk management controls
- [x] Profit calculator
- [x] Bet history tracking
- [x] Custom date filtering

### P1 (High Priority)
- [ ] WebSocket real-time price updates
- [ ] Direct Polymarket trading via wallet
- [ ] Daily email notifications with top picks
- [ ] Export trade logs to CSV

### P2 (Medium Priority)
- [ ] Historical price chart for each market
- [ ] News feed integration for narrative risk
- [ ] Correlation matrix visualization
- [ ] Mobile app version

## Next Action Items
1. Implement WebSocket for live price streaming
2. Add direct Polymarket trading integration via connected wallet
3. Build daily email notification scheduler
4. Add CSV export for trade history
