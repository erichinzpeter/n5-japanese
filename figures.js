// Strichmännchen für die Geschichten: eigene Figuren im Stil einfacher Lehrbuch-Cartoons (Filzstift, Schwarz auf Weiß).
// figureSvg('mariko', { pose: 'wave', face: 'happy' }) → ganze Figur
// headSvg('geenen', { face: 'angry' })                 → nur der Kopf
//
// Figur: Füße bei (0, 0), Höhe rund 195. Optionen:
//   pose, face, view ('front' | 'side' | 'back'; side blickt nach rechts), flip (gespiegelt), talk (offener Mund), hold (Gegenstand),
//   indoors (true = Pantoffeln, 'tatami' = Socken, 'wc' = Toilettenpantoffeln)

const INK = 'var(--ink, #161412)';
const PAPER = 'var(--paper, #fff)';
const PEN = 3.5; // Strichstärke, rund 5 % der Kopfbreite

// ===== Filzstift =====

const fract = v => v - Math.floor(v);
// Jede Zeichnung hat ihr eigenes Zittern, damit keine zwei Köpfe deckungsgleich sind; gleiche Angaben → gleiches Bild
let drawing = 0;
let weight = 1; // Stiftdruck dieser Zeichnung
let bow = 0; // Krümmung des Oberkörpers in Grad, gemessen am Hals
const hash = text => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);

// Zufall zwischen −1 und 1, einmal je Zeichnung und Merkmal
const vary = i => random(drawing * 1.7 + 3, i);
const random = (seed, i) => fract(Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) * 2 - 1;

// Weiches Rauschen zwischen −1 und 1: gleiche Stelle → gleicher Strich
function noise(seed, t) {
  const i = Math.floor(t);
  const f = t - i;
  const s = f * f * (3 - 2 * f);
  return random(seed, i) * (1 - s) + random(seed, i + 1) * s;
}

// Krümmt den Oberkörper vom Saum aus nach vorn: der Rücken wird ein Bogen, die Beine bleiben stehen
function bent([x, y, corner], degrees = bow) {
  const up = -60 - y;
  if (!degrees || up <= 0) return [x, y, corner];
  const full = degrees * Math.PI / 180;
  const reach = Math.min(up, 52); // darüber geht es gerade weiter
  const angle = full * reach / 52;
  const along = 52 / full;
  return [along * (1 - Math.cos(angle)) + (up - reach) * Math.sin(angle) + x * Math.cos(angle), -60 - along * Math.sin(angle) - (up - reach) * Math.cos(angle) + x * Math.sin(angle), corner];
}

// Kurve durch alle Punkte, an Ecken ([x, y, 1]) geteilt; liefert dicht abgetastete Teilstücke
function sample(points, closed = false) {
  if (bow) points = points.map(q => bent(q));
  // Jeder Stützpunkt sitzt ein wenig daneben, damit nichts spiegelgleich wirkt
  const at = drawing + points[0][0] * 0.7 + points[0][1] * 0.9;
  const xs = points.map(q => q[0]);
  const ys = points.map(q => q[1]);
  const off = Math.min(1.9, (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys)) / 52);
  let p = points.map(([x, y, c], i) => [x + noise(at + 3, i / 2.6) * off, y + noise(at + 60, i / 2.6) * off, c]);
  if (closed) {
    const c = p.findIndex(q => q[2]);
    p = c > 0 ? [...p.slice(c), ...p.slice(0, c)] : p;
    p = [...p, p[0]];
  }
  const loop = closed && !p[0][2];
  const runs = [];
  let run = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i];
    const b = p[i + 1];
    const before = a[2] ? a : p[i - 1] || (loop ? p[p.length - 2] : a);
    const after = b[2] ? b : p[i + 2] || (loop ? p[1] : b);
    const steps = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.2));
    for (let k = run.length ? 1 : 0; k <= steps; k++) {
      const t = k / steps;
      run.push([0, 1].map(d => 0.5 * (2 * a[d] + (b[d] - before[d]) * t
        + (2 * before[d] - 5 * a[d] + 4 * b[d] - after[d]) * t * t + (3 * a[d] - before[d] - 3 * b[d] + after[d]) * t * t * t)));
    }
    if (b[2] || i === p.length - 2) { runs.push(run); run = []; }
  }
  // Glätten nimmt den Kurven die Knicke an den Stützpunkten; Enden und Ecken bleiben stehen
  return runs.map(r => {
    const ring = loop && runs.length === 1;
    const last = r.length - 1;
    const passes = r.length > 40 ? 20 + vary(77) * 10 : 3;
    for (let pass = 0; pass < passes; pass++) {
      r = r.map((q, i) => {
        if (!ring && (i === 0 || i === last)) return q;
        const a = r[i === 0 ? last - 1 : i - 1];
        const b = r[i === last ? 1 : i + 1];
        return [q[0] / 2 + (a[0] + b[0]) / 4, q[1] / 2 + (a[1] + b[1]) / 4];
      });
    }
    return r;
  });
}

