// A spoiler on the commissioner's booth (how many plays are left, a play's call or result before it happens, whether
// there's overtime): hidden by default. One click asks "Unhide?", the second click shows it. `key` it to hide it again.
import React, { useState } from 'react';

export default function Spoiler({ children, what = 'Hidden' }) {
  const [step, setStep] = useState(0);
  if (step >= 2) return children;
  return (
    <button type="button" className={`spoiler${step ? ' ask' : ''}`} title="Could give away what happens. Click twice to see it." onClick={() => setStep(step + 1)}>
      {step ? '👁 Unhide' : `🙈 ${what}`}
    </button>
  );
}
