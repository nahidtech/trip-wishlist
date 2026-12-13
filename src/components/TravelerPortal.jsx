import React, { useEffect, useState } from 'react';
import { isConfigured, supabase } from '../lib/supabase.js';
import Icon from './Icon.jsx';
import TravelerDashboard from './TravelerDashboard.jsx';

function LoginCard() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signIn(event) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setBusy(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;
      setPassword('');
    } catch (signInError) {
      console.error('Traveler sign-in failed:', signInError);
      setError('Sign in failed. Please check your email and password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-layout">
      <div className="login-art">
        <span className="login-art-badge"><Icon name="shield" size={17} /> PRIVATE ACCESS</span>
        <div className="login-art-icon"><Icon name="package" size={52} strokeWidth={1.4} /></div>
        <h1>A smoother trip starts with a better list.</h1>
        <p>Everything your team needs, all in one secure place. No more searching through group chats.</p>
        <div className="login-art-footer"><Icon name="plane" size={20} /> INDIA TRIP · TRAVELER PORTAL</div>
      </div>
      <div className="login-card">
        <div className="login-icon"><Icon name="lock" size={22} /></div>
        <span className="section-kicker">TRAVELER SIGN IN</span>
        <h2>Welcome back.</h2>
        <p>Sign in to view and manage everyone's requests.</p>

        {!isConfigured && (
          <div className="form-notice error" role="alert">
            <Icon name="shield" size={18} />
            <span>Supabase has not been configured. Add your project URL and publishable key to the .env file.</span>
          </div>
        )}

        <form onSubmit={signIn}>
          <div className="form-field">
            <label htmlFor="traveler-email">Email address</label>
            <input
              id="traveler-email"
              type="email"
              placeholder="traveler@company.com"
              autoComplete="username"
              value={email}
              required
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="traveler-password">Password</label>
            <input
              id="traveler-password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              required
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          {error && <div className="form-notice error" role="alert">{error}</div>}
          <button className="primary-button submit-button" type="submit" disabled={!isConfigured || busy}>
            {busy ? 'Signing in...' : 'Sign in to dashboard'}
            <Icon name="arrow" size={18} />
          </button>
        </form>
        <div className="login-footnote"><Icon name="shield" size={17} /> Only authorized travelers can access requests.</div>
      </div>
    </div>
  );
}

export default function TravelerPortal({ session }) {
  const [access, setAccess] = useState('checking');

  useEffect(() => {
    let cancelled = false;
    if (!session?.user || !supabase) {
      setAccess('checking');
      return undefined;
    }

    async function checkAccess() {
      setAccess('checking');
      const { data, error } = await supabase
        .from('trip_admins')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        console.error('Admin access check failed:', error);
        setAccess('error');
      } else {
        setAccess(data ? 'allowed' : 'denied');
      }
    }

    checkAccess();
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  if (!isConfigured || !session?.user) return <LoginCard />;

  if (access === 'checking') {
    return <div className="portal-state"><div className="loading-spinner" /><p>Verifying your access...</p></div>;
  }

  if (access !== 'allowed') {
    return (
      <div className="portal-state">
        <div className="portal-state-icon"><Icon name="shield" size={30} /></div>
        <h2>{access === 'denied' ? 'Access not granted' : 'Unable to verify access'}</h2>
        <p>
          {access === 'denied'
            ? 'Your account does not have traveler permissions. Ask the organizer to add your user ID to trip_admins.'
            : 'Please check your Supabase database and try signing in again.'}
        </p>
        <button className="outline-button dark" onClick={() => supabase.auth.signOut()} type="button">
          <Icon name="logout" size={17} /> Sign out
        </button>
      </div>
    );
  }

  return <TravelerDashboard user={session.user} onSignOut={() => supabase.auth.signOut()} />;
}
