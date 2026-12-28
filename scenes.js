// Schauplätze der Geschichten, gezeichnet mit dem Filzstift aus figures.js, dazu Rasterflächen wie im Manga.
// sceneSvg({ scene: 'alcove', cast: [{ id: 'biji', pose: 'point', x: 66, size: 0.74 }] })
// Bildfläche 360 × 230. cast: Optionen von figureMarkup plus x, y (Füße), size, behind (vor der Figur liegt noch etwas).

const { SCENES, sceneSvg, catSvg, STORY_GUESTS, STORY_COVERS } = (() => {
  const isNode = typeof module !== 'undefined' && module.exports;
  const pen = isNode ? require('./figures.js').FELT_PEN : FELT_PEN;
  const drawFigure = isNode ? require('./figures.js').figureMarkup : figureMarkup;
  const { stroke, fill, shape, black, sharp, oval, lines, place, INK, PAPER } = pen;

  const WIDTH = 360;
  const HEIGHT = 230;
  const GROUND = 208;

  // ===== Flächen =====

  const TONES = `<defs>
    <pattern id="tone-light" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3" cy="3" r="0.9" fill="${INK}"/></pattern>
    <pattern id="tone-dark" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2.5" cy="2.5" r="1.5" fill="${INK}"/></pattern>
  </defs>`;
  const tone = (points, isDark) => `<path d="M${points.map(q => q.join(' ')).join('L')}Z" fill="url(#tone-${isDark ? 'dark' : 'light'})"/>`;
  const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const frame = (x, y, w, h, width) => shape(sharp(box(x, y, w, h)), width);
  const flat = (points, color) => `<path d="M${points.map(q => q.join(' ')).join('L')}Z" fill="${color}"/>`;
  const night = markup => `<g style="--ink:#fff;--paper:#161412">${markup}</g>`;
  const text = (x, y, value, size, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${INK}" font-family="'Noto Sans JP', sans-serif" ${extra}>${value}</text>`;
  const floor = (y = GROUND - 26) => stroke([[0, y], [120, y + 1], [250, y - 1], [WIDTH, y]], 2.6);
  const steam = (x, y) => lines([[[x, y], [x - 5, y - 9], [x + 3, y - 18], [x - 2, y - 28]], [[x + 12, y - 4], [x + 7, y - 13], [x + 15, y - 22]]], 2.2);

  // Schiebetür mit Papierfeldern
  const screenDoor = (x, y, w, h, cols = 3, rows = 4) => frame(x, y, w, h, 3)
    + lines([...Array.from({ length: cols - 1 }, (_, i) => [[x + w * (i + 1) / cols, y], [x + w * (i + 1) / cols, y + h]]),
      ...Array.from({ length: rows - 1 }, (_, i) => [[x, y + h * (i + 1) / rows], [x + w, y + h * (i + 1) / rows]])], 2);

  const flakes = (count, seed = 1) => Array.from({ length: count }, (_, i) => {
    const at = k => { const v = Math.sin((i + seed) * k) * 43758.5; return v - Math.floor(v); };
    return `<circle cx="${Math.round(at(12.99) * WIDTH)}" cy="${Math.round(at(78.23) * 190)}" r="${(1.3 + at(37.7) * 1.5).toFixed(1)}" fill="${PAPER}"/>`;
  }).join('');

  // ===== Dinge =====

  // Winkekatze, Sockel bei (0, 0), rund 90 hoch. paw: 'right' | 'left' aus Sicht der Katze
  function cat(paw = 'right') {
    const body = shape([[-22, 0, 1], [-27, -16], [-22, -36], [-10, -46], [10, -46], [22, -36], [27, -16], [22, 0, 1]])
      + shape([[-14, 0], [-15, -7], [-8, -10], [-2, -6], [-2, 0]], 2.8) + shape([[14, 0], [15, -7], [8, -10], [2, -6], [2, 0]], 2.8)
      + shape(oval(0, -23, 10, 13), 2.6) + text(0, -20, '百', 9) + lines([[[-4, -14], [4, -14]]], 2);
    const raised = shape([[-20, -34], [-32, -44], [-37, -60], [-37, -76], [-30, -81], [-23, -76], [-24, -62], [-19, -50], [-12, -44]], 3) + lines([[[-32, -76], [-32, -72]], [[-28, -76], [-28, -72]]], 2);
    const resting = shape([[17, -38], [22, -29], [16, -20], [9, -20], [8, -26], [12, -30]], 2.8);
    const arms = raised + resting;
    return body + (paw === 'right' ? arms : place(0, 0, arms, 0, -1)) + catHead(0, -62) + black([[-16, -44], [0, -39], [16, -44], [15, -39], [0, -34], [-15, -39]]) + shape(oval(0, -35, 4, 4), 2.2);
  }
  // Kopf mit Ohren und geschlossenen Augen
  function catHead(x, y, extra = '') {
    return place(x, y, shape([[-22, -10, 1], [-23, -31, 1], [-9, -21], [9, -21], [23, -31, 1], [22, -10, 1], [27, 2], [20, 15], [0, 20], [-20, 15], [-27, 2]])
      + fill(sharp([[-18, -22], [-13, -17], [-18, -14]]), INK) + fill(sharp([[18, -22], [13, -17], [18, -14]]), INK)
      + lines([[[-15, 0], [-10, -5], [-5, 0]], [[5, 0], [10, -5], [15, 0]]], 2.8) + black([[-2.5, 4], [2.5, 4], [0, 7]])
      + lines([[[0, 7], [-4, 11], [-8, 9]], [[0, 7], [4, 11], [8, 9]]], 2.4) + lines([[[-21, 5], [-34, 3]], [[-21, 9], [-33, 12]], [[21, 5], [34, 3]], [[21, 9], [33, 12]]], 2) + extra);
  }
  const bottle = (x, y, isEmpty) => place(x, y, shape([[-6, 0, 1], [-7, -16], [-4, -23], [-4, -29, 1], [4, -29, 1], [4, -23], [7, -16], [6, 0, 1]], 2.6)
    + (isEmpty ? '' : lines([[[-6, -15], [6, -15]]], 2)) + shape(sharp([[-5, -33], [5, -33], [5, -29], [-5, -29]]), 2) + text(0, -4.5, '牛', 7.5));
  // Pantoffel von oben, Spitze nach rechts
  const slipper = (x, y, angle = 0, size = 1) => place(x, y, shape([[-20, 0], [-16, -8], [-2, -7], [12, -10], [22, 0], [12, 10], [-2, 7], [-16, 8]], 2.8) + black([[0, -8], [12, -9.5], [21, 0], [12, 9.5], [0, 8], [-4, 0]])
    + night(text(9, 2.8, 'WC', 8)), angle, size, size);
  const pair = (x, y, isPump) => [0, 15].map(dx => place(x + dx, y, isPump
    ? shape([[-5, 0], [-6, -11], [0, -19], [6, -11], [5, 0]], 2.6) + stroke([[-4, -5], [4, -5]], 2)
    : black([[-6, 0], [-6, -10], [-3, -20], [3, -20], [6, -10], [6, 0]]) + `<ellipse cx="0" cy="-5" rx="3" ry="3.4" fill="${PAPER}"/>`)).join('');
  const pine = (x, y, size) => place(x, y, shape([[0, -62, 1], [11, -42], [5, -43, 1], [17, -22], [8, -24, 1], [22, -2, 1], [-22, -2, 1], [-8, -24, 1], [-17, -22], [-5, -43, 1], [-11, -42]], 2.8) + stroke([[0, 0], [0, 9]], 4), 0, size, size);

  // Nische mit Sockel und Rollbild, darauf steht die Katze (oder nicht)
  const alcove = (content, isDark) => flat(box(108, 14, 144, 172), PAPER) + tone(box(110, 16, 140, 150), isDark)
    + lines([[[106, 186], [107, 10]], [[254, 186], [253, 10]], [[96, 14], [264, 13]]], 4.2)
    + frame(168, 26, 24, 62, 2.4) + stroke([[180, 34], [177, 50], [184, 60], [179, 78]], 3.4)
    + shape(sharp([[128, 164], [232, 164], [232, 186], [128, 186]]), 3) + content + floor();
  const rays = (cx, cy, from, count = 44) => Array.from({ length: count }, (_, i) => {
    const a = i / count * Math.PI * 2;
    const start = from + (i * 37 % 11) * 4;
    const at = (r, w) => [cx + Math.cos(a + w) * r * 1.5, cy + Math.sin(a + w) * r];
    return flat([at(start, 0), at(330, 0.022), at(330, -0.022)].map(q => q.map(v => Math.round(v))), INK);
  }).join('');

  // ===== Bilder =====
  // back liegt hinter den Figuren, front davor

  const SCENES = {
    inn: {
      back: () => tone(box(0, 0, WIDTH, 150), true) + shape([[-6, 160, 1], [40, 82], [78, 112], [128, 52], [186, 118], [232, 74], [300, 126], [368, 92], [368, 160, 1]], 3)
        + lines([[[112, 74], [126, 84], [136, 72], [146, 80]], [[222, 88], [232, 94], [242, 86]]], 2.2)
        + flat([[0, 162], [WIDTH, 162], [WIDTH, HEIGHT], [0, HEIGHT]], PAPER) + stroke([[0, 176], [90, 171], [190, 178], [WIDTH, 170]], 2.8)
        + frame(212, 122, 112, 60) + frame(236, 78, 66, 26) + shape([[196, 126, 1], [214, 116], [240, 98, 1], [298, 98, 1], [324, 116], [344, 126, 1], [270, 121]]) + shape([[222, 82, 1], [240, 74], [252, 60, 1], [286, 60, 1], [298, 74], [316, 82, 1], [269, 78]])
        + screenDoor(222, 134, 30, 34, 3, 3) + frame(262, 130, 20, 52, 2.8) + screenDoor(290, 134, 26, 34, 2, 3) + shape(oval(256, 116, 6, 9), 2.4) + text(256, 120, '宿', 8)
        + pine(340, 186, 0.95) + pine(186, 184, 0.7) + flakes(70),
    },
    entrance: {
      back: () => tone(box(0, 0, WIDTH, 24), false) + stroke([[0, 25], [180, 26], [WIDTH, 24]], 3) + screenDoor(116, 40, 62, 118, 3, 5) + screenDoor(178, 42, 62, 116, 3, 5) + stroke([[0, 160], [180, 161], [WIDTH, 159]], 3),
      front: () => tone([[0, 190], [WIDTH, 190], [WIDTH, HEIGHT], [0, HEIGHT]], false) + stroke([[0, 189], [180, 190], [WIDTH, 188]], 3.4) + pair(92, 220) + pair(142, 220, true) + pair(192, 220) + pair(242, 220),
    },
    alcove: { back: () => alcove(place(180, 163, cat('right'))) },
    alcoveEmpty: { back: () => alcove(`<path d="M154 162C146 120 154 108 160 84L172 94H190L202 84C206 108 214 120 206 162" fill="none" stroke="${INK}" stroke-width="2.4" stroke-dasharray="6 6"/>` + text(180, 148, '？', 40), true) },
    alcoveMorning: { back: () => shape(oval(36, 34, 17), 3) + lines(Array.from({ length: 8 }, (_, i) => [24, 33].map(r => [36 + r * Math.cos(i * Math.PI / 4), 34 + r * Math.sin(i * Math.PI / 4)])), 2.6) + alcove(place(180, 163, cat('left')) + shape(oval(216, 158, 8, 7), 2.6) + text(216, 161, '100', 7)) },
    futon: {
      back: () => flat(box(0, 0, WIDTH, HEIGHT), INK) + night(frame(232, 24, 96, 78, 3) + lines([[[280, 24], [280, 102]], [[232, 62], [328, 63]]], 2.6) + `<circle cx="306" cy="44" r="10" fill="#fff"/>`)
        + flat([[118, 20], [182, 20], [262, HEIGHT], [38, HEIGHT]], PAPER) + stroke([[150, -6], [150, 12]], 2.6) + shape([[132, 22, 1], [138, 10], [162, 10], [168, 22, 1]], 3),
      front: () => shape([[34, 236, 1], [30, 200], [52, 182], [98, 188], [148, 180], [202, 188], [248, 181], [270, 202], [268, 236, 1]]) + lines([[[66, 188], [62, 230]], [[112, 190], [110, 230]], [[196, 190], [200, 230]], [[238, 187], [244, 230]]], 2.6)
        + night(text(312, 170, '2:00', 26)),
    },
    snow: {
      back: () => flat(box(84, 12, 196, 176), INK) + `<circle cx="244" cy="42" r="12" fill="${PAPER}"/>` + flat([[84, 116], [140, 106], [214, 112], [280, 102], [280, 188], [84, 188]], PAPER)
        + pine(112, 116, 0.7) + pine(258, 108, 0.85) + stroke([[84, 116], [140, 106], [214, 112], [280, 102]], 2.6)
        + lines([[[84, 188], [83, 10]], [[280, 188], [281, 10]], [[72, 12], [292, 11]], [[70, 188], [294, 189]]], 4.4) + screenDoor(2, 12, 64, 176, 2, 6) + screenDoor(296, 12, 62, 176, 2, 6)
        + lines([[[150, 146], [172, 144]], [[192, 164], [218, 163]], [[118, 168], [134, 167]]], 2) + floor(200),
    },
    fridge: {
      back: () => frame(256, 74, 74, 126) + stroke([[256, 116], [330, 117]], 3) + lines([[[264, 88], [264, 104]], [[264, 128], [264, 150]]], 4) + text(300, 100, '牛乳', 14) + bottle(276, 73, true) + bottle(304, 73, true)
        + tone(box(0, 0, WIDTH, 30), false) + stroke([[0, 31], [WIDTH, 30]], 2.8) + floor(200),
      // Milch im Bart
      front: () => shape([[176, 101, 1], [190, 100, 1], [189, 107], [185, 105], [183, 112], [179, 106]], 2),
    },
    corridor: {
      back: () => tone([[0, 0], [WIDTH, 0], [232, 62], [128, 62]], true) + tone([[0, HEIGHT], [128, 150], [232, 150], [WIDTH, HEIGHT]], false)
        + lines([[[0, 0], [128, 62]], [[WIDTH, 0], [232, 62]], [[0, HEIGHT], [128, 150]], [[WIDTH, HEIGHT], [232, 150]]], 3) + frame(128, 62, 104, 88, 3)
        + shape([[142, 66, 1], [218, 66, 1], [216, 104], [198, 100], [181, 105], [163, 100], [144, 104]], 2.8) + text(180, 95, 'ゆ', 24)
        + place(180, 192, `<ellipse cx="0" cy="0" rx="36" ry="19" fill="${PAPER}"/>`) + slipper(180, 190, -90, 1.2),
    },
    accuse: { back: () => rays(170, 118, 96) },
    legend: {
      back: () => flat(box(0, 0, WIDTH, HEIGHT), INK) + `<path d="M120 0L240 0L292 230H68Z" fill="${PAPER}"/>` + tone([[120, 0], [240, 0], [252, 52], [108, 52]], false) + night(
        // Schirm mit einem Auge, Laterne mit Zunge, Strohsandale
        shape([[44, 34, 1], [58, 62], [72, 104, 1], [58, 98], [45, 105, 1], [31, 98], [16, 104, 1], [30, 62]], 3) + lines([[[42, 46], [31, 96]], [[46, 46], [58, 96]]], 2) + stroke([[44, 34], [44, 26]], 3) + shape(oval(44, 74, 11, 10), 2.6) + `<circle cx="46" cy="75" r="4.5" fill="#fff"/>` + stroke([[44, 104], [44, 136], [52, 138]], 3.2) + stroke([[34, 90], [44, 94], [54, 90]], 2.4)
        + place(318, 70, shape([[-14, -34, 1], [14, -34, 1], [24, -10], [20, 22], [12, 32, 1], [-12, 32, 1], [-20, 22], [-24, -10]], 3) + lines([[[-22, -16], [22, -16]], [[-22, 12], [22, 12]]], 2.2) + `<circle cx="-8" cy="-4" r="4" fill="#fff"/><circle cx="9" cy="-4" r="4" fill="#fff"/>` + shape([[-7, 14, 1], [8, 14, 1], [6, 40], [0, 44], [-5, 38]], 2.6))
        + place(320, 178, shape([[-15, 0], [-17, -26], [-8, -38], [8, -38], [17, -26], [15, 0], [14, 20], [0, 28], [-14, 20]], 3) + stroke([[-15, 2], [-7, -12], [0, -24], [7, -12], [15, 2]], 3.4) + `<circle cx="-6" cy="6" r="3.6" fill="#fff"/><circle cx="6" cy="6" r="3.6" fill="#fff"/>` + stroke([[-5, 16], [0, 18], [5, 16]], 2.4))),
      front: () => night(place(44, 186, shape([[-7, 30, 1], [-7, 4], [7, 4], [7, 30, 1]], 2.8) + shape([[0, -16, 1], [6, -4], [0, 3], [-6, -4]], 2.4))),
    },
    bathDoor: {
      back: () => tone(box(0, 0, 230, 178), false) + frame(228, 18, 112, 184, 4) + flat(box(232, 22, 104, 178), INK) + night(steam(262, 176) + steam(300, 184) + steam(284, 142))
        + shape([[222, 22, 1], [346, 22, 1], [344, 84, 1], [324, 90], [305, 84], [304, 32, 1], [303, 85], [284, 91], [265, 84], [264, 32, 1], [263, 85], [244, 90], [224, 84, 1]], 3) + text(284, 72, 'ゆ', 34) + floor(202)
        + frame(16, 8, 116, 38, 2.8) + text(74, 24, '服を着て', 11) + text(74, 38, '入ってはいけません', 11),
    },
    bath: {
      back: () => tone(box(0, 0, WIDTH, 128), true) + flakes(34, 9) + flat([[0, 128], [WIDTH, 128], [WIDTH, HEIGHT], [0, HEIGHT]], PAPER)
        + [[16, 132, 38, 26], [70, 122, 34, 24], [128, 118, 34, 20], [190, 117, 36, 21], [250, 121, 34, 24], [306, 126, 34, 26], [350, 138, 26, 30]].map(([x, y, w, h]) => shape([[x - w, y + h * 0.6], [x - w * 0.7, y - h * 0.6], [x, y - h], [x + w * 0.8, y - h * 0.5], [x + w, y + h * 0.5], [x, y + h * 0.8]], 3)).join('')
        + place(180, 118, catHead(0, 0, shape([[-15, -20, 1], [-14, -30], [0, -33], [15, -30], [16, -20, 1], [0, -17]], 2.8) + stroke([[-13, -25], [0, -27], [14, -25]], 2)
          + shape([[31, 3, 1], [35, 10], [31, 14], [27, 10]], 2) + shape([[-31, 3, 1], [-27, 10], [-31, 14], [-35, 10]], 2) + shape([[25, 12, 1], [29, 19], [25, 23], [21, 19]], 2)), 0, 1.75, 1.75)
        + slipper(66, 98, -10, 1.35)
        + flat([[0, 150], [60, 146], [128, 152], [180, 148], [240, 153], [304, 147], [WIDTH, 151], [WIDTH, HEIGHT], [0, HEIGHT]], PAPER) + stroke([[0, 150], [60, 146], [128, 152], [180, 148], [240, 153], [304, 147], [WIDTH, 151]], 3)
        + lines([[[24, 178], [48, 175], [72, 179]], [[118, 172], [142, 169], [166, 173]], [[206, 186], [236, 182], [262, 187]], [[290, 172], [316, 169], [338, 173]], [[90, 204], [122, 200], [150, 205]], [[256, 212], [282, 209], [306, 213]]], 2.4)
        + shape([[136, 156, 1], [138, 142], [150, 138], [160, 144], [161, 156, 1]], 2.8) + shape([[200, 156, 1], [201, 144], [211, 138], [222, 142], [225, 156, 1]], 2.8)
        + steam(96, 90) + steam(246, 84) + steam(330, 92) + steam(30, 80),
    },
    compare: {
      back: () => tone(box(0, 0, 178, HEIGHT), true) + place(90, 176, cat('right'), 0, 1.35, 1.35) + place(270, 176, cat('left'), 0, 1.35, 1.35)
        + stroke([[190, -4], [172, 234]], 4) + shape(sharp([[34, 188], [146, 188], [146, 218], [34, 218]]), 2.6) + text(90, 209, 'きのう', 17) + shape(sharp([[214, 188], [326, 188], [326, 218], [214, 218]]), 2.6) + text(270, 209, 'きょう', 17),
    },
    busStop: {
      back: () => shape([[-6, 150, 1], [60, 96], [116, 132], [196, 78], [262, 128], [320, 96], [368, 130], [368, 150, 1]], 2.6) + flat([[0, 150], [WIDTH, 150], [WIDTH, HEIGHT], [0, HEIGHT]], PAPER) + stroke([[0, 204], [120, 201], [250, 206], [WIDTH, 202]], 3)
        + stroke([[238, 204], [238, 76]], 4) + shape(oval(238, 58, 22), 3.2) + text(238, 64, 'バス', 14) + frame(222, 86, 32, 40, 2.6) + lines([[[228, 96], [248, 96]], [[228, 105], [248, 105]], [[228, 114], [242, 114]]], 2),
      // Hinweis auf Bijis Pantoffeln
      front: () => shape(sharp([[106, 206], [168, 206], [168, 225], [106, 225]]), 2.4) + text(137, 220, 'トイレ', 13) + stroke([[166, 213], [177, 205]], 2.4),
    },
  };

  function sceneSvg({ scene, cast = [], sound }, label = '') {
    const s = SCENES[scene];
    if (!s) throw new Error(`Unbekannter Schauplatz: ${scene}`);
    const back = pen.with(scene, s.back);
    const people = cast.map(({ id, x, y = GROUND, size = 0.75, behind, ...options }) => `<g transform="translate(${x} ${y}) scale(${size})">${drawFigure(id, options)}</g>`).join('');
    const front = s.front ? pen.with(`${scene}/vorn`, s.front) : '';
    const noise = sound ? `<g transform="rotate(-5 180 30)">${text(180, 30, sound, 20, `stroke="${PAPER}" stroke-width="6" paint-order="stroke"`)}</g>` : '';
    return `<svg class="scene" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${label}">${TONES}<rect width="${WIDTH}" height="${HEIGHT}" fill="${PAPER}"/>${back}${people}${front}${noise}</svg>`;
  }
  const catSvg = (paw = 'right') => `<svg class="figure" viewBox="-44 -100 88 106" role="img" aria-label="Winkekatze">${pen.with('katze', () => cat(paw))}</svg>`;
  const catHeadSvg = () => `<svg class="figure" viewBox="-40 -38 80 62" role="img" aria-label="Katze">${pen.with('katzenkopf', () => catHead(0, 0))}</svg>`;

  // Wer außer den sechs Figuren spricht: Name in der Sprechblase, Stimmhöhe, Kopf daneben
  const STORY_GUESTS = {
    cat: { name: '猫', pitch: 1.8, head: catHeadSvg },
  };
  // Titelbilder der Geschichten (`cover` in data/stories.js)
  const STORY_COVERS = { cat: catSvg };

  return { SCENES, sceneSvg, catSvg, STORY_GUESTS, STORY_COVERS };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = { SCENES, sceneSvg, catSvg, STORY_GUESTS, STORY_COVERS };
