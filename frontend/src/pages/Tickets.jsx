import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  Ticket as TicketIcon, 
  Check, 
  X, 
  ExternalLink,
  RefreshCw,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';

const Tickets = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const response = await axios.get(`${API}/tickets`, {
        withCredentials: true,
        params
      });
      setTickets(response.data.tickets || []);
    } catch (error) {
      toast.error('Failed to fetch tickets');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const executeTicket = async (ticketId) => {
    try {
      await axios.put(`${API}/tickets/${ticketId}/execute`, {}, {
        withCredentials: true
      });
      toast.success('Ticket executed');
      fetchTickets();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to execute ticket');
    }
  };

  const cancelTicket = async (ticketId) => {
    try {
      await axios.put(`${API}/tickets/${ticketId}/cancel`, {}, {
        withCredentials: true
      });
      toast.success('Ticket cancelled');
      fetchTickets();
    } catch (error) {
      toast.error('Failed to cancel ticket');
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [filter]);

  const formatCurrency = (value) => `€${Math.round(value || 0)}`;
  const formatPercent = (value) => `${((value || 0) * 100).toFixed(3)}%`;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">Pending</Badge>;
      case 'executed':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">Executed</Badge>;
      case 'cancelled':
        return <Badge className="bg-muted text-muted-foreground border-border">Cancelled</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6" data-testid="tickets-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Trade Tickets</h1>
          <p className="text-sm text-muted-foreground">
            Pending and executed trade orders
          </p>
        </div>
        <Button onClick={fetchTickets} variant="outline" size="sm" data-testid="refresh-tickets">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {['all', 'pending', 'executed', 'cancelled'].map((f) => (
          <Button
            key={f}
            variant={filter === f ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter(f)}
            className="capitalize"
            data-testid={`filter-${f}`}
          >
            {f}
          </Button>
        ))}
      </div>

      {/* Tickets List */}
      <div className="space-y-3">
        {loading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-24" />
          ))
        ) : tickets.length === 0 ? (
          <div className="terminal-card">
            <div className="terminal-body text-center py-12">
              <TicketIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No tickets found</p>
              <p className="text-sm text-muted-foreground mt-1">
                Create tickets from the Opportunities page
              </p>
            </div>
          </div>
        ) : (
          tickets.map((ticket) => (
            <div 
              key={ticket.ticket_id} 
              className="terminal-card"
              data-testid={`ticket-${ticket.ticket_id}`}
            >
              <div className="terminal-body">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusBadge(ticket.status)}
                      <span className="text-xs text-muted-foreground font-mono">
                        {ticket.ticket_id}
                      </span>
                    </div>
                    <h3 className="font-medium mb-2 max-w-2xl">{ticket.question}</h3>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Side: </span>
                        <span className="font-mono text-green-500">{ticket.side}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Stake: </span>
                        <span className="font-mono">{formatCurrency(ticket.stake)}</span>
                      </div>
                      {ticket.limit_price && (
                        <div>
                          <span className="text-muted-foreground">Limit: </span>
                          <span className="font-mono">${ticket.limit_price.toFixed(4)}</span>
                        </div>
                      )}
                      {ticket.rationale && (
                        <>
                          <div>
                            <span className="text-muted-foreground">EV: </span>
                            <span className="font-mono text-green-500">
                              {formatPercent(ticket.rationale.ev_percent)}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Conf: </span>
                            <span className="font-mono">
                              {Math.round(ticket.rationale.confidence_score)}
                            </span>
                          </div>
                          <span className={`risk-flag ${ticket.rationale.tail_risk_flag}`}>
                            {ticket.rationale.tail_risk_flag}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      Created: {new Date(ticket.created_at).toLocaleString()}
                      {ticket.executed_at && (
                        <span>| Executed: {new Date(ticket.executed_at).toLocaleString()}</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 ml-4">
                    {ticket.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => executeTicket(ticket.ticket_id)}
                          data-testid={`execute-${ticket.ticket_id}`}
                        >
                          <Check className="w-4 h-4 mr-1" />
                          Execute
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelTicket(ticket.ticket_id)}
                          data-testid={`cancel-${ticket.ticket_id}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                    {ticket.polymarket_url && (
                      <a href={ticket.polymarket_url} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="ghost">
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Tickets;