const num = v => Math.round(v * 10) / 10;
const poly = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${num(x)} ${num(y)}`).join('');

// Ein Strich als gefüllte Form: leicht zittrige Mittellinie, wechselnde Breite, runde Tintenpunkte an den Enden
function stroke(points, width = PEN, closed = false) {
  // Alles ist mit demselben Stift gezogen: feine Linien sind nur wenig dünner
  width = width >= 2 && width < PEN ? PEN - (PEN - width) * 0.5 : width;
  let strips = '';
  let caps = '';
  const seed = points[0][0] * 0.37 + points[0][1] * 0.73 + points.length + drawing;
  const press = weight + random(seed, 9) * (width < 2 ? 0 : 0.05);
  const ends = [random(seed, 7), random(seed, 8)].map(v => (closed ? 0 : v * 0.2 - 0.16));
  sample(points, closed).forEach((run, n) => {
    const left = [];
    const right = [];
    const last = run.length - 1;
    run.forEach(([x, y], i) => {
      const [ax, ay] = run[Math.max(0, i - 1)];
      const [bx, by] = run[Math.min(last, i + 1)];
      const l = Math.hypot(bx - ax, by - ay) || 1;
      const [nx, ny] = [-(by - ay) / l, (bx - ax) / l];
      const fade = Math.min(1, i / 4, (last - i) / 4);
      // Kurzes Zittern kommt in Schüben, dazwischen läuft der Strich ruhig
      const burst = Math.min(0.5, Math.max(0.14, noise(seed + n + 130, i / 9) * 1.2));
      const shift = (noise(seed + n, i / 13) * 0.6 + noise(seed + n + 20, i / 3.4) * burst * (0.75 + vary(75) * 0.2)) * (0.95 + vary(76) * 0.35) * Math.min(1, width / PEN) * fade;
      const w = width / 2 * (press + noise(seed + n + 50, i / 10) * 0.17 + noise(seed + n + 90, i / 3) * 0.1 + ends[0] * Math.max(0, 1 - i / 5) + ends[1] * Math.max(0, 1 - (last - i) / 5));
      left.push([x + nx * (shift + w), y + ny * (shift + w)]);
      right.unshift([x + nx * (shift - w), y + ny * (shift - w)]);
      if (i === 0 || i === last) caps += `M${num(x - w)} ${num(y)}a${num(w)} ${num(w)} 0 1 0 ${num(2 * w)} 0a${num(w)} ${num(w)} 0 1 0 ${num(-2 * w)} 0Z`;
    });
    strips += poly([...left, ...right]) + 'Z';
  });
  return `<path d="${strips}" fill="${INK}"/><path d="${caps}" fill="${INK}"/>`;
}

const fill = (points, color = PAPER) => `<path d="${poly(sample(points, true).flat())}Z" fill="${color}"/>`;
const shape = (points, width = PEN, color = PAPER) => fill(points, color) + stroke(points, width, true);
const black = points => shape(points, 1.6, INK);
const sharp = points => points.map(([x, y]) => [x, y, 1]);
const mirror = points => points.map(([x, y, c]) => [-x, y, c]);
const oval = (x, y, rx, ry = rx, from = -1.4) => Array.from({ length: 10 }, (_, i) => [x + rx * Math.cos(from + i * Math.PI / 5), y + ry * Math.sin(from + i * Math.PI / 5)]);
const lines = (list, width) => list.map(l => stroke(l, width)).join('');
const place = (x, y, markup, angle = 0, sx = 1, sy = 1) => `<g transform="translate(${num(x)} ${num(y)})${angle ? ` rotate(${num(angle)})` : ''}${sx !== 1 || sy !== 1 ? ` scale(${sx} ${sy})` : ''}">${markup}</g>`;

// ===== Köpfe (Mitte bei 0, 0) =====

const HEADS = {
  // Der Strich schließt oben nicht ganz, wie von Hand gezogen
  round: [[2, -33], [-15, -30], [-28, -17], [-32, 1], [-27, 19], [-13, 31], [3, 33], [19, 28], [30, 13], [32, -5], [26, -22], [14, -31], [4, -33.5]],
  egg:   [[2, -31], [-13, -28], [-23, -15], [-24, 1], [-19, 16], [-9, 28], [1, 31], [11, 27], [20, 14], [24, -2], [22, -17], [13, -28], [3, -31.5]],
  // Offener Mund: Keil, der schräg nach oben zeigt
  talk:  [[34, -12.5], [35.5, -8.5], [32, -5], [20, 3], [7, 12, 1], [15, 15], [24, 18.5], [23, 25], [12, 32], [-3, 34], [-19, 28], [-30, 14], [-32, -3], [-27, -19], [-13, -31], [4, -33], [20, -26], [31, -15]],
  // Schmales Gesicht zur Seite gedreht: schlichtes Oval, die Drehung zeigen Haar und Gesicht
  turned: [[4, -31], [-10, -29], [-21, -17], [-24, 0], [-19, 17], [-7, 28], [5, 31], [16, 27], [24, 15], [27, 0], [25, -16], [16, -27]],
  // Mund zu: Die Stirn läuft in eine stumpfe Nase, darunter schneidet eine eckige Kerbe den Mund ein, die Lippe springt spitz vor. nose: Nasenspitze, cut: Mundwinkel
  side: ([x, y], [cx, cy]) => [[x - 2.5, y - 7], [x - 0.5, y - 1.5], [x - 2, y + 2, 1], [cx + 4.5, cy + 2.5, 1], [cx + 14, cy + 8.5, 1], [cx + 12, cy + 14], [22, 28], [14, 32.5], [4, 34], [-7, 33], [-21, 27], [-31, 13], [-32, -4], [-26, -20], [-12, -31], [4, -33], [19, -27.5], [29, -17]],
  // Mit Schnurrbart: fast rund, der Umriss setzt am Bart aus
// … spricht er, klappt darunter der Unterkiefer auf
  bearded: [[13, 17, 1], [20, 22], [24, 26], [22, 31], [13, 35.5], [3, 37], [-10, 35], [-23, 28], [-32, 14], [-33, -3], [-27, -19], [-14, -30], [3, -33], [18, -28], [28, -17], [33, -3], [34, 5]],
  shaded: [[29, 20], [23, 28], [10, 33], [-5, 33], [-20, 27], [-31, 13], [-32, -4], [-26, -20], [-12, -31], [4, -33], [19, -28], [30, -16], [35, -3], [35, 6]],
};

const eye = (x, y, tilt = 0) => place(x, y, `<path d="${poly(sample(oval(0, 0, 3.6 + random(drawing, x) * 0.4, 4 + random(drawing, y + x) * 0.4), true).flat())}Z" fill="${INK}"/>`, tilt + random(drawing, x + 3) * 14);
const arcUp = (x, y) => stroke([[x - 5.5, y + 2.5], [x - 4, y - 1], [x - 0.5, y - 2.8], [x + 3.4, y - 1.2], [x + 5.2, y + 2.2]], 2.7);
const arcDown = (x, y) => stroke([[x - 5.5, y - 1.5], [x - 3.6, y + 1.3], [x, y + 2.4], [x + 3.6, y + 1.2], [x + 5.5, y - 1.6]], 2.7);

// eyes: dot | up | down; brow: [außen, innen] über dem Auge; mouth vorn / lips: Mundwinkel im Profil; open: Mund offen
const FACES = {
  // bend: Schnurrbart hängt (+) oder schwingt nach oben (−)
  neutral:   { bend: 0.5, eyes: 'dot', mouth: [[-7, 14], [0, 15], [7, 14]], lips: [15, 11.5] },
  happy:     { bend: 0, eyesOnly: 'up', eyes: 'dot', mouth: [[-7, 11], [-4, 14.5], [1, 16], [5.5, 14.5], [8, 10.5]], lips: [14, 7] },
  laugh:     { bend: -1.8, eyes: 'up', open: 'smile' },
  proud:     { bend: 0, browOnly: [-15, -16], eyes: 'up', mouth: [[-9, 11], [-4, 15], [2, 16], [9, 11]], lips: [14, 7] },
  surprised: { bend: 2, eyes: 'dot', brow: [-12, -13], open: 'round' },
  sad:       { bend: 6, eyes: 'dot', brow: [-9, -14], mouth: [[-7, 18], [-1, 13], [7, 17]], lips: [14, 11.5] },
  angry:     { bend: 4, eyes: 'dot', brow: [-15, -9], mouth: [[-8, 17], [0, 13], [8, 17]], lips: [14, 11.5] },
  worried:   { bend: 2, wave: 2.2, eyes: 'dot', brow: [-10, -14], mouth: [[-11, 15], [-7, 12], [-2, 16], [3, 12], [7, 16], [11, 13]], lips: [14, 14] },
  sleepy:    { bend: 2, eyes: 'down', mouth: [[-5, 14], [0, 15], [6, 14]], lips: [16, 12.5] },
};

// Kopfform und Gesicht; soft = schmales Gesicht (egg). Der Schnurrbart ersetzt den gezeichneten Mund.
function faceMarkup(mood, view, talk, { soft, moustache, glasses, nose }) {
  // Unter dem Schnurrbart sieht man kein Lächeln: Dann lachen nur die Augen
  const f = moustache ? { ...FACES[mood], eyes: FACES[mood].eyesOnly || FACES[mood].eyes, brow: FACES[mood].browOnly || FACES[mood].brow } : FACES[mood];
  const open = talk ? f.open || 'talk' : f.open;
  const arc = { up: arcUp, down: arcDown }[f.eyes];
  // Hinter der Brille sind die Lidbögen schmaler
  const draw = !arc ? (glasses && view === 'side' ? (x, y) => place(x, y, eye(0, 0), 0, 0.82, 0.82) : eye) : glasses ? (x, y) => place(x, y, arc(0, 0), 0, view === 'side' ? 0.48 : 0.75, 0.65) : view === 'side' && !soft ? (x, y) => place(x, y, arc(0, 0), 0, 0.85, 0.95) : arc;
  const raise = glasses ? 5.6 : 0;
  if (view === 'side' && !soft) {
    const tilted = Boolean(open);
    const lift = glasses ? 6 : 0;
    const outline = !tilted ? moustache ? HEADS.shaded : HEADS.side(nose, f.lips) : moustache ? HEADS.bearded : HEADS.talk;
    const at = tilted ? (glasses ? [[14.2, -10.7], [2, -6]] : moustache ? [[17, -12.5], [3, -6]] : arc ? [[18.5, -12], [5, -7.5]] : [[20.5, -12], [5, -6]]) : glasses ? [[21, -5], [8, -5]] : moustache ? [[17, -12.5], [3, -6]] : arc ? [[18.5, -10], [4, -5]] : [[21, -10.5], [6, -5.5]];
    let out = fill(outline) + stroke(outline, PEN, !moustache) + at.map(([x, y]) => draw(x, y, 28)).join('');
    if (f.brow) out += at.map(([x, y], i) => stroke(i ? [[x - (glasses ? 8 : 5), y + f.brow[0] + 5 - lift], [x + (glasses ? 1 : 4), y + f.brow[1] + 3 - lift]] : [[x - (glasses ? 4 : 7), y + f.brow[1] + 4 - lift], [x + (glasses ? 2.5 : -1.5), y + (f.brow[0] + f.brow[1]) / 2 + 5 - lift]], 2.6)).join('');
    return out;
  }
  const turned = view === 'side';
  const outline = turned ? HEADS.turned : soft ? HEADS.egg : HEADS.round;
  const gap = soft ? 9 : 11;
  const low = soft ? 2 : 0; // schmale Gesichter haben Pony, Augen und Brauen sitzen tiefer
  const skull = fill(outline) + stroke(outline, PEN, turned);
  // Gedreht rückt das ganze Gesicht nach rechts
  const finish = features => skull + (turned ? place(8.6, 0, features, 0, 0.72, 1) : features);
  let out = draw(-gap, low - 4, 10) + draw(gap, low - 5, 10);
  const reach = soft ? 3.5 : 6;
  if (f.brow) out += stroke([[-gap - (turned ? 1 : reach), f.brow[0] - (turned ? -0.5 : 1) + low - raise], [-gap + 5, f.brow[1] - 1 + low - raise]], 2.6) + stroke([[gap + (turned ? 1.5 : reach), f.brow[0] - (turned ? -1 : 2) + low - raise], [gap - 5, f.brow[1] - 1 + low - raise]], 2.6);
  if (open === 'round') return finish(out + shape(oval(0, moustache ? 23 : 15, moustache ? 4 : 5, moustache ? 4 : 6), 2.7));
  if (open) {
    const smile = moustache ? [[-10, 15, 1], [0, 16], [11, 15, 1], [8, 23], [1, 26], [-6, 23]] : [[-10, 8, 1], [0, 10], [11, 8, 1], [8, 17], [1, 21], [-7, 17]];
    const speak = moustache ? smile : [[-7, 11, 1], [0, 12], [8, 11, 1], [5, 18], [0, 20], [-5, 18]];
    return finish(out + shape(open === 'smile' ? smile : speak, 2.7));
  }
  return finish(moustache ? out : out + place(vary(63), 14, stroke(f.mouth.map(([x, y]) => [x * (1 + vary(64) * 0.18), (y - 14) * (1 + vary(65) * 0.2)]), 2.8), vary(66) * 9));
}

// ===== Besetzung =====
// hair[Ansicht](): [hinter dem Kopf, vor dem Kopf]; body: Kleidung auf dem Rumpf; build: Körperform

// Haarstriche
const ticks = list => lines(list.map((l, i) => l.map(([x, y], k) => (k ? [x + random(drawing + i, 3) * 1.6, y + random(drawing + i, 4) * 1.6] : [x, y]))), 2.7);

// Gewellter Umriss entlang einer Ellipse (Winkel in Grad, 0 = rechts, im Uhrzeigersinn)
function curls(rx, ry, from, to, count, bump, x = 0, y = 0, loosely = 0.5) {
  const out = [];
  const at = (t, grow) => {
    const a = (from + (to - from) * t / count) * Math.PI / 180;
    return [x + (rx + grow) * Math.cos(a), y + (ry + grow) * Math.sin(a)];
  };
  const loose = i => i + (i > 0 && i < count ? random(drawing + 11, i) * 0.27 : 0);
  for (let i = 0; i <= count; i++) {
    const [a, b] = [loose(i), loose(i + 1)];
    const high = bump * (1 + random(drawing + 17, i) * loosely);
    out.push([...at(a, 0), 1]);
    if (i < count) out.push(at(a + 0.12, high * 0.7), at((a + b) / 2, high), at(b - 0.12, high * 0.7));
  }
  return out;
}

const tie = (tip = -77, sort = Math.floor((vary(40) + 1) * 1.5)) => black(sharp([
  [[-5, -121], [5, -121], [2.5, -113], [6, tip - 7], [0, tip], [-5, tip - 7], [-2, -113]],
  [[-4, -121], [4, -122], [2.5, -114], [5, tip + 3], [1, tip + 5], [-3.5, tip + 2], [-2.5, -114]],
  [[-5, -121], [4, -121], [2, -112], [3, -98], [7, tip - 5], [3, tip + 1], [-2, tip - 6], [-2, -112]],
][Math.min(sort, 2)]));
const flyingTie = () => black([[-1, -121, 1], [-15, -117], [-29, -122], [-45, -119, 1], [-42, -108, 1], [-29, -114], [-15, -110], [0, -115, 1]]);

// Schnurrbart: dichte Bürste, links fast schwarz, rechts ausgefranst
function brush(fromX, toX, top, base) {
  const n = Math.round(Math.abs(toX - fromX) / 3);
  const at = t => [fromX + (toX - fromX) * t, base(t)];
  return stroke(Array.from({ length: 9 }, (_, i) => at(i / 8)), 4)
    + Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) ** 1.3;
      const [x, y] = at(t);
      const ragged = random(drawing + 5, i);
      return stroke([[x + 0.8 + ragged * 0.6, y - top(t) - ragged * 1.5], [x, y]], 3.4 - 1.5 * t);
    }).join('');
}

const FIGURES = {
  biji: {
    name: 'ビジーさん', latin: 'Biji', nose: [37, 0], stance: 0, build: 'man', wide: 4, watch: true,
    hair: {
      front: () => ['', ticks([[[-13, -32], [-17, -39]], [[-5, -34], [-7, -42]], [[4, -34], [4, -42], [10, -45], [14, -40]]])],
      side:  () => ['', ticks([[[-13, -32], [-18, -39]], [[-20, -27], [-27, -33]], [[-26, -20], [-34, -24]], [[8, -33], [9, -41], [15, -43], [18, -38]]])],
      back:  () => ['', ticks([[[13, -32], [17, -39]], [[5, -34], [7, -42]], [[-4, -34], [-4, -42], [-10, -45], [-14, -40]]])],
    },
    body: (view, pose) => (view === 'back' ? '' : pose === 'run' ? flyingTie() : tie()),
  },
  mariko: {
    name: 'マリコさん', latin: 'Mariko', nose: [36, -1], stance: 1, build: 'dress', soft: true, heels: true,
    hair: {
      front: () => [black([[0, -41], [-19, -38], [-33, -23], [-37, -2], [-38, 15], [-41, 25], [-36, 29], [-30, 26, 1], [-24, 31], [-17, 25], [0, 10], [16, 23], [21, 29], [27, 25, 1], [34, 31], [39, 25], [38, 12], [36, -4], [32, -24], [18, -38]]),
        black([[-25, 4, 1], [-28, -14], [-20, -32], [0, -38], [20, -32], [28, -14], [25, 4, 1], [22, -11], [9, -28, 1], [-2, -21], [-18, -14]]) + clip(18, -28, 34)],
      // Gedreht: Pony vom Scheitel nach vorn, die Seite hinter das Ohr gestrichen, im Nacken ungleiche Spitzen
      side:  () => ['', black([[24, -17, 1], [23, -26], [14, -37], [0, -42], [-17, -39], [-31, -29], [-38, -13], [-39, 4], [-40, 16], [-45, 25], [-41, 29], [-35, 26, 1], [-31, 33], [-25, 28, 1], [-20, 32], [-15, 24], [-14, 14, 1], [-15, 8], [-18, 0], [-14.5, -7.5, 1], [-5, -12], [2, -19], [7, -28, 1], [11, -22], [18, -19]]) + clip(10, -32, 24) + shape([[-12, -6], [-16, -5], [-17.5, 0], [-15.5, 6], [-12, 7], [-9.5, 3], [-9, -3]], 2.4)],
      back:  () => ['', black([[0, -41], [-19, -38], [-33, -23], [-37, -2], [-38, 14], [-41, 25], [-35, 30], [-27, 27, 1], [-19, 33], [-9, 32], [-4, 29, 1], [5, 34], [16, 33], [21, 28, 1], [29, 32], [38, 28], [39, 13], [36, -4], [32, -24], [18, -38]]) + clip(-19, -25, -32)],
    },
    // Runder Kragen
    body: view => (view === 'back' ? stroke([[-8, -117], [0, -114], [8, -117]], 2.7) : lines([[[-9, -118], [-10, -110], [-1, -109], [0, -116]], [[0, -116], [2, -109], [11, -110], [9, -118]]], 2.7)),
  },
  geenen: {
    name: 'ゲーネンさん', latin: 'Geenen', nose: [37, 1], stance: 2, build: 'man', wide: 5, moustache: true,
    hair: {
      front: (open, mood) => ['', sideburns(-1) + sideburns(1) + brush(-18, 14, t => 8 - 3 * Math.abs(t - 0.5), t => 14 - mood.bend * 0.4 + mood.bend * 4 * (t - 0.5) ** 2 + (mood.wave || 0) * Math.sin(t * 12.6))],
      side:  (open, mood) => ['', ticks([[[-33.5, -10], [-39, -13]], [[-34, -2], [-41, -2]], [[-33.5, 7], [-38, 10]]]) + brush(13, 34, () => 7, t => 15 - t + Math.max(-5, mood.bend) * 1.1 * (0.5 - t))],
      back:  () => ['', sideburns(-1) + sideburns(1)],
    },
    // Sakko mit Revers
    body: view => (view === 'back' ? '' : tie() + lines([[[-8, -115], [-10, -102], [-3, -86]], [[8, -115], [10.5, -101], [4, -85]]], 2.9) + dotAt(3, -66)),
    under: () => dotAt(3, -66),
  },
  maehner: {
    name: 'メーナーさん', latin: 'Mähner', nose: [39, 1], stance: 3, build: 'man', wide: 5, tall: true,
    hair: {
      front: () => ['', shape([...curls(36, 36, 172, 368, 10, 7.5, 0, -3), [31, 3], [28, -12, 1], [23, -20], [15, -22, 1], [8, -27], [0, -25, 1], [-8, -28], [-15, -23, 1], [-23, -19], [-28, -10, 1], [-31, 4]])
        + ticks([[[-17, -37], [-14, -33], [-16, -29]], [[9, -39], [7, -32]], [[27, -26], [23, -24]]])],
      side:  () => {
        const outer = curls(34, 35, 140, 312, 9, 8, -3, -2, 0.5);
        return ['', fill([...outer, [18, -27], [9, -25], [2, -20], [-2, -12], [-8, -6], [-9, 3], [-14, 9], [-15, 17], [-20, 22]]) + stroke(outer)
          + stroke([[19, -29], [7, -27], [-2, -21, 1], [-3, -14], [-10, -9, 1], [-12, -2], [-11, 5]]) + stroke([[-13, 10], [-14, 17], [-21, 22], [-28, 21]]) + ticks([[[-6, -36], [-3, -29], [-10, -27], [-11, -33]], [[-29, -17], [-22, -13]], [[-26, 6], [-20, 3], [-23, -3]]])];
      },
      back:  () => ['', shape(curls(35, 36, 60, 420, 15, 7.5)) + ticks([[[-9, -29], [-3, -27], [-4, -21]], [[21, -17], [17, -13], [19, -8]], [[-24, -8], [-19, -5], [-20, 1]], [[3, 1], [8, 4], [6, 10]], [[-13, 18], [-8, 21], [-9, 26]]])],
    },
    // Pullover mit V-Ausschnitt
    body: view => (view === 'back' ? '' : stroke([[-8, -117], [1, -98, 1], [9, -118]], 3)),
  },
  braun: {
    name: 'ブラウンさん', latin: 'Braun', nose: [37, -2], stance: 2, build: 'skirt', soft: true, heels: true,
    hair: {
      front: () => ['', shape([[-20, 29], [-35, 31], [-44, 19, 1], [-37, 19], [-31, 8], [-34, -6], [-31, -25], [-18, -38], [1, -41], [19, -38], [32, -25], [34, -6], [31, 8], [37, 19], [44, 19, 1], [35, 31], [20, 29], [20, 13], [23, -2], [19.5, -15], [8, -25], [-6, -31, 1], [-12, -21], [-21, -11], [-23, 0], [-20, 13]])
        + ticks([[[-12, -34], [-22, -24], [-28, -9]], [[10, -33], [21, -23]], [[29, 4], [29, 14], [34, 23]]])],
      side:  () => ['', shape([[19.5, -22, 1], [15, -33], [5, -41], [-12, -41], [-27, -32], [-35, -13], [-34, 5], [-40, 18], [-49, 20, 1], [-41, 31], [-29, 32, 1], [-20, 37], [-7, 33, 1], [-9, 20], [-9, 4], [-6, -10], [0, -21], [7, -29, 1], [13, -26]])
        + ticks([[[1, -36], [-11, -27], [-19, -9]], [[-15, -34], [-25, -21]], [[-19, 3], [-20, 16], [-28, 26]], [[-28, 0], [-29, 11]]])],
      back:  () => ['', shape([[0, -40], [-18, -38], [-31, -25], [-34, -6], [-31, 8], [-38, 20], [-44, 20, 1], [-35, 32], [-25, 28, 1], [-15, 35], [-7, 29, 1], [3, 34], [9, 28, 1], [19, 34], [26, 28, 1], [36, 31], [44, 20, 1], [38, 20], [31, 8], [34, -6], [31, -25], [18, -38]])
          + ticks([[[-4, -35], [-16, -24], [-21, -6]], [[4, -35], [16, -24], [21, -6]], [[-24, 6], [-26, 15], [-32, 23]], [[2, 9], [1, 22]], [[25, 4], [27, 14]]])],
    },
    // Perlenkette
    body: view => (view === 'back' ? [[-7, -118], [-2, -115], [3, -115], [8, -118]] : [[-9, -117], [-6, -111], [0, -108], [6, -111], [9, -117]]).map(([x, y]) => shape(oval(x, y, 2.6), 1.9)).join(''),
  },
  nakayama: {
    name: '中山さん', latin: 'Nakayama', nose: [36, 1], stance: 1, build: 'man', wide: 7, glasses: true,
    hair: {
      front: () => ['', black([[-29.5, 3, 1], [-34, -12], [-27, -31], [-8, -39], [13, -37], [30, -24], [31.5, -6, 1], [28.5, -15], [23, -24], [6, -26], [-11, -30, 1], [-19, -23], [-28, -12]]) + flecks([[-14.5, -31, 118, 4], [-6, -33, 106, 4.5], [3, -32, 98, 5], [11.5, -31.3, 88, 5.5], [20, -28.5, 72, 4]]) + specs([-11, 11], -4)],
      side:  (open) => ['', black([[17, -25, 1], [17, -30.5, 1], [7, -36], [-10, -39], [-27, -29], [-35, -12], [-34, 3, 1], [-29, -2, 1], [-27, 4, 1], [-23, -5, 1], [-20, 0, 1], [-17, -13], [-7, -23], [8, -27]]) + flecks([[7, -31, 14, 6], [-2, -31, 32, 8], [-9, -31, 48, 10], [-18, -25, 62, 12], [-26, -17, 78, 11]]) + (open ? place(8.5, -8.5, specs([-6.5, 6.5], 0), -21) : specs([8, 21], -5)) + stroke(open ? [[-5, -5], [-15, -2]] : [[0, -5], [-13, -3]], 2.4)],
      back:  () => ['', black([[0, -39], [-18, -36], [-31, -23], [-35, -5], [-33, 7, 1], [-26, 3], [-20, 10, 1], [-13, 5], [-6, 12, 1], [1, 6], [8, 12, 1], [15, 5], [22, 9, 1], [27, 3], [33, 6, 1], [35, -5], [31, -23], [18, -36]]) + flecks([[-23, -10, 108, 14], [-13, -18, 101, 11], [-5, -6, 94, 15], [4, -19, 88, 10], [12, -8, 80, 14], [22, -14, 70, 12]])],
    },
    // Strickjacke mit Knöpfen; under: was unter verschränkten Armen hervorschaut
    under: () => stroke([[0, -77], [-1, -60]], 2.9) + dotAt(6, -70),
    body: (view, pose) => (view === 'back' ? '' : POSES[pose].folded || pose === 'read' ? lines([[[-9, -118], [-2, -97], [-1.5, -90]], [[9, -118], [0, -97]]], 2.9) : lines([[[-9, -118], [-2, -97], [-1, -60]], [[9, -118], [0, -97]]], 2.9) + dotAt(5, -86) + dotAt(6, -74)),
  },
  // ===== Gäste der Geschichten (guest: nur dort zu sehen) =====
  // Antiquitätenhändler im Yukata des Gasthauses, mit Baskenmütze und Koteletten
  yamada: {
    name: '山田さん', latin: 'Yamada', guest: true, nose: [37, 1], stance: 2, build: 'dress', wide: 8,
    hair: {
      front: () => ['', cap(0) + ticks([[[-32, -6], [-31, 4], [-28, 9]], [[32, -6], [31, 4], [28, 9]], [[-35, -5], [-35, 3]], [[35, -5], [35, 3]]])],
      side:  () => ['', cap(-4) + ticks([[[-15, -10], [-16, 2], [-13, 11]], [[-20, -9], [-21, 3], [-18, 13]], [[-32, -4], [-33, 6], [-29, 15]], [[-26, -6], [-27, 6], [-24, 16]]])],
      back:  () => ['', cap(0) + ticks([[[-26, -6], [-25, 10]], [[-15, -6], [-14, 14]], [[-3, -6], [-3, 16]], [[9, -6], [9, 14]], [[21, -6], [20, 10]]])],
    },
    // Yukata: Kragen links über rechts, Gürtel
    under: () => obi(),
    body: view => (view === 'back' ? obi() : lines([[[9, -119], [-1, -98], [-12, -86]], [[-9, -119], [-3, -106]], [[-2, -68], [3, -50]]], 2.9) + obi()),
  },
};

function obi() { return black([[-24, -84, 1], [0, -81], [23, -84, 1], [25, -73, 1], [0, -70], [-26, -73, 1]]); }
// Baskenmütze mit Stummel
function cap(x) { return black([[x - 33, -14, 1], [x - 41, -25], [x - 30, -39], [x - 4, -44], [x + 25, -40], [x + 38, -28], [x + 32, -17, 1], [x + 14, -22], [x - 8, -22]]) + stroke([[x + 2, -43], [x + 5, -51]], 3.6); }
function dotAt(...at) { const [x, y] = bent(at).map(num); return `<circle cx="${x}" cy="${y}" r="1.9" fill="${INK}"/>`; }
function clip(x, y, angle) { return place(x, y, fill([[-6, -2, 1], [-1, -2.8], [6, -1.6, 1], [6.4, 1.8, 1], [0, 2.6], [-5.6, 2.2, 1]]), angle + vary(60) * 9); }
// Helle Lücken zwischen den Schraffen in schwarzem Haar
function flecks(list) {
  return list.map(([x, y, a, long], i) => {
    const half = long / 2 * (1 + random(drawing, i + 9) * 0.3);
    return place(x + random(drawing, i) * 1.4, y + random(drawing, i + 5) * 0.6, `<path d="M${num(-half)} 0Q0 ${num(random(drawing, i + 21) * 1.2)} ${num(half)} .3" fill="none" stroke="${PAPER}" stroke-width="${num(1.5 + random(drawing, i + 13) * 0.5)}" stroke-linecap="round"/>`, a + random(drawing, i + 17) * 9);
  }).join('');
}
function sideburns(dir) { return ticks([[[dir * 33, -9], [dir * 38, -12]], [[dir * 34, -1], [dir * 41, -1 - dir]], [[dir * 32, 7], [dir * 36, 9]]]); }

// Eckige Brille um die Augen
function specs([a, b], y, dy = 0) {
  const near = b - a < 18 ? 6 : 7.5;
  const far = b - a < 18 ? 5.4 : 7.5;
  const frame = (x, cy, w) => stroke([[x - w + 1, cy - 7], [x + w - 1.5, cy - 7.5], [x + w, cy - 5], [x + w, cy + 5], [x + w - 2, cy + 7], [x - w + 2, cy + 7], [x - w, cy + 5], [x - w, cy - 5]], 2.2, true);
  return frame(a, y, near) + frame(b, y + dy, far) + stroke([[a + near, y - 2 + dy * 0.3], [b - far, y - 2 + dy * 0.7]], 2.2);
}

// ===== Hände (Handgelenk bei 0, 0, Finger zeigen nach rechts, Daumen oben) =====

const HANDS = {
  // Daumen und Finger als zwei Schlaufen
  open: n => [
    () => shape([[0, -2], [3, -5], [4, -11], [8, -13], [10, -9], [8, -4], [13, -5], [18, -3], [17, 2], [10, 4], [3, 4], [0, 2]], 2.7),
    () => shape([[0, -2], [2, -6], [6, -12], [10, -12], [10, -7], [7, -2], [14, -1], [17, 3], [13, 6], [6, 5], [1, 3]], 2.7),
    () => shape([[0, -2], [3, -6], [4, -12], [8, -13], [9, -7], [15, -10], [17, -6], [13, -3], [18, -1], [17, 3], [9, 6], [1, 3]], 2.7),
    () => shape([[0, -2], [2, -5], [4, -11], [8, -12], [9, -6], [14, -7], [18, -3], [17, 3], [11, 5], [5, 5], [1, 3]], 2.7) + stroke([[12, -1], [17, 0]], 2),
  ][n](),
  // Fäuste: Fäustling mit Daumen, Oval oder zugekritzelt
  fist: n => [
    () => shape([[0, -2], [2, -5], [3, -10], [7, -11], [8, -6], [13, -4], [13, 2], [9, 5], [3, 5], [0, 3]], 2.7) + stroke([[8, -1], [12, 1]], 2.2),
    () => shape([[0, -3], [5, -7], [11, -6], [13, 0], [9, 6], [4, 5], [0, 3]], 2.7),
    () => shape([[0, -2], [2, -6], [5, -9], [8, -7], [12, -5], [13, 0], [11, 5], [5, 5], [1, 4]], 2.7) + stroke([[8, -4], [12, -1], [8, 1], [12, 3]], 2.6),
    () => shape([[0, -3], [5, -6], [11, -6], [13, -1], [11, 4], [6, 5], [1, 4]], 2.7) + lines([[[8, -2], [12, -2]], [[8, 2], [11, 2]]], 2),
    () => shape(oval(6, 0, 6.4, 5.6), 2.7),
    () => shape([[0, -3], [3, -8], [6, -10], [8, -7, 1], [12, -8], [12, -4, 1], [15, -2], [12, 0, 1], [13, 4], [7, 6], [1, 4]], 2.7) + stroke([[6, -3], [9, 0]], 2),
  ][n](),
  ball: () => shape([[0, -3], [4, -7], [11, -7], [14, -1], [11, 5], [4, 6], [0, 3]], 2.7) + lines([[[9, -3], [13, -3]], [[9, 1], [13, 1]]], 1.9),
  // Hand am hängenden Arm: schmaler Fäustling, der Daumen zeigt zum Körper
  loose: n => [
    () => shape([[0, -3], [5, -5], [8, -9], [11, -8], [10, -4], [15, -3], [17, 1], [13, 4], [6, 4], [0, 3]], 2.7),
    () => shape([[0, -3], [4, -5], [6, -9], [9, -9], [9, -4], [13, -4], [16, -1], [15, 3], [8, 5], [1, 3]], 2.7) + stroke([[11, 0], [15, 0.5]], 2),
  ][n % 2](),
  // Langer Zeigefinger, darunter zwei Fingerlappen
  point: () => shape([[0, -3], [5, -8], [14, -14], [19, -15], [20, -11], [12, -4, 1], [17, -4], [18, 0], [12, 1, 1], [14, 3], [12, 7], [5, 6], [0, 3]], 2.7),
};

// ===== Posen =====
// Arm: { line, hand, angle } – line beginnt an der Schulter; ohne hand verschwindet er hinter dem Rücken
// Bein: [Punkte ab Saum (0) bis Knöchel (1), Blickrichtung des Fußes, Drehung des Fußes]
// Fehlende Angaben kommen aus der Ruhehaltung der Figur (STANCES)

const back = line => ({ line });
const REST = {
  round: back([[-14, -117], [-25, -109], [-31, -94], [-29, -81], [-19, -75]]),
  sharp: back([[-13, -117], [-24, -100], [-35, -78, 1], [-19, -75]]),
  close: back([[-13, -115], [-23, -105], [-25, -90], [-18, -78]]),
  low:   back([[-14, -116], [-24, -104], [-28, -84], [-24, -70], [-17, -68]]),
};
const arm = (line, hand, angle) => ({ line, hand, angle });
const flipArm = a => ({ ...a, line: mirror(a.line), mirrored: true });
const REST_L = REST.close;

const WAVE = arm([[14, -112], [24, -99], [33, -91, 1], [45, -104], [54, -121]], 'open', -74);
const CHEER = arm([[14, -113], [36, -109], [52, -124], [59, -142]], 'fist', -76);
const SHRUG = arm([[14, -112], [26, -98], [37, -94], [51, -104]], 'open', -28);
const HOLD = arm([[14, -112], [21, -98], [28, -87, 1], [37, -92], [46, -102]], 'fist', -48);
const HANG = arm([[14, -119], [27, -109], [33, -92], [33, -78]], 'fist', 88);
const STAND = [[[[-9, 0], [-10, 0.5], [-11, 1]], -1], [[[8, 0], [13, 0.5], [20, 0.98]], 1]];
const TURNED = [[[[-8, 0], [-9, 0.5], [-13, 0.99]], 1], [[[9, 0], [13, 0.5], [17, 1]], 1]]; // beide Füße nach rechts
const STEPPING = [[[[-8, 0], [-14, 0.5], [-20, 0.97]], 1, 8], [[[9, 0], [15, 0.5], [16, 1]], 1]]; // ein Bein zurückgesetzt

const BOWING = [[[[-8, 0], [-7, 0.5], [-3, 0.99]], 1], [[[9, 0], [13, 0.5], [19, 1]], 1]]; // Hüfte hinter den Füßen

// Ruhige Haltungen: nie ganz gerade. tilt = Rumpf, nod = Kopf (Grad), at = Versatz des Kopfes, cut = Schnitt des Hemds
const STANCES = [
  { left: REST.close, right: flipArm(REST.round), legs: [[[[-9, 0], [-9, 0.5], [-10, 1]], -1], [[[8, 0], [15, 0.5], [25, 0.96]], 1]], tilt: -4, nod: 9, at: [3, 0], cut: 0 },
  { left: REST.round, right: flipArm(REST.close), legs: [[[[-8, 0], [-13, 0.5], [-17, 0.97]], -1], [[[9, 0], [9, 0.5], [9, 1]], 1]], tilt: 4, nod: -8, at: [-2, 1], cut: 1 },
  { left: REST.sharp, right: flipArm(REST.close), legs: [[[[-8, 0], [-12, 0.45], [-22, 0.97]], -1], [[[10, 0], [11, 0.5], [11, 1]], 1]], tilt: 5, nod: 3, at: [4, 1], cut: 2 },
  { left: REST.low, right: flipArm(REST.sharp), legs: [[[[-10, 0], [-10, 0.5], [-9, 1]], -1], [[[9, 0], [14, 0.5], [21, 0.97]], 1]], tilt: -5, nod: -4, at: [-3, 0], cut: 1 },
];

// Rumpfformen: ein Strich vom Hals über den schrägen Saum zurück
const CUTS = {
  man: [
    [[-12, -112], [-16, -92], [-20, -64], [-18, -57], [0, -56], [22, -53], [28, -57], [25, -72], [13, -113]],
    [[-13, -107], [-17, -86], [-20, -62], [-15, -55], [3, -55], [17, -57], [20, -63], [18, -88], [13, -113]],
    [[-15, -108], [-20, -84], [-24, -62], [-20, -58], [0, -56], [16, -52], [22, -56], [20, -76], [14, -110]],
  ],
  dress: [
    [[-11, -112], [-14, -90], [-18, -56], [-14, -49], [4, -47], [21, -50], [28, -56], [22, -74], [12, -98], [10, -112]],
    [[-11, -109], [-16, -88], [-24, -56], [-22, -49], [-4, -46], [15, -46], [21, -50], [18, -76], [13, -96], [11, -113]],
    [[-12, -112], [-15, -90], [-20, -58], [-17, -51], [2, -47], [20, -46], [25, -51], [20, -76], [13, -100], [10, -110]],
  ],
  skirt: [
    [[-11, -111], [-13, -97], [-13, -79, 1], [-20, -62], [-24, -50, 1], [-15, -45], [-6, -49], [4, -44], [13, -48], [24, -45], [30, -51, 1], [22, -64], [13, -80, 1], [14, -97], [11, -113]],
    [[-11, -113], [-14, -97], [-13, -80, 1], [-22, -64], [-30, -52, 1], [-22, -46], [-12, -49], [-3, -44], [8, -48], [17, -45], [25, -50, 1], [20, -64], [13, -79, 1], [13, -98], [11, -110]],
    [[-12, -111], [-14, -96], [-13, -80, 1], [-19, -64], [-26, -49, 1], [-17, -46], [-7, -49], [2, -45], [12, -49], [21, -47], [27, -52, 1], [20, -66], [13, -80, 1], [13, -96], [11, -112]],
  ],
};

const POSES = {
  stand: {},
  wave:  { left: REST.close, right: WAVE, tilt: -3, nod: 6, at: [2, 0], cut: 0 },
  cheer: { left: { ...flipArm(CHEER), line: [[-13, -110], [-34, -112], [-51, -128], [-58, -145]] }, right: CHEER, legs: [[[[-9, 0], [-14, 0.5], [-22, 0.97]], -1], [[[9, 0], [12, 0.5], [16, 1]], 1]], tilt: 3, nod: -7, at: [0, 0], cut: 0 },
  shrug: { left: { ...flipArm(SHRUG), line: [[-12, -112], [-20, -101], [-27, -99, 1], [-47, -108]] }, right: SHRUG, tilt: -2, nod: -7, at: [-3, 1], cut: 0 },
  hold:  { left: REST.round, right: HOLD, tilt: -2, nod: -4, at: [-2, 0], cut: 2 },
  carry: { left: REST.close, right: HANG, tilt: 2, nod: 5, at: [1, 0], cut: 1 },
  think: { left: null, right: null, folded: true, tilt: 2, nod: 11, at: [2, 0], cut: 1 },
  cross: { left: null, right: null, folded: true, tilt: -2, nod: -5, at: [-1, 0], cut: 2 },
  point: { left: REST.low, right: arm([[13, -108], [26, -103], [46, -111]], 'point', 14), tilt: 2, nod: 0, at: [2, 0], cut: 2 },
  phone: { left: REST.sharp, right: arm([[14, -112], [33, -97], [50, -104], [44, -133]], 'ball', -112), tilt: -3, nod: 7, at: [2, 0], cut: 1 },
  walk:  { left: arm([[-13, -112], [-21, -96], [-33, -84]], 'fist', 135), right: arm([[14, -113], [27, -96], [43, -103]], 'fist', -30), tilt: 4, nod: 0, at: [2, 0], cut: 2, legs: [[[[-8, 0], [-14, 0.42], [-30, 0.76]], 1, 48], [[[9, 0], [16, 0.5], [20, 1]], 1]] },
  run:   { left: arm([[-13, -112], [-27, -100], [-40, -90]], 'fist', 140), right: arm([[13, -112], [28, -94], [44, -108]], 'fist', -44), tilt: 17, nod: -4, at: [3, 0], cut: 0, legs: [[[[-8, 0], [-20, 0.4], [-46, 0.42]], 1, 70], [[[9, 0], [27, 0.28], [34, 0.88]], 1, -14]] },
  // Der Rücken krümmt sich nach vorn, der Kopf folgt ihm, der Arm hängt vor dem Bein
  bow:   { left: null, right: arm([[24, -100], [32, -87], [33, -71], [30, -58]], 'loose', 104), bow: 52, tilt: 0, nod: 0, dip: 40, at: [0, 0], cut: 1, legs: BOWING, shift: -14 },
  // Hinter dem Tisch: nur Oberkörper
  write: { left: { ...flipArm(arm([[14, -117], [32, -108], [40, -87], [24, -68]], 'fist', 160)), front: true }, right: { ...arm([[13, -119], [30, -109], [37, -86], [24, -70]], 'fist', 165), front: true }, desk: 'paper', nod: 5, at: [1, 1], cut: 1 },
  read:  { left: { ...flipArm(arm([[13, -117], [30, -110], [38, -92], [31, -80]], 'fist', -100)), front: true }, right: { ...arm([[14, -119], [33, -109], [40, -91], [31, -79]], 'fist', -100), front: true }, desk: 'book', nod: -4, at: [-1, 1], cut: 1 },
};

// Jede Figur geht, liest und steht auf ihre Weise. Schlüssel: Pose, beim Stehen mit Ansicht (talk = spricht)
const HUNG = arm([[14, -117], [25, -106], [29, -90], [28, -77]], 'loose', 92);
const HIP = { ...back([[-13, -117], [-28, -104], [-39, -86, 1], [-20, -76]]), fixed: true };
const MANNERS = {
  // eilig: weiter Schritt, vorgebeugt
  biji: {
    walk: { left: arm([[-13, -112], [-24, -98], [-37, -91]], 'fist', 150), right: arm([[14, -113], [27, -95], [42, -109]], 'fist', -48), tilt: 9, at: [4, 0], legs: [[[[-8, 0], [-17, 0.4], [-37, 0.66]], 1, 56], [[[9, 0], [21, 0.45], [27, 0.98]], 1, -6]] },
    'stand/talk': { left: REST.low, right: arm([[14, -112], [23, -96], [30, -88, 1], [42, -98]], 'open', -30) },
  },
  // kleine Schritte, ein Arm ruht
  mariko: {
    walk: { left: REST.round, right: arm([[13, -113], [23, -99], [31, -84]], 'loose', 62), tilt: 0, legs: [[[[-7, 0], [-9, 0.45], [-20, 0.86]], 1, 34], [[[8, 0], [12, 0.5], [13, 1]], 1]] },
    read: { tilt: 3, nod: -10, at: [-2, 1] },
    'stand/side': { left: flipArm(HUNG), right: flipArm(REST.close) },
  },
  // schlendert mit den Händen auf dem Rücken, leicht zurückgelehnt
  geenen: {
    walk: { left: REST.sharp, right: flipArm(REST.low), tilt: -5, at: [-1, 0], legs: [[[[-8, 0], [-10, 0.5], [-13, 1]], 1], [[[9, 0], [19, 0.45], [31, 0.93]], 1, -22]] },
    read: { tilt: -4, nod: 8, at: [2, 0], shift: 3 },
    'stand/side': { left: flipArm(HUNG), right: flipArm(REST.sharp) },
    'stand/back': { left: REST.close, right: HUNG },
  },
  // federnd, mit großen Schritten
  maehner: {
    walk: { left: arm([[-13, -112], [-27, -103], [-42, -108]], 'fist', 205), right: arm([[14, -113], [25, -98], [34, -82]], 'loose', 60), tilt: -3, at: [1, 0], legs: [[[[-8, 0], [-11, 0.5], [-23, 0.9]], 1, 30], [[[9, 0], [25, 0.4], [31, 0.9]], 1, -20]] },
    read: { upright: true, tilt: -3, nod: 7, at: [1, 0], legs: STANCES[2].legs },
    'stand/front': { left: flipArm(HUNG), right: HUNG },
    'stand/talk': { left: REST.close, right: arm([[14, -112], [26, -100], [40, -97]], 'open', -8) },
  },
  // eine Hand in der Hüfte
  braun: {
    walk: { left: HIP, right: arm([[13, -113], [26, -97], [39, -97]], 'fist', -12), tilt: 3, legs: [[[[-8, 0], [-15, 0.45], [-27, 0.84]], 1, 40], [[[9, 0], [13, 0.5], [12, 1]], 1]] },
    read: { tilt: -3, nod: 13, at: [3, 1], shift: -2 },
    'stand/side': { left: HIP, right: HUNG },
    'stand/talk': { left: REST.close, right: arm([[13, -112], [22, -97], [29, -89, 1], [41, -101]], 'open', -36) },
  },
  // steif, die Arme hängen, kleine Schritte
  nakayama: {
    walk: { left: flipArm(arm([[14, -117], [26, -104], [31, -88], [33, -76]], 'loose', 80)), right: arm([[14, -117], [26, -106], [32, -91], [37, -79]], 'loose', 68), tilt: 6, at: [4, 1], legs: [[[[-8, 0], [-13, 0.48], [-24, 0.9]], 1, 26], [[[9, 0], [13, 0.5], [18, 1]], 1]] },
    read: { upright: true, tilt: 2, nod: -5, at: [0, 0], legs: STANCES[1].legs },
    'stand/front': { left: flipArm(HUNG), right: flipArm(REST.round) },
    'stand/talk': { left: REST.round, right: HUNG },
  },
};

// ===== Gegenstände in der Hand (Handmitte bei 0, 0) =====

const HELD = {
  cup: () => shape([[-3, -17, 1], [15, -17, 1], [13, 1], [10, 4], [2, 4], [-1, 1]], 2.8) + stroke([[14, -13], [21, -11], [20, -4], [13, -2]], 2.6) + lines([[[2, -23], [-1, -28], [3, -33], [0, -38]], [[10, -23], [7, -28], [11, -33], [8, -38]]], 2.2),
  glass: () => stroke([[0, 15], [0, -12]], 2.6) + shape([[-9, -30, 1], [9, -30, 1], [7, -18], [0, -11], [-7, -18]], 2.6) + stroke([[-7, -23], [0, -22], [8, -23]], 2.2) + stroke([[-7, 16], [0, 14.5], [8, 16]], 2.6),
  briefcase: () => shape([[-20, 8, 1], [21, 8, 1], [22, 35, 1], [-21, 35, 1]]) + stroke([[-7, 8], [-6, 0], [6, 0], [7, 8]], 2.8) + stroke([[-20, 19], [21, 19]], 2.4) + stroke([[-3, 17], [-3, 22], [4, 22], [4, 17]], 2.4),
  handbag: () => shape([[-13, 15], [0, 13], [14, 15], [18, 31], [14, 36], [-13, 36], [-17, 31]]) + stroke([[-9, 14], [-7, 0], [7, 0], [9, 14]], 2.6) + dotAt(0, 21),
  // Hörer: heller Bügel mit zwei Muscheln
  receiver: () => shape([[-14, -20], [-7, -25], [0, -19], [3, -2], [1, 14], [-5, 23], [-14, 21], [-13, 13], [-7, 10], [-5, -1], [-7, -11], [-14, -12]], 2.4),
  umbrella: () => stroke([[0, 16], [0, -136]], 3.2) + stroke([[0, 16], [3, 22], [9, 20], [10, 14]], 3)
    + shape([[-60, -104, 1], [-49, -126], [-24, -141], [0, -146], [25, -141], [50, -126], [62, -104, 1], [50, -110], [40, -109], [22, -103, 1], [11, -109], [-8, -110], [-20, -103, 1], [-32, -109], [-48, -110]])
    + lines([[[-20, -103], [-14, -128], [0, -145]], [[22, -103], [15, -128], [1, -145]]], 2.4) + stroke([[0, -146], [0, -153]], 3),
};

const DESKS = {
  paper: () => shape([[-18, -62, 1], [19, -62, 1], [25, -46, 1], [-24, -46, 1]], 2.7) + lines([[[-10, -56], [9, -56]], [[-12, -51], [13, -51]]], 2) + stroke([[5, -57], [17, -87]], 2.8) + lines([[[-84, -60], [-34, -59]], [[36, -59], [84, -60]]]),
  book: () => shape([[0, -90, 1], [-15, -97], [-37, -93, 1], [-35, -58, 1], [-15, -62], [0, -55, 1], [15, -62], [35, -58, 1], [37, -93, 1], [15, -97]], 3) + stroke([[0, -90], [0, -56]], 2.8) + stroke([[-28, -84], [-10, -86]], 2) + stroke([[10, -86], [28, -84]], 2),
};

// Verschränkte Arme: ein großer Bogen von der Schulter um den Ellbogen, der Unterarm liegt schräg vor der Brust, die andere Hand steckt darunter
function foldedArms(w, high) {
  const x = w * 0.8;
  // Die obere Faust bleibt unter der Schulterlinie, sonst sähe deren Rest wie ein Finger aus
  const fist = -97 + vary(73) * 2 - high * 1.3;
  const forearm = [[29 + x, -87 + vary(70) * 2], [14, -86 + vary(71) * 2], [-4, -93 + vary(72) * 2.5], [-19 - x, fist + 0.5]].map(([a, b]) => [a, b + high]);
  return fill(sharp([...forearm, [-22 - x, -88 + high], [0, -78 + high], [21 + x, -80 + high]])) + (high ? '' : fill(sharp([[-9, -84], [11, -84], [11, -60], [-9, -60]])))
    + stroke([[-14 - w * 0.4, -116], [-26 - x, -109], [-31 - x, -98 + high], [-26 - x, -87 + high], [-12, -83 + high], [6, -86 + high]])
    + `<path d="${poly(sample(forearm).flat())}" fill="none" stroke="${PAPER}" stroke-width="4"/>`
    + stroke([[13 + w * 0.4, -118], [27 + x, -110], [32 + x, -97 + high], ...forearm])
    + place(-17 - x, fist + high, HANDS.fist([3, 4, 5][Math.floor((vary(78) + 1) * 1.49)]), 208, 0.95, -0.95)
    + place(9 + x * 0.6, -86 + high, HANDS.fist([1, 4, 0][Math.floor((vary(79) + 1) * 1.49)]), -14, 0.95, 0.95);
}

// Kleine Zeichen neben der Figur
const MARKS = {
  steps: () => lines([[[-49, -14], [-52, -8], [-50, -3]], [[-58, -12], [-61, -6], [-59, -1]]], 2.4),
  speed: () => lines([[[-58, -58], [-74, -57]], [[-62, -44], [-84, -43]], [[-58, -8], [-72, -8]]], 2.6),
  joy: () => lines([[[-20, -206], [-25, -214]], [[0, -209], [0, -218]], [[20, -206], [25, -214]]], 2.6),
  sweat: () => lines([[[40, -180], [47, -185]], [[44, -169], [52, -170]], [[-40, -180], [-47, -185]], [[-44, -169], [-52, -170]]], 2.6),
};

// ===== Zusammensetzen =====

function headMarkup(id, { face = 'happy', view = 'front', talk = false, seed = '', pen } = {}) {
  const f = FIGURES[id];
  drawing = hash(`${id}${face}${view}${talk}${seed}`);
  weight = pen || 1.03 + vary(1) * 0.12;
  if (!f || !FACES[face] || !f.hair[view]) throw new Error(`Unbekannte Figur, Ansicht oder Gesicht: ${id}/${view}/${face}`);
  const [behind, front] = f.hair[view](talk || Boolean(FACES[face].open), FACES[face]);
  const outline = f.soft ? HEADS.egg : HEADS.round;
  return behind + (view === 'back' ? (f.soft ? '' : fill(outline) + stroke(outline)) : faceMarkup(face, view, talk, f)) + front;
}

// Das Bein läuft in einem Zug in den Fuß, der nur dicker wird und jedes Mal anders gerät
const SHOES = [
  () => stroke([[0, 1], [5, 2], [12, 0.6]], 6.2),
  () => black([[-1.8, -3], [1.8, -3], [5, -1], [10, -3], [14, -1], [13, 3], [6, 5], [-1, 4.5]]),
  () => black([[-1.8, -3], [1.8, -3], [6, -0.5], [13, 0], [14, 3], [8, 5], [-1, 4.5]]),
  () => stroke([[0, 0], [5, 1.8], [10, 2.4]], 6.8),
  () => shape([[-1, 0], [4, -3.5], [11, -5], [15, -2], [13, 3], [6, 5], [0, 4]], 3), // offen gezeichnet
];
const HEELS = [
  () => stroke([[0, 0], [5, 4], [11.5, 5.5]], 4.2) + stroke([[-0.5, 0], [-1, 6.5]], 2.4),
  () => stroke([[0, 0], [4, 4.5], [10.5, 5]], 4.6) + stroke([[-0.5, 0], [-0.5, 6.5]], 2.4),
];
const SLIPPER = () => shape([[-4, 0], [-3, -3], [4, -6], [12, -5], [15, -1], [14, 4], [5, 5], [-3, 4]], 2.8) + stroke([[4, -5], [2, 0], [4, 4]], 2.4);
function shoe([x, y], dir, angle, heels, foot, indoors) {
  if (indoors === 'tatami') return place(x, y, shape([[-5, -4, 1], [5, -4], [12, -1], [15, 3], [10, 6], [-5, 6], [-7, 1]], 2.6) + stroke([[-5, -6], [4, -6]], 2), angle, dir);
  if (indoors === 'wc') return place(x, y, shape([[-7, 1], [-4, -3], [6, -5], [17, -1], [18, 5], [8, 7], [-6, 7]], 2.4) + black([[4, -5], [13, -4], [18, 1], [17, 6], [5, 7]]), angle, dir);
  if (indoors) return place(x, y, SLIPPER(), angle, dir);
  // Offene Schuhe trägt eine Figur immer paarweise
  const pick = heels ? HEELS : vary(80) > 0.5 ? SHOES.slice(-1) : SHOES.slice(0, -1);
  const n = Math.min(Math.floor((vary(20 + foot) + 1) / 2 * pick.length), pick.length - 1);
  return place(x, y, pick[n](), angle + vary(24 + foot) * 7, dir * (1 + vary(27 + foot) * 0.12));
}

function drawArm(a, watch, holds) {
  const [x, y] = a.line[a.line.length - 1];
  const [px, py] = a.line[a.line.length - 2];
  const wrist = watch && a.hand
    ? place(x, y, `<rect x="-9" y="-4.5" width="6.5" height="9" rx="2" fill="${PAPER}" stroke="${INK}" stroke-width="2.4"/>`, Math.atan2(y - py, x - px) * 180 / Math.PI) : '';
  const halo = a.halo ? `<path d="${poly(sample(a.line).flat())}" fill="none" stroke="${PAPER}" stroke-width="12"/>` : '';
  return halo + stroke(a.line) + wrist + (a.hand ? place(x, y, HANDS[a.hand]((a.hand !== 'fist' ? [0, 1, 2, 3] : holds ? [0, 3, 4, 3] : [5, 0, 2, 4, 5, 3])[(drawing + (a.mirrored ? 1 : 0) + Math.round(Math.abs(x))) % (a.hand === 'fist' && !holds ? 6 : 4)]), a.mirrored ? -a.angle : a.angle, a.mirrored ? -1.05 : 1.05, a.hand === 'loose' ? -1 : 1.05) : '');
}

function figureMarkup(id, { pose = 'stand', face = 'happy', view = 'front', flip = false, talk = false, hold, marks = [], indoors = false } = {}) {
  const f = FIGURES[id];
  const p = f && POSES[pose] && { ...STANCES[(f.stance + (view === 'front' ? 0 : view === 'back' ? 2 : talk ? 3 : 1)) % 4], ...POSES[pose], ...MANNERS[id]?.[pose === 'stand' ? `stand/${talk ? 'talk' : view}` : pose] };
  if (!p || (hold && !HELD[hold]) || marks.some(m => !MARKS[m])) throw new Error(`Unbekannte Figur, Pose oder Gegenstand: ${id}/${pose}/${hold}`);
  // Der Körper zittert unabhängig vom Gesicht
  const own = hash(`${id}${pose}${view}`);
  drawing = own;
  weight = 1.03 + vary(1) * 0.14;
  const w = f.wide || 0;
  const long = f.build !== 'man';
  const hemY = long ? -46 : -57;
  const legHeight = -5 - hemY;
  const lift = f.tall ? -14 : f.soft ? -9 : 0;

  const cut = CUTS[long ? f.build : 'man'][p.desk ? p.cut : (p.cut + Math.floor((vary(61) + 1) * 1.49)) % 3];
  const slant = pose === 'bow' || p.desk ? 0 : vary(50) * 0.17;
  const flare = p.desk ? 1 : 1 + vary(51) * 0.12;
  const torso = cut.map(([x, y, c]) => [(x + Math.sign(x) * w * (y < -105 ? 0.4 : 1)) * (y > -80 ? flare : 1), y > -70 ? y + x * slant : y, c]);
  const neckline = [[9, -123, 1], [-9, -123, 1]];
  const belt = () => f.build === 'skirt' && long ? stroke([[-13, -80], [0, -77], [13, -80]], 2.9) : '';
  const tilt = (p.tilt || 0) + (pose === 'bow' || p.desk ? 0 : vary(52) * 3);
  const neck = () => f.soft ? lines([[[-5, -130], [-5, -120]], [[5, -130], [5, -120]]], 2.7) : '';

  // Die Schlaufe eines Arms hinter dem Rücken fällt jedes Mal anders aus
  const loops = Object.values(REST);
  const loop = (a, i) => (!a || a.hand || a.fixed ? a : a.mirrored ? flipArm(loops[Math.floor((vary(62 + i) + 1) * 1.99)]) : loops[Math.floor((vary(62 + i) + 1) * 1.99)]);
  const spread = a => ({ ...a, line: a.line.map(([x, y], i) => [x + Math.sign(x) * w * (i === a.line.length - 1 && a.front ? 0.3 : 0.8), y]) });
  const [left, right] = [p.left, p.right].map(loop).map(a => a && spread(a));
  const arms = [left, right].filter(Boolean);
  const behind = arms.filter(a => !a.front && !a.hand).map(a => drawArm(a)).join('');
  const inFront = arms.filter(a => a.front || a.hand).map(a => drawArm(a, f.watch && a === right, hold || p.desk || pose === 'bow')).join('');
  const folds = p.folded ? foldedArms(w, long && f.build === 'skirt' ? -3 : 0) : '';
  const folded = (vary(68) > 0 ? place(0, 0, folds, 0, -1) : folds) + (p.folded && f.under ? f.under() : '');
  const [hx, hy] = right ? right.line[right.line.length - 1] : [0, 0];
  const grip = (right?.angle || 0) * Math.PI / 180;
  const item = hold ? place(hx + 6 * Math.cos(grip), hy + 6 * Math.sin(grip), HELD[hold](), hold === 'umbrella' ? -9 : 0, 1, hold === 'umbrella' ? 1.05 : 1) : '';

  const headScale = (f.soft ? 0.79 : 0.95) + vary(53) * 0.045;
  // Im Profil hebt sich der Kopf beim Sprechen
  const nod = view === 'side' ? (p.dip || 0) + (f.soft ? 2 + vary(56) * 4 : talk || FACES[face].open ? -11 + vary(56) * 9 : -3 + vary(56) * 4) : p.nod;
  const lean = vary(54) * (pose === 'phone' || pose === 'bow' ? 1 : 7);
  // Im Profil schiebt sich der Kopf vor
  const ahead = view === 'side' && pose !== 'bow' ? 2.5 + vary(67) * 2 : vary(67) * 1.5;
  const wide = 1 + vary(55) * (view === 'side' ? 0.035 : 0.045);
  const [headX, headY] = bent([p.at[0] + ahead, p.at[1] - (f.soft ? 151.5 : 156)], p.bow);
  const head = place(headX, headY, headMarkup(id, { face, view, talk, seed: pose, pen: weight }), nod + lean, headScale * wide, headScale / wide);
  drawing = own;
  // Hinter dem Tisch oder unter verschränkten Armen ist nur ein Teil des Umrisses zu sehen
  const half = torso.length >> 1;
  const behindHands = side => side.filter(q => q[1] < -60).map(([x, y, c]) => [x, Math.min(y, -70), c]);
  const outlineOf = () => (p.desk && !p.upright ? stroke(behindHands(torso.slice(0, half))) + stroke(behindHands(torso.slice(half))) : stroke(p.folded || p.upright ? torso.filter(q => q[1] > -98).map(([x, y, c]) => [x, Math.max(y, -82), c]) : torso));
  const table = p.desk ? DESKS[p.desk]() : '';
  const raised = markup => (p.upright ? place(0, -12, markup) : markup); // im Stehen liegt das Buch höher
  bow = p.bow || 0;
  const trunk = fill([...torso, ...neckline]) + outlineOf() + belt() + neck() + (view === 'side' && !f.soft ? place(4, 0, f.body(view, pose)) : f.body(view, pose));
  bow = 0;
  const upper = behind + trunk + head
    + (p.desk === 'book' ? raised(table + item) + inFront : inFront.length && p.desk ? table + inFront : item + inFront) + folded;

  const legs = (p.desk && !p.upright ? [] : view === 'side' && !POSES[pose].legs ? (vary(74) > 0 ? TURNED : STEPPING) : p.legs).map(([points, dir, angle = 0], foot) => {
    const sway = t => (angle ? 0 : vary(30 + foot) * 3.5 * t + vary(33 + foot) * 2.2 * Math.sin(t * 3.1));
    const line = points.map(([x, t]) => [x + Math.sign(x) * (angle ? 0 : w * 0.4) + sway(t), hemY - 3 + t * (legHeight - lift + 3)]);
    return stroke(line, 3.3) + shoe(line[line.length - 1], dir, angle, f.heels, foot, indoors);
  }).join('');
  const all = place(p.shift || 0, lift, legs + `<g transform="rotate(${tilt} 0 -58)">${upper}</g>`) + place(p.shift || 0, f.tall ? -28 : 0, marks.filter(m => m === 'joy' || m === 'sweat').map(m => MARKS[m]()).join('')) + marks.filter(m => m !== 'joy' && m !== 'sweat').map(m => MARKS[m]()).join('');
  return flip ? `<g transform="scale(-1 1)">${all}</g>` : all;
}

// Derselbe Stift für die Schauplätze in scenes.js: with legt fest, wie die Striche zittern
const FELT_PEN = {
  with(name, draw) { drawing = hash(name); weight = 1; return draw(); },
  stroke, fill, shape, black, sharp, oval, lines, place, INK, PAPER,
};

const svg = (label, viewBox, markup) => `<svg class="figure" style="overflow:visible" viewBox="${viewBox}" role="img" aria-label="${label}">${markup}</svg>`;
const figureSvg = (id, options = {}) => svg(FIGURES[id]?.name, '-80 -206 160 212', figureMarkup(id, options));
const headSvg = (id, options = {}) => svg(FIGURES[id]?.name, `${options.view === 'side' ? -55 : -52} -54 104 94`, headMarkup(id, options));

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FELT_PEN, FIGURES, POSES, FACES, HELD, MARKS, figureMarkup, headMarkup, figureSvg, headSvg };
}
