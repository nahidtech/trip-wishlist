import React, { useEffect, useState } from 'react';
import PublicPage from './components/PublicPage.jsx';
import TravelerPortal from './components/TravelerPortal.jsx';
import Icon from './components/Icon.jsx';
import { supabase } from './lib/supabase.js';

function currentView() {
  return new URLSearchParams(window.location.search).get('view') === 'dashboard'
    ? 'dashboard'
    : 'request';
}

export default function App() {
  const [view, setView] = useState(currentView);
  const [session, setSession] = useState(null);

  useEffect(() => {
    if (!supabase) return undefined;
    let mounted = true;
    supabase.auth.getSession().then(({ data: { session: activeSession } }) => {
      if (mounted) setSession(activeSession);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, activeSession) => {
      if (mounted) setSession(activeSession);
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handleBack = () => setView(currentView());
    window.addEventListener('popstate', handleBack);
    return () => window.removeEventListener('popstate', handleBack);
  }, []);

  function navigate(destination) {
    setView(destination);
    const url = new URL(window.location.href);
    if (destination === 'dashboard') url.searchParams.set('view', 'dashboard');
    else url.searchParams.delete('view');
    window.history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="site-root">
      <header className="site-header">
        <div className="header-container">
          <button type="button" className="brand-button" onClick={() => navigate('request')} aria-label="CarryList home">
            <span className="brand-mark"><Icon name="plane" size={20} strokeWidth={2} /></span>
            <span>carry<span className="brand-accent">list</span><span className="brand-dot">.</span></span>
          </button>
          <nav className="main-nav" aria-label="Main navigation">
            <button type="button" className={view === 'request' ? 'nav-active' : ''} onClick={() => navigate('request')}>Make a request</button>
            <button type="button" className={`nav-dashboard ${view === 'dashboard' ? 'nav-active' : ''}`} onClick={() => navigate('dashboard')}><Icon name="lock" size={15} /> <span>Traveler dashboard</span> <Icon name="arrowUp" size={15} /></button>
          </nav>
        </div>
      </header>

      {view === 'request' ? (
        <PublicPage onOpenDashboard={() => navigate('dashboard')} />
      ) : (
        <TravelerPortal session={session} />
      )}

      <footer className="site-footer"><div className="footer-inner"><span><Icon name="heart" size={16} /> Made for the little things that matter.</span><span>CarryList · India Trip Requests</span></div></footer>
    </div>
  );
}
