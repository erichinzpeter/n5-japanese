// Strichmännchen für die Geschichten: eigene Figuren, als SVG aus Pose, Gesicht und Merkmalen gebaut.
// figureSvg('biji', { pose: 'run', face: 'stressed' }) → SVG-String.
// Linienfarbe = currentColor, Flächen = --figure-paper (Standard Weiß).

const PAPER = 'var(--figure-paper, #fff)';

// Gelenke im Raster 240 × 300. Arme und Beine: [Gelenk, Ende]; l/r aus Sicht des Betrachters.
const POSES = {
  stand: { head: [120, 72], neck: [120, 106], hip: [120, 188], armL: [[98, 146], [88, 178]], armR: [[142, 146], [152, 178]], legL: [[110, 226], [102, 268]], legR: [[130, 226], [138, 268]] },
  wave:  { head: [120, 72], neck: [120, 106], hip: [120, 188], armL: [[98, 146], [88, 178]], armR: [[160, 126], [178, 82]], legL: [[110, 226], [102, 268]], legR: [[130, 226], [138, 268]] },
  run:   { head: [138, 72], neck: [130, 105], hip: [112, 182], armL: [[92, 126], [72, 152]], armR: [[152, 146], [184, 130]], legL: [[88, 218], [46, 224]], legR: [[152, 206], [156, 258]] },
  cheer: { head: [120, 76], neck: [120, 110], hip: [120, 190], armL: [[82, 118], [66, 66]], armR: [[158, 118], [174, 66]], legL: [[104, 226], [92, 268]], legR: [[136, 226], [148, 268]] },
  think: { head: [124, 74], neck: [120, 107], hip: [120, 188], armL: [[96, 152], [122, 160]], armR: [[160, 146], [146, 108]], legL: [[110, 226], [102, 268]], legR: [[130, 226], [138, 268]] },
  sad:   { head: [132, 88], neck: [122, 118], hip: [114, 190], armL: [[112, 156], [108, 192]], armR: [[134, 156], [138, 192]], legL: [[108, 228], [100, 268]], legR: [[124, 228], [128, 268]] },
  sit:   { head: [112, 104], neck: [110, 138], hip: [106, 214], armL: [[96, 174], [118, 200]], armR: [[134, 174], [154, 196]], legL: [[146, 206], [148, 268]], legR: [[158, 212], [166, 268]] },
};

const HEAD_R = 33;

