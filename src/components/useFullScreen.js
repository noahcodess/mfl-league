// Full screen for a whole page: [is it on, go, leave]. go has to come from a click. Phones that can't do it just carry on as they are.
import { useEffect, useState } from 'react';

export default function useFullScreen() {
  const [on, setOn] = useState(!!document.fullscreenElement);
  useEffect(() => { const look = () => setOn(!!document.fullscreenElement); document.addEventListener('fullscreenchange', look); return () => document.removeEventListener('fullscreenchange', look); }, []);
  const go = () => document.documentElement.requestFullscreen?.()?.catch(() => {}), leave = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  return [on || !document.documentElement.requestFullscreen, go, leave];
}
