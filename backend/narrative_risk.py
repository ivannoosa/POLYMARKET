"""
AI-Based Narrative Risk Detection using OpenAI GPT-5.2
Analyzes market descriptions and news to detect potential black swan risks
"""
import os
import json
import asyncio
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from dotenv import load_dotenv
import logging

load_dotenv()

logger = logging.getLogger(__name__)

# Import emergent integrations for LLM
try:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    LLM_AVAILABLE = True
except ImportError:
    LLM_AVAILABLE = False
    logger.warning("emergentintegrations not available, using fallback risk scoring")


class NarrativeRiskDriver(BaseModel):
    """Individual risk driver identified by AI"""
    factor: str
    severity: str  # low/medium/high
    explanation: str


class NarrativeRiskResult(BaseModel):
    """Complete narrative risk assessment"""
    market_id: str
    question: str
    risk_score: float  # 0-100
    risk_label: str  # green/yellow/red
    drivers: List[NarrativeRiskDriver]
    recommended_action: str  # proceed/reduce_stake/block
    stake_multiplier: float  # 1.0 = full, 0.5 = half, 0 = block
    explanation: str
    analyzed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class NarrativeRiskAnalyzer:
    """
    AI-powered narrative risk detection.
    Uses GPT-5.2 to analyze market descriptions and identify potential black swan risks.
    """
    
    def __init__(self):
        self.api_key = os.environ.get("EMERGENT_LLM_KEY", "")
        self.llm_available = LLM_AVAILABLE and bool(self.api_key)
        
        # Risk keywords for fallback analysis
        self.high_risk_keywords = [
            "nuclear", "war", "assassination", "coup", "invasion",
            "pandemic", "outbreak", "martial law", "collapse", "crash"
        ]
        self.medium_risk_keywords = [
            "election", "impeachment", "sanctions", "conflict", "crisis",
            "scandal", "investigation", "arrest", "resign", "default"
        ]
        self.narrative_clusters = {
            "geopolitical": ["russia", "ukraine", "china", "taiwan", "iran", "israel", "nato"],
            "economic": ["recession", "inflation", "fed", "interest rate", "banking"],
            "political": ["trump", "biden", "election", "congress", "supreme court"],
            "health": ["covid", "pandemic", "virus", "outbreak", "vaccine"],
            "tech": ["ai", "openai", "google", "meta", "regulation"],
        }
    
    async def analyze_risk(
        self,
        market_id: str,
        question: str,
        description: str = "",
        category: str = "",
        days_to_resolution: float = 7
    ) -> NarrativeRiskResult:
        """
        Analyze narrative risk for a market using AI.
        Falls back to keyword-based analysis if LLM not available.
        """
        if self.llm_available:
            return await self._analyze_with_llm(
                market_id, question, description, category, days_to_resolution
            )
        else:
            return self._analyze_with_keywords(
                market_id, question, description, category, days_to_resolution
            )
    
    async def _analyze_with_llm(
        self,
        market_id: str,
        question: str,
        description: str,
        category: str,
        days_to_resolution: float
    ) -> NarrativeRiskResult:
        """Use GPT-5.2 for sophisticated narrative risk analysis"""
        try:
            system_message = """You are a risk analyst for a prediction market trading system.
Your job is to analyze market questions and identify potential "black swan" risks that could cause sudden, unexpected outcomes.

Focus on:
1. Geopolitical escalation risks (wars, conflicts, tensions)
2. Breaking news potential (scandals, arrests, health events)
3. Narrative cluster risks (correlated events that could cascade)
4. Manipulation indicators (sudden interest, unusual volume patterns)
5. Time-sensitive triggers (upcoming events, deadlines)

Respond ONLY with valid JSON in this exact format:
{
    "risk_score": <0-100 integer>,
    "risk_label": "<green|yellow|red>",
    "drivers": [
        {"factor": "<brief factor name>", "severity": "<low|medium|high>", "explanation": "<1 sentence>"}
    ],
    "recommended_action": "<proceed|reduce_stake|block>",
    "stake_multiplier": <0.0-1.0 float>,
    "explanation": "<2-3 sentence overall assessment>"
}

Risk Score Guidelines:
- 0-30: Green (proceed normally)
- 31-60: Yellow (reduce stake)
- 61-100: Red (consider blocking)"""

            user_prompt = f"""Analyze this prediction market for narrative/black swan risks:

MARKET QUESTION: {question}

DESCRIPTION: {description or "No description provided"}

CATEGORY: {category or "Unknown"}

TIME TO RESOLUTION: {days_to_resolution:.1f} days

Consider:
1. Is this event in an active "narrative cluster" (geopolitical tensions, ongoing crises)?
2. Could breaking news suddenly change probabilities?
3. Are there upcoming events (elections, summits, deadlines) that increase uncertainty?
4. Does the question involve entities with high volatility (specific individuals, unstable regions)?

Provide your risk assessment as JSON."""

            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"risk_analysis_{market_id}_{datetime.now().timestamp()}",
                system_message=system_message
            )
            chat.with_model("openai", "gpt-5.2")
            
            response = await chat.send_message(UserMessage(text=user_prompt))
            
            # Parse JSON response
            # Try to extract JSON from response
            response_text = response.strip()
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.startswith("```"):
                response_text = response_text[3:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            
            result = json.loads(response_text.strip())
            
            drivers = [
                NarrativeRiskDriver(
                    factor=d.get("factor", "Unknown"),
                    severity=d.get("severity", "low"),
                    explanation=d.get("explanation", "")
                )
                for d in result.get("drivers", [])[:3]  # Max 3 drivers
            ]
            
            return NarrativeRiskResult(
                market_id=market_id,
                question=question,
                risk_score=float(result.get("risk_score", 30)),
                risk_label=result.get("risk_label", "green"),
                drivers=drivers,
                recommended_action=result.get("recommended_action", "proceed"),
                stake_multiplier=float(result.get("stake_multiplier", 1.0)),
                explanation=result.get("explanation", "Analysis complete.")
            )
            
        except Exception as e:
            logger.error(f"LLM analysis failed: {e}")
            # Fall back to keyword analysis
            return self._analyze_with_keywords(
                market_id, question, description, category, days_to_resolution
            )
    
    def _analyze_with_keywords(
        self,
        market_id: str,
        question: str,
        description: str,
        category: str,
        days_to_resolution: float
    ) -> NarrativeRiskResult:
        """Fallback keyword-based risk analysis"""
        text = (question + " " + description).lower()
        
        drivers = []
        risk_score = 0
        
        # Check high risk keywords
        for keyword in self.high_risk_keywords:
            if keyword in text:
                risk_score += 15
                drivers.append(NarrativeRiskDriver(
                    factor=f"High-risk keyword: {keyword}",
                    severity="high",
                    explanation=f"Market involves {keyword} which has high tail risk potential"
                ))
        
        # Check medium risk keywords
        for keyword in self.medium_risk_keywords:
            if keyword in text:
                risk_score += 8
                drivers.append(NarrativeRiskDriver(
                    factor=f"Medium-risk keyword: {keyword}",
                    severity="medium",
                    explanation=f"Market involves {keyword} which may be subject to news volatility"
                ))
        
        # Check narrative clusters
        active_clusters = []
        for cluster_name, keywords in self.narrative_clusters.items():
            cluster_hits = sum(1 for kw in keywords if kw in text)
            if cluster_hits >= 2:
                risk_score += 10
                active_clusters.append(cluster_name)
        
        if active_clusters:
            drivers.append(NarrativeRiskDriver(
                factor=f"Active narrative clusters: {', '.join(active_clusters)}",
                severity="medium",
                explanation="Market is part of an active narrative cluster which may see correlated movements"
            ))
        
        # Time-based risk
        if days_to_resolution < 3:
            # Short time frame, events unlikely but if they happen, fast
            pass
        elif days_to_resolution > 14:
            risk_score += 5
            drivers.append(NarrativeRiskDriver(
                factor="Extended time horizon",
                severity="low",
                explanation="Longer resolution time increases exposure to unforeseen events"
            ))
        
        # Cap risk score
        risk_score = min(100, risk_score)
        
        # Determine label and action
        if risk_score >= 60:
            risk_label = "red"
            recommended_action = "block"
            stake_multiplier = 0.0
        elif risk_score >= 30:
            risk_label = "yellow"
            recommended_action = "reduce_stake"
            stake_multiplier = 0.5
        else:
            risk_label = "green"
            recommended_action = "proceed"
            stake_multiplier = 1.0
        
        # Trim to top 3 drivers
        drivers = sorted(drivers, key=lambda d: {"high": 3, "medium": 2, "low": 1}[d.severity], reverse=True)[:3]
        
        explanation = f"Keyword-based analysis identified {len(drivers)} risk factors. "
        if risk_label == "green":
            explanation += "No significant narrative risks detected."
        elif risk_label == "yellow":
            explanation += "Moderate narrative risk detected. Consider reducing position size."
        else:
            explanation += "High narrative risk detected. Trade not recommended."
        
        return NarrativeRiskResult(
            market_id=market_id,
            question=question,
            risk_score=risk_score,
            risk_label=risk_label,
            drivers=drivers,
            recommended_action=recommended_action,
            stake_multiplier=stake_multiplier,
            explanation=explanation
        )


# Singleton instance
_analyzer: Optional[NarrativeRiskAnalyzer] = None

def get_narrative_analyzer() -> NarrativeRiskAnalyzer:
    global _analyzer
    if _analyzer is None:
        _analyzer = NarrativeRiskAnalyzer()
    return _analyzer
