// The bracket on the League tab: only from Week 7 of the real season, counted through every final game.
import React from 'react';
import PlayoffBracket from './PlayoffBracket.jsx';

const PLAYOFFS_FROM = 7, settled = (season) => season.weeks.every((w) => w.games.every((g) => g.status === 'final'));

export default function PlayoffPicture({ season, rec }) {
  return season.current < PLAYOFFS_FROM ? null : <PlayoffBracket rec={rec} settled={settled(season)} rounds={season.playoffs || []} />;
}
