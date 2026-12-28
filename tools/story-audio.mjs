#!/usr/bin/env node
// Vertont eine Geschichte mit VOICEVOX (kostenlose japanische Sprach-KI) und schreibt
//   audio/geschichten/<hash>.mp3   ein Clip je Zeile (vorhandene bleiben)
//   data/story-audio.js            welche Zeile welchen Clip hat, dazu die Namensnennung
// Besetzung, Tonlagen und Lesungen: tools/story-voices.json.
//
// Prüft vorher, ob VOICEVOX jede Zeile so liest wie die Lesungen in data/stories.js.
// Bei Abweichungen entsteht nichts: `say` an der Zeile oder „lesungen“ in story-voices.json ergänzen.
//
// Braucht ffmpeg, curl, tar und 5 GB Platz; VOICEVOX (2 GB) lädt es beim ersten Mal selbst.
//
// Usage: node tools/story-audio.mjs <fall-N> <Ordner für VOICEVOX> [--check]
//        --check prüft nur die Lesungen
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { STORIES } = require('../data/stories.js');
const { storyText, storyKana } = require('../story.js');
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CLIPS = join(ROOT, 'audio/geschichten');
const MAP = join(ROOT, 'data/story-audio.js');
const { stimmen, lesungen } = JSON.parse(readFileSync(new URL('./story-voices.json', import.meta.url), 'utf8'));

const [id, folder, flag] = process.argv.slice(2);
const story = STORIES.find(s => s.id === id);
if (!story || !folder) { console.error('Usage: node tools/story-audio.mjs <fall-N> <Ordner für VOICEVOX> [--check]'); process.exit(1); }

