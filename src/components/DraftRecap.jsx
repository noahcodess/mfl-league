import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import GradeStamp from './GradeStamp.jsx';
import { getTeam } from '../data/teams.js';
import { links } from '../lib/router.js';

const POINTS = { 'A+': 12, A: 11, 'A-': 10, 'B+': 9, B: 8, 'B-': 7, 'C+': 6, C: 5, 'C-': 4, 'D+': 3, D: 2, 'D-': 1, F: 0 };
const LETTERS = Object.entries(POINTS).sort((a, b) => b[1] - a[1]);
const overall = (list) => {
  const avg = list.reduce((s, p) => s + (POINTS[p.grade] ?? 5), 0) / (list.length || 1);
  return LETTERS.find(([, v]) => avg >= v - 0.5)?.[0] || 'F';
};

// After the last pick: each team's haul with a class grade (best class first).
export default function DraftRecap({ picks }) {
  const teams = {};
  picks.forEach((p) => { (teams[p.team_id] ||= []).push(p); });
  const rows = Object.entries(teams).map(([id, list]) => ({ id, list, grade: overall(list) }))
    .sort((a, b) => (POINTS[b.grade] - POINTS[a.grade]) || a.list[0].pick_no - b.list[0].pick_no);
  return (
    <section className="mt-sec drecap">
      <header><h2>Every team's draft</h2><p>Best class first</p></header>
      <ol>
        {rows.map(({ id, list, grade }) => {
          const team = getTeam(id) || { name: id, code: id };
          return (
            <li key={id} style={{ '--tc': team.color }}>
              <a href={links.team(id)}><TeamBadge team={team} size="md" /><b>{team.name}</b><GradeStamp grade={grade} size="sm" /></a>
              <ul>{list.map((p) => <li key={p.pick_no}><b>{p.pick_no}</b><span>{p.player?.name}</span><small>{p.player?.position}</small><em>{p.grade}</em></li>)}</ul>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
