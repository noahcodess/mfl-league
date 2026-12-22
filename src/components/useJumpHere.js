// Scrolls a card into view when the page was opened with its link (like #my-contracts). Returns the ref for the card.
import { useEffect, useRef } from 'react';

export default function useJumpHere(hash) {
  const ref = useRef(null);
  useEffect(() => {
    const go = () => window.location.hash === hash && setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
    go(); window.addEventListener('hashchange', go); return () => window.removeEventListener('hashchange', go);
  }, [hash]);
  return ref;
}
