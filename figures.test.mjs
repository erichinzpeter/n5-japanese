import { test } from 'node:test';
import assert from 'node:assert/strict';
import figures from './figures.js';

test('jede Figur lässt sich in jeder Pose mit jedem Gesicht zeichnen', () => {
  for (const id of Object.keys(figures.FIGURES))
    for (const pose of Object.keys(figures.POSES))
      for (const face of Object.keys(figures.FACES))
        assert.doesNotMatch(figures.figureSvg(id, { pose, face }), /NaN|undefined/, `${id}/${pose}/${face}`);
});

test('unbekannte Angaben fallen auf', () => {
  assert.throws(() => figures.figureSvg('niemand'), /Unbekannte Figur/);
  assert.throws(() => figures.figureSvg('biji', { pose: 'fliegen' }), /Unbekannte Figur/);
});
