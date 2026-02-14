"""
Threshold Optimization Module
Grid search optimization for entry thresholds to maximize long-run growth
"""
import numpy as np
from typing import List, Dict, Any, Optional, Tuple
from pydantic import BaseModel, Field
from datetime import datetime, timezone
import itertools
from dataclasses import dataclass
import logging

logger = logging.getLogger(__name__)


class OptimizationResult(BaseModel):
    """Result of threshold optimization"""
    profile_name: str
    min_model_prob_no: float
    min_ev_percent: float
    max_days_to_resolution: int
    min_liquidity: float
    max_spread: float
    kelly_multiplier: float
    
    # Performance metrics
    expected_daily_profit: float
    win_rate: float
    avg_trades_per_day: float
    max_drawdown: float
    sharpe_ratio: float
    required_bankroll: float  # To achieve €500/day target
    
    # Sensitivity
    edge_fragility: float  # How much profit drops if edge shrinks 10%
    
    # Feasibility
    target_achievable: bool
    notes: str


class SimulatedTrade(BaseModel):
    """A simulated trade for backtesting"""
    market_id: str
    entry_date: datetime
    resolution_date: datetime
    no_price: float
    stake: float
    model_prob_no: float
    actual_outcome: str  # "win" or "loss"
    pnl: float


class BacktestResult(BaseModel):
    """Result of a backtest run"""
    start_date: datetime
    end_date: datetime
    initial_capital: float
    final_capital: float
    total_trades: int
    winning_trades: int
    losing_trades: int
    win_rate: float
    total_pnl: float
    daily_pnl: List[float]
    max_drawdown: float
    sharpe_ratio: float
    avg_hold_days: float
    equity_curve: List[Tuple[str, float]]  # (date, equity)


