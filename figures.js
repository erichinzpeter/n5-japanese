// Strichmännchen für die Geschichten: eigene Figuren in schlichter Tuschezeichnung, als SVG gebaut.
// figureSvg('mariko', { pose: 'wave', face: 'happy' })            → einzelne Figur
// sceneSvg({ place: 'office', actors: [{ id, x, pose, … }], … })  → Bildfeld einer Geschichte
//
// Figur: Füße bei (0, 0), Höhe rund 240, Blick nach rechts. Optionen:
//   pose, face, side (Profil), flip (Blick nach links), talk (offener Mund), hold (Gegenstand in der Hand)

const INK = 'var(--ink, #1d1b19)';
const PAPER = 'var(--paper, #fdfbf5)';

// ===== Strich =====

// Leichtes, aber reproduzierbares Zittern: gleiche Stelle → gleicher Strich
function wobble(x, y, k) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
  return (s - Math.floor(s) - 0.5) * 1.8;
}

// Weiche Kurve durch alle Punkte; [x, y, 1] ist eine Ecke
function curve(points, closed = false) {
  const p = points.map(([x, y, corner]) => ({ x: x + wobble(x, y, 1), y: y + wobble(x, y, 2), corner }));
  const n = p.length;
  const tangent = i => {
    const a = p[closed ? (i - 1 + n) % n : i - 1];
    const b = p[closed ? (i + 1) % n : i + 1];
    return p[i].corner || !a || !b ? [0, 0] : [(b.x - a.x) / 6, (b.y - a.y) / 6];
  };
  const r = v => Math.round(v * 10) / 10;
  let d = `M${r(p[0].x)} ${r(p[0].y)}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    const [ax, ay] = tangent(i);
    const [bx, by] = tangent(j);
    d += `C${r(p[i].x + ax)} ${r(p[i].y + ay)} ${r(p[j].x - bx)} ${r(p[j].y - by)} ${r(p[j].x)} ${r(p[j].y)}`;
  }
  return closed ? d + 'Z' : d;
}

const path = (d, fill, width) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const stroke = (points, width = 3) => path(curve(points), 'none', width);
const area = (points, fill = PAPER, width = 3) => path(curve(points, true), fill, width);
const corners = points => points.map(([x, y]) => [x, y, 1]);
const box = (x, y, w, h, fill = PAPER, width = 3) => area(corners([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), fill, width);
// Kleine Kreise bleiben sauber, sonst sehen Hände und Brillen verbeult aus
const ring = (x, y, rx, ry = rx, fill = PAPER, width = 3) => rx < 10
  ? `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="${width}"/>`
  : area(Array.from({ length: 10 }, (_, i) => [x + rx * Math.cos(i * Math.PI / 5), y + ry * Math.sin(i * Math.PI / 5)]), fill, width);
const dot = (x, y, r = 2.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`;
const label = (x, y, text, size) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${INK}">${text}</text>`;
const move = (x, y, markup, extra = '') => `<g transform="translate(${x} ${y})${extra}">${markup}</g>`;

// ===== Posen =====
// Arme [Ellbogen, Hand], Beine [Knie, Fuß]; lean = Oberkörper kippt um die Hüfte (Grad), drop = Figur sitzt tiefer

const HIP = -88;
const DOWN_L = [[-39, -130], [-31, -98]];
const DOWN_R = [[39, -130], [31, -98]];
const LEGS = { legL: [[-13, -45], [-15, -3]], legR: [[13, -45], [15, -3]] };

const POSES = {
  stand: { armL: DOWN_L, armR: DOWN_R, ...LEGS },
  wave:  { armL: DOWN_L, armR: [[46, -142], [54, -186]], ...LEGS },
  hold:  { armL: DOWN_L, armR: [[40, -122], [54, -146]], ...LEGS },
  point: { armL: DOWN_L, armR: [[46, -146], [74, -158]], ...LEGS },
  shrug: { armL: [[-42, -128], [-60, -150]], armR: [[42, -128], [60, -150]], ...LEGS },
  cheer: { armL: [[-54, -168], [-68, -214]], armR: [[54, -168], [68, -214]], legL: [[-18, -45], [-24, -3]], legR: [[18, -45], [24, -3]] },
  think: { armL: [[-36, -126], [4, -122]], armR: [[42, -130], [20, -164]], ...LEGS },
  walk:  { armL: [[-40, -134], [-42, -104]], armR: [[38, -130], [48, -112]], legL: [[-18, -46], [-38, -8]], legR: [[18, -46], [24, -3]] },
  run:   { lean: 12, armL: [[-46, -146], [-58, -116]], armR: [[40, -126], [62, -144]], legL: [[-20, -44], [-64, -42]], legR: [[34, -58], [34, -6]] },
  bow:   { lean: 42, armL: [[-24, -128], [-6, -94]], armR: [[26, -128], [16, -94]], ...LEGS },
  sad:   { lean: 7, armL: [[-26, -130], [-20, -92]], armR: [[26, -130], [24, -92]], ...LEGS },
  sit:   { drop: 38, armL: [[-36, -124], [-4, -104]], armR: [[36, -124], [34, -104]], legL: [[26, -86], [30, -41]], legR: [[42, -84], [46, -41]] },
};

// ===== Köpfe (relativ zur Kopfmitte, Radius rund 31) =====

const arcs = (x, dir) => stroke([[x - 5, -3 + dir], [x, -3 - 4 * dir], [x + 5, -3 + dir]], 2.8);
const brows = (outer, inner) => shift => stroke([[shift - 17, outer], [shift - 7, inner]], 2.6) + stroke([[shift + 17, outer], [shift + 7, inner]], 2.6);
const FACES = {
  neutral:   { mouth: [[-7, 14], [7, 14]] },
  happy:     { mouth: [[-10, 9], [0, 15], [10, 9]] },
  laugh:     { eyes: 'up', open: true, mouth: [[-10, 9], [0, 15], [10, 9]] },
  surprised: { open: true, brow: brows(-15, -17), mouth: [[-5, 13], [5, 13]] },
  sad:       { brow: brows(-9, -14), mouth: [[-8, 17], [0, 11], [8, 17]] },
  angry:     { brow: brows(-15, -9), mouth: [[-8, 16], [0, 11], [8, 16]] },
  stressed:  { brow: brows(-11, -15), mouth: [[-11, 14], [-6, 10], [-1, 15], [4, 10], [10, 14]] },
  sleepy:    { eyes: 'down', mouth: [[-5, 13], [5, 13]] },
};

function face(id, side, talk) {
  const f = FACES[id];
  const shift = side ? 11 : 0;
  const gap = side ? 7.5 : 11;
  let out = f.eyes ? arcs(shift - gap, f.eyes === 'up' ? 1 : -1) + arcs(shift + gap, f.eyes === 'up' ? 1 : -1)
                   : dot(shift - gap, -4) + dot(shift + gap, -4);
  if (f.brow) out += f.brow(shift);
  if (side && (talk || f.open)) return out; // offener Mund steckt in der Kopfform
  if (talk || f.open) return out + (['happy', 'laugh', 'neutral'].includes(id) ? area([[-11, 8, 1], [0, 10], [11, 8, 1], [7, 18], [0, 21], [-7, 18]], PAPER, 2.8) : ring(0, 15, 6, 5, PAPER, 2.8));
  return out + stroke(f.mouth.map(([x, y]) => [side ? x * 0.7 + 17 : x, y]), 2.8);
}

function headShape(side, open) {
  if (!side) return ring(0, 0, 30, 31);
  const back = [[12, 29], [-6, 30], [-24, 19], [-30, 0], [-24, -20], [-4, -31], [18, -26]];
  return open ? area([[36, -3, 1], [12, 9, 1], [29, 19, 1], ...back, [30, -14]])
              : area([[31, -9], [36, 1], [30, 7], [29, 17], ...back]);
}

// ===== Besetzung =====
// hairBack/hair: hinter/vor dem Gesicht; body: am Oberkörper; dress: Kleid statt Hemd

const tie = (d = 0) => area(corners([[-4 + d, -170], [5 + d, -170], [3 + d, -162], [7 + d, -128], [1 + d, -120], [-5 + d, -128], [-2 + d, -162]]), INK, 2);

const FIGURES = {
  biji: {
    name: 'ビジーさん',
    hair: () => stroke([[-3, -31], [-9, -41], [-1, -49], [6, -43], [0, -39]], 2.6) + stroke([[5, -30], [13, -42]], 2.6) + stroke([[-10, -29], [-19, -38]], 2.6),
    // Fliegende Krawatte beim Rennen, große Armbanduhr
    body: pose => (pose === 'run' ? area(corners([[-2, -168], [-34, -160], [-48, -166], [-46, -152], [-32, -150], [-2, -161]]), INK, 2) : tie()),
    watch: true,
  },
  mariko: {
    name: 'マリコさん',
    dress: true,
    hairBack: side => side ? area([[14, -34], [-10, -41], [-34, -28], [-41, 0], [-40, 28, 1], [-24, 33], [-6, 27, 1], [0, 0]], INK)
                           : area([[0, -41], [-28, -33], [-40, -6], [-42, 27, 1], [-28, 33], [-16, 27, 1], [16, 27, 1], [28, 33], [42, 27, 1], [40, -6], [28, -33]], INK),
    hair: side => side ? area([[24, -21, 1], [6, -36], [-16, -34], [-34, -12], [-33, 25, 1], [-14, 26, 1], [-8, 4], [-6, -12], [10, -14]], INK, 2) + clip(-12, -22)
                       : area([[-31, 6, 1], [-32, -16], [-14, -36], [10, -36], [31, -18], [31, 6, 1], [25, -8], [10, -20, 1], [-6, -11], [-25, -8]], INK, 2) + clip(17, -24),
    body: (pose, hem) => [[-14, -140], [6, -148], [18, -128], [-6, -118], [-20, -98], [12, -100], [2, -80], [26, -76], [-24, -72]].filter(([, y]) => y < hem - 6).map(([x, y]) => dot(x, y, 2.4)).join(''),
  },
  okada: {
    name: '岡田部長',
    wide: 8,
    hair: side => (side ? stroke([[-29, -6], [-37, -2], [-33, 6], [-38, 12], [-27, 13]], 2.6) : stroke([[-30, -4], [-38, 0], [-33, 6], [-37, 12], [-28, 12]], 2.6) + stroke([[30, -4], [38, 0], [33, 6], [37, 12], [28, 12]], 2.6))
      + stroke([[-16, -27], [0, -36], [18, -27]], 2.6)
      + (side ? ring(3, -4, 7.5, 8, 'none', 2.4) + ring(20, -4, 7.5, 8, 'none', 2.4) : ring(-11, -4, 8, 8, 'none', 2.4) + ring(11, -4, 8, 8, 'none', 2.4) + stroke([[-3, -5], [3, -5]], 2.4)),
    mustache: side => side ? area([[34, 3, 1], [22, 4], [13, 11, 1], [26, 10]], INK, 2) : area([[0, 5, 1], [-9, 4], [-16, 11, 1], [0, 9], [16, 11, 1], [9, 4]], INK, 2),
    body: () => area(corners([[0, -165], [-13, -172], [-13, -157], [0, -163], [13, -157], [13, -172]]), INK, 2) + dot(0, -142, 2) + dot(0, -124, 2),
  },
  lena: {
    name: 'レナさん',
    hairBack: side => side ? area([[-26, -14, 1], [-46, -22], [-60, -4], [-52, 22, 1], [-42, 6], [-27, 2, 1]])
                           : area([[-28, -12, 1], [-48, -14], [-54, 8], [-44, 26, 1], [-40, 8], [-28, 4, 1]]) + area([[28, -12, 1], [48, -14], [54, 8], [44, 26, 1], [40, 8], [28, 4, 1]]),
    hair: side => side ? area([[26, -17, 1], [10, -34], [-14, -33], [-31, -12], [-28, 8, 1], [-12, -10], [8, -16]]) + stroke([[-22, -12], [-10, -25]], 2) + stroke([[-8, -18], [6, -27]], 2)
                       : area([[-31, 0, 1], [-28, -22], [0, -37], [28, -22], [31, 0, 1], [18, -14], [0, -19], [-18, -14]]) + stroke([[-14, -21], [-6, -30]], 2) + stroke([[14, -21], [6, -30]], 2),
    body: () => [-140, -122, -104].map(y => stroke([[-21, y], [0, y + 3], [21, y]], 2.4)).join(''),
  },
  yamamoto: {
    name: '山本さん',
    dress: true,
    hairBack: side => ring(side ? -18 : 0, -40, 13, 11),
    hair: side => (side ? area([[27, -17, 1], [8, -35], [-16, -32], [-32, -10], [-28, 10, 1], [-14, -10], [8, -19]]) : area([[-31, -2, 1], [-27, -23], [0, -35], [27, -23], [31, -2, 1], [16, -19], [0, -22], [-16, -19]]))
      + stroke([[-14, -23], [-4, -29]], 2),
    body: (pose, hem) => stroke([[-17, -136], [-19, -110], [-21, hem - 5]], 2.4) + stroke([[17, -136], [19, -110], [21, hem - 5]], 2.4) + stroke([[-17, -136], [0, -133], [17, -136]], 2.4) + box(-10, -116, 20, 15, PAPER, 2.4),
  },
};

function clip(x, y) {
  return `<path d="M${x - 5} ${y - 3}L${x + 5} ${y + 3}" stroke="${PAPER}" stroke-width="4.5" stroke-linecap="round"/>`;
}

// ===== Gegenstände in der Hand (Hand bei 0, 0) =====

const HELD = {
  cup: () => area(corners([[-2, -14], [18, -14], [16, 6], [0, 6]])) + stroke([[18, -10], [26, -6], [17, 1]], 2.6) + stroke([[4, -20], [1, -27], [6, -34]], 2) + stroke([[12, -20], [9, -27], [14, -34]], 2),
  phone: () => box(-6, -20, 13, 24) + stroke([[-2, -14], [3, -14]], 2),
  bag: () => stroke([[-7, 10], [-6, 1], [6, 1], [7, 10]], 2.6) + box(-20, 10, 40, 27) + stroke([[-20, 21], [20, 21]], 2),
  book: () => area(corners([[-4, -22], [14, -28], [14, 2], [-4, 8]])) + area(corners([[14, -28], [32, -22], [32, 8], [14, 2]])),
  umbrella: () => stroke([[0, 14], [0, -146]], 3.4) + stroke([[0, 14], [5, 21], [11, 14]], 3)
    + area([[-84, -104, 1], [-66, -136], [0, -160], [66, -136], [84, -104, 1], [56, -111], [28, -104, 1], [0, -111], [-28, -104, 1], [-56, -111]])
    + stroke([[-28, -104], [-19, -138], [0, -159], [19, -138], [28, -104]], 2.2) + stroke([[0, -160], [0, -168]], 3),
};

function shoe([x, y], dir) {
  return area([[x - 5 * dir, y - 4], [x + 4 * dir, y - 5], [x + 15 * dir, y], [x + 13 * dir, y + 4], [x - 5 * dir, y + 4]], INK, 2);
}

function figureMarkup(id, { pose = 'stand', face: mood = 'happy', side = false, flip = false, talk = false, hold } = {}) {
  const f = FIGURES[id];
  const p = POSES[pose];
  if (!f || !p || !FACES[mood] || (hold && !HELD[hold])) throw new Error(`Unbekannte Figur, Pose, Gesicht oder Gegenstand: ${id}/${pose}/${mood}/${hold}`);
  const wide = f.wide || 0;
  // Im Sitzen und Verbeugen endet das Oberteil an der Hüfte; der Rock kippt nicht mit
  const hem = f.dress && pose !== 'sit' && pose !== 'bow' ? [36, -58] : [27 + wide, HIP + 2];
  const leg = (x, [knee, foot], dir) => stroke([[x, HIP], knee, foot], 3) + shoe(foot, dir);
  const hand = ([[ex, ey], [x, y]], watch) => (watch ? ring(x + (ex - x) * 0.32, y + (ey - y) * 0.32, 4.6, 4.6, PAPER, 3.6) : '') + ring(x, y, 5, 5, PAPER, 2.6);
  const arm = (x, joints, watch) => stroke([[x, -160], joints[0], [joints[1][0], joints[1][1] + (joints[1][1] < joints[0][1] ? 4 : -4)]]) + hand(joints, watch && joints[1][1] < joints[0][1]);
  const torso = area([[-9, -172, 1], [-20 - wide / 2, -163], [-23 - wide, -130], [-hem[0], hem[1], 1], [hem[0], hem[1], 1], [23 + wide, -130], [20 + wide / 2, -163], [9, -172, 1]]);
  const open = talk || Boolean(FACES[mood].open);
  const head = move(0, -200,
    (f.hairBack ? f.hairBack(side) : '') + headShape(side, open) + face(mood, side, talk) + f.hair(side) + (f.mustache ? f.mustache(side) : ''));
  const upper = arm(-20 - wide / 2, p.armL) + torso + f.body(pose, hem[1]) + head
    + (hold ? move(...p.armR[1], HELD[hold]()) : '') + arm(20 + wide / 2, p.armR, f.watch);
  const toLeft = side || ['walk', 'run', 'sit'].includes(pose) ? 1 : -1;
  const skirt = f.dress && pose === 'bow' ? area(corners([[-24, HIP - 12], [24, HIP - 12], [34, -58], [-34, -58]])) : '';
  const all = leg(-11, p.legL, toLeft) + leg(11, p.legR, 1) + skirt + (p.lean ? `<g transform="rotate(${p.lean} 0 ${HIP})">${upper}</g>` : upper);
  return move(0, p.drop || 0, all, flip ? ' scale(-1 1)' : '');
}

// Die Katze もち; Füße bei (0, 0)
function catMarkup() {
  return stroke([[24, -8], [48, -6], [50, -34], [42, -48], [52, -58]], 3.4)
    + area([[-26, 0, 1], [-27, -34], [-12, -56], [12, -56], [27, -34], [26, 0, 1]])
    + area([[10, -54], [26, -34], [25, -14], [14, -30]], INK, 2)
    + area([[-33, -72], [-34, -108, 1], [-16, -96], [14, -96], [32, -108, 1], [32, -72], [18, -52], [-18, -52]])
    + area([[-34, -84], [-34, -108, 1], [-16, -96], [-20, -84]], INK, 2)
    + dot(-11, -76) + dot(11, -76)
    + stroke([[-8, -64], [-4, -61], [0, -66], [4, -61], [8, -64]], 2.4)
    + [[-1, -70], [1, -64]].map(([s, y]) => stroke([[24 * s || 24, y], [44 * s, y - 2]], 2) + stroke([[-24 * s, y + 4], [-44 * s, y + 4]], 2)).join('')
    + stroke([[-7, 0], [-7, -14]], 2.4) + stroke([[7, 0], [7, -14]], 2.4);
}

// ===== Schauplätze (Bildfeld 360 × 320, Boden bei 292) =====

const W = 360;
const H = 320;
const GROUND = 292;

const towers = [[8, 120, 44], [58, 84, 38], [104, 138, 50], [214, 104, 42], [262, 70, 40], [308, 128, 46]];
const PLACES = {
  none: () => stroke([[14, GROUND], [180, GROUND + 1], [346, GROUND]], 2.4),
  street: () => towers.map(([x, y, w]) => stroke(corners([[x, 214], [x, y], [x + w, y], [x + w, 214]]), 2)
      + [0, 1, 2].map(i => stroke([[x + 10, y + 16 + i * 18], [x + w - 10, y + 16 + i * 18]], 1.6)).join('')).join('')
    + stroke([[6, 215], [180, 213], [354, 215]], 2.2) + stroke([[6, GROUND + 10], [180, GROUND + 9], [354, GROUND + 10]], 2.4),
  station: () => stroke(corners([[30, 214], [30, 74], [330, 74], [330, 214]]), 2.4) + stroke(corners([[16, 74], [36, 52], [324, 52], [344, 74], [16, 74]]), 2.4)
    + box(68, 90, 50, 42, PAPER, 2.4) + label(93, 121, '駅', 30)
    + [52, 100].map(x => stroke(corners([[x, 214], [x, 140], [x + 34, 140], [x + 34, 214]]), 2)).join('') + stroke(corners([[258, 214], [258, 146], [316, 146], [316, 214]]), 2) + stroke([[287, 146], [287, 214]], 1.8)
    + stroke([[6, 215], [180, 213], [354, 215]], 2.2),
  home: () => box(24, 46, 74, 66, PAPER, 2.4) + stroke([[61, 46], [61, 112]], 2) + stroke([[24, 79], [98, 79]], 2)
    + stroke([[6, GROUND - 24], [354, GROUND - 24]], 2.2)
    + area([[206, 246, 1], [214, 214], [250, 214], [258, 246, 1]], PAPER, 2.6) + area([[198, 272, 1], [200, 244, 1], [270, 238], [344, 246], [346, 272, 1]]) + stroke([[198, 272], [198, 290]], 3) + stroke([[346, 272], [346, 290]], 3),
  office: () => box(118, 44, 124, 74, PAPER, 2.4) + stroke([[180, 44], [180, 118]], 2) + stroke([[130, 118], [130, 88], [146, 88], [146, 118]], 1.8) + stroke([[196, 118], [196, 72], [216, 72], [216, 118]], 1.8)
    + stroke([[6, GROUND - 40], [354, GROUND - 40]], 2),
  cafe: () => stroke([[20, 96], [340, 96]], 2.4) + [40, 72, 104, 252, 284, 316].map(x => stroke(corners([[x - 8, 78], [x - 7, 94], [x + 7, 94], [x + 8, 78], [x - 8, 78]]), 2)).join('')
    + stroke([[6, GROUND], [354, GROUND]], 2.2),
};

// Gegenstände im Bild (vor den Figuren)
const PROPS = {
  clock: () => ring(0, 0, 24, 25) + stroke([[0, 0], [0, -15]], 3) + stroke([[0, 0], [-9, 7]], 3) + stroke([[-34, -18], [-42, -26]], 2.4) + stroke([[34, -18], [42, -26]], 2.4) + stroke([[-36, 4], [-46, 5]], 2.4) + stroke([[36, 4], [46, 5]], 2.4),
  desk: () => area(corners([[-62, -78], [62, -78], [62, -66], [-62, -66]])) + stroke([[-54, -66], [-54, 0]]) + stroke([[54, -66], [54, 0]]) + box(-40, -108, 44, 28) + stroke([[-18, -80], [-18, -78]]) + stroke([[20, -80], [48, -80]], 5),
  table: () => ring(0, -76, 58, 9) + stroke([[0, -67], [0, 0]]) + stroke([[-24, 0], [0, -6], [24, 0]]),
  umbrella: () => stroke([[0, -92], [0, 2]], 3) + area([[0, -4, 1], [-11, -60], [-4, -80, 1], [4, -80, 1], [11, -60]], INK, 2) + stroke([[0, -80], [0, -96], [7, -102], [13, -94]], 3),
  stool: () => stroke([[-22, -48], [22, -48]], 4) + stroke([[-16, -48], [-20, 0]]) + stroke([[16, -48], [20, 0]]),
  cat: catMarkup,
};

const EFFECTS = {
  rain: () => Array.from({ length: 34 }, (_, i) => {
    const x = (i * 67) % 350 + 8;
    const y = (i * 41) % 262 + 14;
    return stroke([[x, y], [x - 5, y + 15]], 1.6);
  }).join(''),
};

// Kleine Zeichen neben einer Figur
const MARKS = {
  speed: () => [-150, -110, -70].map((y, i) => stroke([[-84 - i * 6, y], [-116 - i * 4, y + 1]], 2.4)).join(''),
  sweat: () => [[42, -226], [52, -210], [-44, -224]].map(([x, y]) => area([[x, y - 8, 1], [x + 4, y + 1], [x, y + 5], [x - 4, y + 1]], PAPER, 2)).join(''),
  gloom: () => stroke([[-22, -262], [-8, -278], [6, -262], [-10, -254], [-20, -268], [2, -280], [20, -266], [8, -254], [-6, -270], [14, -278], [26, -262]], 2.2),
  shine: () => [[-22, -250, -30, -262], [0, -256, 0, -270], [22, -250, 30, -262]].map(([a, b, c, d]) => stroke([[a, b], [c, d]], 2.4)).join(''),
  notes: () => [[40, -246], [66, -262]].map(([x, y]) => ring(x, y, 5, 4, INK, 2) + stroke([[x + 5, y], [x + 5, y - 20], [x + 13, y - 14]], 2.4)).join(''),
};

const escapeXml = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Sprechblase: x/y = Mitte, to = [x, y] der Spitze am Mund
function bubble({ x, y, to, lines }) {
  const rx = Math.max(...lines.map(l => l.length)) * 8.6 + 17;
  const ry = lines.length * 11 + 13;
  const angle = Math.atan2((to[1] - y) / ry, (to[0] - x) / rx);
  const at = a => [x + rx * Math.cos(a), y + ry * Math.sin(a)];
  const steps = 14;
  const open = 0.2;
  const rim = Array.from({ length: steps + 1 }, (_, i) => at(angle + open + i * (2 * Math.PI - 2 * open) / steps));
  rim[0][2] = rim[steps][2] = 1;
  return area([[...to, 1], ...rim], PAPER, 2.6)
    + lines.map((l, i) => `<text x="${x}" y="${y + 6 + (i - (lines.length - 1) / 2) * 22}" text-anchor="middle" font-size="17" fill="${INK}">${escapeXml(l)}</text>`).join('');
}

const wrap = (label, viewBox, cls, markup) => `<svg class="${cls}" viewBox="${viewBox}" role="img" aria-label="${escapeXml(label)}">${markup}</svg>`;

function figureSvg(id, options = {}) {
  return wrap(FIGURES[id]?.name || '', '-110 -290 235 300', 'figure', figureMarkup(id, options));
}

function sceneSvg({ place = 'none', actors = [], props = [], effects = [], bubbles = [], alt = '' }) {
  const part = (group, name) => {
    if (!group[name]) throw new Error(`Unbekannter Bildbaustein: ${name}`);
    return group[name]();
  };
  const at = (list, y, draw) => list.map(o => move(o.x, o.y ?? y, draw(o), ` scale(${o.scale ?? 0.88})`)).join('');
  return wrap(alt, `0 0 ${W} ${H}`, 'scene',
    `<rect width="${W}" height="${H}" fill="${PAPER}"/>` + part(PLACES, place)
    + at(props.filter(o => o.behind), GROUND, o => part(PROPS, o.id))
    + effects.map(e => part(EFFECTS, e)).join('')
    + at(actors, GROUND, a => figureMarkup(a.id, a) + (a.marks || []).map(m => a.flip ? `<g transform="scale(-1 1)">${part(MARKS, m)}</g>` : part(MARKS, m)).join(''))
    + at(props.filter(o => !o.behind), GROUND, o => part(PROPS, o.id))
    + bubbles.map(bubble).join('')
    + path(curve(corners([[3, 3], [W - 3, 3], [W - 3, H - 3], [3, H - 3]]), true), 'none', 3));
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FIGURES, POSES, FACES, HELD, PLACES, PROPS, EFFECTS, MARKS, figureSvg, sceneSvg, catMarkup };
}
