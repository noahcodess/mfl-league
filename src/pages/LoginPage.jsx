// Logging in: coaches and the commissioner use their username and password; a new coach takes "First time here" and uses the commissioner's one-time passcode (links.join opens that one).
import React, { useState } from 'react';
import AuthCard from '../components/AuthCard.jsx';
import PasswordField from '../components/PasswordField.jsx';
import JoinLeagueForm from '../components/JoinLeagueForm.jsx';
import { signIn } from '../data/session.js';
import { getTeam } from '../data/teams.js';

export default function LoginPage({ notice, first = false }) {
  const [join, setJoin] = useState(first), [invite, setInvite] = useState(null), [user, setUser] = useState(''), [pass, setPass] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const go = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { await signIn(user, pass); } catch (x) { setErr(x.message); setBusy(false); } };
  if (invite) return <AuthCard team={getTeam(invite.teamId)} title={`Welcome, Coach ${invite.coachName}`} sub={`The ${invite.teamName} are yours. Make a password and you're in.`}><JoinLeagueForm invite={invite} setInvite={setInvite} /></AuthCard>;
  return (
    <AuthCard title={join ? 'Welcome to the MFL' : 'Welcome back'}>
      <div className="swt auth-swt" role="tablist">
        <button type="button" role="tab" aria-selected={!join} className={join ? '' : 'on'} onClick={() => setJoin(false)}>Log in</button>
        <button type="button" role="tab" aria-selected={join} className={join ? 'on' : ''} onClick={() => setJoin(true)}>First time here</button>
      </div>
      {join ? <JoinLeagueForm key="join" setInvite={setInvite} /> : (
        <form key="login" className="auth-form" onSubmit={go}>
          <div className="af"><label htmlFor="login-user">Username</label><span><input id="login-user" value={user} autoFocus autoComplete="username" autoCapitalize="none" spellCheck="false" onChange={(e) => setUser(e.target.value)} /></span></div>
          <PasswordField id="login-pass" label="Password" value={pass} autoComplete="current-password" onChange={(e) => setPass(e.target.value)} />
          {(err || notice) && <p className="auth-err" role="alert">{err || notice}</p>}
          <button className="auth-go" disabled={busy || !user.trim() || !pass}>{busy ? 'Logging in...' : 'Log in'}</button>
        </form>
      )}
    </AuthCard>
  );
}