class ThresholdOptimizer:
    """
    Optimizes entry thresholds using grid search and backtesting.
    Objective: maximize expected daily profit subject to risk constraints.
    """
    
    def __init__(self, target_daily_profit: float = 500):
        self.target_daily_profit = target_daily_profit
        
        # Grid search parameter ranges
        self.param_grid = {
            "min_model_prob_no": [0.990, 0.992, 0.995, 0.997, 0.999],
            "min_ev_percent": [0.001, 0.002, 0.003, 0.005, 0.008],
            "max_days_to_resolution": [3, 7, 14, 30],
            "min_liquidity": [2000, 5000, 10000, 20000],
            "max_spread": [0.02, 0.03, 0.05],
            "kelly_multiplier": [0.15, 0.25, 0.35, 0.5]
        }
        
        # Constraints
        self.max_drawdown_constraint = 0.05  # 5%
        self.max_loss_frequency = 0.05  # 5% of trades can be losses
    
    def generate_synthetic_markets(
        self,
        num_markets: int = 1000,
        days: int = 90
    ) -> List[Dict[str, Any]]:
        """
        Generate synthetic market data for backtesting.
        Based on typical Polymarket distributions.
        """
        np.random.seed(42)  # Reproducibility
        
        markets = []
        base_date = datetime(2024, 1, 1, tzinfo=timezone.utc)
        
        for i in range(num_markets):
            # Generate YES price (most between 0.01 and 0.10 for "near-certain NO")
            yes_price = np.random.beta(1, 20) * 0.15  # Heavy toward low prices
            no_price = 1 - yes_price - np.random.uniform(0.005, 0.02)  # Small spread
            
            # Resolution time
            days_to_resolution = int(np.random.exponential(7)) + 1
            days_to_resolution = min(days_to_resolution, 60)
            
            # Liquidity follows log-normal
            liquidity = np.random.lognormal(8, 1.5)  # Mean around $3000
            
            # Volume
            volume = liquidity * np.random.uniform(1, 5)
            
            # Entry date (random within simulation period)
            entry_day = int(np.random.uniform(0, days - days_to_resolution - 1))
            entry_date = datetime(2024, 1, 1, tzinfo=timezone.utc)
            entry_date = entry_date.replace(day=1 + entry_day % 28, month=1 + entry_day // 28 % 12)
            
            # Actual outcome - based on true probability with some noise
            # "True" probability slightly better than market suggests for our edge
            true_prob_no = 0.98 + np.random.uniform(0, 0.019)
            actual_win = np.random.random() < true_prob_no
            
            markets.append({
                "market_id": f"sim_{i}",
                "question": f"Simulated market {i}",
                "yes_price": round(yes_price, 4),
                "no_price": round(no_price, 4),
                "spread": round(1 - yes_price - no_price, 4),
                "liquidity": round(liquidity, 2),
                "volume": round(volume, 2),
                "days_to_resolution": days_to_resolution,
                "entry_date": entry_date,
                "actual_win": actual_win,
                "true_prob_no": true_prob_no
            })
        
        return markets
    
    def simulate_backtest(
        self,
        markets: List[Dict[str, Any]],
        params: Dict[str, float],
        initial_capital: float = 10000
    ) -> BacktestResult:
        """
        Run a backtest with given parameters.
        """
        capital = initial_capital
        trades = []
        equity_history = [(markets[0]["entry_date"].isoformat(), capital)]
        daily_pnl = []
        
        current_day = None
        day_pnl = 0
        
        for market in sorted(markets, key=lambda m: m["entry_date"]):
            # Check if market passes thresholds
            yes_price = market["yes_price"]
            no_price = market["no_price"]
            
            # Calculate model probability (simplified)
            model_prob_no = min(0.9999, 0.99 + (1 - yes_price) * 0.005)
            
            # Calculate EV
            stake = capital * params["kelly_multiplier"] * 0.02  # Simplified sizing
            ev_percent = model_prob_no * (1 - no_price) - (1 - model_prob_no)
            ev_percent = ev_percent * (1 - 0.02)  # After fees
            
            # Apply threshold filters
            if model_prob_no < params["min_model_prob_no"]:
                continue
            if ev_percent < params["min_ev_percent"]:
                continue
            if market["days_to_resolution"] > params["max_days_to_resolution"]:
                continue
            if market["liquidity"] < params["min_liquidity"]:
                continue
            if market["spread"] > params["max_spread"]:
                continue
            
            # Execute trade
            if market["actual_win"]:
                profit = stake * (1 - no_price) * (1 - 0.02)  # Win minus fees
                outcome = "win"
            else:
                profit = -stake
                outcome = "loss"
            
            capital += profit
            
            # Track daily PnL
            trade_day = market["entry_date"].date()
            if current_day != trade_day:
                if current_day is not None:
                    daily_pnl.append(day_pnl)
                current_day = trade_day
                day_pnl = profit
            else:
                day_pnl += profit
            
            trades.append(SimulatedTrade(
                market_id=market["market_id"],
                entry_date=market["entry_date"],
                resolution_date=market["entry_date"],  # Simplified
                no_price=no_price,
                stake=stake,
                model_prob_no=model_prob_no,
                actual_outcome=outcome,
                pnl=profit
            ))
            
            equity_history.append((market["entry_date"].isoformat(), capital))
        
        # Finalize daily PnL
        if day_pnl != 0:
            daily_pnl.append(day_pnl)
        
        # Calculate metrics
        winning_trades = sum(1 for t in trades if t.actual_outcome == "win")
        losing_trades = len(trades) - winning_trades
        win_rate = winning_trades / len(trades) if trades else 0
        
        # Max drawdown
        peak = initial_capital
        max_dd = 0
        for _, equity in equity_history:
            peak = max(peak, equity)
            dd = (peak - equity) / peak
            max_dd = max(max_dd, dd)
        
        # Sharpe ratio (simplified, annualized)
        if daily_pnl:
            avg_daily = np.mean(daily_pnl)
            std_daily = np.std(daily_pnl) if len(daily_pnl) > 1 else 1
            sharpe = (avg_daily / std_daily) * np.sqrt(252) if std_daily > 0 else 0
        else:
            sharpe = 0
        
        return BacktestResult(
            start_date=markets[0]["entry_date"] if markets else datetime.now(timezone.utc),
            end_date=markets[-1]["entry_date"] if markets else datetime.now(timezone.utc),
            initial_capital=initial_capital,
            final_capital=capital,
            total_trades=len(trades),
            winning_trades=winning_trades,
            losing_trades=losing_trades,
            win_rate=win_rate,
            total_pnl=capital - initial_capital,
            daily_pnl=daily_pnl,
            max_drawdown=max_dd,
            sharpe_ratio=sharpe,
            avg_hold_days=np.mean([m["days_to_resolution"] for m in markets]) if markets else 0,
            equity_curve=equity_history
        )
    
    def run_grid_search(
        self,
        markets: Optional[List[Dict[str, Any]]] = None,
        initial_capital: float = 10000
    ) -> List[OptimizationResult]:
        """
        Run grid search over parameter combinations.
        Returns top configurations for each risk profile.
        """
        if markets is None:
            markets = self.generate_synthetic_markets()
        
        results = []
        
        # Generate all parameter combinations
        param_names = list(self.param_grid.keys())
        param_values = list(self.param_grid.values())
        
        for combination in itertools.product(*param_values):
            params = dict(zip(param_names, combination))
            
            try:
                backtest = self.simulate_backtest(markets, params, initial_capital)
                
                # Skip if no trades
                if backtest.total_trades == 0:
                    continue
                
                # Check constraints
                if backtest.max_drawdown > self.max_drawdown_constraint:
                    continue
                
                loss_rate = backtest.losing_trades / backtest.total_trades if backtest.total_trades > 0 else 1
                if loss_rate > self.max_loss_frequency:
                    continue
                
                # Calculate expected daily profit
                days = (backtest.end_date - backtest.start_date).days or 1
                expected_daily = backtest.total_pnl / days
                
                # Required bankroll for €500/day target
                if expected_daily > 0:
                    scaling_factor = self.target_daily_profit / expected_daily
                    required_bankroll = initial_capital * scaling_factor
                else:
                    required_bankroll = float('inf')
                
                # Edge fragility (how much profit drops if edge shrinks)
                edge_fragility = 0.3  # Placeholder - would need sensitivity analysis
                
                # Determine profile type
                if params["min_model_prob_no"] >= 0.997 and params["kelly_multiplier"] <= 0.2:
                    profile_name = "conservative"
                elif params["min_model_prob_no"] >= 0.992 and params["kelly_multiplier"] >= 0.35:
                    profile_name = "aggressive"
                else:
                    profile_name = "balanced"
                
                results.append(OptimizationResult(
                    profile_name=profile_name,
                    min_model_prob_no=params["min_model_prob_no"],
                    min_ev_percent=params["min_ev_percent"],
                    max_days_to_resolution=params["max_days_to_resolution"],
                    min_liquidity=params["min_liquidity"],
                    max_spread=params["max_spread"],
                    kelly_multiplier=params["kelly_multiplier"],
                    expected_daily_profit=expected_daily,
                    win_rate=backtest.win_rate,
                    avg_trades_per_day=backtest.total_trades / days,
                    max_drawdown=backtest.max_drawdown,
                    sharpe_ratio=backtest.sharpe_ratio,
                    required_bankroll=required_bankroll,
                    edge_fragility=edge_fragility,
                    target_achievable=required_bankroll < 500000,
                    notes=f"Based on {backtest.total_trades} simulated trades over {days} days"
                ))
                
            except Exception as e:
                logger.error(f"Error in backtest: {e}")
                continue
        
        # Sort by expected daily profit
        results.sort(key=lambda r: r.expected_daily_profit, reverse=True)
        
        return results
    
    def get_best_by_profile(
        self,
        results: List[OptimizationResult]
    ) -> Dict[str, OptimizationResult]:
        """Get best configuration for each risk profile"""
        best = {}
        for r in results:
            if r.profile_name not in best:
                best[r.profile_name] = r
            elif r.expected_daily_profit > best[r.profile_name].expected_daily_profit:
                best[r.profile_name] = r
        return best


# Singleton
_optimizer: Optional[ThresholdOptimizer] = None

def get_threshold_optimizer() -> ThresholdOptimizer:
    global _optimizer
    if _optimizer is None:
        _optimizer = ThresholdOptimizer()
    return _optimizer