const line = (d, width = 5) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, fill, width = 4) => `<path d="${d}" fill="${fill}" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;

// Gesichter relativ zur Kopfmitte
const EYES = dot(-11, -2) + dot(11, -2);
const FACES = {
  neutral:   EYES + line('M-7 13H7', 3.5),
  happy:     EYES + line('M-11 9Q0 21 11 9', 3.5),
  laugh:     line('M-16 -1Q-11 -8 -6 -1M6 -1Q11 -8 16 -1', 3.5) + shape('M-11 8H11Q8 21 0 21Q-8 21 -11 8Z', '#d9534a', 3),
  surprised: dot(-11, -4, 4) + dot(11, -4, 4) + shape('M0 8a5 6 0 1 0 .01 0Z', PAPER, 3.5),
  sad:       dot(-11, 0) + dot(11, 0) + line('M-17 -7L-8 -11M17 -7L8 -11M-8 17Q0 9 8 17', 3.5),
  angry:     EYES + line('M-18 -13L-7 -8M18 -13L7 -8M-8 15Q0 9 8 15', 3.5),
  stressed:  dot(-11, -2) + dot(11, -2) + line('M-17 -10L-8 -13M17 -10L8 -13M-11 13L-6 9L0 14L6 9L11 13', 3.5),
  sleepy:    line('M-16 -2Q-11 3 -6 -2M6 -2Q11 3 16 -2M-4 13H4', 3.5),
};

// back = hinter dem Kopf, front = vor dem Kopf (relativ zur Kopfmitte); body(pose) = am Körper
const FIGURES = {
  biji: {
    name: 'ビジーさん', color: '#d9534a',
    front: () => line('M-6 -32Q-14 -46 -22 -44M0 -33Q0 -50 -8 -54M7 -32Q12 -46 6 -52', 4),
    body: (p, c, name) => {
      const [x, y] = p.neck;
      const tie = name === 'run'
        ? `M${x - 2} ${y + 8}L${x - 34} ${y + 2}L${x - 44} ${y + 12}L${x - 32} ${y + 18}Z`
        : `M${x - 3} ${y + 6}H${x + 3}L${x + 8} ${y + 38}L${x} ${y + 48}L${x - 8} ${y + 38}Z`;
      return shape(tie, c, 3) + bag(name === 'cheer' ? [66, 252] : p.armL[1]);
    },
  },
  midori: {
    name: 'みどりさん', color: '#4f9d69',
    back: c => shape('M-37 22Q-46 -38 0 -40Q46 -38 37 22Q28 27 22 22H-22Q-28 27 -37 22Z', c),
    front: c => shape('M-32 -6Q-30 -34 0 -34Q30 -34 32 -6Q14 -10 8 -20Q-6 -8 -32 -6Z', c),
    body: (p, c) => skirt(p, c),
  },
  okada: {
    name: 'おかだぶちょう', color: '#4a78b5',
    front: () => line('M-33 -6Q-40 -12 -35 -18M33 -6Q40 -12 35 -18M-14 -30Q0 -44 16 -29', 4)
      + '<g fill="none" stroke="currentColor" stroke-width="3"><circle cx="-11" cy="-2" r="8.5"/><circle cx="11" cy="-2" r="8.5"/><path d="M-2.5 -2H2.5"/></g>',
    // Schnurrbart über dem Gesicht
    top: () => '<path d="M0 3Q-8 0 -15 6Q-6 9 0 6Q6 9 15 6Q8 0 0 3Z" fill="currentColor"/>',
    body: (p, c) => {
      const [x, y] = p.neck;
      return shape(`M${x} ${y + 9}L${x - 13} ${y + 2}V${y + 16}ZM${x} ${y + 9}L${x + 13} ${y + 2}V${y + 16}Z`, c, 3);
    },
  },
  lena: {
    name: 'レナさん', color: '#eab54d',
    back: c => shape('M-28 -8Q-54 0 -47 34Q-36 30 -28 12ZM28 -8Q54 0 47 34Q36 30 28 12Z', c),
    front: c => shape('M-33 -4Q-32 -35 0 -35Q32 -35 33 -4Q22 -20 0 -20Q-22 -20 -33 -4Z', c),
    body: (p, c) => {
      const [x, y] = p.neck;
      return shape(`M${x - 12} ${y + 2}Q${x} ${y + 12} ${x + 12} ${y + 2}L${x + 13} ${y + 12}Q${x} ${y + 21} ${x - 13} ${y + 12}ZM${x + 4} ${y + 16}L${x + 20} ${y + 42}L${x + 8} ${y + 46}L${x - 3} ${y + 18}Z`, '#e07b54', 3);
    },
  },
  yamamoto: {
    name: 'やまもとさん', color: '#c9c4d4',
    back: c => shape('M-14 -34a14 13 0 1 1 28 0a14 13 0 1 1 -28 0Z', c),
    front: c => shape('M-33 -4Q-32 -35 0 -35Q32 -35 33 -4Q24 -24 0 -23Q-24 -24 -33 -4Z', c),
    body: p => skirt(p, '#a986b8'),
  },
};

function bag([x, y]) {
  return shape(`M${x - 6} ${y + 6}V${y - 1}H${x + 6}V${y + 6}`, 'none', 3) + shape(`M${x - 18} ${y + 6}H${x + 18}V${y + 30}H${x - 18}Z`, '#a9764a', 3.5);
}

function skirt({ hip: [x, y], legL, legR }, color) {
  // Im Sitzen liegt der Rock über den Oberschenkeln
  if (Math.abs(legL[0][1] - y) < 15) return shape(`M${x - 6} ${y - 26}L${x + 6} ${y - 26}L${legR[0][0] - 2} ${legR[0][1] - 18}L${legR[0][0] + 4} ${legR[0][1] + 12}L${x - 10} ${y + 8}Z`, color);
  const mid = (legL[0][0] + legR[0][0]) / 2;
  return shape(`M${x - 6} ${y - 24}H${x + 6}L${mid + 30} ${y + 26}Q${mid} ${y + 34} ${mid - 30} ${y + 26}Z`, color);
}

function limb([x, y], [[jx, jy], [ex, ey]]) {
  return `M${x} ${y}Q${jx} ${jy} ${ex} ${ey}`;
}

function figureMarkup(id, { pose = 'stand', face = 'happy' } = {}) {
  const f = FIGURES[id];
  const p = POSES[pose];
  if (!f || !p || !FACES[face]) throw new Error(`Unbekannte Figur, Pose oder Gesicht: ${id}/${pose}/${face}`);
  const shoulder = [p.neck[0], p.neck[1] + 12];
  const foot = ([, [x, y]]) => `M${x} ${y}l${pose === 'run' && y < 240 ? '-4 -11' : '11 1'}`;
  const at = markup => `<g transform="translate(${p.head})">${markup}</g>`;
  return at(f.back ? f.back(f.color) : '')
    + line(`M${p.neck}L${p.hip}` + limb(p.hip, p.legL) + foot(p.legL) + limb(p.hip, p.legR) + foot(p.legR))
    + f.body(p, f.color, pose)
    + line(limb(shoulder, p.armL) + limb(shoulder, p.armR))
    + at(`<circle r="${HEAD_R}" fill="${PAPER}" stroke="currentColor" stroke-width="5"/>`
      + FACES[face] + f.front(f.color) + (f.top ? f.top() : ''));
}

function figureSvg(id, options = {}) {
  return `<svg class="figure" viewBox="0 0 240 300" role="img" aria-label="${FIGURES[id]?.name}">${figureMarkup(id, options)}</svg>`;
}

// Die Katze もち, um die sich die Nachbarinnen streiten
function catSvg() {
  return `<svg class="figure" viewBox="0 0 240 300" role="img" aria-label="もち">`
    + line('M158 246Q206 250 194 206Q190 192 202 186', 6)
    + shape('M84 266Q76 206 118 200Q164 204 160 266Z', PAPER, 5)
    + shape('M138 210Q162 222 160 252Q142 244 138 210Z', '#e39a4f', 3)
    + shape('M76 178L72 136L96 150Q114 144 132 150L156 136L152 178Q150 210 114 210Q78 210 76 178Z', PAPER, 5)
    + shape('M76 160L72 136L96 150Q92 162 76 166Z', '#e39a4f', 3)
    + dot(100, 176) + dot(128, 176)
    + line('M114 184V188M114 188Q108 195 102 190M114 188Q120 195 126 190M66 180L84 183M66 194L84 191M162 180L144 183M162 194L144 191', 3)
    + line('M108 266V248M128 266V248', 4) + '</svg>';
}

if (typeof module !== 'undefined') module.exports = { FIGURES, POSES, FACES, figureMarkup, figureSvg, catSvg };
