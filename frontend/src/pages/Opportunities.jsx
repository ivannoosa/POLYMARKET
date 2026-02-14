import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  RefreshCw, 
  Search, 
  ExternalLink, 
  ChevronUp, 
  ChevronDown,
  Filter,
  Ticket
} from 'lucide-react';
import { toast } from 'sonner';

const Opportunities = () => {
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState('ev_percent');
  const [sortDir, setSortDir] = useState('desc');
  const [filterPassing, setFilterPassing] = useState('all');

  const fetchMarkets = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/markets`, {
        withCredentials: true,
        params: { limit: 100, max_yes_price: 0.05, min_liquidity: 1000 }
      });
      setMarkets(response.data.markets || []);
    } catch (error) {
      toast.error('Failed to fetch markets');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarkets();
  }, []);

  const createTicket = async (market) => {
    try {
      await axios.post(`${API}/tickets`, null, {
        withCredentials: true,
        params: {
          market_id: market.market_id,
          stake: market.recommended_stake
        }
      });
      toast.success('Trade ticket created');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create ticket');
    }
  };

  const filteredMarkets = markets
    .filter(m => {
      if (filterPassing === 'passing' && !m.passes_thresholds) return false;
      if (filterPassing === 'failing' && m.passes_thresholds) return false;
      if (searchQuery) {
        return m.question.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    })
    .sort((a, b) => {
      const aVal = a[sortField] || 0;
      const bVal = b[sortField] || 0;
      return sortDir === 'desc' ? bVal - aVal : aVal - bVal;
    });

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null;
    return sortDir === 'desc' ? 
      <ChevronDown className="w-3 h-3" /> : 
      <ChevronUp className="w-3 h-3" />;
  };

  const formatPercent = (value) => `${((value || 0) * 100).toFixed(3)}%`;
  const formatPrice = (value) => `$${(value || 0).toFixed(3)}`;
  const formatCurrency = (value) => `€${Math.round(value || 0)}`;

  return (
    <div className="space-y-4" data-testid="opportunities-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Opportunities</h1>
          <p className="text-sm text-muted-foreground">
            Near-certain NO bets from Polymarket
          </p>
        </div>
        <Button onClick={fetchMarkets} variant="outline" size="sm" data-testid="refresh-markets">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search markets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="search-input"
          />
        </div>
        
        <Select value={filterPassing} onValueChange={setFilterPassing}>
          <SelectTrigger className="w-40" data-testid="filter-select">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Filter" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Markets</SelectItem>
            <SelectItem value="passing">Passing Only</SelectItem>
            <SelectItem value="failing">Failing Only</SelectItem>
          </SelectContent>
        </Select>

        <Badge variant="secondary" className="font-mono">
          {filteredMarkets.length} markets
        </Badge>
      </div>

      {/* Table */}
      <div className="terminal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="opportunity-table" data-testid="opportunities-table">
            <thead>
              <tr className="bg-muted/30">
                <th className="min-w-72">Market</th>
                <th 
                  className="cursor-pointer hover:bg-muted/50 w-20"
                  onClick={() => handleSort('yes_price')}
                >
                  <div className="flex items-center gap-1">
                    YES <SortIcon field="yes_price" />
                  </div>
                </th>
                <th 
                  className="cursor-pointer hover:bg-muted/50 w-20"
                  onClick={() => handleSort('no_price')}
                >
                  <div className="flex items-center gap-1">
                    NO <SortIcon field="no_price" />
                  </div>
                </th>
                <th 
                  className="cursor-pointer hover:bg-muted/50 w-24"
                  onClick={() => handleSort('model_prob_no')}
                >
                  <div className="flex items-center gap-1">
                    P(NO) <SortIcon field="model_prob_no" />
                  </div>
                </th>
                <th 
                  className="cursor-pointer hover:bg-muted/50 w-24"
                  onClick={() => handleSort('edge')}
                >
                  <div className="flex items-center gap-1">
                    Edge <SortIcon field="edge" />
                  </div>
                </th>
                <th 
                  className="cursor-pointer hover:bg-muted/50 w-24"
                  onClick={() => handleSort('ev_percent')}
                >
                  <div className="flex items-center gap-1">
                    EV% <SortIcon field="ev_percent" />
                  </div>
                </th>
                <th 
                  className="cursor-pointer hover:bg-muted/50 w-24"
                  onClick={() => handleSort('confidence_score')}
                >
                  <div className="flex items-center gap-1">
                    Conf <SortIcon field="confidence_score" />
                  </div>
                </th>
                <th className="w-20">Risk</th>
                <th 
                  className="cursor-pointer hover:bg-muted/50 w-24"
                  onClick={() => handleSort('days_to_resolution')}
                >
                  <div className="flex items-center gap-1">
                    Days <SortIcon field="days_to_resolution" />
                  </div>
                </th>
                <th 
                  className="cursor-pointer hover:bg-muted/50 w-24"
                  onClick={() => handleSort('recommended_stake')}
                >
                  <div className="flex items-center gap-1">
                    Stake <SortIcon field="recommended_stake" />
                  </div>
                </th>
                <th className="w-32">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(11)].map((_, j) => (
                      <td key={j}><div className="skeleton h-4 w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : filteredMarkets.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted-foreground py-8">
                    No markets found
                  </td>
                </tr>
              ) : (
                filteredMarkets.map((market) => (
                  <tr 
                    key={market.market_id}
                    className={`${market.passes_thresholds ? '' : 'opacity-50'} ${
                      market.passes_thresholds && market.ev_percent > 0.005 ? 'tracing-beam' : ''
                    }`}
                    data-testid={`market-row-${market.market_id}`}
                  >
                    <td>
                      <Link 
                        to={`/market/${market.market_id}`}
                        className="hover:text-primary transition-colors"
                      >
                        <div className="max-w-72 truncate">{market.question}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs capitalize">
                            {market.category}
                          </Badge>
                          {!market.passes_thresholds && (
                            <Badge variant="outline" className="text-xs text-muted-foreground">
                              Below threshold
                            </Badge>
                          )}
                        </div>
                      </Link>
                    </td>
                    <td className="text-red-500">{formatPrice(market.yes_price)}</td>
                    <td className="text-green-500">{formatPrice(market.no_price)}</td>
                    <td>{formatPercent(market.model_prob_no)}</td>
                    <td className={market.edge > 0 ? 'text-green-500' : 'text-red-500'}>
                      {formatPercent(market.edge)}
                    </td>
                    <td className={market.ev_percent > 0 ? 'text-green-500' : 'text-red-500'}>
                      {formatPercent(market.ev_percent)}
                    </td>
                    <td>{Math.round(market.confidence_score)}</td>
                    <td>
                      <span className={`risk-flag ${market.tail_risk_flag}`}>
                        {market.tail_risk_flag}
                      </span>
                    </td>
                    <td>{market.days_to_resolution?.toFixed(1)}d</td>
                    <td>{formatCurrency(market.recommended_stake)}</td>
                    <td>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => createTicket(market)}
                          disabled={!market.passes_thresholds}
                          data-testid={`create-ticket-${market.market_id}`}
                        >
                          <Ticket className="w-3 h-3" />
                        </Button>
                        {market.polymarket_url && (
                          <a 
                            href={market.polymarket_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                          >
                            <Button size="sm" variant="ghost">
                              <ExternalLink className="w-3 h-3" />
                            </Button>
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Opportunities;
