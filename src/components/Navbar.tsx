import React, { useState, useEffect } from 'react';
import {
  School,
  LayoutDashboard,
  Calculator,
  FileText,
  Users,
  UploadCloud,
  Settings as SettingsIcon,
  LogOut,
  Printer,
  FileDown,
  Menu,
  X,
  Layers,
  Smartphone,
} from 'lucide-react';
import { SchoolSettings } from '../types';

interface NavbarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  settings: SchoolSettings;
  user: { name: string; role: 'admin' | 'teacher'; email: string };
  onLogout: () => void;
  onQuickPrint?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onTabChange,
  settings,
  user,
  onLogout,
  onQuickPrint,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      alert('Share -> "Add to Home Screen" -> "Install App"');
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: LayoutDashboard },
    { id: 'marks-entry', label: 'নম্বর এন্ট্রি', icon: Calculator },
    { id: 'result-cards', label: 'ফলাফল ও মেধাতালিকা', icon: FileText },
    { id: 'students', label: 'শিক্ষার্থী', icon: Users },
    { id: 'bulk-import', label: 'বাল্ক ইম্পোর্ট', icon: UploadCloud, adminOnly: true },
    { id: 'batch-print', label: 'রেজাল্ট কার্ড প্রিন্ট (ব্যাচ)', icon: Layers },
    { id: 'settings', label: 'সেটিংস', icon: SettingsIcon, adminOnly: true },
  ].filter((item: any) => user.role === 'admin' || !item.adminOnly);

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Name */}
          <div
            className="flex items-center gap-3 cursor-pointer select-none"
            onClick={() => onTabChange('dashboard')}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt="Logo" className="w-7 h-7 object-contain" />
              ) : (
                <School className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
                <span>{settings.shortName || 'ISC'}</span>
                <span className="text-[10px] font-normal text-blue-400 border border-blue-400/40 rounded-sm px-1 py-0.2">
                  Result Card
                </span>
              </div>
              <div className="text-[10px] text-slate-400 truncate max-w-[180px] sm:max-w-xs">
                {settings.schoolName}
              </div>
            </div>
          </div>

          {/* Desktop Navigation Links (Compact & Professional) */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Action Buttons & User Menu */}
          <div className="hidden sm:flex items-center gap-2">
            <button
              onClick={handleInstallApp}
              title="Install"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span> </span>
            </button>
            {onQuickPrint && (
              <button
                onClick={onQuickPrint}
                title="Print (A4)"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span> </span>
              </button>
            )}

            <div className="h-6 w-px bg-slate-800 mx-1" />
            <div className="flex items-center gap-2 pl-1">
              <div className="text-right hidden md:block">
                <div className="text-xs font-semibold text-slate-200">{user.name}</div>
                <div className="text-[10px] text-slate-400 capitalize">{user.role}</div>
              </div>
              <button
                onClick={onLogout}
                title="Logout"
                className="text-slate-400 hover:text-red-400 p-2 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile & Small/Medium Screen Three-Dot Menu Button */}
          <div className="flex lg:hidden items-center gap-1.5">
            <button
              onClick={handleInstallApp}
              className="p-2 text-white bg-indigo-600 rounded-lg text-xs"
              title="Install"
            >
              <Smartphone className="w-4 h-4" />
            </button>
            {onQuickPrint && (
              <button
                onClick={onQuickPrint}
                className="p-2 text-white bg-emerald-600 rounded-lg text-xs"
              >
                <Printer className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 focus:outline-hidden border border-slate-700 flex items-center gap-1 cursor-pointer"
              title="Menu / More"
            >
              <Menu className="w-5 h-5" />
              <span className="text-xs font-black tracking-widest px-0.5">⋮</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-slate-900 px-4 pt-2 pb-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onTabChange(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 text-blue-400" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-200">{user.name}</div>
              <div className="text-[10px] text-slate-400">{user.email}</div>
            </div>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onLogout();
              }}
              className="px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 rounded-lg flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
