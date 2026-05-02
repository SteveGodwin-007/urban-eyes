import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Map as MapIcon, 
  ListOrdered, 
  AlertCircle, 
  Settings, 
  CheckCircle2, 
  Eye, 
  Bus,
  ChevronRight,
  Plus,
  Menu,
  X
} from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
}

import { motion, AnimatePresence } from 'motion/react';
import Dashboard from './components/Dashboard';
import PotholeMap from './components/PotholeMap';
import PotholeList from './components/PotholeList';
import AdminPanel from './components/AdminPanel';
import Logo from './components/Logo';
import { Pothole, Stats } from './types';

type View = 'dashboard' | 'map' | 'list' | 'admin';

export default function App() {
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [potholes, setPotholes] = useState<Pothole[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [appInstalled, setAppInstalled] = useState(false);
  const [displayMode, setDisplayMode] = useState<'standalone' | 'browser'>('browser');

  const fetchData = async () => {
    try {
      const [pRes, sRes] = await Promise.all([
        fetch('/api/potholes'),
        fetch('/api/stats')
      ]);
      if (pRes.ok) {
        const pData = await pRes.json();
        setPotholes(Array.isArray(pData) ? pData : []);
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        setStats(sData);
      }
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Polling for updates
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setShowInstallPrompt(true);
    };

    const handleAppInstalled = () => {
      setAppInstalled(true);
      setShowInstallPrompt(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt as EventListener);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt as EventListener);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const updateDisplayMode = () => {
      const isStandalone = mediaQuery.matches || (window.navigator as any).standalone === true;
      setDisplayMode(isStandalone ? 'standalone' : 'browser');
      if (isStandalone) {
        setAppInstalled(true);
      }
    };

    updateDisplayMode();
    if ('addEventListener' in mediaQuery) {
      mediaQuery.addEventListener('change', updateDisplayMode);
    } else {
      // Safari fallback
      (mediaQuery as any).addListener(updateDisplayMode);
    }

    return () => {
      if ('removeEventListener' in mediaQuery) {
        mediaQuery.removeEventListener('change', updateDisplayMode);
      } else {
        (mediaQuery as any).removeListener(updateDisplayMode);
      }
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      setShowInstallPrompt(true);
      return;
    }

    deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult.outcome === 'accepted') {
      setAppInstalled(true);
    }

    setDeferredPrompt(null);
    setShowInstallPrompt(false);
  };

  const handleDismissInstall = () => {
    setShowInstallPrompt(false);
  };

  const handleStatusUpdate = async (id: string, updates: Partial<Pothole>) => {
    try {
      await fetch(`/api/potholes/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      fetchData();
    } catch (err) {
      console.error('Update failed', err);
    }
  };

  const simulateDetection = async () => {
    // Generate a random location in Chennai
    const chennaiBounds = {
      lat: [12.9, 13.15],
      lng: [80.15, 80.3]
    };
    const lat = Math.random() * (chennaiBounds.lat[1] - chennaiBounds.lat[0]) + chennaiBounds.lat[0];
    const lng = Math.random() * (chennaiBounds.lng[1] - chennaiBounds.lng[0]) + chennaiBounds.lng[0];
    const routes = ['19B', '21G', '5C', '11', 'M70'];
    const bboxSize = Math.random() * 30000;

    try {
      await fetch('/api/potholes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: lat,
          longitude: lng,
          confidence: Math.random() * 0.2 + 0.75,
          busRouteId: routes[Math.floor(Math.random() * routes.length)],
          bboxSize
        })
      });
      fetchData();
    } catch (err) {
      console.error('Simulation failed', err);
    }
  };

  return (
    <div className="flex h-screen bg-brand-bg text-brand-text font-sans selection:bg-brand-text selection:text-brand-bg relative">
      {/* Mobile Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-[240px] border-r border-brand-text flex flex-col bg-brand-bg h-full overflow-hidden transition-transform duration-300 lg:static lg:translate-x-0
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-brand-text flex flex-col items-center text-center bg-brand-text text-brand-bg relative">
          <button 
            onClick={() => setIsMobileMenuOpen(false)}
            className="absolute top-4 right-4 lg:hidden text-brand-bg"
          >
            <X size={20} />
          </button>
          <Logo className="w-20 h-20 lg:w-24 lg:h-24 mb-4" />
          <div className="font-serif italic text-[10px] uppercase tracking-widest opacity-60 mb-1">GCC Partnered</div>
          <h1 className="text-lg lg:text-xl font-bold leading-none tracking-tighter uppercase">Urban Eyes</h1>
          <div className="text-[9px] font-mono mt-1 opacity-50">SMART CHENNAI SURVEY</div>
        </div>

        <nav className="flex-1 p-4 space-y-6 lg:space-y-8 overflow-y-auto">
          <section>
            <span className="font-serif italic text-[11px] uppercase opacity-50 block mb-3">Navigation</span>
            <div className="space-y-1">
              <NavItem 
                icon={<LayoutDashboard size={14} />} 
                label="Global Dashboard" 
                active={activeView === 'dashboard'} 
                onClick={() => { setActiveView('dashboard'); setIsMobileMenuOpen(false); }}
              />
              <NavItem 
                icon={<MapIcon size={14} />} 
                label="Geospatial Map" 
                active={activeView === 'map'} 
                onClick={() => { setActiveView('map'); setIsMobileMenuOpen(false); }}
              />
              <NavItem 
                icon={<ListOrdered size={14} />} 
                label="Live Detection Feed" 
                active={activeView === 'list'} 
                onClick={() => { setActiveView('list'); setIsMobileMenuOpen(false); }}
              />
              <NavItem 
                icon={<Settings size={14} />} 
                label="GCC Command Center" 
                active={activeView === 'admin'} 
                onClick={() => { setActiveView('admin'); setIsMobileMenuOpen(false); }}
              />
            </div>
          </section>

          <section className="hidden lg:block">
            <span className="font-serif italic text-[11px] uppercase opacity-50 block mb-3">System Metrics</span>
            <div className="space-y-2">
              <div className="text-[10px] font-mono border border-brand-text p-2 bg-white/50">
                <div className="opacity-50 mb-1 leading-none">UPTIME</div>
                <div className="font-bold">99.98% / STABLE</div>
              </div>
              <div className="text-[10px] font-mono border border-brand-text p-2 bg-white/50">
                <div className="opacity-50 mb-1 leading-none">ACTIVE NODES</div>
                <div className="font-bold">42 EDGE DEVICES</div>
              </div>
            </div>
          </section>
        </nav>

        <div className="p-4 border-t border-brand-text bg-brand-accent/50 space-y-3">
          <button 
            onClick={() => { simulateDetection(); setIsMobileMenuOpen(false); }}
            className="w-full h-10 border border-brand-text bg-brand-text text-brand-bg hover:bg-brand-bg hover:text-brand-text text-[10px] font-mono font-bold uppercase transition-all flex items-center justify-center gap-2"
          >
            <Plus size={14} />
            Simulate Edge Trigger
          </button>
          <div className="flex justify-between font-mono text-[9px] opacity-40">
            <span>V_1.0.4</span>
            <span>GCC_ROOT_01</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-brand-text flex items-center justify-between px-4 lg:px-8 bg-white/30 backdrop-blur-sm sticky top-0 z-20">
          <div className="flex items-center gap-3 lg:gap-12">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 border border-brand-text bg-brand-bg"
            >
              <Menu size={20} />
            </button>
            <div className="hidden sm:flex flex-col">
              <span className="text-[10px] font-serif italic opacity-50 uppercase">Network Status</span>
              <span className="text-xs font-bold font-mono text-green-700 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                EDGE_LINK_STABLE
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-serif italic opacity-50 uppercase leading-none mb-1">Session</span>
              <span className="text-[10px] sm:text-xs font-mono font-bold">{new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' })} IST</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <h2 className="text-[9px] sm:text-[10px] font-mono font-bold bg-brand-text text-brand-bg px-2 sm:px-3 py-1.5 uppercase tracking-wider whitespace-nowrap">
              {activeView.replace(/_/g, ' ')}
            </h2>
            {!appInstalled && (
              <button
                onClick={handleInstallClick}
                className="ml-2 rounded-md border border-brand-text bg-brand-text px-3 py-2 text-[10px] font-bold uppercase text-brand-bg transition hover:bg-black"
              >
                {deferredPrompt ? 'Install App' : 'Install Guide'}
              </button>
            )}
            {appInstalled && (
              <span className="ml-2 rounded-md border border-green-700 bg-green-700/10 px-3 py-2 text-[10px] font-bold uppercase text-green-900">
                Installed
              </span>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 lg:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              className="h-full"
            >
              {activeView === 'dashboard' && <Dashboard stats={stats} potholes={potholes} />}
              {activeView === 'map' && <PotholeMap potholes={potholes} />}
              {activeView === 'list' && <PotholeList potholes={potholes} />}
              {activeView === 'admin' && <AdminPanel potholes={potholes} onUpdate={handleStatusUpdate} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <AnimatePresence>
        {(showInstallPrompt || appInstalled) && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed bottom-4 right-4 z-50 max-w-sm w-full rounded-2xl border border-brand-text bg-white/95 p-4 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-start gap-3">
              <div className="mt-1 text-brand-text">
                {appInstalled ? <CheckCircle2 size={20} /> : <Plus size={20} />}
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold uppercase tracking-wider text-brand-text">{appInstalled ? 'App installed' : 'Install URBAN EYES'}</p>
                <p className="mt-1 text-[11px] leading-5 text-brand-text/70">
                  {appInstalled
                    ? 'URBAN EYES is ready to launch from your home screen.'
                    : 'Add this app to your device for quicker access and offline support.'}
                </p>
              </div>
            </div>
            {!appInstalled ? (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={handleInstallClick}
                  className="w-full rounded-md border border-brand-text bg-brand-text px-4 py-2 text-[11px] font-bold uppercase text-brand-bg transition hover:bg-black"
                >
                  {deferredPrompt ? 'Install' : 'Open install menu'}
                </button>
                <button
                  onClick={handleDismissInstall}
                  className="w-full rounded-md border border-brand-text bg-white px-4 py-2 text-[11px] font-bold uppercase text-brand-text transition hover:bg-brand-accent/80"
                >
                  Dismiss
                </button>
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center justify-between px-3 py-2 text-xs font-mono font-bold uppercase transition-all border ${
        active 
          ? 'bg-brand-text text-brand-bg border-brand-text shadow-none' 
          : 'text-brand-text/60 border-transparent hover:border-brand-text hover:text-brand-text'
      }`}
    >
      <div className="flex items-center gap-2">
        {icon}
        {label}
      </div>
      {active && <span className="text-[9px] bg-brand-bg text-brand-text px-1 leading-none py-0.5">ACTIVE</span>}
    </button>
  );
}