// ===== VOICEVOX holen und starten =====
const IMAGE = 'voicevox/voicevox_engine';   // Version 0.27.0, CPU, amd64
const LAYER = 'feafd7460c29d5db08293889d6753419e25c2c42620a10b92ca8ff49fa9c45c8';
const dir = resolve(folder);
const engine = join(dir, 'opt/voicevox_engine');
if (!existsSync(join(engine, 'run'))) {
  console.log('Lade VOICEVOX (2 GB) …');
  mkdirSync(dir, { recursive: true });
  const curl = (...args) => execFileSync('curl', ['-sSL', '--fail', ...args], { encoding: 'utf8' });
  const { token } = JSON.parse(curl(`https://auth.docker.io/token?service=registry.docker.io&scope=repository:${IMAGE}:pull`));
  const archive = join(dir, 'voicevox.tgz');
  curl('-H', `Authorization: Bearer ${token}`, '-o', archive, `https://registry-1.docker.io/v2/${IMAGE}/blobs/sha256:${LAYER}`);
  if (!execFileSync('sha256sum', [archive], { encoding: 'utf8' }).startsWith(LAYER)) throw new Error('Prüfsumme von VOICEVOX stimmt nicht');
  execFileSync('tar', ['xzf', archive, '-C', dir, '--no-same-owner']);
  rmSync(archive);
}
const PORT = 50121;
const server = spawn(join(engine, 'run'), ['--host', '127.0.0.1', '--port', String(PORT), '--cpu_num_threads', String(availableParallelism())], { cwd: engine, stdio: 'ignore', env: { ...process.env, XDG_DATA_HOME: join(dir, 'data') } });
process.on('exit', () => server.kill());
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));
async function call(path, params = {}, body, method = 'POST') {
  const res = await fetch(`http://127.0.0.1:${PORT}${path}?${new URLSearchParams(params)}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res;
}
for (let i = 0; ; i++) {
  try { await call('/version', {}, undefined, 'GET'); break; } catch (e) { if (i > 60) throw e; await new Promise(r => setTimeout(r, 1000)); }
}
for (const word of Object.keys(await (await call('/user_dict', {}, undefined, 'GET')).json())) await call(`/user_dict_word/${word}`, {}, undefined, 'DELETE');
for (const [surface, [pronunciation, accent]] of Object.entries(lesungen)) {
  await call('/user_dict_word', { surface, pronunciation, accent_type: accent, word_type: 'PROPER_NOUN', priority: 10 });
}

// ===== Zeilen =====
const lines = story.parts.flatMap(p => p.lines || []).map(line => {
  const who = line.who || 'biji';
  const voice = stimmen[who];
  if (!voice) throw new Error(`Keine Stimme für „${who}“ in tools/story-voices.json`);
  if (line.tone && !voice.ton?.[line.tone]) throw new Error(`„${who}“ hat keinen Ton „${line.tone}“ (${Object.keys(voice.ton || {}).join(', ') || 'keine'})`);
  return { line, text: line.say || storyText(line.jp), who, voice, speaker: line.tone ? voice.ton[line.tone] : voice.id };
});
const pool = async (items, run) => { const queue = [...items]; await Promise.all([0, 1].map(async () => { while (queue.length) await run(queue.shift()); })); };

// Damit es nicht abgehackt klingt: VOICEVOX macht am Komma fast so lange Pause wie am Satzende und trennt して｜います.
// Deshalb jeden Satz einzeln abfragen (alle Pausen darin sind Kommas), て + います verbinden und die Pausen selbst setzen.
const COMMA = 0.12, STOP = 0.5;   // Sekunden bei Tempo 1
const isFlat = phrase => phrase.accent === phrase.moras.length;
function joinTeIru(phrases) {
  return phrases.reduce((out, p) => {
    const before = out.at(-1);
    if (before && !before.pause_mora && /[テデ]$/.test(before.moras.at(-1).text) && /^イ(マス|マシ|マセ|ル|タ|ナ)/.test(p.moras.map(m => m.text).join(''))) {
      const accent = isFlat(before) ? before.moras.length + p.accent : before.accent;
      out[out.length - 1] = { ...p, accent, moras: [...before.moras, ...p.moras] };
    } else out.push(p);
    return out;
  }, []);
}
async function queryFor({ text, speaker }) {
  let query;
  const phrases = [], isStop = [];
  for (const sentence of text.match(/.+?(?:[。！？]+(?!」)|$)/g)) {
    query = await (await call('/audio_query', { text: sentence.trim(), speaker })).json();
    const joined = joinTeIru(query.accent_phrases);
    joined.at(-1).pause_mora = { text: '、', vowel: 'pau', vowel_length: 0, pitch: 0 };
    phrases.push(...joined);
    isStop.push(...joined.map((_, i) => i === joined.length - 1));
  }
  phrases.at(-1).pause_mora = null;
  query.accent_phrases = await (await call('/mora_data', { speaker }, phrases)).json();   // Melodie über die ganze Zeile
  query.accent_phrases.forEach((p, i) => { if (p.pause_mora) p.pause_mora.vowel_length = isStop[i] ? STOP : COMMA; });
  return query;
}
await pool(lines, async l => { l.query = await queryFor(l); });

// Beide Lesungen auf ihren Klang bringen: Hiragana, lange Vokale ausgeschrieben, は/へ wie gesprochen
const VOWELS = { あ: 'あかさたなはまやらわがざだばぱゃぁ', い: 'いきしちにひみりぎじびぴぃ', う: 'うくすつぬふむゆるぐずぶぷゅぅ', え: 'えけせてねへめれげぜでべぺぇ', お: 'おこそとのほもよろごぞどぼぽょぉ' };
const vowelOf = kana => Object.keys(VOWELS).find(v => VOWELS[v].includes(kana));
const sound = kana => {
  const plain = kana.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[^ぁ-んー]/g, '')
    .replace(/を/g, 'お').replace(/づ/g, 'ず').replace(/ぢ/g, 'じ').replace(/は/g, 'わ').replace(/へ/g, 'え');
  let out = '';
  for (const c of plain) {
    const before = vowelOf(out.at(-1));
    out += before && (c === 'ー' || (c === 'う' && before === 'お') || (c === 'い' && before === 'え')) ? before : c;
  }
  return out;
};
const wrong = lines.filter(l => sound(storyKana(l.line.jp)) !== sound(l.query.accent_phrases.flatMap(p => p.moras).map(m => m.text).join('')));
for (const l of wrong) console.error(`Lesung weicht ab: ${l.text}\n  Text:  ${sound(storyKana(l.line.jp))}\n  Clip:  ${sound(l.query.accent_phrases.flatMap(p => p.moras).map(m => m.text).join(''))}`);
console.log(`${lines.length} Zeilen, ${wrong.length} abweichende Lesungen`);
if (wrong.length) process.exit(1);
if (flag === '--check') process.exit(0);

// ===== Clips =====
const RATE = 24000;
// Alle Stimmen gleich laut: Effektivwert der gesprochenen Stellen angleichen, einzelne Spitzen fängt der Limiter ab
function gainFor(pcm, isLoud) {
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
  let sum = 0, count = 0;
  for (const s of samples) if (Math.abs(s) > 300) { sum += s * s; count++; }
  if (count < RATE / 20) throw new Error('Clip ist stumm');
  return (isLoud ? 6500 : 5000) / Math.sqrt(sum / count);
}
mkdirSync(CLIPS, { recursive: true });
const clips = {};
let made = 0;
await pool(lines, async ({ line, text, who, voice, speaker, query }) => {
  Object.assign(query, { speedScale: voice.tempo, intonationScale: line.loud ? 1.3 : 1, prePhonemeLength: 0.1, postPhonemeLength: 0.4, outputSamplingRate: RATE, outputStereo: false });
  const file = `${createHash('sha1').update(JSON.stringify([speaker, query, !!line.loud])).digest('hex').slice(0, 12)}.mp3`;
  clips[`${who}|${line.tone || ''}|${text}`] = file;
  if (existsSync(join(CLIPS, file))) return;
  const wav = Buffer.from(await (await call('/synthesis', { speaker }, query)).arrayBuffer());
  const pcm = Buffer.from(wav.subarray(wav.indexOf('data') + 8));
  writeFileSync(join(CLIPS, file), execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', '-',
    '-af', `volume=${gainFor(pcm, line.loud)},alimiter=limit=0.9:level=false`, '-b:a', '48k', '-f', 'mp3', '-'], { input: pcm }));
  made++;
});

// ===== Verzeichnis =====
const { STORY_AUDIO } = existsSync(MAP) ? require('../data/story-audio.js') : { STORY_AUDIO: {} };
STORY_AUDIO[id] = { credits: [...new Set(lines.map(l => l.voice.credit))], clips: Object.fromEntries(lines.map(l => `${l.who}|${l.line.tone || ''}|${l.text}`).map(key => [key, clips[key]])) };
writeFileSync(MAP, `// Erzeugt von tools/story-audio.mjs: Clips aus audio/geschichten/ je Geschichte, Schlüssel = Sprecher|Ton|Text.
// Die Namensnennung (credits) verlangen die Nutzungsregeln der Stimmen; sie steht unter jeder Geschichte.
const STORY_AUDIO = ${JSON.stringify(STORY_AUDIO, null, 1)};

if (typeof module !== 'undefined' && module.exports) module.exports = { STORY_AUDIO };
`);
const used = new Set(Object.values(STORY_AUDIO).flatMap(s => Object.values(s.clips)));
const unused = readdirSync(CLIPS).filter(f => !used.has(f));
for (const f of unused) rmSync(join(CLIPS, f));
console.log(`${made} Clips erzeugt, ${lines.length - made} übernommen, ${unused.length} alte entfernt`);
process.exit(0);
