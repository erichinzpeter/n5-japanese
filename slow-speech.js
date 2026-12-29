'use strict';

// Dehnt Sprache bei gleicher Tonhöhe (WSOLA): überlappende Stücke werden weiter auseinandergelegt, jedes an der
// Stelle entnommen, die am besten an das vorige anschließt. AudioBufferSourceNode.playbackRate senkte die Stimme mit ab.
// Loaded as a plain <script> (browser global) and imported in slow-speech.test.mjs (Node).
function stretchSpeech(samples, sampleRate, tempo) {
  const hop = Math.round(sampleRate * 0.02);
  const size = hop * 2;
  const reach = hop >> 1;
  const out = new Float32Array(Math.ceil(samples.length / tempo) + size);
  const fade = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos(Math.PI * i / hop));
  const at = i => samples[i] || 0;

  const likeness = (from, wanted, step) => {
    let product = 0, energy = 1e-9;
    for (let i = 0; i < hop; i += step) {
      product += at(from + i) * at(wanted + i);
      energy += at(from + i) ** 2;
    }
    return product / Math.sqrt(energy);
  };
  const bestStart = (center, range, step, wanted) => {
    let best = center, bestScore = likeness(center, wanted, step);
    for (let from = Math.max(0, center - range); from <= center + range; from += step) {
      const score = likeness(from, wanted, step);
      if (score > bestScore) { best = from; bestScore = score; }
    }
    return best;
  };

  let from = 0;
  for (let to = 0; to * tempo < samples.length; to += hop) {
    if (to) {
      const wanted = from + hop;   // hier ginge das vorige Stück nahtlos weiter
      from = bestStart(bestStart(Math.round(to * tempo), reach, 8, wanted), 8, 2, wanted);   // erst grob, dann genau: hält die Pause vor der Zeile kurz
    }
    for (let i = 0; i < size && to + i < out.length; i++) out[to + i] += at(from + i) * (to || i >= hop ? fade[i] : 1);
  }
  return out;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { stretchSpeech };
