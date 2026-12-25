const INK = '#1d1a2f';

export const boxArt = (n: number, open = false) => `<svg viewBox="0 0 160 130" aria-hidden="true">${open
  ? `<path d="M20 52L2 26 62 16l18 24 18-24 60 10-18 26z" fill="#b8793a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M20 52h120v70H20z" fill="#9a5f2a" stroke="${INK}" stroke-width="5"/>`
  : `<path d="M14 40L34 14h92l20 26z" fill="#e2ab63" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M14 40h132v82H14z" fill="#cf9048" stroke="${INK}" stroke-width="5"/><path d="M68 14l-4 26v22h32V40l-4-26z" fill="#fff6e0" opacity=".55"/>`}
  ${open ? '' : `<text x="80" y="107" text-anchor="middle" font-family="Chango, sans-serif" font-size="44" fill="${INK}">${n + 1}</text>`}</svg>`;
