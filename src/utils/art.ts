/**
 * Simple SVG art generated in code, so the game is playable before any
 * real assets exist. Loaded as textures in BootScene.
 */
// Phaser's loader decodes data URIs with atob, so they must be base64.
const svg = (w: number, h: number, body: string) => {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const bytes = new TextEncoder().encode(markup);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return `data:image/svg+xml;base64,${btoa(bin)}`;
};

const HEART_PATH = "M32 56 C 10 40, 2 28, 2 18 C 2 9, 9 2, 18 2 C 24 2, 29 5, 32 10 C 35 5, 40 2, 46 2 C 55 2, 62 9, 62 18 C 62 28, 54 40, 32 56 Z";

export const ART: Record<string, { url: string; w: number; h: number }> = {
  heart: {
    w: 64,
    h: 60,
    url: svg(
      64,
      60,
      `<defs><radialGradient id="g" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffb3c9"/><stop offset="0.55" stop-color="#ff5d8f"/><stop offset="1" stop-color="#e0306e"/></radialGradient></defs>
       <path d="${HEART_PATH}" fill="url(#g)"/>
       <ellipse cx="19" cy="15" rx="7" ry="4.5" fill="#fff" opacity="0.55" transform="rotate(-30 19 15)"/>`,
    ),
  },
  heartWhite: {
    w: 64,
    h: 60,
    url: svg(64, 60, `<path d="${HEART_PATH}" fill="#ffffff"/>`),
  },
  star: {
    w: 64,
    h: 64,
    url: svg(
      64,
      64,
      `<defs><radialGradient id="g" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff3c4"/><stop offset="0.6" stop-color="#ffd166"/><stop offset="1" stop-color="#f4a63a"/></radialGradient></defs>
       <path d="M32 3 L40 22 L61 24 L45 38 L50 59 L32 48 L14 59 L19 38 L3 24 L24 22 Z" fill="url(#g)" stroke="#ffe7a3" stroke-width="2" stroke-linejoin="round"/>`,
    ),
  },
  sparkle: {
    w: 32,
    h: 32,
    url: svg(32, 32, `<path d="M16 0 C17 11 21 15 32 16 C21 17 17 21 16 32 C15 21 11 17 0 16 C11 15 15 11 16 0 Z" fill="#ffffff"/>`),
  },
  dot: {
    w: 16,
    h: 16,
    url: svg(16, 16, `<circle cx="8" cy="8" r="7" fill="#ffffff"/>`),
  },
  confetti: {
    w: 12,
    h: 20,
    url: svg(12, 20, `<rect x="0" y="0" width="12" height="20" rx="3" fill="#ffffff"/>`),
  },
  glow: {
    w: 64,
    h: 64,
    url: svg(
      64,
      64,
      `<defs><radialGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="32" fill="url(#g)"/>`,
    ),
  },
  cloud: {
    w: 96,
    h: 64,
    url: svg(
      96,
      64,
      `<g fill="#9b8fb0"><circle cx="30" cy="34" r="18"/><circle cx="52" cy="26" r="22"/><circle cx="72" cy="36" r="16"/><rect x="20" y="34" width="62" height="20" rx="10"/></g>
       <circle cx="40" cy="38" r="3" fill="#3d1a4f"/><circle cx="60" cy="38" r="3" fill="#3d1a4f"/>
       <path d="M42 50 Q50 44 58 50" stroke="#3d1a4f" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    ),
  },
  rainbow: {
    w: 64,
    h: 60,
    url: svg(
      64,
      60,
      `<defs><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5d8f"/><stop offset="0.25" stop-color="#ffd166"/><stop offset="0.5" stop-color="#8ef0a6"/><stop offset="0.75" stop-color="#7bdff2"/><stop offset="1" stop-color="#b48cff"/></linearGradient></defs>
       <path d="${HEART_PATH}" fill="url(#r)" stroke="#ffffff" stroke-width="3"/>
       <ellipse cx="19" cy="15" rx="7" ry="4.5" fill="#fff" opacity="0.7" transform="rotate(-30 19 15)"/>`,
    ),
  },
  basket: {
    w: 160,
    h: 100,
    url: svg(
      160,
      100,
      `<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8fb1"/><stop offset="1" stop-color="#d9406f"/></linearGradient></defs>
       <path d="M8 22 L152 22 L134 94 Q132 98 128 98 L32 98 Q28 98 26 94 Z" fill="url(#b)"/>
       <g stroke="#ffb3c9" stroke-width="3" opacity="0.55" fill="none">
         <path d="M14 44 L146 44"/><path d="M19 66 L141 66"/>
         <path d="M45 22 L52 98"/><path d="M80 22 L80 98"/><path d="M115 22 L108 98"/>
       </g>
       <rect x="2" y="14" width="156" height="16" rx="8" fill="#ffd166"/>
       <rect x="10" y="16" width="70" height="5" rx="2.5" fill="#fff" opacity="0.5"/>`,
    ),
  },
  moon: {
    w: 120,
    h: 120,
    url: svg(
      120,
      120,
      `<defs><radialGradient id="m" cx="40%" cy="40%" r="65%"><stop offset="0" stop-color="#fffbe8"/><stop offset="1" stop-color="#ffe7a3"/></radialGradient></defs>
       <circle cx="60" cy="60" r="56" fill="url(#m)"/>
       <circle cx="42" cy="44" r="9" fill="#f3d98a" opacity="0.6"/><circle cx="74" cy="72" r="13" fill="#f3d98a" opacity="0.5"/><circle cx="78" cy="38" r="6" fill="#f3d98a" opacity="0.5"/>`,
    ),
  },
  flame: {
    w: 40,
    h: 64,
    url: svg(
      40,
      64,
      `<defs><radialGradient id="f" cx="50%" cy="70%" r="60%"><stop offset="0" stop-color="#fffbe0"/><stop offset="0.45" stop-color="#ffd166"/><stop offset="1" stop-color="#ff8a3d"/></radialGradient></defs>
       <path d="M20 2 C28 18 38 30 38 44 C38 56 30 62 20 62 C10 62 2 56 2 44 C2 30 12 18 20 2 Z" fill="url(#f)"/>`,
    ),
  },
  cactus: {
    w: 80,
    h: 120,
    url: svg(
      80,
      120,
      `<path d="M40 2 L56 34 L24 34 Z" fill="#ff5d8f"/><circle cx="40" cy="4" r="6" fill="#ffd166"/>
       <circle cx="34" cy="22" r="3" fill="#ffd166"/><circle cx="46" cy="28" r="3" fill="#7bdff2"/>
       <rect x="24" y="34" width="32" height="84" rx="16" fill="#5fc98a"/>
       <rect x="4" y="56" width="16" height="36" rx="8" fill="#5fc98a"/><rect x="10" y="80" width="20" height="12" rx="6" fill="#5fc98a"/>
       <rect x="60" y="48" width="16" height="32" rx="8" fill="#5fc98a"/><rect x="50" y="70" width="20" height="12" rx="6" fill="#5fc98a"/>
       <circle cx="34" cy="62" r="3" fill="#1a0b24"/><circle cx="46" cy="62" r="3" fill="#1a0b24"/>
       <path d="M35 72 Q40 76 45 72" stroke="#1a0b24" stroke-width="2.5" fill="none" stroke-linecap="round"/>
       <circle cx="29" cy="69" r="3" fill="#ff8fb1" opacity="0.7"/><circle cx="51" cy="69" r="3" fill="#ff8fb1" opacity="0.7"/>`,
    ),
  },
  puddle: {
    w: 130,
    h: 34,
    url: svg(
      130,
      34,
      `<ellipse cx="65" cy="17" rx="63" ry="15" fill="#4fb6d6"/><ellipse cx="65" cy="14" rx="52" ry="9" fill="#7bdff2"/>
       <ellipse cx="45" cy="11" rx="14" ry="3" fill="#ffffff" opacity="0.6"/>`,
    ),
  },
};
