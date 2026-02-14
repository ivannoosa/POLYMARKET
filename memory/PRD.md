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

## What's Been Implemented (Feb 14, 2026)

### Backend Modules
- `server.py` - Main FastAPI application with 20+ API endpoints
- `polymarket_client.py` - Real-time Polymarket CLOB/Gamma API client
- `scoring_engine.py` - Bayesian probability, EV, Kelly calculations
- `narrative_risk.py` - GPT-5.2 AI risk analysis
- `threshold_optimizer.py` - Grid search optimization
- `auth.py` - Emergent Google OAuth integration

### Frontend Pages
- Landing page with feature overview
- Dashboard with Today's Plan, Portfolio, Performance, Risk Health
- Opportunities feed with sortable/filterable market table
- Market detail with scoring breakdown and orderbook
- Risk Console with kill switch and correlation warnings
- Backtest page with equity curves and P&L charts
- Tickets page for trade order management
- Settings page with profile and theme configuration

### Key Features
- Real-time market scoring with category-specific base rates
- Edge calculation: P_model(NO) - P_implied(NO)
- Fractional Kelly sizing with position limits
- AI narrative risk scoring (0-100) with action recommendations
- Conservative/Balanced/Aggressive profile presets
- Kill switch for emergency trading halt
- Trade tickets with Polymarket deep links

## Prioritized Backlog

### P0 (Critical) - Completed
- [x] Core trading terminal UI
- [x] Real-time Polymarket integration
- [x] Scoring engine with probability models
- [x] Authentication and user settings
- [x] Risk management controls

### P1 (High Priority)
- [ ] WebSocket real-time price updates
- [ ] Wallet connect integration (MetaMask, WalletConnect)
- [ ] Position tracking with P&L updates
- [ ] Daily email/notification summaries
- [ ] Export trade logs to CSV

### P2 (Medium Priority)
- [ ] Historical price chart for each market
- [ ] News feed integration for narrative risk
- [ ] Correlation matrix visualization
- [ ] Advanced backtesting with custom parameters
- [ ] Mobile responsive improvements

### P3 (Low Priority)
- [ ] Multi-user portfolio comparison
- [ ] Social features (share strategies)
- [ ] API for external tools
- [ ] Chrome extension for Polymarket

## Next Action Items
1. Implement WebSocket for real-time price streaming
2. Add wallet connection for direct Polymarket trading
3. Build position tracking with live P&L updates
4. Create daily summary scheduler
5. Add CSV export functionality
