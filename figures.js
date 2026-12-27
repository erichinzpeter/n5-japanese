// Strichmännchen für die Geschichten: eigene Figuren in schlichter Tuschezeichnung, als SVG gebaut.
// figureSvg('mariko', { pose: 'wave', face: 'happy' })            → einzelne Figur
// sceneSvg({ place: 'office', actors: [{ id, x, pose, … }], … })  → Bildfeld einer Geschichte
//
// Figur: Füße bei (0, 0), Höhe rund 185, Blick nach rechts. Optionen:
//   pose, face, side (Profil), flip (Blick nach links), talk (offener Mund), hold (Gegenstand in der Hand)

const INK = 'var(--ink, #1d1b19)';
const PAPER = 'var(--paper, #fdfbf5)';

// ===== Strich =====

// Leichtes, aber reproduzierbares Zittern: gleiche Stelle → gleicher Strich
function wobble(x, y, k) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
  return (s - Math.floor(s) - 0.5) * 1.5;
}

// Lange Geraden bekommen Zwischenpunkte, damit sie nicht wie mit dem Lineal gezogen wirken
function loosen(points, closed) {
  return points.flatMap((a, i) => {
    const b = points[i + 1] || (closed ? points[0] : null);
    if (!b || !((a[2] && b[2]) || points.length === 2) || Math.hypot(b[0] - a[0], b[1] - a[1]) < 26) return [a];
    return [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]];
  });
}

