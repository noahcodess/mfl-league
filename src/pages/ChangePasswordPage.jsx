// Logged in with a temporary password: make your own before anything else.
import React from 'react';
import AuthCard from '../components/AuthCard.jsx';
import NewPassword from '../components/NewPassword.jsx';
import { changePassword, signOut } from '../data/session.js';
import { getTeam } from '../data/teams.js';

export default function ChangePasswordPage({ session }) {
  const p = session.profile;
  return (
    <AuthCard team={p.team_id ? getTeam(p.team_id) : null} title="Make your own password" sub="The temporary one worked. This one replaces it, and nobody else can see it.">
      <NewPassword username={p.username} yes="Save it" busyText="Saving..." onSave={async (pass) => { await changePassword(pass); await session.refresh(); }}>
        <p className="auth-keep"><b>Remember this password.</b> You log in with it on any device, as <b>{p.username}</b>.</p>
      </NewPassword>
      <button type="button" className="auth-out" onClick={() => signOut(false)}>Log out</button>
    </AuthCard>
  );
}
