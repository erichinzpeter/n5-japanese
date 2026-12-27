import { test } from 'node:test';
import assert from 'node:assert/strict';
import figures from './figures.js';

const { FIGURES, POSES, FACES, HELD, PLACES, PROPS, EFFECTS, MARKS, figureSvg, sceneSvg } = figures;

test('jede Figur lässt sich in jeder Pose mit jedem Gesicht zeichnen', () => {
  for (const id of Object.keys(FIGURES))
    for (const pose of Object.keys(POSES))
      for (const face of Object.keys(FACES))
        for (const side of [false, true])
          for (const talk of [false, true])
            assert.doesNotMatch(figureSvg(id, { pose, face, side, talk }), /NaN|undefined/, `${id}/${pose}/${face}`);
});

test('jeder Bildbaustein lässt sich zeichnen', () => {
  for (const place of Object.keys(PLACES)) {
    const svg = sceneSvg({
      place,
      props: Object.keys(PROPS).map(id => ({ id, x: 100 })),
      effects: Object.keys(EFFECTS),
      actors: Object.keys(HELD).map(hold => ({ id: 'mariko', x: 100, hold, flip: true, marks: Object.keys(MARKS) })),
      bubbles: [{ x: 100, y: 50, to: [150, 120], lines: ['はい。'] }],
    });
    assert.doesNotMatch(svg, /NaN|undefined/, place);
  }
});

test('gleiche Angaben ergeben das gleiche Bild', () => {
  assert.equal(figureSvg('biji', { pose: 'run' }), figureSvg('biji', { pose: 'run' }));
});

test('Text in Sprechblasen wird maskiert', () => {
  assert.match(sceneSvg({ bubbles: [{ x: 9, y: 9, to: [1, 1], lines: ['<b>'] }] }), /&lt;b&gt;/);
});

test('unbekannte Angaben fallen auf', () => {
  assert.throws(() => figureSvg('niemand'), /Unbekannte Figur/);
  assert.throws(() => figureSvg('biji', { pose: 'fliegen' }), /Unbekannte Figur/);
  assert.throws(() => sceneSvg({ place: 'mond' }), /Unbekannter Bildbaustein/);
});
