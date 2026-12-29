import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { stretchSpeech } = createRequire(import.meta.url)('./slow-speech.js');

const RATE = 44100;
const tone = Float32Array.from({ length: RATE }, (_, i) => 0.5 * Math.sin(2 * Math.PI * 220 * i / RATE));
const slow = stretchSpeech(tone, RATE, 0.75);
const middle = slow.subarray(RATE / 4, RATE / 4 + RATE / 2);   // eine halbe Sekunde ohne die Ränder

test('dauert um das Tempo länger', () => {
  assert.ok(Math.abs(slow.length / RATE - 1 / 0.75) < 0.05, String(slow.length / RATE));
});

test('behält die Tonhöhe', () => {
  const periods = middle.filter((v, i) => i && middle[i - 1] < 0 && v >= 0).length;
  assert.ok(Math.abs(periods - 110) <= 2, String(periods));
});

test('behält die Lautstärke', () => {
  const loudness = Math.sqrt(middle.reduce((sum, v) => sum + v * v, 0) / middle.length);
  assert.ok(Math.abs(loudness - 0.5 / Math.SQRT2) < 0.02, String(loudness));
});
