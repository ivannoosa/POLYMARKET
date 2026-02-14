"""
Market Scoring Engine - Bayesian probability, EV calculations, and Kelly sizing
"""
import math
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field
from datetime import datetime, timezone, timedelta
from enum import Enum
import logging

logger = logging.getLogger(__name__)


class RiskProfile(str, Enum):
    CONSERVATIVE = "conservative"
    BALANCED = "balanced"
    AGGRESSIVE = "aggressive"


class MarketCategory(str, Enum):
    """Categories affecting base rate priors"""
    NUCLEAR = "nuclear"
    GLOBAL_CATASTROPHE = "global_catastrophe"
    PHYSICAL_IMPOSSIBILITY = "physical_impossibility"
    POLITICAL_EXTREME = "political_extreme"
    SPORTS_MIRACLE = "sports_miracle"
    CRYPTO_EXTREME = "crypto_extreme"
    CELEBRITY = "celebrity"
    SCIENCE = "science"
    DEFAULT = "default"


# Base rate priors for P(NO) by category
# These represent historically how likely "NO" is for absurd events
CATEGORY_BASE_RATES = {
    MarketCategory.NUCLEAR: 0.9995,  # Nuclear war extremely unlikely
    MarketCategory.GLOBAL_CATASTROPHE: 0.9990,  # Global catastrophe rare
    MarketCategory.PHYSICAL_IMPOSSIBILITY: 0.9999,  # Laws of physics hold
    MarketCategory.POLITICAL_EXTREME: 0.9900,  # Extreme political events rare but possible
    MarketCategory.SPORTS_MIRACLE: 0.9800,  # Sports upsets happen
    MarketCategory.CRYPTO_EXTREME: 0.9700,  # Crypto volatile
    MarketCategory.CELEBRITY: 0.9850,  # Celebrity events unpredictable
    MarketCategory.SCIENCE: 0.9950,  # Scientific claims usually need verification
    MarketCategory.DEFAULT: 0.9500,  # Default conservative estimate
}


class ThresholdConfig(BaseModel):
    """Entry thresholds for trading"""
    min_model_prob_no: float = 0.992  # Minimum P_model(NO) to enter
    min_ev_percent: float = 0.003  # Minimum EV% after fees (0.3%)
    max_days_to_resolution: int = 7  # Max time to resolution
    min_liquidity: float = 5000  # Minimum liquidity in USD
    max_spread: float = 0.03  # Maximum bid-ask spread (3%)
    kelly_multiplier: float = 0.25  # Fractional Kelly (default 1/4)
    max_stake_percent: float = 0.02  # Max 2% of bankroll per trade
    max_daily_deployment: float = 0.10  # Max 10% daily deployment
    max_category_exposure: float = 0.05  # Max 5% per category


# Default thresholds by profile
PROFILE_THRESHOLDS = {
    RiskProfile.CONSERVATIVE: ThresholdConfig(
        min_model_prob_no=0.997,
        min_ev_percent=0.005,
        max_days_to_resolution=3,
        min_liquidity=10000,
        max_spread=0.02,
        kelly_multiplier=0.15,
        max_stake_percent=0.01,
        max_daily_deployment=0.05,
        max_category_exposure=0.03
    ),
    RiskProfile.BALANCED: ThresholdConfig(
        min_model_prob_no=0.995,
        min_ev_percent=0.003,
        max_days_to_resolution=7,
        min_liquidity=5000,
        max_spread=0.03,
        kelly_multiplier=0.25,
        max_stake_percent=0.02,
        max_daily_deployment=0.10,
        max_category_exposure=0.05
    ),
    RiskProfile.AGGRESSIVE: ThresholdConfig(
        min_model_prob_no=0.992,
        min_ev_percent=0.002,
        max_days_to_resolution=14,
        min_liquidity=2000,
        max_spread=0.05,
        kelly_multiplier=0.35,
        max_stake_percent=0.03,
        max_daily_deployment=0.15,
        max_category_exposure=0.08
    )
}


