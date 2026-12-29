import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { FIGURES, POSES, FACES, HELD, MARKS, figureSvg, headSvg } = createRequire(import.meta.url)('./figures.js');

const VIEWS = ['front', 'side', 'back'];

function assertSvg(svg, label) {
  assert.match(svg, /^<svg [^>]+>.*<\/svg>$/s, label);
  assert.doesNotMatch(svg, /NaN|undefined|null|Infinity/, label);
  assert.equal((svg.match(/<g[ >]/g) || []).length, (svg.match(/<\/g>/g) || []).length, label);
}

test('die Besetzung ist vollständig', () => {
  assert.deepEqual(Object.keys(FIGURES), ['biji', 'mariko', 'geenen', 'maehner', 'braun', 'nakayama', 'yamada']);
  for (const [id, f] of Object.entries(FIGURES)) assert.match(f.name, /さん$/, id);
});

test('jede Figur in jeder Pose, jedem Gesicht und jeder Ansicht', () => {
  for (const id of Object.keys(FIGURES)) for (const pose of Object.keys(POSES)) for (const face of Object.keys(FACES)) for (const view of VIEWS) {
    for (const talk of [false, true]) assertSvg(figureSvg(id, { pose, face, view, talk }), `${id}/${pose}/${face}/${view}/${talk}`);
  }
});

test('jeder Kopf einzeln', () => {
  for (const id of Object.keys(FIGURES)) for (const face of Object.keys(FACES)) for (const view of VIEWS) assertSvg(headSvg(id, { face, view }), `${id}/${face}/${view}`);
});

test('Gegenstände, Zeichen und Spiegelung', () => {
  const plain = figureSvg('biji', { pose: 'hold' });
  for (const hold of Object.keys(HELD)) {
    const svg = figureSvg('biji', { pose: 'hold', hold });
    assertSvg(svg, hold);
    assert.ok(svg.length > plain.length, hold);
  }
  assertSvg(figureSvg('mariko', { pose: 'walk', view: 'side', marks: Object.keys(MARKS), flip: true }), 'marks');
  assert.match(figureSvg('mariko', { flip: true }), /scale\(-1 1\)/);
});

test('gleiche Angaben ergeben dieselbe Zeichnung, andere Gesichter eine andere', () => {
  const options = { pose: 'wave', face: 'laugh' };
  const first = figureSvg('braun', options);
  headSvg('geenen', { face: 'angry' });
  assert.equal(figureSvg('braun', options), first);
  assert.notEqual(headSvg('braun', { face: 'happy' }), headSvg('braun', { face: 'sad' }));
});

test('Schuhwerk für drinnen', () => {
  const shoes = [false, true, 'tatami', 'wc'].map(indoors => figureSvg('biji', { indoors }));
  shoes.forEach(assertSvg);
  assert.equal(new Set(shoes).size, 4);
});

test('Unbekanntes wird gemeldet', () => {
  for (const bad of [() => figureSvg('niemand'), () => headSvg('niemand'), () => figureSvg('biji', { pose: 'fliegen' }), () => figureSvg('biji', { face: 'grün' }),
    () => figureSvg('biji', { view: 'oben' }), () => figureSvg('biji', { hold: 'Elefant' }), () => figureSvg('biji', { marks: ['Blitz'] })]) assert.throws(bad, /Unbekannte Figur/);
});
