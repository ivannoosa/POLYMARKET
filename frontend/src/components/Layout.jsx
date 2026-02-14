import React from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth, useTheme } from '../App';
import { useWallet } from './WalletProvider';
import { Button } from './ui/button';
import { 
  LayoutDashboard, 
  TrendingUp, 
  AlertTriangle, 
  LineChart, 
  Ticket, 
  Settings, 
  LogOut,
  Sun,
  Moon,
  Shield,
  History,
  Wallet
} from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { address, isConnected, connect, formatAddress } = useWallet();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/opportunities', label: 'Daily Picks', icon: TrendingUp },
    { path: '/history', label: 'History', icon: History },
    { path: '/risk', label: 'Risk Console', icon: AlertTriangle },
    { path: '/backtest', label: 'Backtest', icon: LineChart },
    { path: '/tickets', label: 'Tickets', icon: Ticket },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="sidebar" data-testid="sidebar">
        <div className="p-4 border-b border-border">
          <Link to="/dashboard" className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-green-500" />
            <span className="font-heading font-bold text-lg sidebar-label">NC Trading</span>
          </Link>
        </div>
        
        <nav className="flex-1 p-2 space-y-1">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              data-testid={`nav-${item.path.slice(1)}`}
            >
              <item.icon className="w-4 h-4" />
              <span className="sidebar-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-2 border-t border-border space-y-1">
          {/* Wallet Status */}
          {isConnected ? (
            <div className="px-3 py-2 text-xs">
              <div className="flex items-center gap-2 text-green-500">
                <Wallet className="w-3 h-3" />
                <span className="font-mono sidebar-label">{formatAddress(address)}</span>
              </div>
            </div>
          ) : (
            <button
              onClick={() => connect('metamask')}
              className="nav-item w-full text-muted-foreground"
            >
              <Wallet className="w-4 h-4" />
              <span className="sidebar-label">Connect Wallet</span>
            </button>
          )}

          <button
            onClick={toggleTheme}
            className="nav-item w-full"
            data-testid="theme-toggle"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="sidebar-label">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
          
          <div className="px-3 py-2">
            <div className="flex items-center gap-2">
              {user?.picture && (
                <img 
                  src={user.picture} 
                  alt={user.name} 
                  className="w-6 h-6 rounded-full"
                />
              )}
              <span className="text-sm truncate sidebar-label">{user?.name}</span>
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            className="nav-item w-full text-red-500 hover:text-red-400"
            data-testid="logout-btn"
          >
            <LogOut className="w-4 h-4" />
            <span className="sidebar-label">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
