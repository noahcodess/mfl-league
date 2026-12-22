import React, { useEffect, useState } from 'react';
import BirthdayShow from './BirthdayShow.jsx';
import { useFarewell } from '../data/farewell.js';
import { farewellNow, finishFarewell, useFarewellWatch } from '../data/farewellCeremony.js';
import { currentPhase, currentSeason, offseasonStep } from '../data/teams.js';
import { viewerIsBoss } from '../data/viewer.js';

// Plays the Birthday & Farewell show, and only for the commissioner (he shares his screen in the Discord call): when he starts
// the ceremony, or opens it again from the Live tab. When it reaches the last slide, the league finds out who retired. For everyone
// else this keeps an eye on the ceremony, so their Live tab changes by itself when it starts and when it ends.
export default function BirthdayShowGate({ version, reload }) {
  const data = useFarewell(currentSeason(), version), [playing, setPlaying] = useState(false);
  useFarewellWatch(currentPhase() === 'offseason' && [0, 1, 2].includes(offseasonStep()), reload);
  useEffect(() => {
    const play = () => setPlaying(true);
    window.addEventListener('mfl-bday-replay', play); return () => window.removeEventListener('mfl-bday-replay', play);
  }, []);
  if (!playing || !data?.at || !viewerIsBoss()) return null;
  const last = async () => { if (farewellNow().finished) return; try { await finishFarewell(); await reload(); } catch { /* the Live tab still offers the show, and it opens up by itself after an hour */ } };
  return <BirthdayShow retired={data.retired || []} season={currentSeason()} onLast={last} onClose={() => setPlaying(false)} />;
}
