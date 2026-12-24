'use strict';

// Alles, was nur im Claude-Artifact läuft: der Tab „Sprechen“ und der Abgleich des
// Lernstands. Die App-Dateien bleiben dieselben wie in der PWA.
{
  const use = name => window.claude?.use ? window.claude.use(name).catch(() => null) : Promise.resolve(null);
  const byId = id => document.getElementById(id);

  // ===== LERNSTAND =====
  const SAVE_DELAY_MS = 2000;
  let progressDoc = null;
  let saveTimer = null;
  let syncing = Promise.resolve();

  const saveLocally = saveSRS;
  saveSRS = srsState => {
    saveLocally(srsState);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(syncProgress, SAVE_DELAY_MS);
  };

  // Erst lesen, dann zusammenführen: Ein zweites Gerät kann inzwischen geübt haben.
  function syncProgress() {
    if (!progressDoc) return syncing;
    syncing = syncing.then(async () => {
      const snap = await progressDoc.get();
      if (snap.metadata?.fromCache) return;
      const remote = unpackProgress(snap.exists ? snap.data() : null);
      const merged = mergeProgress(loadSRS(), remote);
      saveLocally(merged);
      const packed = packProgress(merged);
      if (JSON.stringify(packed) !== JSON.stringify(packProgress(remote))) await progressDoc.set(packed);
    }).catch(e => console.warn('Lernstand nicht gespeichert:', e.code || e.message));
    return syncing;
  }

  async function initProgress() {
    const [db, user] = await Promise.all([use('db'), use('user')]);
    const userId = await user?.id();
    if (!db || !userId) return;
    progressDoc = db.doc(`data/users/${userId}/srs`);
    await syncProgress();
    renderSetup();
  }

  // ===== GESPRÄCH: ZUSTAND =====
  const TALK_KEY = 'n5_talk';
  const LEVEL_KEY = 'n5_talk_level';
  const HANDS_FREE_KEY = 'n5_talk_tap_only';
  const MIC_ASKED_KEY = 'n5_talk_mic_asked';
  const MIC_RELOAD_MS = 60000;
  const LEVELS = { learned: 'Meine Wörter', basic: 'N5 leicht', full: 'Ganz N5' };
  // Nur die Farbwelt der Startseiten-Kacheln, keine Verbindung zu den Decks.
  const TILE_COLORS = { interview: 'adjektive', frei: 'nomen', restaurant: 'grammar', einkaufen: 'verben', weg: 'kanji', hotel: 'all' };

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const sampleReady = use('sample');
  let tts = null;
  let talk = loadTalk();
  let runId = 0;             // entwertet alles, was zu einem früheren Zug gehört
  let abort = null;
  let recognition = null;
  let hasMicWorked = false;  // von selbst zuhören erst, wenn ein Tipp das Mikrofon geöffnet hat
  let isBusy = false;
  let notice = '';

  function loadTalk() {
    try {
      const saved = JSON.parse(localStorage.getItem(TALK_KEY));
      return saved && TALK_TOPICS[saved.topic] && Array.isArray(saved.turns) ? saved : null;
    } catch (e) {
      return null;
    }
  }

  const saveTalk = () => localStorage.setItem(TALK_KEY, JSON.stringify(talk));
  const isHandsFree = () => localStorage.getItem(HANDS_FREE_KEY) !== '1';
  const learned = () => learnedWords([...VOCAB, ...BASICS], loadSRS());

  function currentLevel(knownCount) {
    const saved = localStorage.getItem(LEVEL_KEY);
    const canUseLearned = knownCount >= LEARNED_MIN;
    if (saved && (saved !== 'learned' || canUseLearned)) return saved;
    return canUseLearned ? 'learned' : 'basic';
  }

  // ===== GESPRÄCH: OBERFLÄCHE =====
  const backIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';
  const micIcon = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const sendIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';

  byId('tabbar').insertAdjacentHTML('beforebegin', `
    <div id="screen-talk" class="screen">
      <div class="list-header"><h2 class="list-title">Sprechen</h2></div>
      <div class="talk-setup">
        <button id="talk-resume" class="talk-resume hidden"></button>
        <div class="deck-label">Niveau</div>
        <div class="mode-toggle" id="talk-levels"></div>
        <p class="talk-note" id="talk-level-note"></p>
        <div class="deck-label">Situation</div>
        <div class="deck-grid" id="talk-topics">${Object.entries(TALK_TOPICS).map(([id, t]) => `
          <button class="deck-card" data-deck="${TILE_COLORS[id]}" data-topic="${id}">
            <div class="deck-kanji-preview" lang="ja">${t.kanji}</div>
            <div class="deck-name">${t.name}</div>
          </button>`).join('')}
        </div>
      </div>
    </div>
    <div id="screen-talk-live" class="screen">
      <div class="list-header">
        <button id="talk-back" class="list-back-btn" aria-label="Zurück">${backIcon}</button>
        <h2 class="list-title" id="talk-title"></h2>
        <button id="talk-hands-free" class="talk-hands-free">Freihändig</button>
      </div>
      <div id="talk-log" class="talk-log" role="log"></div>
      <form id="talk-form" class="talk-form">
        <button type="button" id="talk-mic" class="talk-mic" aria-label="Sprechen">${micIcon}</button>
        <textarea id="talk-input" class="talk-input" rows="1" lang="ja" placeholder="Sprechen oder tippen" aria-label="Deine Antwort"></textarea>
        <button id="talk-send" class="talk-send" aria-label="Senden">${sendIcon}</button>
      </form>
    </div>`);

  byId('tabbar').insertAdjacentHTML('beforeend', `
    <button class="tab" data-nav="talk" type="button">
      <svg class="tab-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H10l-4 4v-4H4z"/></svg>
      <span>Sprechen</span>
    </button>`);

  function renderSetup() {
    const { known } = learned();
    const level = currentLevel(known.length);
    byId('talk-levels').innerHTML = Object.entries(LEVELS).map(([id, name]) =>
      `<button class="mode-btn${id === level ? ' active' : ''}" data-level="${id}" aria-pressed="${id === level}"${id === 'learned' && known.length < LEARNED_MIN ? ' disabled' : ''}>${name}</button>`).join('');
    byId('talk-level-note').textContent = known.length >= LEARNED_MIN
      ? `${known.length} Wörter hast du schon gewusst.`
      : `„Meine Wörter“ geht ab ${LEARNED_MIN} gewussten Wörtern. Bisher: ${known.length}.`;
    byId('talk-resume').classList.toggle('hidden', !talk?.turns.length);
    if (talk) byId('talk-resume').textContent = `Weiter: ${TALK_TOPICS[talk.topic].name}`;
  }

  function claudeHtml(reply, isLast) {
    const kana = reply.kana && reply.kana !== reply.jp ? `<p class="talk-kana" lang="ja">${escHtml(reply.kana)}</p>` : '';
    const tip = isLast && reply.tip.jp ? `
      <details><summary>Was könnte ich sagen?</summary>
        <p lang="ja">${escHtml(reply.tip.jp)}</p><p class="talk-kana" lang="ja">${escHtml(reply.tip.kana)}</p><p>${escHtml(reply.tip.de)}</p>
      </details>` : '';
    return `<div class="talk-msg talk-msg--claude">
      <div class="talk-line"><p class="talk-jp" lang="ja">${escHtml(reply.jp)}</p>
        <button class="btn-speak-list" data-say="${escHtml(reply.jp)}" aria-label="Nochmal anhören">🔊</button></div>
      ${kana}
      <details><summary>Übersetzung</summary><p>${escHtml(reply.de)}</p></details>
      ${tip}
    </div>`;
  }

  function userHtml(turn, nextTurn) {
    const fix = nextTurn ? parseReply(nextTurn.content).fix : '';
    return `<div class="talk-msg talk-msg--user"><p lang="ja">${escHtml(turn.content)}</p></div>
      ${fix ? `<p class="talk-fix"><strong>Besser:</strong> ${escHtml(fix)}</p>` : ''}`;
  }

  function renderTalk() {
    const { turns, topic } = talk;
    byId('talk-title').textContent = TALK_TOPICS[topic].name;
    byId('talk-hands-free').setAttribute('aria-pressed', isHandsFree());
    byId('talk-hands-free').classList.toggle('hidden', !Recognition);
    byId('talk-mic').classList.toggle('hidden', !Recognition);
    byId('talk-mic').classList.toggle('is-listening', !!recognition);
    byId('talk-mic').setAttribute('aria-label', recognition ? 'Aufnahme beenden' : 'Sprechen');
    byId('talk-mic').disabled = isBusy;
    byId('talk-send').disabled = isBusy;
    const needsReply = !isBusy && turns.at(-1)?.role !== 'assistant';
    byId('talk-log').innerHTML = turns.map((turn, i) => turn.role === 'user'
      ? userHtml(turn, turns[i + 1])
      : claudeHtml(parseReply(turn.content), i === turns.length - 1)).join('')
      + (isBusy ? '<div class="talk-msg talk-msg--claude"><p class="talk-jp" id="talk-stream" lang="ja">…</p></div>' : '')
      + (notice ? `<p class="talk-notice" role="status">${escHtml(notice)}</p>` : '')
      + (needsReply ? '<button class="talk-resume" id="talk-retry">Nochmal versuchen</button>' : '');
    byId('talk-log').scrollTop = byId('talk-log').scrollHeight;
  }

  // ===== GESPRÄCH: CLAUDE =====
  const ERROR_TEXT = {
    not_granted: 'Ohne deine Erlaubnis kann Claude hier nicht antworten.',
    rate_limited: 'Dein Claude-Limit ist gerade ausgeschöpft. Versuch es später nochmal.',
    missing: 'Claude ist in dieser Ansicht nicht erreichbar. Öffne das Artifact auf claude.ai und melde dich an.',
  };

  async function askClaude() {
    stopTalk();
    const run = runId;
    let speaking = null;
    abort = new AbortController();
    isBusy = true;
    notice = '';
    renderTalk();
    try {
      const sample = await sampleReady;
      if (!sample) throw { code: 'missing' };
      if (run !== runId) return;
      const messages = talkMessages(talkInstructions(talk, VOCAB, GRAMMAR, learned()), talk.turns);
      const { text } = await sample(messages, {
        cache: false,
        signal: abort.signal,
        onText: ({ text: partial }) => {
          if (run !== runId) return;
          const reply = parseReply(partial);
          if (reply.jp) byId('talk-stream').textContent = reply.jp;
          // Vorlesen, sobald der japanische Teil steht: spart das Warten auf die Übersetzung.
          if (reply.isJpDone && !speaking) speaking = say(reply.jp);
        },
      });
      if (run !== runId) return;
      const reply = parseReply(text);
      if (!reply.jp) throw { code: 'empty' };
      talk.turns.push({ role: 'assistant', content: text });
      saveTalk();
      isBusy = false;
      renderTalk();
      await (speaking || say(reply.jp));
      if (run === runId && isHandsFree() && hasMicWorked) listen();
    } catch (e) {
      if (run !== runId) return;
      isBusy = false;
      notice = ERROR_TEXT[e.code] || 'Die Antwort kam nicht an.';
      renderTalk();
    }
  }

  function startTalk(topic) {
    talk = { topic, level: currentLevel(learned().known.length), turns: [] };
    saveTalk();
    showScreen('talk-live');
    askClaude();
  }

  function sendAnswer(text) {
    const content = text.trim();
    if (!content || isBusy) return;
    byId('talk-input').value = '';
    // Nach einem Fehler steht die letzte Eingabe noch ohne Antwort da: ergänzen statt verdoppeln.
    if (talk.turns.at(-1)?.role === 'user') talk.turns.at(-1).content += ` ${content}`;
    else if (talk.turns.length) talk.turns.push({ role: 'user', content });
    saveTalk();
    askClaude();
  }

  // ===== GESPRÄCH: STIMME =====
  function stopSpeaking() {
    tts?.stop();
    cancelSpeech();
  }

  // Beendet Zuhören, Vorlesen und eine laufende Antwort.
  function stopTalk() {
    runId++;
    abort?.abort();
    recognition?.abort();
    recognition = null;
    isBusy = false;
    stopSpeaking();
  }

  function sayWithBrowser(text) {
    return new Promise(resolve => {
      const synth = window.speechSynthesis;
      if (!synth) { resolve(); return; }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ja-JP';
      utterance.rate = 0.9;
      if (pickJaVoice()) utterance.voice = jaVoice;
      utterance.onend = utterance.onerror = resolve;
      // Android meldet das Ende nicht immer.
      setTimeout(resolve, 3000 + text.length * 350);
      cancelSpeech();
      speakTimer = setTimeout(() => synth.speak(utterance), 60);
    });
  }

  async function say(text) {
    if (!tts) return sayWithBrowser(text);
    const run = runId;
    let hasStarted = false;
    const unsubscribe = tts.onState(({ state: ttsState }) => { if (ttsState === 'speaking') hasStarted = true; });
    try {
      await tts.speak(text, { language: 'ja', rate: 0.9 });
    } catch (e) {
      // Wer das Vorlesen abbricht, will es nicht von der Browserstimme nochmal hören.
      if (!hasStarted && run === runId) await sayWithBrowser(text);
    } finally {
      if (typeof unsubscribe === 'function') unsubscribe();
    }
  }

  const MIC_ERROR_TEXT = {
    'not-allowed': 'Das Mikrofon ist hier nicht freigegeben. In der Claude-App geht es nicht, im Browser auf claude.ai schon. Das Mikrofon deiner Tastatur funktioniert überall.',
    'audio-capture': 'Kein Mikrofon gefunden. Tippen geht weiter.',
    'no-speech': 'Nichts gehört. Tipp auf das Mikrofon und sprich.',
    network: 'Die Spracherkennung ist nicht erreichbar. Tippen geht weiter.',
  };

  function listen() {
    stopTalk();
    const run = runId;
    let heard = '';
    notice = '';
    recognition = new Recognition();
    recognition.lang = 'ja-JP';
    recognition.interimResults = true;
    recognition.onstart = () => {
      hasMicWorked = true;
      localStorage.removeItem(MIC_ASKED_KEY);
    };
    recognition.onresult = e => {
      if (run !== runId) return;
      heard = [...e.results].map(r => r[0].transcript).join('');
      byId('talk-input').value = heard;
    };
    recognition.onerror = e => {
      if (run === runId) notice = MIC_ERROR_TEXT[e.error] || '';
    };
    recognition.onend = () => {
      if (run !== runId) return;
      recognition = null;
      if (heard && isHandsFree()) sendAnswer(heard);
      else renderTalk();
    };
    // Die erste Erlaubnis lädt die Seite neu. Der Zeitstempel führt danach zurück ins Gespräch.
    if (!hasMicWorked) localStorage.setItem(MIC_ASKED_KEY, Date.now());
    recognition.start();
    renderTalk();
  }

  // ===== EREIGNISSE =====
  const updateAppTabbar = updateTabbar;
  updateTabbar = name => {
    updateAppTabbar(name);
    if (name !== 'talk-live') stopTalk();
    if (name !== 'talk') return;
    byId('tabbar').classList.remove('tabbar--hidden');
    document.querySelector('.tab[data-nav="talk"]').classList.add('active');
  };

  function showSetup() {
    renderSetup();
    showScreen('talk');
  }

  function resumeTalk() {
    notice = '';
    showScreen('talk-live');
    renderTalk();
  }

  document.querySelector('.tab[data-nav="talk"]').addEventListener('click', showSetup);
  byId('talk-back').addEventListener('click', showSetup);
  byId('talk-resume').addEventListener('click', resumeTalk);
  byId('talk-levels').addEventListener('click', e => {
    const level = e.target.closest('[data-level]')?.dataset.level;
    if (!level) return;
    localStorage.setItem(LEVEL_KEY, level);
    renderSetup();
  });
  byId('talk-topics').addEventListener('click', e => {
    const topic = e.target.closest('[data-topic]')?.dataset.topic;
    if (topic) startTalk(topic);
  });
  byId('talk-hands-free').addEventListener('click', () => {
    if (isHandsFree()) localStorage.setItem(HANDS_FREE_KEY, '1');
    else localStorage.removeItem(HANDS_FREE_KEY);
    byId('talk-hands-free').setAttribute('aria-pressed', isHandsFree());
  });
  byId('talk-mic').addEventListener('click', () => {
    if (recognition) recognition.stop();
    else listen();
  });
  byId('talk-form').addEventListener('submit', e => {
    e.preventDefault();
    sendAnswer(byId('talk-input').value);
  });
  byId('talk-input').addEventListener('keydown', e => {
    // isComposing: Enter bestätigt in der japanischen Eingabe erst die Kanji-Auswahl.
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    sendAnswer(e.target.value);
  });
  byId('talk-log').addEventListener('click', e => {
    if (e.target.closest('#talk-retry')) { askClaude(); return; }
    const text = e.target.closest('[data-say]')?.dataset.say;
    if (!text || isBusy) return;
    stopTalk();
    renderTalk();
    say(text);
  });

  use('tts').then(namespace => { tts = namespace; });
  initProgress().catch(e => console.warn('Lernstand nicht geladen:', e.code || e.message));
  if (talk && Date.now() - Number(localStorage.getItem(MIC_ASKED_KEY)) < MIC_RELOAD_MS) resumeTalk();
}
