// Right after Play is pressed, before the broadcast starts: watch it full screen or in the window? onPick(true) = full screen. It has to come from a click, so the browser allows it.
import React from 'react';
import Ask from './Ask.jsx';
import { AskGame } from './AskArt.jsx';

export default function FullScreenAsk({ line, away, home, onPick }) {
  return (
    <Ask title="Watch full screen?" art={away && home && <AskGame away={away} home={home} />} tone="go" no="Keep it in the window" yes="Go full screen" onYes={() => onPick(true)} onNo={() => onPick(false)} onClose={() => onPick(false)}>
      {line && <p>{line}</p>}
    </Ask>
  );
}
