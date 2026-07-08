import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard, Dumbbell, Calendar, Clock, Apple, LogOut, Settings, ListOrdered } from 'lucide-react';

const Layout: React.FC = () => {
  const { logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Routines', path: '/routines', icon: ListOrdered },
    { name: 'Exercises', path: '/exercises', icon: Dumbbell },
    { name: 'Schedule', path: '/schedule', icon: Calendar },
    { name: 'History', path: '/history', icon: Clock },
    { name: 'Nutrition', path: '/nutrition', icon: Apple },
    { name: 'Profile', path: '/profile', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-bg-0 text-text-0 md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 border-r border-line-0 bg-bg-1 p-6 md:flex md:flex-col md:justify-between">
        <div>
          <div className="mb-8 flex items-center gap-3">
            <span className="font-display text-xl font-bold tracking-tighter2 text-text-0">
              Gym<span className="text-accent-0 font-extrabold">Begin</span>
            </span>
          </div>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-3 rounded-ui-sm px-4 py-3 text-sm font-semibold transition-all duration-120 ${
                    isActive
                      ? 'bg-bg-2 text-accent-0 border border-line-1 shadow-ui-glow'
                      : 'text-text-1 hover:bg-bg-2 hover:text-text-0'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-ui-sm px-4 py-3 text-sm font-semibold text-semantic-danger/80 hover:bg-bg-2 hover:text-semantic-danger transition-all duration-120"
        >
          <LogOut className="h-5 w-5" />
          Logout
        </button>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 pb-20 md:pb-0">
        <header className="flex h-16 items-center justify-between border-b border-line-0 bg-bg-1/80 px-6 backdrop-blur-md md:hidden">
          <span className="font-display text-lg font-bold tracking-tighter2 text-text-0">
            Gym<span className="text-accent-0 font-extrabold">Begin</span>
          </span>
          <button
            onClick={handleLogout}
            className="rounded-ui-sm p-2 text-semantic-danger/80 hover:bg-bg-2"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </header>
        <div className="mx-auto max-w-content p-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-16 border-t border-line-0 bg-bg-1/90 backdrop-blur-lg md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex flex-1 flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-all duration-120 ${
                isActive ? 'text-accent-0' : 'text-text-2 hover:text-text-1'
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default Layout;
