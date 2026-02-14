"""
Polymarket API Client - Real-time market data from CLOB and Gamma APIs
"""
import httpx
import asyncio
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from pydantic import BaseModel, Field
import logging

logger = logging.getLogger(__name__)

# Polymarket API Endpoints
GAMMA_API_BASE = "https://gamma-api.polymarket.com"
CLOB_API_BASE = "https://clob.polymarket.com"


class MarketToken(BaseModel):
    token_id: str
    outcome: str  # YES or NO
    price: float = 0.0


class PolymarketMarket(BaseModel):
    market_id: str
    condition_id: str
    question: str
    description: str = ""
    category: str = ""
    end_date: Optional[datetime] = None
    active: bool = True
    closed: bool = False
    tokens: List[MarketToken] = []
    yes_price: float = 0.0
    no_price: float = 0.0
    spread: float = 0.0
    volume: float = 0.0
    liquidity: float = 0.0
    slug: str = ""
    image: str = ""


class OrderbookLevel(BaseModel):
    price: float
    size: float


class Orderbook(BaseModel):
    token_id: str
    bids: List[OrderbookLevel] = []
    asks: List[OrderbookLevel] = []
    spread: float = 0.0
    depth_bid: float = 0.0
    depth_ask: float = 0.0


class PolymarketClient:
    """Client to fetch real-time data from Polymarket APIs"""
    
    def __init__(self):
        self.gamma_client = httpx.AsyncClient(base_url=GAMMA_API_BASE, timeout=30.0)
        self.clob_client = httpx.AsyncClient(base_url=CLOB_API_BASE, timeout=30.0)
    
    async def close(self):
        await self.gamma_client.aclose()
        await self.clob_client.aclose()
    
    async def get_active_markets(self, limit: int = 100, offset: int = 0) -> List[Dict[str, Any]]:
        """Fetch active markets from Gamma API"""
        try:
            params = {
                "active": "true",
                "closed": "false",
                "limit": limit,
                "offset": offset
            }
            response = await self.gamma_client.get("/markets", params=params)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error fetching active markets: {e}")
            return []
    
    async def get_market_by_id(self, market_id: str) -> Optional[Dict[str, Any]]:
        """Fetch single market details"""
        try:
            response = await self.gamma_client.get(f"/markets/{market_id}")
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error fetching market {market_id}: {e}")
            return None
    
    async def get_market_by_slug(self, slug: str) -> Optional[Dict[str, Any]]:
        """Fetch market by slug"""
        try:
            response = await self.gamma_client.get(f"/markets", params={"slug": slug})
            response.raise_for_status()
            data = response.json()
            return data[0] if data else None
        except Exception as e:
            logger.error(f"Error fetching market by slug {slug}: {e}")
            return None
    
    async def get_price(self, token_id: str) -> Optional[float]:
        """Get current price for a token from CLOB"""
        try:
            response = await self.clob_client.get("/price", params={"token_id": token_id})
            response.raise_for_status()
            data = response.json()
            return float(data.get("price", 0))
        except Exception as e:
            logger.error(f"Error fetching price for {token_id}: {e}")
            return None
    
    async def get_midpoint(self, token_id: str) -> Optional[float]:
        """Get midpoint price for a token"""
        try:
            response = await self.clob_client.get("/midpoint", params={"token_id": token_id})
            response.raise_for_status()
            data = response.json()
            return float(data.get("mid", 0))
        except Exception as e:
            logger.error(f"Error fetching midpoint for {token_id}: {e}")
            return None
    
    async def get_orderbook(self, token_id: str) -> Optional[Orderbook]:
        """Get orderbook for a token"""
        try:
            response = await self.clob_client.get("/book", params={"token_id": token_id})
            response.raise_for_status()
            data = response.json()
            
            bids = [OrderbookLevel(price=float(b["price"]), size=float(b["size"])) 
                    for b in data.get("bids", [])]
            asks = [OrderbookLevel(price=float(a["price"]), size=float(a["size"])) 
                    for a in data.get("asks", [])]
            
            best_bid = bids[0].price if bids else 0
            best_ask = asks[0].price if asks else 1
            spread = best_ask - best_bid
            
            depth_bid = sum(b.size for b in bids[:5])
            depth_ask = sum(a.size for a in asks[:5])
            
            return Orderbook(
                token_id=token_id,
                bids=bids[:10],
                asks=asks[:10],
                spread=spread,
                depth_bid=depth_bid,
                depth_ask=depth_ask
            )
        except Exception as e:
            logger.error(f"Error fetching orderbook for {token_id}: {e}")
            return None
    
    async def search_markets(self, query: str) -> List[Dict[str, Any]]:
        """Search markets by keyword"""
        try:
            response = await self.gamma_client.get("/markets", params={"_q": query, "active": "true"})
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error searching markets: {e}")
            return []
    
    def parse_market(self, raw_market: Dict[str, Any]) -> PolymarketMarket:
        """Parse raw API response into PolymarketMarket model"""
        tokens = []
        yes_price = 0.0
        no_price = 0.0
        
        # Parse clobTokenIds if available
        clob_token_ids = raw_market.get("clobTokenIds", "")
        outcomes = raw_market.get("outcomes", "")
        outcome_prices = raw_market.get("outcomePrices", "")
        
        if clob_token_ids and outcomes:
            try:
                token_ids = clob_token_ids.strip("[]").replace('"', '').split(",") if isinstance(clob_token_ids, str) else clob_token_ids
                outcome_list = outcomes.strip("[]").replace('"', '').split(",") if isinstance(outcomes, str) else outcomes
                price_list = outcome_prices.strip("[]").replace('"', '').split(",") if isinstance(outcome_prices, str) else (outcome_prices or [])
                
                for i, (tid, outcome) in enumerate(zip(token_ids, outcome_list)):
                    tid = tid.strip()
                    outcome = outcome.strip()
                    price = float(price_list[i].strip()) if i < len(price_list) else 0.0
                    
                    tokens.append(MarketToken(token_id=tid, outcome=outcome, price=price))
                    
                    if outcome.upper() == "YES":
                        yes_price = price
                    elif outcome.upper() == "NO":
                        no_price = price
            except Exception as e:
                logger.error(f"Error parsing tokens: {e}")
        
        # Calculate spread
        spread = abs(1 - (yes_price + no_price)) if yes_price + no_price > 0 else 0
        
        # Parse end date
        end_date = None
        end_date_str = raw_market.get("endDate") or raw_market.get("end_date_iso")
        if end_date_str:
            try:
                end_date = datetime.fromisoformat(end_date_str.replace("Z", "+00:00"))
            except:
                pass
        
        return PolymarketMarket(
            market_id=str(raw_market.get("id", "")),
            condition_id=raw_market.get("conditionId", ""),
            question=raw_market.get("question", raw_market.get("title", "")),
            description=raw_market.get("description", ""),
            category=raw_market.get("groupItemTitle", raw_market.get("category", "")),
            end_date=end_date,
            active=raw_market.get("active", True),
            closed=raw_market.get("closed", False),
            tokens=tokens,
            yes_price=yes_price,
            no_price=no_price,
            spread=spread,
            volume=float(raw_market.get("volume", 0) or 0),
            liquidity=float(raw_market.get("liquidityNum", 0) or 0),
            slug=raw_market.get("slug", ""),
            image=raw_market.get("image", "")
        )
    
    async def get_near_certain_no_markets(self, max_yes_price: float = 0.05, min_liquidity: float = 1000) -> List[PolymarketMarket]:
        """
        Get markets where NO is near-certain (YES price very low).
        These are our target "almost certain bet" opportunities.
        """
        markets = []
        raw_markets = await self.get_active_markets(limit=200)
        
        for raw in raw_markets:
            market = self.parse_market(raw)
            
            # Filter for near-certain NO opportunities
            if market.yes_price > 0 and market.yes_price <= max_yes_price:
                if market.liquidity >= min_liquidity or market.volume >= min_liquidity:
                    markets.append(market)
        
        # Sort by YES price (lowest = highest NO certainty)
        markets.sort(key=lambda m: m.yes_price)
        return markets


# Singleton instance
_client: Optional[PolymarketClient] = None

async def get_polymarket_client() -> PolymarketClient:
    global _client
    if _client is None:
        _client = PolymarketClient()
    return _client
