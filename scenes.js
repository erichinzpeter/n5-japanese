// Schauplätze der Geschichten, gezeichnet mit dem Filzstift aus figures.js, dazu Rasterflächen wie im Manga.
// sceneSvg({ scene: 'alcove', cast: [{ id: 'biji', pose: 'point', x: 66, size: 0.74 }] })
// Bildfläche 360 × 230. cast: Optionen von figureMarkup plus x, y (Füße), size, turn (Drehung in Grad).

const { WIDTH: SCENE_WIDTH, HEIGHT: SCENE_HEIGHT, SCENES, sceneSvg, catSvg, STORY_GUESTS, STORY_COVERS } = (() => {
  const isNode = typeof module !== 'undefined' && module.exports;
  const pen = isNode ? require('./figures.js').FELT_PEN : FELT_PEN;
  const drawFigure = isNode ? require('./figures.js').figureMarkup : figureMarkup;
  const drawHead = isNode ? require('./figures.js').headMarkup : headMarkup;
  const drawHeadSvg = isNode ? require('./figures.js').headSvg : headSvg;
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
    + (isEmpty ? shape(oval(0, -29, 4.4, 1.8), 2) + stroke([[-5, -2], [0, -3.5], [5, -2]], 2) : lines([[[-6, -15], [6, -15]]], 2) + shape(sharp([[-5, -33], [5, -33], [5, -29], [-5, -29]]), 2)) + text(0, -7, '牛', 7.5));
  // Pantoffel von oben, Spitze nach rechts
  const slipper = (x, y, angle = 0, size = 1) => place(x, y, shape([[-20, 0], [-16, -8], [-2, -7], [12, -10], [22, 0], [12, 10], [-2, 7], [-16, 8]], 2.8) + black([[0, -8], [12, -9.5], [21, 0], [12, 9.5], [0, 8], [-4, 0]])
    + night(text(9, 2.8, 'WC', 8)), angle, size, size);
  const pair = (x, y, isPump) => [0, 15].map(dx => place(x + dx, y, isPump
    ? shape([[-5, 0], [-6, -11], [0, -19], [6, -11], [5, 0]], 2.6) + stroke([[-4, -5], [4, -5]], 2)
    : black([[-6, 0], [-6, -10], [-3, -20], [3, -20], [6, -10], [6, 0]]) + `<ellipse cx="0" cy="-5" rx="3" ry="3.4" fill="${PAPER}"/>`)).join('');
  const clock = (x, y, r, hour, minute) => shape(oval(x, y, r), 3) + lines([[hour * 30 + minute / 2, 0.5], [minute * 6, 0.75]].map(([deg, len]) => [[x, y], [x + Math.sin(deg * Math.PI / 180) * r * len, y - Math.cos(deg * Math.PI / 180) * r * len]]), 2.6);
  const sign = (x, y, w, h, value, size) => frame(x - w / 2, y - h / 2, w, h, 2.6) + text(x, y + size * 0.36, value, size);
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
      back: () => tone(box(0, 0, WIDTH, 150), true) + shape([[-6, 172, 1], [30, 150], [78, 112], [128, 52], [186, 118], [232, 74], [300, 126], [368, 92], [368, 160, 1]], 3)
        + lines([[[112, 74], [126, 84], [136, 72], [146, 80]], [[222, 88], [232, 94], [242, 86]]], 2.2)
        + flat([[0, 162], [WIDTH, 162], [WIDTH, HEIGHT], [0, HEIGHT]], PAPER) + stroke([[0, 176], [90, 171], [190, 178], [WIDTH, 170]], 2.8)
        + frame(212, 122, 112, 60) + frame(236, 78, 66, 26) + shape([[196, 126, 1], [214, 116], [240, 98, 1], [298, 98, 1], [324, 116], [344, 126, 1], [270, 121]]) + shape([[222, 82, 1], [240, 74], [252, 60, 1], [286, 60, 1], [298, 74], [316, 82, 1], [269, 78]])
        + screenDoor(222, 134, 30, 34, 3, 3) + frame(262, 130, 20, 52, 2.8) + screenDoor(290, 134, 26, 34, 2, 3) + shape(oval(256, 116, 6, 9), 2.4) + text(256, 120, '宿', 8)
        + pine(340, 186, 0.95) + stroke([[182, 184], [182, 134]], 3) + shape(oval(182, 126, 13), 2.8) + text(182, 129.5, 'バス', 8.5) + flakes(110),
    },
    entrance: {
      back: () => tone(box(0, 0, WIDTH, 24), false) + stroke([[0, 25], [180, 26], [WIDTH, 24]], 3) + screenDoor(116, 40, 62, 118, 3, 5) + screenDoor(178, 42, 62, 116, 3, 5) + stroke([[0, 160], [180, 161], [WIDTH, 159]], 3),
      front: () => tone([[0, 190], [WIDTH, 190], [WIDTH, HEIGHT], [0, HEIGHT]], false) + stroke([[0, 189], [180, 190], [WIDTH, 188]], 3.4) + pair(92, 220) + pair(142, 220, true) + pair(192, 220) + pair(242, 220),
    },
    alcove: { back: () => alcove(place(180, 163, cat('right'))) },
    // Auf Bijis Wange (bei 326) der Abdruck vom Sitzkissen
    alcoveEmpty: { front: () => lines([[[333, 83], [345, 79]], [[334, 89], [347, 86]], [[333, 95], [345, 93]]], 2), back: () => alcove(`<path d="M154 162C146 120 154 108 160 84L172 94H190L202 84C206 108 214 120 206 162" fill="none" stroke="${INK}" stroke-width="2.4" stroke-dasharray="6 6"/>` + text(180, 148, '？', 40), true) },
    alcoveMorning: { back: () => shape(oval(36, 34, 17), 3) + lines(Array.from({ length: 8 }, (_, i) => [24, 33].map(r => [36 + r * Math.cos(i * Math.PI / 4), 34 + r * Math.sin(i * Math.PI / 4)])), 2.6) + alcove(place(180, 163, cat('left')) + shape(oval(216, 158, 8, 7), 2.6) + text(216, 161, '100', 7)) },
    // Büro der beiden: Tür mit Aufschrift, Fenster, Bijis Schreibtisch
    office: {
      back: () => tone(box(0, 0, WIDTH, 26), false) + stroke([[0, 27], [180, 26], [WIDTH, 28]], 2.8) + frame(164, 46, 74, 66, 3) + lines([[[201, 46], [201, 112]], [[164, 79], [238, 80]]], 2.4)
        + frame(4, 44, 58, 142, 3) + frame(10, 54, 46, 56, 2.2) + text(33, 78, '探偵', 16) + text(33, 97, 'ビジー', 11) + shape(oval(53, 124, 3), 2) + floor(186)
        + frame(316, 60, 44, 126, 3) + lines([[[316, 92], [360, 92]], [[316, 124], [360, 125]], [[316, 156], [360, 155]]], 2.4)
        + lines([[[322, 90], [322, 68]], [[329, 90], [329, 66]], [[336, 90], [336, 70]], [[345, 90], [351, 69]], [[323, 122], [323, 102]], [[331, 122], [331, 99]], [[340, 122], [340, 103]], [[322, 154], [327, 133]], [[334, 154], [334, 132]], [[342, 154], [342, 134]]], 3.2),
      front: () => shape([[246, 214, 1], [242, 170], [254, 164], [262, 172], [262, 184], [302, 184], [302, 172], [310, 164], [322, 170], [318, 214, 1]], 3) + stroke([[262, 184], [262, 206]], 2.4) + stroke([[302, 184], [302, 206]], 2.4) + frame(24, 168, 60, 50, 3) + frame(16, 160, 76, 9, 2.8) + shape(sharp([[28, 160], [31, 130], [60, 131], [62, 160]]), 2.4) + lines([[[30, 152], [61, 153]], [[30, 145], [61, 145]], [[31, 138], [60, 138]]], 2),
    },
    // Geenen am Schreibtisch, hinter ihm die Akte der Katze
    police: {
      back: () => tone(box(0, 0, WIDTH, 176), false) + frame(212, 22, 126, 104, 3.4) + frame(224, 34, 52, 62, 2.4) + place(250, 91, cat('right'), 0, 0.56, 0.56) + shape(oval(250, 34, 3), 2)
        + text(306, 58, '招き猫', 13) + text(306, 80, '百歳！', 15) + text(306, 100, '？', 14) + shape(sharp([[30, 22], [92, 22], [92, 62], [30, 62]]), 2.8) + text(61, 48, '警察', 20),
      front: () => shape(sharp([[-8, 168], [368, 166], [368, 238], [-8, 238]]), 3.4) + sign(300, 192, 74, 28, '署長', 17)
        // Dienstmütze und Telefon
        + place(58, 166, black([[-26, -8, 1], [-32, -21], [-14, -30], [14, -30], [32, -21], [26, -8, 1]]) + shape([[-24, -9, 1], [24, -9, 1], [32, 0, 1], [0, 3], [-32, 0, 1]], 2.6) + `<circle cx="0" cy="-19" r="4.5" fill="${PAPER}"/>`)
        + place(226, 168, shape([[-24, 0, 1], [-18, -20], [18, -20], [24, 0, 1]], 2.8) + shape(oval(0, -9, 7, 6), 2.2) + lines([[[-16, -20], [-19, -27]], [[16, -20], [19, -27]]], 2.6)),
    },
    // Nachtwache: Lichtkegel auf Biji, die Katze im Halbdunkel
    guard: {
      back: () => flat(box(0, 0, WIDTH, HEIGHT), INK) + flat([[58, 24], [112, 24], [186, HEIGHT], [-20, HEIGHT]], PAPER) + night(shape([[62, 26, 1], [70, 10], [100, 10], [108, 26, 1]], 3) + stroke([[85, -6], [85, 10]], 2.6) + text(196, 38, '10:00', 22))
        + flat(box(204, 52, 146, 178), PAPER) + tone(box(206, 54, 142, 140), true) + lines([[[204, 230], [205, 50]], [[350, 230], [349, 50]], [[196, 53], [358, 52]]], 4) + shape(sharp([[222, 178], [332, 178], [332, 200], [222, 200]]), 3) + place(277, 177, cat('right'), 0, 0.98, 0.98),
      front: () => shape([[8, 214, 1], [14, 205], [52, 204], [58, 214, 1], [52, 222], [14, 222]], 3) + place(122, 224, shape([[-7, -13, 1], [7, -13, 1], [6, -1], [3, 1], [-3, 1], [-6, -1]], 2.4) + steam(-2, -15)) + place(164, 214, shape([[-24, 0, 1], [-28, -8], [28, -8], [24, 0, 1]], 2.6) + [[-14, -13], [0, -13], [14, -13], [-7, -23]].map(([x, y]) => shape(oval(x, y, 8.5, 6.5), 2.4)).join('') + shape(oval(7, -23, 8.5, 6.5), 2.4)),
    },
    // Nah: Biji schläft auf dem Sitzkissen, dahinter der leere Sockel
    doze: {
      back: () => flat(box(0, 0, WIDTH, HEIGHT), INK) + night(frame(240, 58, 92, 72, 3) + lines([[[286, 58], [286, 130]], [[240, 94], [332, 95]]], 2.6) + `<circle cx="310" cy="76" r="9" fill="#fff"/>` + text(286, 40, '2:00', 24)) + flat([[0, 0], [186, 0], [226, HEIGHT], [0, HEIGHT]], PAPER)
        + shape([[24, 196, 1], [16, 178], [40, 168], [180, 164], [300, 168], [330, 180], [322, 206], [300, 218], [60, 220]], 3.6) + lines([[[34, 186], [56, 192]], [[36, 200], [60, 200]], [[310, 184], [286, 190]]], 2.6)
        + place(150, 124, drawHead('biji', { face: 'sleepy' }), -74, 1.75, 1.75)
        // Schlafblase
        + place(190, 92, shape(oval(16, -14, 19, 18), 2.8) + stroke([[4, -18], [8, -25], [14, -28]], 2.2)),
    },
    snow: {
      back: () => flat(box(84, 12, 196, 176), INK) + `<circle cx="244" cy="42" r="12" fill="${PAPER}"/>` + flat([[84, 116], [140, 106], [214, 112], [280, 102], [280, 188], [84, 188]], PAPER)
        + pine(112, 116, 0.7) + pine(258, 108, 0.85) + stroke([[84, 116], [140, 106], [214, 112], [280, 102]], 2.6)
        + lines([[[84, 188], [83, 10]], [[280, 188], [281, 10]], [[72, 12], [292, 11]], [[70, 188], [294, 189]]], 4.4) + screenDoor(2, 12, 64, 176, 2, 6) + screenDoor(296, 12, 62, 176, 2, 6)
        + floor(200),
    },
    fridge: {
      back: () => frame(256, 74, 74, 126) + stroke([[256, 116], [330, 117]], 3) + lines([[[264, 88], [264, 104]], [[264, 128], [264, 150]]], 4) + text(300, 100, '牛乳', 14) + bottle(276, 73, true) + place(314, 66, bottle(0, 0, true), -90) + clock(118, 62, 16, 2, 20)
        + tone(box(0, 0, WIDTH, 30), false) + stroke([[0, 31], [WIDTH, 30]], 2.8) + floor(200),
      // Milchbart
      front: () => shape([[167, 94], [170, 90.5], [176, 92.5], [182, 90.5], [186, 94], [184, 97, 1], [180, 95.5], [176, 96.5], [172, 95.5], [168, 97, 1]], 1.6),
    },
    corridor: {
      back: () => tone([[0, 0], [WIDTH, 0], [232, 62], [128, 62]], true) + tone([[0, HEIGHT], [128, 150], [232, 150], [WIDTH, HEIGHT]], false)
        + lines([[[0, 0], [128, 62]], [[WIDTH, 0], [232, 62]], [[0, HEIGHT], [128, 150]], [[WIDTH, HEIGHT], [232, 150]]], 3) + frame(128, 62, 104, 88, 3) + flat(box(144, 66, 74, 83), INK)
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
          ), 0, 1.75, 1.75)
        // Pappdeckel der Milchflasche
        + shape(oval(304, 101, 21, 14), 2.8) + text(304, 105.5, '牛乳', 11.5)
        + slipper(66, 98, -10, 1.35)
        + flat([[0, 150], [60, 146], [128, 152], [180, 148], [240, 153], [304, 147], [WIDTH, 151], [WIDTH, HEIGHT], [0, HEIGHT]], PAPER) + stroke([[0, 150], [60, 146], [128, 152], [180, 148], [240, 153], [304, 147], [WIDTH, 151]], 3)
        + lines([[[24, 178], [48, 175], [72, 179]], [[118, 172], [142, 169], [166, 173]], [[206, 186], [236, 182], [262, 187]], [[290, 172], [316, 169], [338, 173]], [[90, 204], [122, 200], [150, 205]], [[256, 212], [282, 209], [306, 213]]], 2.4)
        + shape([[136, 156, 1], [138, 142], [150, 138], [160, 144], [161, 156, 1]], 2.8) + shape([[200, 156, 1], [201, 144], [211, 138], [222, 142], [225, 156, 1]], 2.8)
        + steam(96, 90) + steam(246, 84) + steam(330, 92) + steam(30, 80),
    },
    // Beckenrand: links die Katze im Wasser, vorn liegt Biji
    faint: {
      back: () => tone(box(0, 0, WIDTH, 96), true) + flat([[0, 96], [WIDTH, 96], [WIDTH, HEIGHT], [0, HEIGHT]], PAPER) + stroke([[0, 96], [180, 97], [WIDTH, 95]], 2.8)
        + place(74, 104, catHead(0, 0, shape([[-15, -20, 1], [-14, -30], [0, -33], [15, -30], [16, -20, 1], [0, -17]], 2.8) + stroke([[-13, -25], [0, -27], [14, -25]], 2)), 0, 1.25, 1.25)
        + flat([[0, 128], [150, 126], [166, 150], [150, 178], [0, 182]], PAPER) + stroke([[0, 128], [40, 125], [78, 129], [118, 125], [152, 128]], 3) + shape([[46, 132, 1], [47, 120], [56, 116], [64, 120], [66, 132, 1]], 2.6)
        + shape([[-6, 172, 1], [40, 166], [110, 168], [146, 152], [152, 128], [166, 122], [178, 134], [174, 160], [150, 180], [100, 188], [-6, 190, 1]], 3) + lines([[[14, 146], [32, 143], [50, 147]], [[90, 150], [108, 147], [124, 151]]], 2.4) + steam(24, 84) + steam(132, 90),
      // Sternchen über dem Kopf
      front: () => [[182, 176, 7], [168, 196, 5], [178, 214, 6]].map(([x, y, r]) => lines([[[x - r, y], [x + r, y]], [[x, y - r], [x, y + r]], [[x - r * 0.6, y - r * 0.6], [x + r * 0.6, y + r * 0.6]]], 2.2)).join(''),
    },
    // Telefonat: Gasthaus links, Polizei rechts
    call: {
      back: () => tone([[196, 0], [WIDTH, 0], [WIDTH, HEIGHT], [166, HEIGHT]], false) + stroke([[196, -4], [166, 234]], 4.4) + sign(150, 26, 56, 26, '旅館', 16) + sign(326, 26, 52, 26, '警察', 16)
        + shape([[-4, 42, 1], [40, 42, 1], [40, 84, 1], [28, 88], [18, 84], [18, 48, 1], [17, 85], [8, 89], [-4, 85, 1]], 2.8) + text(29, 72, 'ゆ', 15),
    },
    compare: {
      back: () => tone(box(0, 0, 178, HEIGHT), true) + place(90, 176, cat('right'), 0, 1.35, 1.35) + place(270, 176, cat('left'), 0, 1.35, 1.35)
        + stroke([[190, -4], [172, 234]], 4) + shape(sharp([[34, 188], [146, 188], [146, 218], [34, 218]]), 2.6) + text(90, 209, 'きのう', 17) + shape(sharp([[214, 188], [326, 188], [326, 218], [214, 218]]), 2.6) + text(270, 209, 'きょう', 17),
    },
    busStop: {
      back: () => shape([[-6, 150, 1], [60, 96], [116, 132], [196, 78], [262, 128], [320, 96], [368, 130], [368, 150, 1]], 2.6) + flat([[0, 150], [WIDTH, 150], [WIDTH, HEIGHT], [0, HEIGHT]], PAPER) + stroke([[0, 204], [120, 201], [250, 206], [WIDTH, 202]], 3)
        + stroke([[238, 204], [238, 76]], 4) + shape(oval(238, 58, 22), 3.2) + text(238, 64, 'バス', 14) + frame(222, 86, 32, 40, 2.6) + lines([[[228, 96], [248, 96]], [[228, 105], [248, 105]], [[228, 114], [242, 114]]], 2),
    },
  };

  function sceneSvg({ scene, cast = [], sound, soundAt: [soundX, soundY] = [180, 30] }, label = '') {
    const s = SCENES[scene];
    if (!s) throw new Error(`Unbekannter Schauplatz: ${scene}`);
    const back = pen.with(scene, s.back);
    const people = cast.map(({ id, x, y = GROUND, size = 0.75, turn = 0, ...options }) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${drawFigure(id, options)}</g>`).join('');
    const front = s.front ? pen.with(`${scene}/vorn`, s.front) : '';
    const noise = sound ? `<g transform="rotate(-5 ${soundX} ${soundY})">${text(soundX, soundY, sound, 20, `stroke="${PAPER}" stroke-width="6" paint-order="stroke"`)}</g>` : '';
    return `<svg class="scene" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${label}">${TONES}<rect width="${WIDTH}" height="${HEIGHT}" fill="${PAPER}"/>${back}${people}${front}${noise}</svg>`;
  }
  const catSvg = (paw = 'right') => `<svg class="figure" viewBox="-44 -100 88 106" role="img" aria-label="Winkekatze">${pen.with('katze', () => cat(paw))}</svg>`;
  const catHeadSvg = () => `<svg class="figure" viewBox="-40 -38 80 62" role="img" aria-label="Katze">${pen.with('katzenkopf', () => catHead(0, 0))}</svg>`;

  // Wer außer den sechs Figuren spricht: Name in der Sprechblase, Stimmhöhe, Kopf daneben. Menschen stehen auch in FIGURES (guest: true)
  const STORY_GUESTS = {
    yamada: { name: '山田', pitch: 0.9, head: options => drawHeadSvg('yamada', options) },
    cat: { name: '猫', pitch: 1.8, head: () => catHeadSvg() },
  };
  // Titelbilder der Geschichten (`cover` in data/stories.js)
  const STORY_COVERS = { cat: catSvg };

  return { WIDTH, HEIGHT, SCENES, sceneSvg, catSvg, STORY_GUESTS, STORY_COVERS };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = { SCENES, sceneSvg, catSvg, STORY_GUESTS, STORY_COVERS };