class MarketScore(BaseModel):
    """Complete scoring for a market opportunity"""
    market_id: str
    question: str
    category: MarketCategory = MarketCategory.DEFAULT
    
    # Price data
    yes_price: float
    no_price: float
    spread: float
    liquidity: float
    volume: float
    
    # Probabilities
    implied_prob_yes: float
    implied_prob_no: float
    model_prob_yes: float
    model_prob_no: float
    
    # Edge and EV
    edge: float  # P_model(NO) - P_implied(NO)
    ev_gross: float  # EV before costs
    ev_net: float  # EV after fees and slippage
    ev_percent: float  # EV as percentage of stake
    
    # Sizing
    kelly_fraction: float  # Optimal Kelly fraction
    recommended_stake_fraction: float  # After Kelly multiplier and caps
    recommended_stake: float  # Actual USD amount
    
    # Risk metrics
    confidence_score: float  # 0-100
    tail_risk_flag: str  # green/yellow/red
    days_to_resolution: float
    
    # Meta
    resolution_date: Optional[datetime] = None
    passes_thresholds: bool = False
    rejection_reasons: List[str] = []


class ScoringEngine:
    """
    Core scoring engine for market analysis.
    Implements Bayesian probability estimation, EV calculation, and Kelly sizing.
    """
    
    def __init__(self, bankroll: float = 10000, thresholds: Optional[ThresholdConfig] = None):
        self.bankroll = bankroll
        self.thresholds = thresholds or PROFILE_THRESHOLDS[RiskProfile.BALANCED]
        self.fee_rate = 0.02  # 2% Polymarket fee on winnings
        self.slippage_estimate = 0.005  # 0.5% estimated slippage
    
    def set_profile(self, profile: RiskProfile):
        """Update thresholds based on risk profile"""
        self.thresholds = PROFILE_THRESHOLDS[profile]
    
    def set_thresholds(self, thresholds: ThresholdConfig):
        """Set custom thresholds"""
        self.thresholds = thresholds
    
    def detect_category(self, question: str, description: str = "") -> MarketCategory:
        """Detect market category from question text"""
        text = (question + " " + description).lower()
        
        nuclear_keywords = ["nuclear", "nuke", "atomic bomb", "icbm", "world war"]
        catastrophe_keywords = ["asteroid", "extinction", "apocalypse", "end of the world", "humanity"]
        physical_keywords = ["perpetual motion", "free energy", "faster than light", "time travel"]
        political_keywords = ["assassination", "coup", "impeached", "resign", "martial law"]
        sports_keywords = ["win championship", "perfect season", "undefeated", "beat"]
        crypto_keywords = ["bitcoin", "ethereum", "crypto", "token", "blockchain"]
        celebrity_keywords = ["celebrity", "actor", "singer", "influencer", "kardashian"]
        science_keywords = ["alien", "ufo", "cure for", "immortality", "teleportation"]
        
        if any(kw in text for kw in nuclear_keywords):
            return MarketCategory.NUCLEAR
        if any(kw in text for kw in catastrophe_keywords):
            return MarketCategory.GLOBAL_CATASTROPHE
        if any(kw in text for kw in physical_keywords):
            return MarketCategory.PHYSICAL_IMPOSSIBILITY
        if any(kw in text for kw in political_keywords):
            return MarketCategory.POLITICAL_EXTREME
        if any(kw in text for kw in sports_keywords):
            return MarketCategory.SPORTS_MIRACLE
        if any(kw in text for kw in crypto_keywords):
            return MarketCategory.CRYPTO_EXTREME
        if any(kw in text for kw in celebrity_keywords):
            return MarketCategory.CELEBRITY
        if any(kw in text for kw in science_keywords):
            return MarketCategory.SCIENCE
        
        return MarketCategory.DEFAULT
    
    def calculate_implied_probability(self, yes_price: float, no_price: float) -> tuple[float, float]:
        """
        Calculate implied probabilities from market prices.
        Normalized for spread/vig.
        """
        total = yes_price + no_price
        if total == 0:
            return 0.5, 0.5
        
        # Normalize
        implied_yes = yes_price / total
        implied_no = no_price / total
        
        return implied_yes, implied_no
    
    def calculate_model_probability(
        self,
        category: MarketCategory,
        implied_yes: float,
        days_to_resolution: float,
        liquidity: float,
        narrative_risk_score: float = 0
    ) -> tuple[float, float]:
        """
        Calculate model probability using Bayesian reasoning.
        
        Factors:
        1. Base rate prior by category
        2. Time window adjustment (shorter = less likely for rare events)
        3. Liquidity penalty (illiquid = possible manipulation)
        4. Narrative risk adjustment
        """
        # Start with base rate prior
        base_no = CATEGORY_BASE_RATES.get(category, CATEGORY_BASE_RATES[MarketCategory.DEFAULT])
        
        # Time adjustment: shorter windows make rare events even less likely
        # But very short windows (<1 day) might indicate imminent resolution
        if days_to_resolution <= 1:
            time_factor = 1.001  # Slightly boost certainty for imminent resolution
        elif days_to_resolution <= 3:
            time_factor = 1.0005
        elif days_to_resolution <= 7:
            time_factor = 1.0
        elif days_to_resolution <= 14:
            time_factor = 0.9995
        else:
            time_factor = 0.999  # Longer windows have more uncertainty
        
        # Liquidity penalty: low liquidity suggests possible manipulation
        if liquidity < 1000:
            liquidity_factor = 0.99
        elif liquidity < 5000:
            liquidity_factor = 0.995
        elif liquidity < 10000:
            liquidity_factor = 0.998
        else:
            liquidity_factor = 1.0
        
        # Narrative risk adjustment (0-100 score)
        narrative_factor = 1.0 - (narrative_risk_score / 1000)  # Max 10% reduction
        
        # Combine factors
        model_no = base_no * time_factor * liquidity_factor * narrative_factor
        model_no = min(0.9999, max(0.5, model_no))  # Clamp between 50% and 99.99%
        model_yes = 1 - model_no
        
        return model_yes, model_no
    
    def calculate_ev(
        self,
        stake: float,
        no_price: float,
        model_prob_no: float,
        model_prob_yes: float
    ) -> tuple[float, float, float]:
        """
        Calculate expected value for a NO bet.
        
        For a NO bet at price P:
        - Win: receive 1 share (worth $1), profit = (1 - P) per share
        - Lose: lose stake
        
        EV = P(win) * (profit - fees) - P(lose) * stake
        """
        # Payout on win (after Polymarket fee)
        win_profit_gross = (1 - no_price) * stake  # Profit if NO wins
        win_profit_net = win_profit_gross * (1 - self.fee_rate)  # After 2% fee on profit
        
        # Slippage cost
        slippage_cost = stake * self.slippage_estimate
        
        # Expected value
        ev_gross = model_prob_no * win_profit_gross - model_prob_yes * stake
        ev_net = model_prob_no * win_profit_net - model_prob_yes * stake - slippage_cost
        
        # EV as percentage of stake
        ev_percent = ev_net / stake if stake > 0 else 0
        
        return ev_gross, ev_net, ev_percent
    
    def calculate_kelly_fraction(
        self,
        no_price: float,
        model_prob_no: float
    ) -> float:
        """
        Calculate Kelly criterion optimal fraction.
        
        For a bet with:
        - Win probability p
        - Odds b (profit per unit stake)
        
        Kelly fraction f* = (bp - q) / b
        where q = 1 - p
        """
        p = model_prob_no
        q = 1 - p
        
        # Odds for NO bet: profit = (1 - price) / price
        # If NO is at 0.98, winning gives 0.02 profit on 0.98 stake
        # b = profit / stake = (1 - price) / price
        if no_price >= 1 or no_price <= 0:
            return 0
        
        b = (1 - no_price) / no_price
        
        # Kelly formula
        kelly = (b * p - q) / b if b > 0 else 0
        
        # Kelly can't be negative
        return max(0, kelly)
    
    def calculate_recommended_stake(
        self,
        kelly_fraction: float,
        category: MarketCategory,
        current_category_exposure: float = 0,
        current_daily_deployment: float = 0
    ) -> tuple[float, float]:
        """
        Calculate recommended stake with all constraints applied.
        
        Returns (stake_fraction, stake_amount)
        """
        # Apply Kelly multiplier (fractional Kelly)
        fractional = kelly_fraction * self.thresholds.kelly_multiplier
        
        # Cap at max stake percent
        capped = min(fractional, self.thresholds.max_stake_percent)
        
        # Check category exposure limit
        remaining_category = self.thresholds.max_category_exposure - current_category_exposure
        capped = min(capped, remaining_category)
        
        # Check daily deployment limit
        remaining_daily = self.thresholds.max_daily_deployment - current_daily_deployment
        capped = min(capped, remaining_daily)
        
        # Final fraction can't be negative
        final_fraction = max(0, capped)
        final_stake = final_fraction * self.bankroll
        
        return final_fraction, final_stake
    
    def calculate_confidence_score(
        self,
        model_prob_no: float,
        ev_percent: float,
        liquidity: float,
        spread: float,
        days_to_resolution: float
    ) -> float:
        """
        Calculate confidence score (0-100) based on multiple factors.
        """
        score = 0
        
        # Probability contribution (40 points max)
        if model_prob_no >= 0.999:
            score += 40
        elif model_prob_no >= 0.997:
            score += 35
        elif model_prob_no >= 0.995:
            score += 30
        elif model_prob_no >= 0.99:
            score += 20
        else:
            score += 10
        
        # EV contribution (25 points max)
        if ev_percent >= 0.01:
            score += 25
        elif ev_percent >= 0.005:
            score += 20
        elif ev_percent >= 0.003:
            score += 15
        elif ev_percent >= 0.001:
            score += 10
        else:
            score += 5
        
        # Liquidity contribution (20 points max)
        if liquidity >= 50000:
            score += 20
        elif liquidity >= 20000:
            score += 15
        elif liquidity >= 10000:
            score += 10
        elif liquidity >= 5000:
            score += 5
        else:
            score += 2
        
        # Spread contribution (10 points max)
        if spread <= 0.01:
            score += 10
        elif spread <= 0.02:
            score += 7
        elif spread <= 0.03:
            score += 5
        else:
            score += 2
        
        # Time contribution (5 points max)
        if days_to_resolution <= 3:
            score += 5
        elif days_to_resolution <= 7:
            score += 3
        else:
            score += 1
        
        return min(100, score)
    
    def get_tail_risk_flag(
        self,
        category: MarketCategory,
        model_prob_no: float,
        narrative_risk_score: float = 0
    ) -> str:
        """
        Determine tail risk flag: green/yellow/red
        """
        # High narrative risk = red
        if narrative_risk_score >= 70:
            return "red"
        if narrative_risk_score >= 40:
            return "yellow"
        
        # Category-based risk
        high_risk_categories = [
            MarketCategory.NUCLEAR,
            MarketCategory.GLOBAL_CATASTROPHE,
            MarketCategory.POLITICAL_EXTREME
        ]
        
        if category in high_risk_categories:
            if model_prob_no < 0.995:
                return "red"
            if model_prob_no < 0.998:
                return "yellow"
        
        # Model probability based
        if model_prob_no < 0.99:
            return "red"
        if model_prob_no < 0.995:
            return "yellow"
        
        return "green"
    
    def score_market(
        self,
        market_id: str,
        question: str,
        description: str,
        yes_price: float,
        no_price: float,
        spread: float,
        liquidity: float,
        volume: float,
        resolution_date: Optional[datetime] = None,
        narrative_risk_score: float = 0,
        current_category_exposure: float = 0,
        current_daily_deployment: float = 0
    ) -> MarketScore:
        """
        Complete scoring of a market opportunity.
        """
        # Detect category
        category = self.detect_category(question, description)
        
        # Calculate days to resolution
        if resolution_date:
            now = datetime.now(timezone.utc)
            if resolution_date.tzinfo is None:
                resolution_date = resolution_date.replace(tzinfo=timezone.utc)
            days_to_resolution = max(0, (resolution_date - now).total_seconds() / 86400)
        else:
            days_to_resolution = 30  # Default if unknown
        
        # Calculate probabilities
        implied_yes, implied_no = self.calculate_implied_probability(yes_price, no_price)
        model_yes, model_no = self.calculate_model_probability(
            category, implied_yes, days_to_resolution, liquidity, narrative_risk_score
        )
        
        # Calculate edge
        edge = model_no - implied_no
        
        # Calculate EV (using $100 as reference stake)
        reference_stake = 100
        ev_gross, ev_net, ev_percent = self.calculate_ev(
            reference_stake, no_price, model_no, model_yes
        )
        
        # Calculate Kelly
        kelly = self.calculate_kelly_fraction(no_price, model_no)
        
        # Calculate recommended stake
        stake_fraction, stake_amount = self.calculate_recommended_stake(
            kelly, category, current_category_exposure, current_daily_deployment
        )
        
        # Calculate confidence score
        confidence = self.calculate_confidence_score(
            model_no, ev_percent, liquidity, spread, days_to_resolution
        )
        
        # Determine tail risk
        tail_risk = self.get_tail_risk_flag(category, model_no, narrative_risk_score)
        
        # Check thresholds
        rejection_reasons = []
        passes = True
        
        if model_no < self.thresholds.min_model_prob_no:
            passes = False
            rejection_reasons.append(f"Model P(NO) {model_no:.4f} < {self.thresholds.min_model_prob_no:.4f}")
        
        if ev_percent < self.thresholds.min_ev_percent:
            passes = False
            rejection_reasons.append(f"EV% {ev_percent:.4f} < {self.thresholds.min_ev_percent:.4f}")
        
        if days_to_resolution > self.thresholds.max_days_to_resolution:
            passes = False
            rejection_reasons.append(f"Days to resolution {days_to_resolution:.1f} > {self.thresholds.max_days_to_resolution}")
        
        if liquidity < self.thresholds.min_liquidity:
            passes = False
            rejection_reasons.append(f"Liquidity ${liquidity:.0f} < ${self.thresholds.min_liquidity:.0f}")
        
        if spread > self.thresholds.max_spread:
            passes = False
            rejection_reasons.append(f"Spread {spread:.4f} > {self.thresholds.max_spread:.4f}")
        
        return MarketScore(
            market_id=market_id,
            question=question,
            category=category,
            yes_price=yes_price,
            no_price=no_price,
            spread=spread,
            liquidity=liquidity,
            volume=volume,
            implied_prob_yes=implied_yes,
            implied_prob_no=implied_no,
            model_prob_yes=model_yes,
            model_prob_no=model_no,
            edge=edge,
            ev_gross=ev_gross,
            ev_net=ev_net,
            ev_percent=ev_percent,
            kelly_fraction=kelly,
            recommended_stake_fraction=stake_fraction,
            recommended_stake=stake_amount,
            confidence_score=confidence,
            tail_risk_flag=tail_risk,
            days_to_resolution=days_to_resolution,
            resolution_date=resolution_date,
            passes_thresholds=passes,
            rejection_reasons=rejection_reasons
        )