// Weiche Kurve durch alle Punkte; [x, y, 1] ist eine Ecke
function curve(points, closed = false, seed = 1) {
  const p = loosen(points, closed).map(([x, y, corner]) => ({ x: x + wobble(x, y, seed), y: y + wobble(x, y, seed + 1), corner }));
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

// Zwei dünne, leicht versetzte Linien übereinander wirken wie ein Federstrich mit wechselnder Stärke
const path = (d, fill, width) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const pen = (points, closed, fill, width) => path(curve(points, closed), fill, width * 0.8) + path(curve(points, closed, 5), 'none', width * 0.6);
const stroke = (points, width = 2.6) => pen(points, false, 'none', width);
const area = (points, fill = PAPER, width = 2.6) => pen(points, true, fill, width);
const corners = points => points.map(([x, y]) => [x, y, 1]);
const box = (x, y, w, h, fill = PAPER, width = 2.6) => area(corners([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), fill, width);
// Kleine Kreise bleiben sauber, sonst sehen Hände und Brillen verbeult aus
const ring = (x, y, rx, ry = rx, fill = PAPER, width = 2.6) => rx < 10
  ? `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="${width}"/>`
  : area(Array.from({ length: 10 }, (_, i) => [x + rx * Math.cos(i * Math.PI / 5), y + ry * Math.sin(i * Math.PI / 5)]), fill, width);
const dot = (x, y, r = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`;
const label = (x, y, text, size) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${INK}">${text}</text>`;
const move = (x, y, markup, extra = '') => `<g transform="translate(${x} ${y})${extra}">${markup}</g>`;

// ===== Posen =====
// Arme [Ellbogen, Hand] oder [Ellbogen, Ende, 'back'] (Hand hinter dem Rücken), Beine [Knie, Fuß];
// lean = Oberkörper kippt um die Hüfte (Grad), drop = Figur sitzt tiefer

const HIP = -60;
const HEAD_Y = -150;
const DOWN_L = [[-34, -88], [-20, -70], 'back'];
const DOWN_R = [[34, -88], [20, -70], 'back'];
const LEGS = { legL: [[-11, -30], [-13, -3]], legR: [[11, -30], [13, -3]] };

const POSES = {
  stand: { armL: DOWN_L, armR: DOWN_R, ...LEGS },
  wave:  { armL: DOWN_L, armR: [[44, -92], [54, -128]], ...LEGS },
  hold:  { armL: DOWN_L, armR: [[38, -80], [54, -98]], ...LEGS },
  point: { armL: DOWN_L, armR: [[42, -100], [66, -114]], ...LEGS },
  shrug: { armL: [[-36, -86], [-55, -102]], armR: [[36, -86], [55, -102]], ...LEGS },
  cheer: { armL: [[-52, -112], [-68, -150]], armR: [[52, -112], [68, -150]], legL: [[-14, -30], [-19, -3]], legR: [[14, -30], [19, -3]] },
  think: { armL: DOWN_L, armR: [[40, -84], [22, -110]], ...LEGS },
  walk:  { armL: DOWN_L, armR: [[34, -90], [38, -70]], legL: [[-16, -28], [-34, -10]], legR: [[14, -30], [22, -3]] },
  run:   { lean: 12, armL: [[-36, -100], [-48, -80]], armR: [[36, -84], [54, -100]], legL: [[-12, -26], [-46, -30]], legR: [[26, -38], [25, -5]] },
  bow:   { lean: 42, armL: [[-24, -86], [-2, -66]], armR: [[28, -84], [16, -62]], ...LEGS },
  sad:   { lean: 6, armL: [[-26, -90], [-25, -64]], armR: [[26, -90], [27, -64]], ...LEGS },
  sit:   { drop: 26, armL: [[-32, -84], [-4, -72]], armR: [[34, -86], [30, -70]], legL: [[22, -59], [25, -29]], legR: [[36, -58], [40, -29]] },
  // Hinter einem Tisch: beide Hände liegen vorn
  desk:  { armL: [[-38, -76], [-13, -62]], armR: [[38, -76], [13, -62]], ...LEGS },
};

// ===== Köpfe (relativ zur Kopfmitte, Radius rund 31) =====

const arcs = (x, dir) => stroke([[x - 5, -4 + dir], [x, -4 - 2.5 * dir], [x + 5, -4 + dir]], 2.4);
const brows = (outer, inner) => shift => stroke([[shift - 17, outer], [shift - 7, inner]], 2.6) + stroke([[shift + 17, outer], [shift + 7, inner]], 2.6);
const FACES = {
  neutral:   { mouth: [[-7, 14], [7, 14]] },
  happy:     { mouth: [[-12, 9], [-5, 15], [5, 15], [12, 9]] },
  laugh:     { eyes: 'up', open: true, mouth: [[-10, 9], [0, 15], [10, 9]] },
  surprised: { open: true, brow: brows(-15, -17), mouth: [[-5, 13], [5, 13]] },
  sad:       { brow: brows(-9, -14), mouth: [[-8, 17], [0, 11], [8, 17]] },
  angry:     { brow: brows(-15, -9), mouth: [[-8, 16], [0, 11], [8, 16]] },
  stressed:  { brow: brows(-11, -15), mouth: [[-11, 14], [-6, 10], [-1, 15], [4, 10], [10, 14]] },
  sleepy:    { eyes: 'down', mouth: [[-5, 13], [5, 13]] },
};

function face(id, side, talk) {
  const f = FACES[id];
  const shift = side ? 13 : 0;
  const gap = side ? 7.5 : 11;
  let out = f.eyes ? arcs(shift - gap, f.eyes === 'up' ? 1 : -1) + arcs(shift + gap, f.eyes === 'up' ? 1 : -1)
                   : dot(shift - gap, side ? -8 : -4) + dot(shift + gap, -4);
  if (f.brow) out += f.brow(shift);
  if (side && (talk || f.open)) return out; // offener Mund steckt in der Kopfform
  if (talk || f.open) return out + (['happy', 'laugh', 'neutral'].includes(id) ? area([[-11, 8, 1], [0, 10], [11, 8, 1], [7, 18], [0, 21], [-7, 18]], PAPER, 2.4) : ring(0, 15, 6, 5, PAPER, 2.4));
  return out + stroke(f.mouth.map(([x, y]) => [side ? x * 0.6 + 20 : x, y]), 2.4);
}

function headShape(side, open) {
  if (!side) return ring(0, 0, 30, 31);
  const back = [[10, 30], [-8, 30], [-24, 19], [-31, 0], [-24, -20], [-4, -31], [16, -28]];
  // Offener Mund = Keil, der aus dem Kreis geschnitten ist
  return open ? area([[35, -5, 1], [9, 7, 1], [26, 20, 1], ...back, [28, -18]])
              : area([[30, -12], [34, -2], [31, 5], [29, 16], ...back]);
}

// ===== Besetzung =====
// hairBack/hair: hinter/vor dem Gesicht; body: am Oberkörper; dress: Kleid statt Hemd

const tie = () => area(corners([[-4, -117], [4, -117], [2, -111], [5, -86], [0, -80], [-5, -86], [-2, -111]]), INK, 2);

const FIGURES = {
  biji: {
    name: 'ビジーさん',
    hair: () => stroke([[-1, -31], [-4, -39], [3, -43], [6, -38]], 2.2) + stroke([[-8, -30], [-13, -37]], 2.2) + stroke([[-15, -27], [-21, -33]], 2.2),
    // Fliegende Krawatte beim Rennen, große Armbanduhr
    body: pose => (pose === 'run' ? area(corners([[-1, -117], [-24, -110], [-36, -115], [-35, -103], [-23, -102], [-1, -111]]), INK, 2) : tie()),
    watch: true,
  },
  mariko: {
    name: 'マリコさん',
    dress: true,
    hairBack: side => side ? area([[14, -34], [-10, -41], [-34, -28], [-41, 0], [-40, 28, 1], [-24, 33], [-6, 27, 1], [0, 0]], INK)
                           : area([[0, -41], [-28, -33], [-40, -6], [-42, 27, 1], [-28, 33], [-16, 27, 1], [16, 27, 1], [28, 33], [42, 27, 1], [40, -6], [28, -33]], INK),
    hair: side => side ? area([[24, -21, 1], [6, -36], [-16, -34], [-34, -12], [-33, 25, 1], [-14, 26, 1], [-8, 4], [-6, -12], [10, -14]], INK, 2) + clip(-12, -22)
                       : area([[-31, 6, 1], [-32, -16], [-14, -36], [10, -36], [31, -18], [31, 6, 1], [25, -8], [10, -20, 1], [-6, -11], [-25, -8]], INK, 2) + clip(17, -24),
    body: (pose, hem) => [[-7, -103], [7, -96], [-11, -87], [4, -81], [15, -73], [-16, -70], [-4, -63], [11, -57], [-17, -53]].filter(([, y]) => y < hem - 6).map(([x, y]) => dot(x, y, 1.8)).join(''),
  },
  okada: {
    name: '岡田部長',
    wide: 8,
    hair: side => (side ? stroke([[-29, -6], [-37, -2], [-33, 6], [-38, 12], [-27, 13]], 2.6) : stroke([[-30, -4], [-38, 0], [-33, 6], [-37, 12], [-28, 12]], 2.6) + stroke([[30, -4], [38, 0], [33, 6], [37, 12], [28, 12]], 2.6))
      + stroke([[-16, -27], [0, -36], [18, -27]], 2.6)
      + (side ? ring(5.5, -8, 7.2, 7.6, 'none', 2.2) + ring(20.5, -4, 7.2, 7.6, 'none', 2.2) : ring(-11, -4, 8, 8, 'none', 2.4) + ring(11, -4, 8, 8, 'none', 2.4) + stroke([[-3, -5], [3, -5]], 2.4)),
    mustache: side => side ? area([[34, 3, 1], [22, 4], [13, 11, 1], [26, 10]], INK, 2) : area([[0, 5, 1], [-9, 4], [-16, 11, 1], [0, 9], [16, 11, 1], [9, 4]], INK, 2),
    body: () => area(corners([[0, -112], [-11, -118], [-11, -105], [0, -110], [11, -105], [11, -118]]), INK, 2) + dot(0, -94, 1.6) + dot(0, -80, 1.6),
  },
  lena: {
    name: 'レナさん',
    hairBack: side => side ? area([[-26, -14, 1], [-46, -22], [-60, -4], [-52, 22, 1], [-42, 6], [-27, 2, 1]])
                           : area([[-28, -12, 1], [-48, -14], [-54, 8], [-44, 26, 1], [-40, 8], [-28, 4, 1]]) + area([[28, -12, 1], [48, -14], [54, 8], [44, 26, 1], [40, 8], [28, 4, 1]]),
    hair: side => side ? area([[26, -17, 1], [10, -34], [-14, -33], [-31, -12], [-28, 8, 1], [-12, -10], [8, -16]]) + stroke([[-22, -12], [-10, -25]], 2) + stroke([[-8, -18], [6, -27]], 2)
                       : area([[-31, 0, 1], [-28, -22], [0, -37], [28, -22], [31, 0, 1], [18, -14], [0, -19], [-18, -14]]) + stroke([[-14, -21], [-6, -30]], 2) + stroke([[14, -21], [6, -30]], 2),
    body: () => [-88, -76].map((y, i) => stroke([[-16 - i * 2, y], [0, y + 2], [16 + i * 2, y]], 2)).join(''),
  },
  yamamoto: {
    name: '山本さん',
    dress: true,
    hairBack: side => ring(side ? -18 : 0, -40, 13, 11),
    hair: side => (side ? area([[27, -17, 1], [8, -35], [-16, -32], [-32, -10], [-28, 10, 1], [-14, -10], [8, -19]]) : area([[-31, -2, 1], [-27, -23], [0, -35], [27, -23], [31, -2, 1], [16, -19], [0, -22], [-16, -19]]))
      + stroke([[-14, -23], [-4, -29]], 2),
    body: (pose, hem) => stroke([[-12, -98], [-15, -76], [-17, hem - 4]], 2) + stroke([[12, -98], [15, -76], [17, hem - 4]], 2) + stroke([[-12, -98], [0, -96], [12, -98]], 2) + box(-7, -84, 14, 11, PAPER, 2),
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
  umbrella: () => stroke([[0, 12], [0, -128]], 2.8) + stroke([[0, 12], [4, 18], [9, 12]], 2.4)
    + area([[-72, -92, 1], [-57, -120], [0, -141], [57, -120], [72, -92, 1], [48, -98], [24, -92, 1], [0, -98], [-24, -92, 1], [-48, -98]])
    + stroke([[-24, -92], [-16, -121], [0, -140], [16, -121], [24, -92]], 2) + stroke([[0, -141], [0, -148]], 2.6),
};

function shoe([x, y], dir) {
  return area([[x - 3 * dir, y - 2], [x + 4 * dir, y - 3], [x + 11 * dir, y + 1], [x + 9 * dir, y + 3], [x - 3 * dir, y + 3]], INK, 1.8);
}

function figureMarkup(id, { pose = 'stand', face: mood = 'happy', side = false, flip = false, talk = false, hold } = {}) {
  const f = FIGURES[id];
  const p = POSES[pose];
  if (!f || !p || !FACES[mood] || (hold && !HELD[hold])) throw new Error(`Unbekannte Figur, Pose, Gesicht oder Gegenstand: ${id}/${pose}/${mood}/${hold}`);
  const wide = f.wide || 0;
  // Im Sitzen und Verbeugen endet das Oberteil an der Hüfte; der Rock kippt nicht mit
  const hem = f.dress && pose !== 'sit' && pose !== 'bow' ? [27, -42] : [22 + wide / 2, HIP + 2];
  const leg = (x, [knee, foot], dir) => stroke([[x, HIP], knee, foot]) + shoe(foot, dir);

  // Ein Zug vom Halsansatz über die Schulter bis zur Hand
  const arm = (dir, [elbow, [x, y], back], watch) => {
    const line = stroke([[dir * 8, -115], [dir * (19 + wide / 2), -106], elbow, [x, y]]);
    if (back) return line;
    const wrist = watch && y < elbow[1] ? ring(x + (elbow[0] - x) * 0.4, y + (elbow[1] - y) * 0.4, 3.8, 3.8, PAPER, 2.8) : '';
    const thumb = Math.abs(x) > 30 ? stroke([[x - dir * 2, y - 3], [x - dir * 5, y - 9]], 2.4) : '';
    return line + wrist + thumb + ring(x, y, 4.6, 4.2, PAPER, 2.2);
  };

  // Rumpf: Fläche ohne Rand, dann nur Seiten und Saum. Hals und Schultern bleiben offen.
  const w = 16 + wide / 2;
  const torso = `<path d="M-9 -118L${-w} -104L${-hem[0]} ${hem[1]}H${hem[0]}L${w} -104L9 -118Z" fill="${PAPER}"/>`
    + stroke([[-w, -98], [-w - 2, -84], [-hem[0], hem[1] - 1]]) + stroke([[w, -98], [w + 2, -84], [hem[0], hem[1] - 1]])
    + stroke([[-hem[0], hem[1]], [0, hem[1] + 1.5], [hem[0], hem[1]]]);

  const open = talk || Boolean(FACES[mood].open);
  const head = move(0, HEAD_Y,
    (f.hairBack ? f.hairBack(side) : '') + headShape(side, open) + face(mood, side, talk) + f.hair(side) + (f.mustache ? f.mustache(side) : ''), ' scale(1.08)');
  const upper = arm(-1, p.armL) + (p.armR[2] ? arm(1, p.armR) : '') + torso + f.body(pose, hem[1]) + head
    + (hold ? move(...p.armR[1], HELD[hold]()) : '') + (p.armR[2] ? '' : arm(1, p.armR, f.watch));
  const toLeft = side || ['walk', 'run', 'sit'].includes(pose) ? 1 : -1;
  const skirt = f.dress && pose === 'bow' ? area(corners([[-19, HIP - 8], [19, HIP - 8], [26, -42], [-26, -42]])) : '';
  const all = leg(-9, p.legL, toLeft) + leg(9, p.legR, 1) + skirt + (p.lean ? `<g transform="rotate(${p.lean} 0 ${HIP})">${upper}</g>` : upper);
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

// ===== Schauplätze (rundes Bild, 360 × 360; Boden bei 276, darunter steht der Ort) =====

const SIZE = 360;
const R = 172;
const GROUND = 276;
const CUT = 294;

const tower = (x, y, w, base) => stroke(corners([[x, base], [x, y], [x + w, y], [x + w, base]]), 2)
  + Array.from({ length: Math.floor((base - y - 10) / 9) }, (_, i) => stroke([[x + 5, y + 9 + i * 9], [x + w - 5, y + 9 + i * 9]], 1.8)).join('');

const PLACES = {
  none:    { label: '', draw: () => '' },
  street:  { label: 'みち', draw: () => tower(62, 122, 24, 176) + tower(91, 98, 20, 176) + tower(116, 134, 26, 176)
    + stroke([[40, 178], [100, 176], [148, 178]], 2) + stroke([[128, 180], [120, 206], [66, 238], [38, 262]], 2) + stroke([[148, 180], [158, 204], [118, 240], [86, 282]], 2) },
  station: { label: 'えき', draw: () => stroke(corners([[38, 214], [38, 146], [116, 146], [116, 214]]), 2) + stroke(corners([[30, 146], [42, 132], [112, 132], [124, 146], [30, 146]]), 2)
    + box(64, 152, 26, 22, PAPER, 2) + label(77, 169, '駅', 16) + stroke(corners([[62, 214], [62, 184], [92, 184], [92, 214]]), 2) + stroke([[77, 184], [77, 214]], 1.8)
    + stroke([[22, 215], [80, 214], [130, 216]], 2) },
  home:    { label: 'うち', draw: () => area([[212, 226, 1], [216, 204], [244, 203], [250, 226, 1]]) + area([[204, 250, 1], [206, 226, 1], [262, 221], [326, 227], [328, 250, 1]])
    + stroke([[206, 250], [206, 266]]) + stroke([[326, 250], [326, 262]]) },
  office:  { label: 'かいしゃ', draw: () => '' },
  cafe:    { label: 'きっさてん', draw: () => [110, 250].map(x => stroke([[x, 22], [x, 54]], 2) + area([[x - 17, 70, 1], [x - 9, 55], [x + 9, 55], [x + 17, 70, 1]], PAPER, 2)).join('') },
};

// Gegenstände im Bild (vor den Figuren, mit behind: true dahinter)
const PROPS = {
  clock: () => ring(0, 0, 24, 25) + stroke([[0, 0], [0, -15]]) + stroke([[0, 0], [-10, 7]]) + stroke([[-17, 18], [-21, 26]]) + stroke([[17, 18], [21, 26]])
    + stroke([[-30, -20], [-38, -28]], 2) + stroke([[30, -20], [38, -28]], 2) + stroke([[-34, 0], [-44, 1]], 2) + stroke([[34, 0], [44, 1]], 2),
  desk: () => area(corners([[-62, -48], [-46, -72], [66, -72], [62, -48]])) + area(corners([[-62, -48], [62, -48], [62, 0], [-62, 0]])) + stroke([[66, -72], [66, -14], [62, 0]])
    + area(corners([[-30, -58], [-28, -90], [10, -90], [12, -58]])) + stroke([[-20, -80], [2, -80]], 1.8) + stroke([[-20, -72], [-4, -72]], 1.8)
    + area([[26, -56, 1], [30, -68], [46, -68], [50, -56, 1]]) + stroke([[24, -69], [28, -75], [48, -75], [52, -69]], 3.4),
  table: () => area([[-70, -50], [-52, -40], [0, -35], [52, -40], [70, -50], [70, -14, 1], [48, -20], [26, -10], [0, -18], [-26, -10], [-48, -20], [-70, -14, 1]])
    + ring(0, -52, 70, 14) + stroke([[-50, -12], [-50, 2]]) + stroke([[50, -12], [50, 2]]),
  umbrella: () => stroke([[0, -74], [0, 2]]) + area([[0, -4, 1], [-9, -48], [-3, -64, 1], [3, -64, 1], [9, -48]], INK, 2) + stroke([[0, -64], [0, -78], [6, -83], [11, -76]]),
  stool: () => stroke([[-20, -34], [20, -34]], 3.4) + stroke([[-14, -34], [-18, 0]]) + stroke([[14, -34], [18, 0]]),
  cat: () => `<g transform="scale(.72)">${catMarkup()}</g>`,
};

const EFFECTS = {
  rain: () => Array.from({ length: 30 }, (_, i) => {
    // Raster mit Versatz: gleichmäßig verteilt, aber ohne sichtbare Reihen
    const x = (i % 6) * 60 + 12 + wobble(i, 3, 1) * 34;
    const y = Math.floor(i / 6) * 48 + 34 + wobble(i, 7, 2) * 30;
    return stroke([[x, y], [x - 4, y + 12]], 1.7);
  }).join(''),
};

// Kleine Zeichen neben einer Figur
const MARKS = {
  steps: () => [[-50, -16], [-58, -10], [-66, -3]].map(([x, y]) => stroke([[x, y], [x - 3, y + 5], [x - 2, y + 10]], 2)).join(''),
  speed: () => [[-70, -46], [-76, -30], [-70, -14]].map(([x, y]) => stroke([[x, y], [x - 20, y + 1]], 2)).join(''),
  sweat: () => [[44, -170, 8, -5], [50, -156, 9, -1], [37, -183, 5, -8]].map(([x, y, a, b]) => stroke([[x, y], [x + a, y + b]], 3)).join(''),
  gloom: () => stroke([[-22, -200], [-8, -214], [6, -200], [-10, -193], [-20, -205], [2, -216], [20, -204], [8, -193], [-6, -207], [14, -214], [26, -200]], 1.8),
  shine: () => [[-18, -198, -25, -208], [0, -202, 0, -214], [18, -198, 25, -208]].map(([a, b, c, d]) => stroke([[a, b], [c, d]], 2)).join(''),
  notes: () => [[44, -176], [66, -190]].map(([x, y]) => ring(x, y, 4, 3, INK, 1.8) + stroke([[x + 4, y], [x + 4, y - 16], [x + 11, y - 11]], 2)).join(''),
};

const escapeXml = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Sprechblase: x/y = Mitte, to = [x, y] der Spitze am Mund
function bubble({ x, y, to, lines }) {
  const rx = Math.max(...lines.map(l => l.length)) * 8.6 + 15;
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
  return wrap(FIGURES[id]?.name || '', '-98 -215 208 222', 'figure', figureMarkup(id, options));
}

let clipCount = 0;

function sceneSvg({ place = 'none', caption, actors = [], props = [], effects = [], bubbles = [], alt = '' }) {
  const pick = (group, name) => {
    if (!group[name]) throw new Error(`Unbekannter Bildbaustein: ${name}`);
    return group[name];
  };
  const at = (list, draw) => list.map(o => move(o.x, o.y ?? GROUND, draw(o), ` scale(${o.scale ?? 1})`)).join('');
  const { label: name, draw } = pick(PLACES, place);
  const text = escapeXml(caption ?? name);
  const clip = `scene-clip-${++clipCount}`;
  const half = Math.sqrt(R * R - (CUT - SIZE / 2) ** 2) - 1;
  return wrap(alt, `0 0 ${SIZE} ${SIZE}`, 'scene',
    `<clipPath id="${clip}"><circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${R}"/></clipPath><circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${R}" fill="${PAPER}"/>`
    + `<g clip-path="url(#${clip})">` + draw()
    + at(props.filter(o => o.behind), o => pick(PROPS, o.id)())
    + effects.map(e => pick(EFFECTS, e)()).join('')
    + at(actors, a => figureMarkup(a.id, a) + (a.marks || []).map(m => a.flip ? `<g transform="scale(-1 1)">${pick(MARKS, m)()}</g>` : pick(MARKS, m)()).join(''))
    + at(props.filter(o => !o.behind), o => pick(PROPS, o.id)()) + '</g>'
    + `<circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${R}" fill="none" stroke="${INK}" stroke-width="2"/>`
    + (text ? path(`M${SIZE / 2 - half} ${CUT}H${SIZE / 2 + half}`, 'none', 2) + label(SIZE / 2, CUT + 30, text, 20) : '')
    + bubbles.map(bubble).join(''));
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FIGURES, POSES, FACES, HELD, PLACES, PROPS, EFFECTS, MARKS, figureSvg, sceneSvg, catMarkup };
}
