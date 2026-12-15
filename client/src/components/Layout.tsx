import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Scale, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSelector } from './LanguageSelector';

export interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

export const DashboardLayout: React.FC<{
  title: string;
  subtitle?: string;
  navItems: NavItem[];
  children: React.ReactNode;
}> = ({ title, subtitle, navItems, children }) => {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-primary text-white">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 border border-gold-accent/30">
          <Scale className="h-5 w-5 text-gold-accent" />
        </div>
        <div>
          <div className="text-sm font-bold tracking-wide gold-engraved-dark">VERITAX AI</div>
          <div className="text-[11px] text-white/70">{t('app.tagline')}</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-white text-navy-primary'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-lg bg-navy-deep/70 p-3">
          <div className="text-xs font-semibold text-white truncate">{user?.fullName}</div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/75 capitalize">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{user?.role} Portal</span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm font-medium text-white hover:bg-white/10"
        >
          <LogOut className="h-4 w-4" />
          <span>{t('common.logout')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface-page">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 no-print">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="w-64 shrink-0">{sidebarContent}</div>
          <div className="flex-1 bg-navy-deep/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="border-b border-surface-border bg-white px-4 sm:px-6 py-4 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden rounded-lg border border-surface-border p-2 text-navy-primary"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <h1 className="text-lg font-bold gold-engraved">{title}</h1>
              {subtitle && <p className="text-xs text-ink-secondary">{subtitle}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
            <LanguageSelector />
            <span className="hidden sm:inline-block rounded-md border border-gold-accent/40 bg-navy-light px-2.5 py-1 font-semibold gold-engraved capitalize">
              {user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
