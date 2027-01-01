// A conference's logo (Overworld or Nether). size in px. Shows nothing for an unknown conference.
import React from 'react';

const KNOWN = new Set(['Overworld', 'Nether']);
export const confLogoSrc = (conf) => (KNOWN.has(conf) ? `${import.meta.env.BASE_URL}img/conf/${conf}.png` : null);

export default function ConfLogo({ conf, size = 28, className = '' }) {
  const src = confLogoSrc(conf);
  return src ? <img className={`conf-logo ${className}`} src={src} alt={`${conf} Conference`} width={size} height={size} loading="lazy" /> : null;
}
