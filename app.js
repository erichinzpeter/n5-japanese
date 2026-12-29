'use strict';

// ===== STATE =====
const state = {
  direction: 'jp-de',
  mode: 'flashcard',  // 'flashcard' | 'mc' | 'drill' | 'compare'
  form: 'dict',       // 'dict' | 'masu' — nur Verben-Deck: Wörterbuchform vs. ます-Form
  scope: 'situation', // Durchkonjugieren bei Verben: 'situation' (wenige Formen) | 'all' (Tabelle)
  drillGroups: null,  // Durchkonjugieren (Verben/Adjektive): IDs der gewählten Formgruppen
  deck: null,
  session: [],
  sessionIdx: 0,
  flipped: false,
  stats: { nochmal: 0, richtig: 0 },
  roundSize: 20,
  lastDeck: null,
  pendingDeck: null,
  scheduledThisRound: null, // Set<cardId>: first-attempt outcome recorded this round (SRS + stats)
  graduated: null,          // Set<cardId>: answered correctly this round — drives the progress bar
  caughtUp: false,          // true while the reused done screen shows "Für heute durch"
  isConceptFromSearch: false, // Zurück führt dann zu den Suchtreffern statt zur Themenliste
  conceptsScrollTop: 0,     // restored on back from concept detail; bottom-nav tap resets it via renderConceptsScreen
};

// Fixed round-size presets shown in the start dialog.
const ROUND_SIZES = [10, 20, 30];
const DEFAULT_ROUND = 20;

const MODAL_PREFS_KEY = 'n5_modal_prefs';
const ONBOARD_KEY = 'n5_onboarded';
const SENTENCE_TOPIC_KEY = 'n5_sentence_topic';
const RATING_HINT_KEY = 'n5_rating_hint_seen';
const AUDIO_OFF_KEY = 'n5_audio_off';
const STORIES_KEY = 'n5_stories';           // { [id]: { answers: { [Teil]: Auswahl }, isDone, chapters: gesehene Kapitel } }
const FURIGANA_OFF_KEY = 'n5_furigana_off';
const STORY_SLOW_KEY = 'n5_story_slow';
const SLOW_TEMPO = 0.85;   // für die Gerätestimme; die Clips gibt es fertig in beiden Tempi

// A new service worker activated while the user was mid-session: reload is
// deferred until the next home visit so it never interrupts a running round.
let swPendingReload = false;

function isAudioOff() {
  return localStorage.getItem(AUDIO_OFF_KEY) === '1';
}

// Tipp-Decks mit Lückensätzen: eine Karte und ein SRS-Eintrag pro Satz.
const COMPARE_DECKS = { vergleiche: COMPARISONS, adjsatz: ADJ_SENTENCES, verbsatz: VERB_SENTENCES };

const DECK_MODES = {
  kanji:     ['flashcard', 'mc'],
  nomen:     ['flashcard', 'mc'],
  verben:    ['flashcard', 'mc', 'drill'],
  adjektive: ['flashcard', 'mc', 'drill'],
  adverbien: ['flashcard', 'mc'],
  sonstiges: ['flashcard', 'mc'],
  grammar:   ['flashcard', 'mc'],
  vergleiche: ['compare'],
  adjsatz:   ['compare'],
  verbsatz:  ['compare'],
  all:       ['flashcard', 'mc'],
};

// Decks whose pool comes from VOCAB + BASICS (the part-of-speech split).
const VOCAB_CATEGORIES = ['nomen', 'verben', 'adjektive', 'adverbien', 'sonstiges'];

const MODE_LABELS = {
  flashcard:   'Karteikarten',
  mc:          'Multiple Choice',
  drill:       'Durchkonjugieren',
  compare:     'Lückensatz',
};

// Modi mit Eingabefeldern im Drill-Panel statt Flip-Karte.
const isTypingMode = mode => mode === 'drill' || mode === 'compare';

const DECK_TITLES = {
  kanji: 'Kanji üben',
  nomen: 'Nomen üben',
  verben: 'Verben üben',
  adjektive: 'Adjektive üben',
  adverbien: 'Adverbien üben',
  sonstiges: 'Sonstiges üben',
  grammar: 'Grammatik üben',
  saetze: 'Sätze üben',
  all: 'Zufall üben',
};

function loadModalPrefs() {
  try { return JSON.parse(localStorage.getItem(MODAL_PREFS_KEY) || '{}'); }
  catch { return {}; }
}

function saveModalPrefs(deck, mode, direction, count, form, drillGroups) {
  const prefs = loadModalPrefs();
  const groups = drillGroupsFor(deck);
  // allForms: wer alle Formen übt, bekommt später ergänzte Formen automatisch dazu.
  const allForms = !!groups && !!drillGroups && drillGroups.length === groups.length;
  prefs[deck] = { mode, direction, count, form, drillGroups, allForms, scope: state.scope };
  localStorage.setItem(MODAL_PREFS_KEY, JSON.stringify(prefs));
}

let modalLastFocus = null;

function setActive(selector, isActive) {
  document.querySelectorAll(selector).forEach(btn => {
    btn.classList.toggle('active', isActive(btn));
    btn.setAttribute('aria-pressed', String(isActive(btn)));
  });
}

// Nur das Verben-Deck hat eine ます-Form, und die Konjugations-Drills fragen Formen schon
// explizit ab — dort wäre der Toggle sinnlos. Überall sonst gilt zwingend 'dict'.
// Die Richtung entfällt bei Grammatik und beim Durchkonjugieren (immer vorgegebene Form → Formen).
// Formgruppen des Durchkonjugierens: nur Verben- und Adjektive-Deck.
function drillGroupsFor(deck) {
  return deck === 'verben' ? DRILL_FORM_GROUPS.verb : deck === 'adjektive' ? DRILL_FORM_GROUPS.adj : null;
}

// Kacheln „Welche Formen?“: Mehrfachauswahl, mindestens eine bleibt gewählt.
function renderDrillFormTiles(deck) {
  const groups = drillGroupsFor(deck);
  const wrap = document.getElementById('modal-drillforms');
  wrap.innerHTML = '';
  if (!groups) return;
  const ids = groups.map(g => g.id);
  const selected = new Set(state.drillGroups);
  const sync = () => {
    state.drillGroups = ids.filter(id => selected.has(id));
    setActive('#modal-drillforms [data-group]', b => selected.has(b.dataset.group));
    setActive('#modal-drillforms [data-group-all]', () => selected.size === ids.length);
  };
  groups.forEach(g => {
    const btn = document.createElement('button');
    btn.className = 'mode-btn drillform-btn';
    btn.dataset.group = g.id;
    btn.textContent = g.label;
    btn.addEventListener('click', () => {
      if (selected.has(g.id)) { if (selected.size > 1) selected.delete(g.id); }
      else selected.add(g.id);
      sync();
    });
    wrap.appendChild(btn);
  });
  const all = document.createElement('button');
  all.className = 'mode-btn drillform-btn';
  all.dataset.groupAll = '1';
  all.textContent = 'Alle';
  all.addEventListener('click', () => {
    const wasAll = selected.size === ids.length;
    selected.clear();
    (wasAll ? [ids[0]] : ids).forEach(id => selected.add(id));
    sync();
  });
  wrap.appendChild(all);
  sync();
}

function syncFormToggle(deck) {
  const show = deck === 'verben' && state.mode !== 'drill';
  document.getElementById('modal-form-wrap').classList.toggle('hidden', !show);
  const showForms = state.mode === 'drill' && !!drillGroupsFor(deck);
  document.getElementById('modal-drillforms-wrap').classList.toggle('hidden', !showForms);
  if (showForms) renderDrillFormTiles(deck);
  document.getElementById('modal-scope-wrap').classList.toggle('hidden', !(showForms && deck === 'verben'));
  setActive('#modal-scope-toggle .mode-btn', b => b.dataset.scope === state.scope);
  if (!show) state.form = 'dict';
  setActive('#modal-form-toggle .mode-btn', b => b.dataset.form === state.form);
  document.getElementById('modal-direction-wrap').classList.toggle('hidden', deck === 'grammar' || COMPARE_DECKS[deck] || state.mode === 'drill');
}

function syncTopicToggle() {
  setActive('#modal-topic-toggle .mode-btn', b => b.dataset.topic === state.pendingDeck);
}

// „Sätze“ ist nur auf dem Home-Screen ein Deck; geübt wird immer eines der COMPARE_DECKS.
function openStartModal(homeDeck) {
  const savedTopic = localStorage.getItem(SENTENCE_TOPIC_KEY);
  const deck = homeDeck !== 'saetze' ? homeDeck : COMPARE_DECKS[savedTopic] ? savedTopic : 'vergleiche';
  state.pendingDeck = deck;
  document.getElementById('modal-topic-wrap').classList.toggle('hidden', homeDeck !== 'saetze');
  syncTopicToggle();
  const prefs = loadModalPrefs()[deck] || {};
  const allowedModes = DECK_MODES[deck] || ['flashcard', 'mc'];
  const initialMode = allowedModes.includes(prefs.mode) ? prefs.mode : allowedModes[0];
  const initialDir = ['jp-de', 'de-jp'].includes(prefs.direction) ? prefs.direction : 'jp-de';
  const initialCount = ROUND_SIZES.includes(prefs.count) ? prefs.count : DEFAULT_ROUND;
  const initialForm = (deck === 'verben' && prefs.form === 'masu') ? 'masu' : 'dict';

  state.mode = initialMode;
  state.direction = initialDir;
  state.roundSize = initialCount;
  state.form = initialForm;
  state.scope = prefs.scope === 'all' ? 'all' : 'situation';
  const groupDefs = drillGroupsFor(deck);
  if (groupDefs) {
    const known = groupDefs.map(g => g.id);
    // Bei Verben ist die Wörterbuchform jetzt vorgegeben; wer sie gewählt hatte, übt stattdessen ます.
    const renamed = id => deck === 'verben' && id === 'plain' ? 'masu' : id;
    const saved = Array.isArray(prefs.drillGroups) ? prefs.drillGroups.map(renamed).filter(id => known.includes(id)) : [];
    // Ältere Einstellungen haben kein allForms und kennen なければなりません noch nicht.
    const allForms = prefs.allForms ?? known.every(id => id === 'nakereba' || saved.includes(id));
    state.drillGroups = saved.length && !allForms ? saved : known;
  } else state.drillGroups = null;

  document.getElementById('start-modal-title').textContent = DECK_TITLES[homeDeck] || 'Üben';

  document.getElementById('modal-mode-wrap').classList.toggle('hidden', allowedModes.length === 1);
  const modeWrap = document.getElementById('modal-mode-toggle');
  modeWrap.innerHTML = '';
  allowedModes.forEach(m => {
    const btn = document.createElement('button');
    btn.className = 'mode-btn';
    btn.dataset.mode = m;
    btn.textContent = MODE_LABELS[m];
    btn.addEventListener('click', () => {
      state.mode = m;
      setActive('#modal-mode-toggle .mode-btn', b => b === btn);
      syncFormToggle(deck);
    });
    modeWrap.appendChild(btn);
  });
  setActive('#modal-mode-toggle .mode-btn', b => b.dataset.mode === initialMode);

  syncFormToggle(deck);

  setActive('#start-modal .dir-btn', b => b.dataset.dir === initialDir);
  setActive('#start-modal .count-btn', b => parseInt(b.dataset.count) === initialCount);

  if (deck === 'grammar') state.direction = 'jp-de';

  const modal = document.getElementById('start-modal');
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');

  syncHistory(1);

  modalLastFocus = document.activeElement;
  document.getElementById('modal-start-btn').focus({ preventScroll: true });
}

function closeStartModal() {
  const modal = document.getElementById('start-modal');
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
  state.pendingDeck = null;
  if (modalLastFocus) { modalLastFocus.focus(); modalLastFocus = null; }
}

function dismissStartModal() {
  closeStartModal();
  syncHistory(0);
}

function trapModalTab(e) {
  if (e.key !== 'Tab') return;
  const modal = document.getElementById('start-modal');
  if (modal.classList.contains('hidden')) return;
  const f = [...modal.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

// ===== FORMS TABLE =====
// Returns an HTML string for the conjugation table, or '' if the item is not conjugable.
function renderFormsTable(item) {
  const c = conjugate(item.word, item.reading, item.pos);
  if (!c) return '';
  const groupLabel = c.group ? `Gruppe ${c.group}` : '';
  const tiles = c.forms.map(f =>
    `<div class="form-tile${f.word.length > 5 || f.reading.length > 7 ? ' form-tile--wide' : ''}"><span class="form-tile-label">${f.label}</span><span class="form-tile-word">${f.word}</span><span class="form-tile-reading">${f.reading}</span></div>`
  ).join('');
  return `<div class="forms-block">${groupLabel ? `<div class="forms-group">${groupLabel}</div>` : ''}<div class="forms-grid">${tiles}</div></div>`;
}

// ===== SESSION BUILDING =====
// Collect all candidate cards for a deck. Returns plain objects { item, type, dir, id }
// with no SR data — direction comes from state at call time.
function collectDeckCards(deck) {
  const dir = state.direction === 'jp-de' ? 'fwd' : 'rev';
  const cards = [];

  if (deck === 'kanji' || deck === 'all') {
    KANJI.forEach(k => cards.push({ item: k, type: 'kanji', dir, id: `${k.id}-${dir}` }));
  }

  if (VOCAB_CATEGORIES.includes(deck) || deck === 'all') {
    const pool = [...VOCAB, ...BASICS];
    const wanted = deck === 'all' ? null : deck; // 'all' spans every category, so no single filter
    const items = pool.filter(v => wanted === null || posCategory(v.pos) === wanted);
    if (state.mode === 'drill') {
      // Eine Karte pro Wort; die SRS-Einträge hängen an den einzelnen Formen (srsIds).
      items.forEach(v => {
        const forms = drillFormsFor(v, state.drillGroups);
        const isSituational = forms?.kind === 'verb' && state.scope === 'situation';
        if (isSituational) forms.fields = practiceFields(v, forms.fields, SITUATIONS, UNWILLED_VERBS);
        if (forms?.fields.length) cards.push({
          item: v, type: 'drill', dir: 'fwd', id: v.id, forms,
          isSituational,
          srsIds: [...(forms.kind === 'verb' ? [DRILL_GROUP_KEY] : []), ...forms.fields.map(f => f.key)].map(key => drillSrsId(v, key)),
        });
      });
    } else if (deck === 'verben' && state.form === 'masu') {
      // ます-Modus: die Karte zeigt die höfliche Form und bekommt eine eigene SRS-Identität —
      // 食べます ist ein eigenes Abrufziel, nicht eine andere Ansicht von 食べる.
      items.forEach(v => {
        const display = masuForm(v);
        if (display) cards.push({ item: v, type: 'vocab', dir, display, id: `${v.id}-${dir}-masu` });
      });
    } else {
      items.forEach(v => cards.push({ item: v, type: 'vocab', dir, id: `${v.id}-${dir}` }));
    }
  }

  // Grammar is its own deck only — never part of "Alles".
  // One card per cloze item; grammar is direction-independent (always JP gap sentence).
  if (deck === 'grammar') {
    GRAMMAR.forEach(g => g.cloze.items.forEach((it, i) => {
      cards.push({
        item: { text: it.text, reading: it.reading, answer: it.answer, de: it.de, pattern: g.pattern,
                explanation: g.explanation, distractors: it.distractors ?? g.cloze.distractors },
        type: 'grammar', dir: 'fwd', id: `${g.id}-c${i}`,
      });
    }));
  }

  if (COMPARE_DECKS[deck]) {
    COMPARE_DECKS[deck].forEach(e => cards.push({ item: e, type: 'compare', dir: 'fwd', id: e.id }));
  }

  return cards;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Kanji + Vocab cards have stable per-direction ids, so they get Leitner scheduling.
// Grammar (cloze) keeps the random-round behavior.
// Durchkonjugieren läuft über SRS, eine Lernkurve pro Form.
function usesSRS(deck) {
  return deck !== 'grammar';
}

function buildRound(deck, size) {
  const pool = collectDeckCards(deck);
  if (usesSRS(deck)) {
    const build = state.mode === 'drill' ? buildDrillQueue : buildQueue;
    return build(pool, loadSRS(), todayStr(), size);
  }
  return shuffle(pool).slice(0, size);
}

// ===== SCREEN NAVIGATION =====
// Zurück-Geste und Browser-Zurück gehen eine Ebene hoch, statt die App zu verlassen:
// Start = 0, Startdialog und Unterseiten = 1, Grammatikthema und Geschichte = 2.
const screenDepth = name => name === 'home' ? 0 : ['concept-detail', 'story', 'verbforms'].includes(name) ? 2 : 1;

function syncHistory(depth) {
  const current = history.state?.depth || 0;
  for (let d = current + 1; d <= depth; d++) history.pushState({ depth: d }, '');
  if (depth < current) history.go(depth - current);
}

function handlePopState() {
  const depth = history.state?.depth || 0;
  const isModalOpen = !document.getElementById('start-modal').classList.contains('hidden');
  const shown = isModalOpen ? 1 : screenDepth(document.querySelector('.screen.active').id.replace('screen-', ''));
  if (depth > shown) syncHistory(shown); // „Vorwärts“ hat kein Ziel, eine beendete Runde gibt es nicht mehr
  if (depth >= shown) return;
  if (isModalOpen) { closeStartModal(); return; }
  cancelSpeech();
  if (depth === 0) renderHome();
  else if (document.getElementById('screen-story').classList.contains('active')) renderStoriesScreen();
  else if (document.getElementById('screen-verbforms').classList.contains('active')) leaveVerbForms();
  else leaveConceptDetail();
}

function showScreen(name) {
  stopStoryPlayback();
  document.getElementById('story-gloss').classList.add('hidden');
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`screen-${name}`).classList.add('active');
  window.scrollTo(0, 0);
  syncHistory(screenDepth(name));
  updateTabbar(name);
  updateStoryBadge();
  if (name === 'done') document.querySelector('.done-title').focus();
}

// Bottom nav is visible only on the top-level destinations.
function updateTabbar(name) {
  const bar = document.getElementById('tabbar');
  if (!bar) return;
  // Aus einer laufenden Runde heraus bleibt die Leiste weg: Ein Tipp darauf würde die Runde beenden.
  const isInRound = state.verbFormsFrom === 'session' && (name === 'verbforms' || (name === 'concept-detail' && state.isConceptFromForms));
  const navName = isInRound ? null :
    name === 'list' ? 'list' :
    name === 'stories' ? 'stories' :
    ['concepts', 'concept-detail', 'verbforms'].includes(name) ? 'concepts' :
    name === 'home' ? 'home' : null;
  bar.classList.toggle('tabbar--hidden', navName === null);
  bar.querySelectorAll('.tab').forEach(t =>
    t.classList.toggle('active', t.dataset.nav === navName)
  );
}

// ===== HOME SCREEN =====
function renderHome() {
  if (swPendingReload) { location.reload(); return; }
  showScreen('home');

  const onboardPanel = document.getElementById('onboard-panel');
  if (onboardPanel) {
    onboardPanel.classList.toggle('hidden', !!localStorage.getItem(ONBOARD_KEY));
    document.getElementById('onboard-figure').innerHTML = headSvg('biji', { face: 'happy' });
  }

  renderHomeStory();
}

// Die neueste Geschichte, in der ein Kapitel wartet, sonst die neueste überhaupt
function renderHomeStory() {
  const progress = loadStoryProgress();
  const stories = STORIES.filter(s => openChapters(s) > 0).reverse();
  const story = stories.find(s => hasNewChapter(s, progress[s.id])) || stories[0];
  const el = document.getElementById('home-story');
  el.dataset.story = story.id;
  el.innerHTML = `<span class="story-card-cover" aria-hidden="true">${STORY_COVERS[story.cover]()}</span>
    <span class="home-story-main">
      <span class="story-card-meta">${escHtml(story.number)} · ${storyStatus(story, progress[story.id])}</span>
      <span class="home-story-title" lang="ja">${escHtml(storyText(story.title))}</span>
      <span class="home-story-de">${escHtml(story.titleDe)}</span>
    </span>
    <span class="home-story-chevron" aria-hidden="true">›</span>`;
}

// ===== ONBOARDING =====
function dismissOnboard() {
  localStorage.setItem(ONBOARD_KEY, '1');
  const el = document.getElementById('onboard-panel');
  if (el) el.classList.add('hidden');
}

function renderRatingHint() {
  document.querySelector('.rating-hint').textContent = localStorage.getItem(RATING_HINT_KEY)
    ? 'Wusstest du es?'
    : 'Ehrlich bewerten: Das steuert die Wiederholung.';
}

// ===== SESSION START =====
// Warm the round's audio clips up front: fetch AND decode into AudioBuffers
// (loadClip), so the first play of a card is an instant BufferSource start —
// no network round trip, no decode. Runs inside the session-start tap.
function prefetchSessionAudio(cards) {
  if (typeof AUDIO_MAP === 'undefined') return;
  const files = new Set(cards.map(c => AUDIO_MAP[getJapaneseText(c)]).filter(Boolean));
  files.forEach(f => loadClip(f).catch(() => {}));
}

// Shared session launcher: takes a prebuilt card list and shows the session screen.
function launchSession(deck, sessionCards, freePractice = false) {
  prefetchSessionAudio(sessionCards);
  state.session = sessionCards;
  state.scheduledThisRound = new Set();
  state.graduated = new Set();
  state.sessionIdx = 0;
  state.flipped = false;
  state.stats = { nochmal: 0, richtig: 0 };
  state.drillMisses = {};   // Durchkonjugieren: Form-Label → Anzahl Fehler im ersten Versuch
  state.freePractice = freePractice;
  state.deck = deck;
  state.lastDeck = deck;
  state.caughtUp = false;

  const deckLabels = { kanji: 'Kanji', nomen: 'Nomen', verben: 'Verben', adjektive: 'Adjektive', adverbien: 'Adverbien', sonstiges: 'Sonstiges', grammar: 'Grammatik', vergleiche: 'Vergleiche', adjsatz: 'Adjektive im Satz', verbsatz: 'Verben im Satz', all: 'Zufall' };
  document.getElementById('session-deck-label').textContent = deckLabels[deck] || deck.toUpperCase();

  // Desktop-only hint (hidden on touch): MC uses number keys to pick an answer.
  const hintEl = document.getElementById('keyboard-hint');
  if (hintEl) {
    hintEl.textContent = state.mode === 'mc'
      ? '1–4 = Antwort wählen  ·  Leertaste = weiter'
      : isTypingMode(state.mode)
        ? `${deck === 'verben' ? '1–3 = Gruppe · ' : ''}Enter = nächstes Feld · Enter im letzten Feld = prüfen`
        : 'Leertaste = umdrehen  ·  1 = Wusste ich nicht  ·  3 = Wusste ich';
  }

  showScreen('session');
  renderCurrentCard();
}

function startSession(deck, direction) {
  state.direction = direction; // set before buildRound — collectDeckCards reads it
  const session = buildRound(deck, state.roundSize);
  if (session.length === 0) {
    state.deck = deck;
    state.lastDeck = deck;
    renderCaughtUp(deck);
    return;
  }
  launchSession(deck, session);
}

// "Trotzdem üben" from the caught-up screen: a random round ignoring due dates.
// Read-only — cramming not-yet-due cards must not rewrite their spaced schedule.
function startFreeRound(deck) {
  launchSession(deck, shuffle(collectDeckCards(deck)).slice(0, state.roundSize), true);
}

// Progress counts distinct cards answered correctly (graduated); a miss requeues the
// card and only moves the bar once it returns and is answered right.
function renderProgress() {
  const distinctTotal = new Set(state.session.map(c => c.id)).size;
  const erledigt = state.graduated.size;
  document.getElementById('session-progress').innerHTML = `${erledigt} / ${distinctTotal}<span class="progress-word"> gekonnt</span>`;
  document.getElementById('progress-bar').style.width = `${(erledigt / distinctTotal) * 100}%`;
}

// Die verdeckte Seite darf weder per Tab noch per Screenreader erreichbar sein.
function setFlipped(isFlipped) {
  state.flipped = isFlipped;
  document.getElementById('card-inner').classList.toggle('flipped', isFlipped);
  document.getElementById('card-front').inert = isFlipped;
  document.getElementById('card-back').inert = !isFlipped;
}

// Ein Doppeltipp auf „Wusste ich“ oder „Weiter“ träfe sonst schon die nächste Karte.
const TAP_GUARD_MS = 400;
const isFreshCard = () => Date.now() - state.cardShownAt < TAP_GUARD_MS;

function renderCurrentCard() {
  state.cardShownAt = Date.now();
  const card = state.session[state.sessionIdx];
  const chip = document.getElementById('requeue-chip');
  if (chip) chip.classList.toggle('hidden', !(card && card.isRequeue));
  // Der Drill hat ein eigenes Panel statt der Flip-Karte.
  const isTyping = !!card && (card.type === 'drill' || card.type === 'compare');
  document.getElementById('flashcard').classList.toggle('hidden', isTyping);
  document.getElementById('drill-panel').classList.toggle('hidden', !isTyping);
  document.getElementById('card-wrap').classList.toggle('card-wrap--drill', isTyping);
  document.getElementById('drill-controls').style.display = isTyping ? '' : 'none';
  if (card && card.type === 'compare') renderCompareCard();
  else if (isTyping) renderDrillCard();
  else if (state.mode === 'mc' && card) renderMCCard();
  else renderCard();
  if (!isTyping) document.getElementById('flashcard').focus({ preventScroll: true });
}

// ===== CARD RENDERING =====
function renderCard() {
  const card = state.session[state.sessionIdx];
  const front = document.getElementById('card-front');
  const back  = document.getElementById('card-back');

  // Reset flip
  setFlipped(false);

  // Animate card entry
  const flashcard = document.getElementById('flashcard');
  flashcard.classList.remove('card-enter');
  void flashcard.offsetWidth; // reflow
  flashcard.classList.add('card-enter');

  renderProgress();

  // Render front & back

  const cloze = clozeForCard(card);
  if (cloze) {
    renderClozeCard(card, cloze, front, back);
  } else if (card.type === 'kanji') {
    renderKanjiCard(card, front, back);
  } else if (card.type === 'vocab') {
    renderVocabCard(card, front, back);
  } else {
    renderGrammarCard(card, front, back);
  }

  // Frischer Inhalt startet oben — sonst erbt die neue Karte den scrollTop der vorigen Lösung.
  front.scrollTop = 0;
  back.scrollTop = 0;

  // Show flip button, hide ratings and other mode elements
  document.getElementById('card-controls').style.display = '';
  document.getElementById('flip-btn').style.display = '';
  document.getElementById('rating-wrap').style.display = 'none';
  const mcEl = document.getElementById('mc-choices');
  mcEl.style.display = 'none';
  mcEl.style.visibility = '';
  const resultEl = document.getElementById('mc-result');
  resultEl.innerHTML = '';
  resultEl.classList.remove('correct', 'wrong');
}

// Shared back face for both directions — a header band (kanji + meaning) over
// reading tiles, so the readings read as objects instead of stacked form rows.
function kanjiBackHtml(k, openExamples = false) {
  const onStr  = k.on.length  ? k.on.join('、')  : '—';
  const kunStr = k.kun.length ? k.kun.join('、') : '—';
  const beispielwort = kanjiSpeakIsWord(k)
    ? `<div class="reading-tile reading-tile--wide">
        <span class="reading-tile-label">Beispielwort</span>
        <span class="reading-tile-val">${escHtml(k.speak)}</span>
      </div>`
    : '';
  const sentencesHtml = k.sentences && k.sentences.length
    ? `<div class="dialogue-box">${k.sentences.map(s => `
        <div class="dialogue-line">
          <div class="dialogue-line-top">
            <div class="dialogue-jp">${escHtml(s.jp)}</div>
            ${speakBtn(s.jp, 'btn-speak-example')}
          </div>
          ${s.reading ? `<div class="dialogue-reading">${escHtml(s.reading)}</div>` : ''}
          <div class="dialogue-de">${escHtml(s.de)}</div>
        </div>`).join('')}</div>`
    : '';
  return `
    <div class="back-head">
      <div class="back-head-main">
        <span class="back-head-char">${k.char}</span>
        ${speakBtn(kanjiReading(k), 'btn-speak-word')}
      </div>
      <div class="back-head-gloss">${k.meaning.join(', ')}</div>
    </div>
    <div class="reading-grid">
      <div class="reading-tile">
        <span class="reading-tile-label">On'yomi</span>
        <span class="reading-tile-val">${onStr}</span>
      </div>
      <div class="reading-tile">
        <span class="reading-tile-label">Kun'yomi</span>
        <span class="reading-tile-val">${kunStr}</span>
      </div>
      ${beispielwort}
    </div>
    ${k.examples.length ? `
    <div class="back-section">
      <span class="back-label">Wörter</span>
      <div class="back-examples">${k.examples.map(e => escHtml(e)).join('<br>')}</div>
    </div>` : ''}
    ${k.sentences && k.sentences.length ? `
    <div class="back-section">
      ${collapsibleDialogue('Sätze', sentencesHtml, openExamples)}
    </div>` : ''}`;
}

function renderKanjiCard(card, front, back) {
  const k = card.item;
  if (card.dir === 'fwd') {
    // JP → DE: front = Kanji
    front.innerHTML = `
      <div class="card-type-label">Kanji</div>
      <div class="card-kanji-main">${k.char}</div>`;
  } else {
    // DE → JP: front = German meaning
    front.innerHTML = `
      <div class="card-type-label">Kanji — Bedeutung</div>
      <div class="card-german-main">${k.meaning.join(', ')}</div>`;
  }
  back.innerHTML = kanjiBackHtml(k);
}

// display: im ます-Modus die höfliche Form; null im Normalfall.
function vocabBackHtml(v, display = null, openExamples = false) {
  const headWord = display ? display.word : v.word;
  const headReading = display ? display.reading : v.reading;
  const showReading = headWord !== headReading;
  const speakText = headReading || headWord;
  const examplesHtml = v.examples && v.examples.length
    ? `<div class="dialogue-box">${v.examples.map(ex => `
        <div class="dialogue-line">
          <div class="dialogue-line-top">
            <div class="dialogue-jp">${escHtml(ex.jp)}</div>
            ${speakBtn(ex.jp, 'btn-speak-example')}
          </div>
          ${ex.reading ? `<div class="dialogue-reading">${escHtml(ex.reading)}</div>` : ''}
          <div class="dialogue-de">${escHtml(ex.de)}</div>
        </div>`).join('')}</div>`
    : '';
  return `
    <div class="back-head">
      <div class="back-head-main">
        <span class="back-head-word">${headWord}</span>
        ${speakBtn(speakText, 'btn-speak-word')}
      </div>
      ${showReading ? `<div class="back-head-reading">${headReading}</div>` : ''}
      ${display ? `<div class="back-head-dict">Wörterbuchform: ${v.word}</div>` : ''}
      <div class="back-head-gloss">${escHtml(v.meaning)}</div>
    </div>
    ${v.examples && v.examples.length ? `
    <div class="back-section">
      ${collapsibleDialogue('Beispiele', examplesHtml, openExamples)}
    </div>` : ''}
    ${renderFormsTable(v)}`;
}

function renderVocabCard(card, front, back) {
  const v = card.item;
  const display = card.display;   // ます-Modus: höfliche Form statt Wörterbuchform
  const frontWord = display ? display.word : v.word;
  const frontReading = display ? display.reading : v.reading;
  const showReading = frontWord !== frontReading;
  if (card.dir === 'fwd') {
    // JP → DE: front = Japanese word + reading
    front.innerHTML = `
      <div class="card-type-label">${display ? 'Verb — ます-Form' : 'Vokabel'}</div>
      <div class="card-word-main">${frontWord}</div>
      ${showReading ? `<div class="card-furigana">${frontReading}</div>` : ''}`;
  } else {
    // DE → JP: front = German meaning. Im ます-Modus sagt das Label, in welcher Form
    // die Antwort erwartet wird — sonst ist die Karte nicht eindeutig lösbar.
    front.innerHTML = `
      <div class="card-type-label">${display ? 'Verb — Antwort in ます-Form' : 'Vokabel — Deutsch'}</div>
      <div class="card-german-main">${escHtml(v.meaning)}</div>`;
  }
  back.innerHTML = vocabBackHtml(v, display);
}

// ===== DURCHKONJUGIEREN =====
const DRILL_KIND_LABELS = { verb: 'Verb', 'i-adj': 'i-Adjektiv', 'na-adj': 'na-Adjektiv' };
// Nach dem Prüfen wandert der Fokus auf den Button; ein gehaltenes Enter oder ein
// Doppelklick würde sonst sofort "Weiter" auslösen, bevor man das Ergebnis sieht.
const DRILL_ADVANCE_GUARD_MS = 400;

// Ab dieser Länge passt eine Antwort auf dem Handy nicht in die halbe Breite.
const DRILL_WIDE_FROM = 9;
const isWideField = field => !!field && field.reading.split('／')[0].length >= DRILL_WIDE_FROM;

// Was eine Verbform ausdrückt (data/verbforms.js); bei Adjektiven leer.
function drillSaysHtml(field) {
  const form = VERB_FORMS.find(f => f.key === field.key);
  return form ? `<div class="drill-says drill-late hidden">${escHtml(form.says)}</div>` : '';
}

// label: Name fürs Screenreader-Feld; mit Situation verriete der Formname die Aufgabe.
function drillInputHtml(field, idx, { isWide = false, label = field.label, saysHtml = '' } = {}) {
  return `
    <div class="drill-cell${isWide ? ' drill-cell--wide' : ''}">
      <input class="drill-input" data-idx="${idx}" lang="ja" autocomplete="off" autocorrect="off"
             autocapitalize="off" spellcheck="false" enterkeyhint="next" aria-label="${escHtml(label)}"${isWide ? ` placeholder="${escHtml(field.col)}"` : ''}>
      <div class="drill-solution hidden">
        <span>${escHtml(field.word)}</span>
        <span class="drill-solution-reading">${escHtml(field.reading)}${speakBtn(field.reading.split('／')[0], 'btn-speak-word')}</span>
      </div>
      <div class="drill-rule drill-late hidden">${escHtml(field.rule)}</div>
      ${saysHtml}
    </div>`;
}

// Mit Situation: pro Form eine Aufgabe mit Lückensatz, nach dem Prüfen der ganze Satz.
function situationHtml(item, field, idx, count) {
  const own = findSituation(SITUATIONS, item, field.key);
  const form = VERB_FORMS.find(f => f.key === field.key);
  const taskHtml = own ? `
      <div class="situation-task">${escHtml(own.situation)}</div>
      <div class="situation-gap" lang="ja">${escHtml(situationGap(own.jp))}</div>
      <div class="situation-reading" lang="ja">${escHtml(situationGap(own.reading))}</div>`
    : `<div class="situation-task">${escHtml(form.cue)}</div>`;
  const fullHtml = own ? `
      <div class="situation-full drill-late hidden">
        <div class="compare-full-main"><span lang="ja">${escHtml(situationFull(own.jp))}</span>${speakBtn(situationFull(own.reading), 'btn-speak-word')}</div>
        <div class="compare-full-reading" lang="ja">${escHtml(situationFull(own.reading))}</div>
        <div class="situation-de">${escHtml(own.de)}</div>
      </div>` : '';
  return `<div class="situation">
      ${count > 1 ? `<div class="drill-row-label">Situation ${idx + 1}</div>` : ''}
      ${taskHtml}
      ${drillInputHtml(field, idx, { label: `Antwort ${idx + 1}` })}
      <div class="situation-form drill-late hidden"><strong>${escHtml(form.label)}</strong> · ${escHtml(form.register)}<br>${escHtml(form.says)}</div>
      ${fullHtml}
    </div>`;
}

// Wählt die Formen erst beim Anzeigen; die Wiedervorlage übernimmt sie mit der Karte.
function pickSituationalForms(card) {
  if (!card.isSituational || card.isPicked) return;
  const { cards } = loadSRS();
  const fields = pickPracticeFields(card.forms.fields, f => cards[drillSrsId(card.item, f.key)],
    f => !!findSituation(SITUATIONS, card.item, f.key), todayStr());
  card.forms = { ...card.forms, fields, full: false };
  card.isPicked = true;
}

function renderDrillCard() {
  const card = state.session[state.sessionIdx];
  pickSituationalForms(card);
  const { item, forms } = card;
  const panel = prepareTypingPanel();

  const idx = new Map(forms.fields.map((f, i) => [f, i]));
  // Nur mit allen Feldern gibt es die Tabelle; bei einer Auswahl stehen alle Felder einzeln darunter.
  const tableFields = forms.full ? forms.fields.filter(f => f.col) : [];
  const rows = [...new Set(tableFields.map(f => f.row))];
  // Die vorgegebene Form hat kein Feld (Verben: einfache Gegenwart, Adjektive: höfliche).
  const cell = (row, col) => {
    const f = tableFields.find(t => t.row === row && t.col === col);
    const isWide = tableFields.some(t => t.row === row && isWideField(t));
    return f ? drillInputHtml(f, idx.get(f), { isWide, saysHtml: drillSaysHtml(f) })
             : `<div class="drill-given-cell${isWide ? ' drill-cell--wide' : ''}">${escHtml(forms.given.word)}</div>`;
  };
  const rowsHtml = rows.map(row => `
    <div class="drill-row-label">${escHtml(row)}</div>
    ${cell(row, 'einfach')}
    ${cell(row, 'höflich')}`).join('');
  const extrasHtml = forms.fields.filter(f => !tableFields.includes(f)).map(f => `
    <div class="drill-extra${isWideField(f) ? ' drill-cell--wide' : ''}">
      <div class="drill-row-label">${escHtml(forms.full ? f.row : f.label)}</div>
      ${drillInputHtml(f, idx.get(f), { saysHtml: drillSaysHtml(f) })}
    </div>`).join('');
  const fieldsHtml = card.isSituational ? forms.fields.map((f, i) => situationHtml(item, f, i, forms.fields.length)).join('') : `
    ${tableFields.length ? `<div class="drill-table">
      <div class="drill-col-head">einfach</div>
      <div class="drill-col-head">höflich</div>
      ${rowsHtml}
    </div>` : ''}
    <div class="drill-extras${tableFields.length ? '' : ' drill-extras--solo'}">${extrasHtml}</div>`;

  if (forms.group && card.isGroupAsked === undefined) {
    card.isGroupAsked = state.freePractice || isGroupAsked(loadSRS().cards[drillSrsId(item, DRILL_GROUP_KEY)], todayStr());
  }
  const groupHtml = card.isGroupAsked ? `
    <div class="group-quiz" role="group" aria-label="Welche Gruppe?">
      <div class="group-quiz-title">Welche Gruppe?</div>
      ${DRILL_GROUPS.map(g => `<button type="button" class="group-btn" data-verb-group="${g.group}"><strong>${g.group}</strong>${g.name}</button>`).join('')}
    </div>` : '';
  const kind = DRILL_KIND_LABELS[forms.kind] + (forms.group && !card.isGroupAsked ? ` — Gruppe ${forms.group}` : '');
  panel.innerHTML = `
    <div class="drill-head">
      <div class="card-type-label">${escHtml(kind)}</div>
      <div class="drill-given">
        <span class="drill-given-word">${escHtml(forms.given.word)}</span>
        ${speakBtn(forms.given.reading.split('／')[0], 'btn-speak-word')}
      </div>
      <div class="drill-given-reading">${escHtml(forms.given.reading)}</div>
      <div class="drill-meaning">${escHtml(item.meaning)}</div>
      ${groupHtml}
      <div class="drill-group-note${card.isGroupAsked ? ' hidden' : ''}" role="status">${escHtml(forms.groupNote)}</div>
    </div>
    <div class="drill-fields${card.isGroupAsked ? ' hidden' : ''}">
      ${fieldsHtml}
      ${forms.kind === 'verb' ? `<div class="drill-late hidden">${verbFormsBtn(item)}</div>` : ''}
    </div>`;
  if (card.isGroupAsked) askVerbGroup(card, panel);
  else finishTypingPanel(panel);
}

// Schritt 1 bei Verben: erst die Gruppe, danach erscheinen die Felder. Auch nach einem Fehler
// geht es weiter, denn die richtige Gruppe braucht man zum Bilden der Formen.
const DRILL_GROUPS = [{ group: 1, name: 'Godan' }, { group: 2, name: 'Ichidan' }, { group: 3, name: 'unregelmäßig' }];

function askVerbGroup(card, panel) {
  panel.scrollTop = 0;
  const resultEl = document.getElementById('drill-result');
  resultEl.textContent = '';
  resultEl.classList.remove('correct', 'wrong');
  document.getElementById('drill-btn').classList.add('hidden');
  panel.querySelectorAll('.group-btn').forEach(btn => {
    btn.addEventListener('click', () => { if (!isFreshCard()) answerVerbGroup(card, panel, Number(btn.dataset.verbGroup)); });
  });
}

function answerVerbGroup(card, panel, picked) {
  if (card.isGroupRight !== undefined) return;
  card.isGroupRight = picked === card.forms.group;
  panel.querySelectorAll('.group-btn').forEach(btn => {
    const group = Number(btn.dataset.verbGroup);
    btn.disabled = true;
    if (group === card.forms.group) btn.classList.add('is-right');
    else if (group === picked) btn.classList.add('is-wrong');
  });
  const noteEl = panel.querySelector('.drill-group-note');
  noteEl.textContent = `${card.isGroupRight ? 'Richtig.' : 'Leider nein.'} ${card.forms.groupNote}`;
  noteEl.classList.remove('hidden');
  panel.querySelector('.drill-fields').classList.remove('hidden');
  document.getElementById('drill-btn').classList.remove('hidden');
  finishTypingPanel(panel);
}

// Gemeinsamer Rahmen für Drill- und Vergleichskarten: Flip-Bedienung aus, Ergebnis leer.
function prepareTypingPanel() {
  state.drillChecked = false;
  state.drillAllOk = false;
  renderProgress();
  document.getElementById('drill-btn').classList.remove('hidden');

  // Flip-Karten-Bedienelemente gehören nicht zum Drill.
  document.getElementById('card-controls').style.display = 'none';
  document.getElementById('rating-wrap').style.display = 'none';
  document.getElementById('mc-choices').style.display = 'none';
  return document.getElementById('drill-panel');
}

// Nach dem Füllen: Ergebnis zurücksetzen, Enter-Navigation, Fokus aufs erste Feld.
function finishTypingPanel(panel) {
  panel.scrollTop = 0;

  const resultEl = document.getElementById('drill-result');
  resultEl.textContent = 'Hiragana, Kanji oder Romaji';
  resultEl.classList.remove('correct', 'wrong');

  const inputs = [...panel.querySelectorAll('.drill-input')];
  const hasAnswer = () => inputs.some(input => input.value.trim());
  const syncButton = () => {
    const btn = document.getElementById('drill-btn');
    btn.textContent = hasAnswer() ? 'Prüfen' : 'Weiß ich nicht';
    btn.classList.toggle('is-quiet', !hasAnswer());
  };
  syncButton();
  // Fokus-Listener erst nach dem ersten Fokus anhängen: Der programmatische Start-Fokus
  // soll nicht per scrollIntoView ruckeln.
  inputs.forEach((input, i) => {
    input.addEventListener('input', syncButton);
    input.addEventListener('keydown', e => {
      // Mit japanischer Tastatur bestätigt Enter erst die Umwandlung — das ist kein „weiter".
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      e.stopPropagation();
      // Auto-Repeat bei gehaltenem Enter würde sonst durch alle Felder rasen und prüfen.
      if (e.repeat) return;
      if (i < inputs.length - 1) inputs[i + 1].focus();
      else if (hasAnswer()) checkDrill();
    });
  });
  inputs[0].focus({ preventScroll: true });
  inputs[0].scrollIntoView({ block: 'nearest' });
  inputs.forEach(input => {
    input.addEventListener('focus', () => input.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  });
}

// Inline-Lücke: Feld so breit wie die Lösung in Hiragana; die Lösung steht direkt dahinter
// (checkDrill blendet nextElementSibling ein).
function compareGapHtml(gap, idx) {
  const width = Math.max(3, [...gap.reading].length + 1);
  return `<span class="compare-gap"><input class="drill-input compare-input" data-idx="${idx}" style="width:${width}em"
    lang="ja" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"
    aria-label="Lücke ${idx + 1}: ${gap.kind === 'adj' ? gap.label : gap.kind === 'ending' ? 'Endung' : 'Muster'}"><span class="compare-solution hidden">${escHtml(gap.word)}</span></span>`;
}

function renderCompareCard() {
  const card = state.session[state.sessionIdx];
  const panel = prepareTypingPanel();
  // Die Stufe bleibt für die Runde fest: Die Wiedervorlage kopiert die Karte samt stage,
  // auch wenn rate() die Box inzwischen verschoben hat.
  if (!card.stage) card.stage = compareStage(loadSRS().cards[card.id]);
  card.cmp = compareCard(card.item, card.stage);
  const pattern = COMPARE_PATTERNS[card.cmp.pattern];
  const linesHtml = card.cmp.lines.map(parts => `<div class="compare-line">${parts.map(p =>
    p.gap === undefined ? escHtml(p.text) : compareGapHtml(card.cmp.gaps[p.gap], p.gap)).join('')}</div>`).join('');
  const fullHtml = compareFull(card.item).map(l => `
    <div class="compare-full">
      <div class="compare-full-main"><span>${escHtml(l.word)}</span>${speakBtn(compareSpeech(l.reading), 'btn-speak-word')}</div>
      <div class="compare-full-reading">${escHtml(l.reading)}</div>
    </div>`).join('');
  panel.innerHTML = `
    <div class="drill-head">
      <div class="card-type-label">Lückensatz · Stufe ${card.cmp.stage}</div>
      <div class="compare-de">${escHtml(card.cmp.de)}</div>
    </div>
    <div class="compare-lines">${linesHtml}</div>
    <div class="compare-reading">${card.cmp.readings.map(escHtml).join('<br>')}</div>
    <div class="compare-after hidden">${fullHtml}<div class="compare-hint"><strong>${escHtml(pattern.label)}</strong><br>${escHtml(pattern.hint)}</div></div>`;
  finishTypingPanel(panel);
}

// Romaji zählt auch: Ohne japanische Tastatur wären die Tipp-Modi sonst nicht lösbar.
// は wird je nach Rolle ha oder wa gesprochen (では = dewa), deshalb gelten beide.
function checkTypedAnswer(typed, field) {
  if (checkDrillAnswer(typed, field)) return true;
  // Übliche Tippweisen: yonnda, jyanai, benkyōshimasu.
  const romaji = typed.normalize('NFKC').toLowerCase().replace(/[.!?]/g, '').trim()
    .replace(/nn(?![aiueoy])/g, 'n').replace(/jy/g, 'j').replace(/ō/g, 'ou').replace(/ū/g, 'uu');
  if (!/^[a-z' -]+$/.test(romaji)) return false;
  const fold = text => looseRomaji(text).replace(/ha/g, 'wa').replace(/ct/g, 'tt');
  return [field, ...field.variants].some(f =>
    f.reading.split('／').some(reading => fold(kanaToRomaji(reading)) === fold(romaji)));
}

function checkDrill() {
  if (state.drillChecked) return;
  state.drillChecked = true;
  state.drillCheckedAt = Date.now();
  const card = state.session[state.sessionIdx];
  const panel = document.getElementById('drill-panel');
  const fields = card.type === 'compare' ? card.cmp.gaps : card.forms.fields;
  const results = [...panel.querySelectorAll('.drill-input')].map(input => {
    const field = fields[Number(input.dataset.idx)];
    const ok = checkTypedAnswer(input.value, field);
    input.readOnly = true;
    input.classList.add(ok ? 'drill-input--ok' : 'drill-input--wrong');
    if (!ok) input.nextElementSibling.classList.remove('hidden');
    return { field, ok };
  });
  // Bildungsweg, Bedeutung und ganzer Satz stehen bei allen Feldern, auch bei richtigen.
  panel.querySelectorAll('.drill-late').forEach(el => el.classList.remove('hidden'));
  if (card.type === 'compare') {
    panel.querySelector('.compare-reading').remove();
    panel.querySelector('.compare-after').classList.remove('hidden');
  }
  // Die Gruppe zählt wie ein weiteres Feld.
  if (card.isGroupRight !== undefined) results.unshift({ field: { key: DRILL_GROUP_KEY, label: 'Gruppe erkennen' }, ok: card.isGroupRight });
  recordDrillOutcome(card, results);

  const right = results.filter(r => r.ok).length;
  state.drillAllOk = right === results.length;
  const resultEl = document.getElementById('drill-result');
  resultEl.textContent = `${right} / ${results.length} richtig`;
  resultEl.classList.add(state.drillAllOk ? 'correct' : 'wrong');
  const btn = document.getElementById('drill-btn');
  btn.textContent = 'Weiter';
  btn.classList.remove('is-quiet');
  btn.focus();
}

// Wie recordFirstOutcome, aber eine SRS-Bewertung pro Form. Nur der erste Versuch zählt;
// die Wiederholung entscheidet nur, ob das Wort die Runde verlassen darf.
function recordDrillOutcome(card, results) {
  if (!state.scheduledThisRound || state.scheduledThisRound.has(card.id)) return;
  if (!state.freePractice) {
    const srs = loadSRS();
    const today = todayStr();
    // Vergleiche: ein SRS-Eintrag pro Satz — alle Lücken richtig zählt als gewusst.
    if (card.type === 'compare') {
      const ok = results.every(r => r.ok);
      rate(srs, card.id, ok, today);
      // Ein Fehler führt immer zurück auf Stufe 1 (Box ≤ 2) — rate() allein senkt nur um eine Box.
      const entry = srs.cards[card.id];
      if (!ok && entry.box > 2) srs.cards[card.id] = { ...entry, box: 2, due: addDays(today, BOX_DAYS[2]) };
    }
    else results.forEach(r => rate(srs, drillSrsId(card.item, r.field.key), r.ok, today));
    saveSRS(srs);
  }
  results.forEach(r => {
    if (!r.ok) state.drillMisses[r.field.label] = (state.drillMisses[r.field.label] || 0) + 1;
  });
  if (results.every(r => r.ok)) state.stats.richtig++;
  else state.stats.nochmal++;
  state.scheduledThisRound.add(card.id);
}

function advanceDrill() {
  cancelSpeech();
  const card = state.session[state.sessionIdx];
  if (state.drillAllOk) state.graduated.add(card.id);
  // Bei der Wiedervorlage wird die Gruppe nur noch einmal gefragt, wenn sie falsch war.
  else requeueCard({ ...card, isGroupAsked: card.isGroupRight === false, isGroupRight: undefined });
  state.sessionIdx++;
  if (state.sessionIdx >= state.session.length) renderDone();
  else renderCurrentCard();
}

function drillMissesHtml() {
  const top = Object.entries(state.drillMisses || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (!top.length) return '';
  return `<div class="drill-misses">
    <div class="drill-misses-title">Am häufigsten falsch</div>
    ${top.map(([label, n]) => `<div class="drill-miss"><span>${escHtml(label)}</span><span>${n}×</span></div>`).join('')}
  </div>`;
}

// ＿ → blank span (question) or highlighted answer (solution).
function renderClozeText(text, fill) {
  const slot = fill
    ? `<span class="cloze-fill">${escHtml(fill)}</span>`
    : `<span class="cloze-gap">＿</span>`;
  return escHtml(text).replace('＿', slot);
}

// Hebt das gefragte Zeichen im Satz hervor — dieselbe Optik wie eine aufgelöste Lücke.
function highlightChar(text, char) {
  return escHtml(text).split(char).join(`<span class="cloze-fill">${char}</span>`);
}

function renderGrammarCard(card, front, back) {
  const c = card.item;  // { text, reading, answer, de, pattern, explanation, distractors }
  // Kana-Hilfszeile. Die Lösung füllt sie nur, wenn die Antwort selbst Kana ist — für
  // Kanji-Antworten (前に, 本) gibt es keine Lesung in den Daten.
  const readingLine = fill => c.reading
    ? `<div class="card-cloze-reading">${renderClozeText(c.reading, fill)}</div>` : '';
  const kanaAnswer = /^[ぁ-ゖァ-ヺー]+$/.test(c.answer) ? c.answer : null;
  front.innerHTML = `
    <div class="card-type-label">Grammatik — was fehlt?</div>
    <div class="card-cloze-jp">${renderClozeText(c.text, null)}</div>
    ${readingLine(null)}
    <div class="card-cloze-de">${escHtml(c.de)}</div>`;
  back.innerHTML = `
    <div class="back-head">
      <span class="back-label">Lösung</span>
      <div class="card-cloze-jp">${renderClozeText(c.text, c.answer)}</div>
      ${readingLine(kanaAnswer)}
    </div>
    <div class="back-section">
      <span class="back-label">Muster</span>
      <div class="back-pattern">${escHtml(c.pattern)}</div>
    </div>
    <div class="back-divider"></div>
    <div class="back-section">
      <span class="back-label">Erklärung</span>
      <div class="back-explanation">${escHtml(c.explanation)}</div>
    </div>`;
}

// Wiedervorlage nach einem Fehler: ein Beispielsatz statt derselben Karte zum zweiten
// Mal. Bei Vokabeln fehlt das Wort, bei Kanji entscheidet die Richtung, in der die
// Karte danebenging.
function clozeForCard(card) {
  if (!card.isRequeue) return null;
  if (card.type !== 'vocab' && card.type !== 'kanji') return null;
  return buildCloze(card.item, card.type, card.dir);
}

function renderClozeCard(card, cloze, front, back) {
  if (cloze.variant === 'char') renderCharClozeCard(card, cloze, front, back);
  else if (cloze.variant === 'context') renderKanjiContextCard(card, cloze, front, back);
  else renderWordClozeCard(card, cloze, front, back);
}

// Kanji-Wiedervorlage nach fwd: die Bedeutung ging daneben, also steht der Satz
// vollständig da und das Zeichen ist markiert. 🔊 darf hier bleiben — gefragt ist
// die Bedeutung, die gesprochene Lesung verrät sie nicht.
function renderKanjiContextCard(card, cloze, front, back) {
  const readingLine = cloze.reading
    ? `<div class="card-cloze-reading">${escHtml(cloze.reading)}</div>` : '';
  front.innerHTML = `
    <div class="card-type-label">Kanji — was bedeutet das hier?</div>
    <div class="card-cloze-jp">${highlightChar(cloze.text, cloze.char)}</div>
    ${readingLine}
    ${speakBtn(cloze.text, 'btn-speak-example')}`;

  back.innerHTML = `
    <div class="back-head">
      <span class="back-label">Lösung</span>
      <div class="back-head-gloss">${escHtml(card.item.meaning.join(', '))}</div>
      <div class="card-cloze-jp">${highlightChar(cloze.text, cloze.char)}</div>
      <div class="card-cloze-de">${escHtml(cloze.de)}</div>
    </div>
    <div class="back-divider"></div>
    ${kanjiBackHtml(card.item, true)}`;
}

// Kanji-Wiedervorlage nach rev: das Zeichen ging daneben, es fehlt also im Satz —
// samt seiner Lesung, die es sonst verriete. Kein 🔊 auf der Vorderseite, aus demselben
// Grund. Der deutsche Satz stützt, genau wie beim Vokabel-Cloze.
function renderCharClozeCard(card, cloze, front, back) {
  front.innerHTML = `
    <div class="card-type-label">Kanji — welches Zeichen fehlt?</div>
    <div class="card-cloze-jp">${renderClozeText(cloze.text, null)}</div>
    <div class="card-cloze-reading">${renderClozeText(cloze.reading, null)}</div>
    <div class="card-cloze-de">${escHtml(cloze.de)}</div>`;

  const solved = cloze.text.replace('＿', cloze.answer);
  back.innerHTML = `
    <div class="back-head">
      <span class="back-label">Lösung</span>
      <div class="card-cloze-jp">${renderClozeText(cloze.text, cloze.answer)}</div>
      <div class="card-cloze-reading">${renderClozeText(cloze.reading, cloze.answerReading)}</div>
      ${speakBtn(solved, 'btn-speak-example')}
    </div>
    <div class="back-divider"></div>
    ${kanjiBackHtml(card.item, true)}`;
}

function renderWordClozeCard(card, cloze, front, back) {
  const gappedReading = cloze.reading
    ? `<div class="card-cloze-reading">${renderClozeText(cloze.reading, null)}</div>` : '';
  front.innerHTML = `
    <div class="card-type-label">Vokabel — was fehlt?</div>
    <div class="card-cloze-jp">${renderClozeText(cloze.text, null)}</div>
    ${gappedReading}
    <div class="card-cloze-de">${escHtml(cloze.de)}</div>`;

  const solvedJp = cloze.text.replace('＿', cloze.answer);
  const solvedReading = cloze.reading
    ? `<div class="card-cloze-reading">${renderClozeText(cloze.reading, cloze.answerReading)}</div>` : '';
  back.innerHTML = `
    <div class="back-head">
      <span class="back-label">Lösung</span>
      <div class="card-cloze-jp">${renderClozeText(cloze.text, cloze.answer)}</div>
      ${solvedReading}
      ${speakBtn(solvedJp, 'btn-speak-example')}
    </div>
    <div class="back-divider"></div>
    ${vocabBackHtml(card.item, card.display, true)}`;
}

// ===== MULTIPLE CHOICE =====
function generateChoices(card) {
  const { item, type, dir } = card;
  let pool, correct, getLabel;

  if (type === 'kanji') {
    pool = KANJI.filter(k => k.id !== item.id);
    if (dir === 'fwd') {
      // Question: Kanji char → correct answer: meaning
      correct = item.meaning.join(', ');
      getLabel = k => k.meaning.join(', ');
    } else {
      // Question: meaning → correct answer: Kanji char
      correct = item.char;
      getLabel = k => k.char;
    }
  } else if (type === 'vocab') {
    // Distractors from the same part-of-speech category so e.g. the adverb quiz
    // doesn't surface nouns as answer options; fall back if the category is too small.
    const cat = posCategory(item.pos);
    let vocabPool = [...VOCAB, ...BASICS].filter(v => v.id !== item.id && posCategory(v.pos) === cat);
    if (vocabPool.length < 3) vocabPool = [...VOCAB, ...BASICS].filter(v => v.id !== item.id);
    pool = vocabPool;
    if (dir === 'fwd') {
      correct = item.meaning;
      getLabel = v => v.meaning;
    } else if (card.display) {
      // ます-Modus DE→JP: die Optionen sind ます-Formen. Verben mit kollidierender
      // ます-Form (降りる und 降る → 降ります) fliegen aus dem Distraktor-Pool, sonst
      // hätte die Karte zwei richtige Buttons.
      correct = card.display.word;
      pool = vocabPool.filter(v => {
        const m = masuForm(v);
        return m && m.word !== correct;
      });
      getLabel = v => masuForm(v).word;
    } else {
      // DE→JP: show reading below word in choices so kanji are readable
      correct = item.word;
      getLabel = v => v.word;
    }
  } else {
    // grammar cloze: answer token vs. its (item-resolved) distractors
    const distractors = item.distractors.slice(0, 3);
    const choices = shuffle([item.answer, ...distractors]);
    return { choices, correct: item.answer, readings: null };
  }

  const shuffled = shuffle([...pool]).slice(0, 3);
  const distractors = shuffled.map(getLabel);
  const choices = shuffle([correct, ...distractors]);

  // For vocab/basics DE→JP: attach readings so MC buttons can show furigana
  let readings = null;
  if (type === 'vocab' && dir === 'rev') {
    const readingMap = {};
    if (card.display) {
      readingMap[card.display.word] = card.display.reading;
      shuffled.forEach(v => { const m = masuForm(v); readingMap[m.word] = m.reading; });
    } else {
      [item, ...shuffled].forEach(v => { readingMap[v.word] = v.reading !== v.word ? v.reading : ''; });
    }
    readings = choices.map(c => readingMap[c] || '');
  }

  return { choices, correct, readings };
}

function renderMCCard() {
  const card = state.session[state.sessionIdx];
  const front = document.getElementById('card-front');
  const back  = document.getElementById('card-back');

  // Reset state
  setFlipped(false);
  state.mcPicked = false;

  // Animate entry
  const flashcard = document.getElementById('flashcard');
  flashcard.classList.remove('card-enter');
  void flashcard.offsetWidth;
  flashcard.classList.add('card-enter');

  renderProgress();

  // Render question on front only (no flip)
  if (card.type === 'kanji') {
    renderKanjiCard(card, front, back);
  } else if (card.type === 'vocab') {
    renderVocabCard(card, front, back);
  } else {
    renderGrammarCard(card, front, back);
  }

  // Frischer Inhalt startet oben — sonst erbt die neue Karte den scrollTop der vorigen Lösung.
  front.scrollTop = 0;
  back.scrollTop = 0;

  // Hide flip button + card-controls in MC (user clicks card to flip)
  document.getElementById('card-controls').style.display = 'none';
  document.getElementById('flip-btn').style.display = 'none';
  document.getElementById('rating-wrap').style.display = 'none';

  const { choices, correct, readings } = generateChoices(card);
  const mcEl = document.getElementById('mc-choices');
  mcEl.style.display = '';
  mcEl.style.visibility = '';
  mcEl.innerHTML = choices.map((c, i) => {
    const reading = readings ? readings[i] : '';
    return `<button class="mc-btn" data-choice="${escHtml(c)}" data-correct="${escHtml(correct)}">
      <span class="mc-num">${i + 1}</span>
      <span class="mc-text">
        <span class="mc-word">${escHtml(c)}</span>
        ${reading ? `<span class="mc-reading">${escHtml(reading)}</span>` : ''}
      </span>
    </button>`;
  }).join('');

  mcEl.querySelectorAll('.mc-btn').forEach(btn => {
    btn.addEventListener('click', () => { if (!isFreshCard()) handleMCAnswer(btn, correct); });
  });
}

function handleMCAnswer(clickedBtn, correct) {
  if (state.flipped || state.mcPicked) return; // already answered this card
  const picked = clickedBtn.dataset.choice;
  const isCorrect = picked === correct;
  state.mcPicked = true;
  state.mcCorrect = isCorrect;

  // Verdict on the buttons first, flip after a beat — longer on a miss so the
  // highlighted correct answer registers before the back takes over.
  document.querySelectorAll('.mc-btn').forEach(btn => {
    btn.disabled = true;
    if (btn.dataset.choice === correct) btn.classList.add('correct');
  });
  if (!isCorrect) clickedBtn.classList.add('wrong');

  const resultEl = document.getElementById('mc-result');
  resultEl.classList.remove('correct', 'wrong');
  resultEl.classList.add(isCorrect ? 'correct' : 'wrong');
  resultEl.innerHTML = isCorrect
    ? `<span class="mc-result-mark">✓ Richtig</span>`
    : `<span class="mc-result-mark">✗ Falsch</span> <span class="mc-result-pick">Deine Antwort: ${escHtml(picked)}</span>`;
  setTimeout(flipCard, isCorrect ? 400 : 800);
}


// Swap the rating-wrap footer between flip-mode (self-assessment) and MC (single Weiter).
function setMCContinueMode(isMC) {
  const wrap = document.getElementById('rating-wrap');
  wrap.querySelector('.rating-hint').style.display = isMC ? 'none' : '';
  wrap.querySelector('.rating-buttons').style.display = isMC ? 'none' : '';
  document.getElementById('mc-continue-btn').style.display = isMC ? '' : 'none';
}

// ===== FLIP =====
function flipCard() {
  if (state.flipped) return;
  setFlipped(true);
  document.getElementById('flashcard').focus({ preventScroll: true });
  document.getElementById('card-controls').style.display = 'none';

  // In MC: collapse the choices on reveal so the footer sits directly under the card.
  const mcEl = document.getElementById('mc-choices');
  if (state.mode === 'mc' && mcEl.style.display !== 'none') {
    mcEl.style.display = 'none';
  }

  // Auto-speak respects the mute toggle; manual 🔊 buttons always speak.
  const currentCard = state.session[state.sessionIdx];
  if (currentCard && !isAudioOff()) speakJapanese(getJapaneseText(currentCard));

  document.getElementById('rating-wrap').style.display = '';

  if (state.mode === 'mc') {
    // Revealing without picking (Leertaste) counts as not-known.
    state.mcOutcome = state.mcPicked ? state.mcCorrect : false;
    recordFirstOutcome(state.session[state.sessionIdx], state.mcOutcome);
    setMCContinueMode(true);
  } else {
    setMCContinueMode(false);
    renderRatingHint();
  }
}

// A missed card is re-inserted a few cards ahead so it comes back within the same
// round — spaced retrieval beats dropping it. It must be answered correctly to leave.
const REQUEUE_GAP_MIN = 3;
const REQUEUE_GAP_MAX = 5;
function requeueCard(card) {
  const span = REQUEUE_GAP_MAX - REQUEUE_GAP_MIN + 1;
  const gap = REQUEUE_GAP_MIN + Math.floor(Math.random() * span);
  const pos = Math.min(state.sessionIdx + 1 + gap, state.session.length);
  state.session.splice(pos, 0, { ...card, isRequeue: true });
}

// SRS box + round stats reflect the FIRST attempt only (once per card id). A requeued
// re-answer changes neither — it just decides whether the card graduates out of the round.
function recordFirstOutcome(card, isCorrect) {
  if (!state.scheduledThisRound || state.scheduledThisRound.has(card.id)) return;
  const isTracked = !state.freePractice && (card.type === 'kanji' || card.type === 'vocab');
  if (isTracked) {
    const srs = loadSRS();
    rate(srs, card.id, isCorrect, todayStr());
    saveSRS(srs);
  }
  if (isCorrect) state.stats.richtig++;
  else state.stats.nochmal++;
  state.scheduledThisRound.add(card.id);
}

// MC advance (the "Weiter" button): correct graduates the card, a miss requeues it.
function advanceCard() {
  cancelSpeech();
  const card = state.session[state.sessionIdx];
  if (state.mcOutcome) state.graduated.add(card.id);
  else requeueCard(card);
  state.sessionIdx++;
  if (state.sessionIdx >= state.session.length) renderDone();
  else renderCurrentCard();
}

// ===== RATE & ADVANCE =====
function rateCard(rating) {
  localStorage.setItem(RATING_HINT_KEY, '1');
  cancelSpeech();
  const card = state.session[state.sessionIdx];
  const isCorrect = rating === 3;

  recordFirstOutcome(card, isCorrect);

  if (isCorrect) state.graduated.add(card.id);
  else requeueCard(card);

  state.sessionIdx++;
  if (state.sessionIdx >= state.session.length) {
    renderDone();
  } else {
    renderCurrentCard();
  }
}

// ===== DONE SCREEN =====
// Eine der Figuren begleitet das Rundenende, nie zweimal hintereinander dieselbe.
let lastDoneFigure = '';
function renderDoneFigure(options) {
  const ids = Object.keys(FIGURES).filter(id => id !== lastDoneFigure && !FIGURES[id].guest);
  lastDoneFigure = ids[Math.floor(Math.random() * ids.length)];
  document.getElementById('done-figure').innerHTML =
    `<div class="figure-tile">${figureSvg(lastDoneFigure, options)}</div><figcaption lang="ja">${FIGURES[lastDoneFigure].name}</figcaption>`;
}

// Reuses the #screen-done markup to show "nothing due today".
function renderCaughtUp(deck) {
  state.caughtUp = true;
  document.getElementById('done-stats').innerHTML = '';
  const remaining = document.getElementById('done-remaining');
  if (remaining) remaining.textContent = 'Keine Karten fällig.';
  const title = document.querySelector('#screen-done .done-title');
  if (title) title.textContent = 'Für heute durch';
  document.getElementById('done-again-btn').textContent = 'Trotzdem üben';
  renderDoneFigure({ pose: 'hold', hold: 'cup', face: 'proud' });
  showScreen('done');
}

function renderDone() {
  state.caughtUp = false;
  const doneTitle = document.querySelector('#screen-done .done-title');
  if (doneTitle) doneTitle.textContent = 'Session abgeschlossen';
  document.getElementById('done-again-btn').textContent = 'Nochmal';
  const s = state.stats;
  renderDoneFigure(s.nochmal ? { pose: 'wave', face: 'happy' } : { pose: 'cheer', face: 'laugh', marks: ['joy'] });

  const statsEl = document.getElementById('done-stats');
  statsEl.innerHTML = `
  <div class="done-stat">
    <span class="done-stat-num" style="color:var(--btn-nochmal)">${s.nochmal}</span>
    <span class="done-stat-label">${isTypingMode(state.mode) ? 'Fehler dabei' : 'Wusste ich nicht'}</span>
  </div>
  <div class="done-stat">
    <span class="done-stat-num" style="color:var(--btn-gut)">${s.richtig}</span>
    <span class="done-stat-label">${isTypingMode(state.mode) ? 'Alles richtig' : 'Wusste ich'}</span>
  </div>`;

  const remainingEl = document.getElementById('done-remaining');
  if (remainingEl) remainingEl.innerHTML = isTypingMode(state.mode) ? drillMissesHtml() : '';

  showScreen('done');
}

// ===== TEXT-TO-SPEECH =====
// Spoken reading for a kanji: a curated kana reading, never the raw character.
// A lone kanji handed to speech synthesis is read nondeterministically and
// often mismatches the reading shown on the card.
function kanjiReading(k) {
  return k.speak || k.kun[0] || k.on[0];
}

// True when `speak` is a representative word (e.g. 菜→やさい, 多→おおい) rather
// than a bare on/kun reading. Such kanji are voiced as that word, so the word
// is surfaced as a "Beispielwort" to explain the audio.
function kanjiSpeakIsWord(k) {
  return !!k.speak && ![...k.on, ...k.kun].includes(k.speak);
}

// Sprecherkennung „A: “ / „B: “ wird nicht mitgesprochen.
const compareSpeech = reading => reading.replace(/^[AB]: /, '');

function getJapaneseText(card) {
  const { item, type } = card;
  if (type === 'kanji')       return kanjiReading(item);
  if (type === 'grammar')     return item.text.replace('＿', item.answer);
  if (type === 'drill')       return card.forms.given.reading.split('／')[0];
  if (type === 'compare')     return compareSpeech(compareFull(item)[0].reading);
  if (card.display)           return card.display.reading;   // ます-Modus
  return item.reading || item.word;   // vocab + basics
}

// The deferred utterance below is invisible to speechSynthesis.cancel() until
// its timer fires, so the timer must be tracked and cleared alongside cancel().
// Otherwise a stale utterance can start AFTER the next card is already shown
// (Android TTS starts late: 駅 shown, previous card's 売る heard).
let speakTimer = null;

function cancelSpeech() {
  clearTimeout(speakTimer);
  speakTimer = null;
  playToken = null;
  if (playingSource) {
    try { playingSource.stop(); } catch (e) { /* already ended */ }
    playingSource = null;
  }
  const synth = window.speechSynthesis;
  if (!synth) return;
  // Order matters on Android: a stale utterance can be left PAUSED, and cancel()
  // does not flush a paused queue. resume() first puts the engine in a running
  // state so the following cancel() actually discards it — the reverse order
  // un-pauses the stale utterance and you hear the previous card (八 shown,
  // 飲→のむ heard).
  synth.resume();
  synth.cancel();
}

// Android loads getVoices() asynchronously; the first speak() otherwise fires
// with no voice, cold-starting the native engine so its audio surfaces late and
// leaks into the next card. Cache the JP voice up front and warm the engine on
// the first user gesture so the first real utterance is neither cold nor voiceless.
let jaVoice = null;
let ttsWarmed = false;

function pickJaVoice() {
  const synth = window.speechSynthesis;
  if (!synth) return null;
  jaVoice = synth.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('ja')) || jaVoice;
  return jaVoice;
}

function initSpeech() {
  const synth = window.speechSynthesis;
  if (!synth) return;
  pickJaVoice();
  synth.onvoiceschanged = pickJaVoice;
}

// Pays the native engine's cold-start cost with a silent utterance so the first
// audible card doesn't. Must run inside a user gesture (autoplay policy).
function warmSpeech() {
  const synth = window.speechSynthesis;
  if (!synth || ttsWarmed) return;
  ttsWarmed = true;
  pickJaVoice();
  const warm = new SpeechSynthesisUtterance('');
  warm.volume = 0;
  if (jaVoice) warm.voice = jaVoice;
  synth.speak(warm);
}

// Word-level texts play from bundled clips (audio/, see data/audio-map.js):
// Android's TTS layer (Chrome bridge — engine-independent, Samsung AND Google
// TTS affected) replays wrong cached audio for some short kana strings
// (のむ↔はち, うる↔えき — full evidence in ANDROID-TTS-FINDINGS.md). No
// app-side utterance trick fixes it, so short texts bypass live TTS entirely.
// Sentences have no clips and stay on live TTS (never observed colliding).
//
// Playback is Web Audio, not HTMLAudioElement: an <audio> pipeline start costs
// 100–300ms on Android even on cache hits, which reads as lag next to live TTS.
// Clips are fetched+decoded into AudioBuffers up front (session prefetch), so
// play is a near-instant BufferSource start.
let audioCtx = null;
const clipBuffers = new Map(); // file -> AudioBuffer | Promise<AudioBuffer>
let playingSource = null;
let playToken = null; // invalidates an async play superseded by cancel/next card

// iOS routes a page that only ever uses Web Audio through the "ambient" audio
// session, which the hardware ring/silent switch mutes — clips went silent while
// speechSynthesis (a separate session) stayed audible. A playing <audio> element
// moves the page to the "playback" session, which ignores the switch; that is
// what the pre-Web-Audio playback did implicitly. So keep one silent element
// looping for the session. iOS only: elsewhere it would grab audio focus and
// pause the user's music for nothing.
const IS_IOS = /iP(hone|ad|od)/.test(navigator.platform) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let silentLoop = null;

function unlockAudioSession() {
  if (!IS_IOS || silentLoop) return;
  silentLoop = new Audio('assets/silence.wav');
  silentLoop.loop = true;
  silentLoop.play().catch(() => { silentLoop = null; });
}

// Returning from background can leave the loop paused, dropping the page back to
// the ambient session. Restart it so the switch stays bypassed for the next tap.
function resumeAudioSession() {
  if (document.hidden || !silentLoop || !silentLoop.paused) return;
  silentLoop.play().catch(() => {});
}

function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  // Autoplay policy suspends a context created outside a gesture; every play
  // call here runs inside a tap handler, so resume() sticks.
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function loadClip(file) {
  const hit = clipBuffers.get(file);
  if (hit) return Promise.resolve(hit);
  const ctx = getAudioCtx();
  if (!ctx) return Promise.reject(new Error('no AudioContext'));
  const p = fetch(`audio/${file}`)
    .then(res => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.arrayBuffer(); })
    .then(buf => ctx.decodeAudioData(buf))
    .then(decoded => { clipBuffers.set(file, decoded); return decoded; });
  clipBuffers.set(file, p);
  // Decoded PCM is ~100KB/clip (story lines ~1MB); cap the cache so a long browse
  // session (manual 🔊 across the Liste) can't grow unbounded. Oldest-first eviction.
  if (clipBuffers.size > (file.startsWith('geschichten/') ? 20 : 100)) clipBuffers.delete(clipBuffers.keys().next().value);
  p.catch(() => clipBuffers.delete(file));
  return p;
}

// onEnd nur nach dem natürlichen Ende, onFail, wenn der Clip nicht zu laden ist (offline, noch nie gehört).
// onTime bekommt in jedem Bild die Sekunde im Clip, die gerade zu hören ist, und null, sobald er endet oder abbricht.
function playClip(file, { onEnd, onFail, onTime }) {
  cancelSpeech();
  const token = {};
  playToken = token;
  loadClip(file).then(buffer => {
    if (playToken !== token) return; // superseded while fetching/decoding
    const ctx = getAudioCtx();
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    let isOver = false;
    src.onended = () => {
      isOver = true;
      if (onEnd && playToken === token) onEnd();
    };
    // Skip most of the clip's 100ms lead cushion — it guards HTMLAudio's
    // swallowed start, which BufferSource playback doesn't suffer from.
    src.start(0, 0.06);
    playingSource = src;
    if (!onTime) return;
    const startedAt = ctx.currentTime;
    const tick = () => {
      if (isOver || playToken !== token) { onTime(null); return; }
      // outputLatency: So viel später kommt der Ton an, spürbar bei Bluetooth-Kopfhörern
      onTime(ctx.currentTime - startedAt - (ctx.outputLatency || 0) + 0.06);
      requestAnimationFrame(tick);
    };
    tick();
  }).catch(() => {
    if (playToken === token) onFail();
  });
}

function speakJapanese(text) {
  const file = typeof AUDIO_MAP !== 'undefined' && AUDIO_MAP[text];
  if (file) playClip(file, { onFail: () => speakViaTTS(text) });
  else speakViaTTS(text);
}

function speakViaTTS(text, { pitch = 1, tempo = 1, onEnd } = {}) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = 'ja-JP';
  utt.rate = 0.9 * tempo;
  utt.pitch = pitch;
  if (onEnd) utt.onend = onEnd;
  // Pin an actual Japanese voice so a non-JP default voice can't mangle the kana.
  if (!jaVoice) pickJaVoice();
  if (jaVoice) utt.voice = jaVoice;
  // Chrome drops an utterance queued in the same tick as cancel(), leaving the
  // PREVIOUS card's audio still playing (駅 shown, 売る heard). Defer past the tick.
  cancelSpeech();
  speakTimer = setTimeout(() => {
    speakTimer = null;
    synth.speak(utt);
  }, 60);
}

// ===== UTILS =====
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Kana → Hepburn romaji, runtime-generated so search can match latin readings
// without storing romaji in the data (CLAUDE.md: no data/*.js structure change).
const ROMAJI_YOON = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo', みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo', ぢゃ: 'ja', ぢゅ: 'ju', ぢょ: 'jo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo', ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo'
};
const ROMAJI_KANA = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', ゐ: 'i', ゑ: 'e', を: 'wo', ん: 'n', ゔ: 'vu',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゃ: 'ya', ゅ: 'yu', ょ: 'yo'
};
function kanaToRomaji(kana) {
  if (!kana) return '';
  // Fold katakana onto hiragana (same offset) so one table covers both.
  let s = '';
  for (const ch of kana) {
    const c = ch.codePointAt(0);
    s += (c >= 0x30A1 && c <= 0x30F6) ? String.fromCodePoint(c - 0x60) : ch;
  }
  let out = '';
  let sokuon = false;
  let i = 0;
  while (i < s.length) {
    const pair = s.slice(i, i + 2);
    let rom, len;
    if (ROMAJI_YOON[pair]) {
      rom = ROMAJI_YOON[pair];
      len = 2;
    } else {
      const ch = s[i];
      if (ch === 'っ') { sokuon = true; i += 1; continue; }
      if (ch === 'ー') {
        const last = out[out.length - 1];
        if ('aiueo'.includes(last)) out += last;
        i += 1;
        continue;
      }
      rom = ROMAJI_KANA[ch] != null ? ROMAJI_KANA[ch] : ch;
      len = 1;
    }
    if (sokuon) {
      sokuon = false;
      if (/^[a-z]/.test(rom)) out += rom.startsWith('ch') ? 't' : rom[0];
    }
    out += rom;
    i += len;
  }
  return out;
}

// Normalize romaji on both query and generated side so beginner spellings match:
// Hepburn ↔ Kunrei variants fold to one form, punctuation/spaces stripped.
function looseRomaji(s) {
  return String(s)
    .toLowerCase()
    .replace(/[\s'._,/-]/g, '')
    .replace(/sha/g, 'sya').replace(/shu/g, 'syu').replace(/sho/g, 'syo')
    .replace(/cha/g, 'tya').replace(/chu/g, 'tyu').replace(/cho/g, 'tyo')
    .replace(/ja/g, 'zya').replace(/ju/g, 'zyu').replace(/jo/g, 'zyo')
    .replace(/shi/g, 'si').replace(/chi/g, 'ti').replace(/tsu/g, 'tu')
    .replace(/ji/g, 'zi').replace(/fu/g, 'hu').replace(/wo/g, 'o');
}

// Audio button. Text goes in a `data-speak` attribute (HTML-escaped, so quotes
// and special chars are safe) and is read by a delegated listener — no inline
// onclick string-escaping needed.
function speakBtn(text, cls) {
  return `<button class="${cls}" data-speak="${escHtml(text)}" aria-label="Aussprache anhören">🔊</button>`;
}

function collapsibleDialogue(label, innerHtml, isOpen = false) {
  const id = `dlg-${Math.random().toString(36).slice(2, 7)}`;
  return `
    <div class="dialogue-header">
      <button class="dialogue-toggle" onclick="
        const c = document.getElementById('${id}');
        const a = this.querySelector('.dialogue-toggle-arrow');
        c.classList.toggle('expanded');
        a.style.transform = c.classList.contains('expanded') ? 'rotate(90deg)' : '';
      ">
        <span class="dialogue-toggle-arrow"${isOpen ? ' style="transform: rotate(90deg)"' : ''}>▶</span>
        ${escHtml(label)}
      </button>
    </div>
    <div class="dialogue-collapsible${isOpen ? ' expanded' : ''}" id="${id}">
      ${innerHtml}
    </div>`;
}

// ===== LIST MODE =====
let listSearchQuery = '';
let pendingExpandKey = '';
let updateTabScrollFades = () => {};

// ===== WÖRTERBUCH (nur Nachschlagen, nie in Übungen) =====
const DICTIONARY_LIMIT = 50;
let dictionaryEntries = null;
let hasDictionaryFailed = false;

// 1,8 MB: erst mit der Liste laden, sonst bremst es jeden App-Start. Als <script>, weil
// fetch() beim direkten Öffnen der index.html (file://) gesperrt ist.
function loadDictionary() {
  if (document.getElementById('dictionary-script')) return;
  hasDictionaryFailed = false;
  const script = document.createElement('script');
  script.id = 'dictionary-script';
  script.src = 'data/dictionary.js';
  script.onload = () => {
    dictionaryEntries = createDictionaryEntries();
    if (listSearchQuery) renderSearchAllTabs();
  };
  script.onerror = () => {
    script.remove();
    hasDictionaryFailed = true;
    if (listSearchQuery) renderSearchAllTabs();
  };
  document.head.appendChild(script);
}

function createDictionaryEntries() {
  const known = new Set([...BASICS, ...VOCAB].flatMap(v =>
    v.word.split('／').flatMap(w => v.reading.split('／').map(r => `${w} ${r}`))));
  return DICTIONARY
    .filter(([word, reading]) => !known.has(`${word} ${reading}`))
    .map(([word, reading, meaning, pos = ''], i) => ({
      id: `dict${i}`, word, reading, meaning, pos,
      romaji: looseRomaji(kanaToRomaji(reading)),
      glosses: meaning.toLowerCase().replace(/\s*\([^)]*\)\s*/g, ' ').split(/[,;]/).map(g => g.trim().replace(/[!?.]+$/, '')).filter(Boolean),
    }));
}

function renderDictionaryResults(q) {
  if (hasDictionaryFailed) return '<div class="dictionary-note">Wörterbuch nicht geladen. Öffne die Liste mit Internet noch einmal.</div>';
  if (!dictionaryEntries) return '<div class="dictionary-note">Wörterbuch wird geladen …</div>';
  const { items, total } = searchDictionary(dictionaryEntries, q, looseRomaji(q), DICTIONARY_LIMIT);
  if (!total) return '';
  const more = total > items.length ? `Die ersten ${items.length} von ${total} Treffern. ` : '';
  return `<div class="concept-category">Wörterbuch</div>
    ${items.map(item => renderListRow(item, 'dictionary', item.pos ? 'toggleListRow(this.parentElement)' : '', '', '')).join('')}
    <div class="dictionary-note">${more}Quelle: <a href="https://www.edrdg.org/jmdict/j_jmdict.html" target="_blank" rel="noopener">JMdict</a>, © EDRDG, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" target="_blank" rel="noopener">CC BY-SA 4.0</a></div>`;
}

const TAB_LABELS = { kanji: 'Kanji', nomen: 'Nomen', verben: 'Verben', adjektive: 'Adjektive', adverbien: 'Adverbien', ausdruecke: 'Ausdrücke' };

// Maps an item to its list tab. posCategory already returns 'adverbien' for pure
// Adverb; the only refinement here is renaming the leftover deck bucket 'sonstiges'
// (Partikel/Konjunktion/Ausdruck/Fragewort) to the 'ausdruecke' list tab.
function listCategory(item) {
  const c = posCategory(item.pos);
  if (c === 'sonstiges') return 'ausdruecke';
  return c;
}

function renderListDetail(item, tab) {
  if (tab === 'kanji') {
    const k = item;
    const onStr  = k.on.length  ? k.on.join('、')  : '—';
    const kunStr = k.kun.length ? k.kun.join('、') : '—';
    const examplesHtml = k.examples.length
      ? `<div class="list-detail-readings">
          ${k.examples.map(e => `<span class="list-detail-reading-item">${escHtml(e)}</span>`).join('')}
         </div>` : '';
    const sentHtml = k.sentences && k.sentences.length
      ? `<div class="list-detail-example">
          ${k.sentences.map(s => `
            <div class="list-detail-example-row">
              <div class="list-detail-jp">${escHtml(s.jp)}</div>
              ${speakBtn(s.jp, 'btn-speak-example')}
            </div>
            ${s.reading ? `<div class="sentence-reading">${escHtml(s.reading)}</div>` : ''}
            <div class="list-detail-de">${escHtml(s.de)}</div>`).join('<hr style="border:none;border-top:1px solid var(--border);margin:6px 0">')}
         </div>` : '';
    const beispielHtml = kanjiSpeakIsWord(k)
      ? `<span class="list-detail-reading-label">Beispielwort</span>
      <div class="list-detail-readings"><span class="list-detail-reading-item">${escHtml(k.speak)}</span></div>`
      : '';
    return `<span class="list-detail-reading-label">On'yomi</span>
      <div class="list-detail-readings"><span class="list-detail-reading-item">${escHtml(onStr)}</span></div>
      <span class="list-detail-reading-label">Kun'yomi</span>
      <div class="list-detail-readings"><span class="list-detail-reading-item">${escHtml(kunStr)}</span></div>
      ${beispielHtml}
      <div class="list-detail-text">${k.meaning.map(m => escHtml(m)).join(', ')}</div>
      ${examplesHtml}${sentHtml}`;
  }
  // vocab / adjektive / ausdruecke
  const readingHtml = item.reading && item.reading !== item.word
    ? `<div class="list-detail-reading">${escHtml(item.reading)}</div>` : '';
  const examples = item.examples || [];
  const exHtml = examples.length ? `<div class="list-detail-example">
    ${examples.map(ex => `
    <div class="list-detail-example-row">
      <div class="list-detail-jp">${escHtml(ex.jp)}</div>
      ${speakBtn(ex.jp, 'btn-speak-example')}
    </div>
    ${ex.reading ? `<div class="sentence-reading">${escHtml(ex.reading)}</div>` : ''}
    <div class="list-detail-de">${escHtml(ex.de)}</div>`).join('<hr style="border:none;border-top:1px solid var(--border);margin:6px 0">')}
  </div>` : '';
  // Conjugation table for verbs and adjectives; returns '' for nouns/ausdruecke.
  const formsHtml = renderFormsTable(item) + (verbForWord(item) ? verbFormsBtn(item) : '');
  return `${readingHtml}<div class="list-detail-text">${escHtml(item.meaning)}</div>${exHtml}${formsHtml}`;
}

// ~55 words live in both BASICS and VOCAB; dedup by word+reading so they show once.
function dedupByWord(items) {
  const seen = new Set();
  return items.filter(item => {
    const key = `${item.word} ${item.reading}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function getItemsForTab(tab) {
  if (tab === 'kanji')     return KANJI;
  if (tab === 'dictionary') return dictionaryEntries;
  return dedupByWord([...BASICS, ...VOCAB].filter(v => listCategory(v) === tab));
}

function matchesSearch(item, q) {
  const on = Array.isArray(item.on) ? item.on : [];
  const kun = Array.isArray(item.kun) ? item.kun : [];
  const qLoose = looseRomaji(q);

  const rawMatch = [item.word, item.reading, item.meaning, item.char, ...on, ...kun]
    .concat(Array.isArray(item.meaning) ? item.meaning : [])
    .some(f => f && String(f).toLowerCase().includes(q));
  if (rawMatch) return true;

  // Romaji nur am Wortanfang: "yon" soll 四 treffen, nicht 去年 (k-yon-en) —
  // Substring landet sonst mitten in Silben. Kana-/Kanji-Suche oben bleibt Substring.
  if (qLoose && [item.reading, item.word, ...on, ...kun]
      .some(f => f && looseRomaji(kanaToRomaji(String(f))).startsWith(qLoose))) return true;

  // Verbs/adjectives are also findable by their conjugated forms (ます/て/た/ない …),
  // in kanji and kana, so "ikimasu"/"行きます"/"いきます" all match 行く. Prefix-match
  // (not substring) here: 聞きます ("kikimasu") contains "ikimasu", so includes()
  // would make a search for 行く also hit 聞く. conjugate returns null for
  // nouns/expressions, so those never reach this branch.
  const conj = item.pos ? conjugate(item.word, item.reading, item.pos) : null;
  if (!conj) return false;
  const forms = conj.forms.flatMap(f => [f.word, f.reading]);
  if (forms.some(f => f && String(f).toLowerCase().startsWith(q))) return true;
  return !!qLoose && forms.some(f => f && looseRomaji(kanaToRomaji(String(f))).startsWith(qLoose));
}

// Ganze Wörter vor Teiltreffern: „inu“ soll 犬 zuerst zeigen.
function isExactMatch(item, q) {
  const qLoose = looseRomaji(q);
  return [item.word, item.reading, item.char, item.meaning, item.on, item.kun].flat().filter(Boolean)
    .flatMap(f => String(f).toLowerCase().split(/[/／,、]/)).map(f => f.trim())
    .some(f => f === q || looseRomaji(kanaToRomaji(f)) === qLoose);
}

function matchesConcept(c, q) {
  if ([c.title, c.reading, c.summary, c.usage].some(f => f && f.toLowerCase().includes(q))) return true;
  if (c.reading && /[ぁ-ゖァ-ヺ]/.test(c.reading)) {
    const qLoose = looseRomaji(q);
    return !!qLoose && looseRomaji(kanaToRomaji(c.reading)).includes(qLoose);
  }
  return false;
}

function renderListRow(item, tab, clickHandler, extraAttrs, badgeHtml) {
  const itemKey = escHtml(item.id);
  const attrs = `data-item-key="${itemKey}"${extraAttrs ? ' ' + extraAttrs : ''}`;
  const summaryAttrs = clickHandler ? `role="button" tabindex="0" onclick="${clickHandler}"` : '';
  const badge = badgeHtml || '';
  if (tab === 'kanji') {
    const k = item;
    const shortMeaning = k.meaning.slice(0, 2).join(', ');
    const primary   = k.speak || k.kun[0] || k.on[0] || '';
    const secondary = k.speak
      ? (k.kun[0] && k.kun[0] !== k.speak ? k.kun[0] : (k.on[0] && k.on[0] !== k.speak ? k.on[0] : ''))
      : (k.kun[0] && k.on[0] ? k.on[0] : '');
    return `<div class="list-row" ${attrs}>
      <div class="list-row-summary" ${summaryAttrs}>
        <div class="list-kanji-char">${escHtml(k.char)}</div>
        <div class="list-row-main">
          <div class="list-jp-line">
            <span class="list-jp">${escHtml(primary)}</span>
            ${secondary ? `<span class="list-reading">${escHtml(secondary)}</span>` : ''}
          </div>
          <div class="list-de">${escHtml(shortMeaning)}</div>
        </div>
        ${speakBtn(kanjiReading(k), 'btn-speak-list')}
        ${badge}<span class="list-chevron">▼</span>
      </div>
      <div class="list-row-detail" data-tab="${escHtml(tab)}"></div>
    </div>`;
  }

  const jp = item.word || '';
  const showReading = item.reading && item.reading !== jp;
  const de = item.meaning || '';
  const speakText = item.reading || item.word || '';
  const speakBtnHtml = speakText
    ? speakBtn(speakText, 'btn-speak-list')
    : '';
  return `<div class="list-row" ${attrs}>
    <div class="list-row-summary" ${summaryAttrs}>
      <div class="list-row-main">
        <div class="list-jp-line">
          <span class="list-jp">${escHtml(jp)}</span>
          ${showReading ? `<span class="list-reading">${escHtml(item.reading)}</span>` : ''}
        </div>
        <div class="list-de">${escHtml(de)}</div>
      </div>
      ${speakBtnHtml}${badge}${clickHandler ? '<span class="list-chevron">▼</span>' : ''}
    </div>
    <div class="list-row-detail" data-tab="${escHtml(tab)}"></div>
  </div>`;
}

function renderListTab(tab) {
  document.getElementById('list-tabs').classList.remove('is-searching-all');
  let items = getItemsForTab(tab);

  if (listSearchQuery) {
    const q = listSearchQuery.toLowerCase();
    items = items.filter(item => matchesSearch(item, q));
  }

  const listContent = document.getElementById('list-content');

  if (items.length === 0) {
    listContent.innerHTML = `<div class="list-no-results">Keine Ergebnisse für „${escHtml(listSearchQuery)}"</div>`;
    return;
  }

  listContent.innerHTML = items.map(item => renderListRow(item, tab, 'toggleListRow(this.parentElement)', '', '')).join('');
  // Frischer Inhalt startet oben — sonst bleibt der alte scrollTop stehen und
  // Such-/Tab-Ergebnisse wirken "abgeschnitten" (erste Treffer über dem Fold).
  listContent.scrollTop = 0;

  if (pendingExpandKey) {
    const row = listContent.querySelector(`[data-item-key="${pendingExpandKey}"]`);
    if (row) {
      toggleListRow(row);
      // Nur .list-content scrollen — scrollIntoView nudgt auch Window/äußere
      // Container und verschiebt damit sichtbar den Listen-Header (iOS).
      const scroller = document.getElementById('list-content');
      scroller.scrollTop += row.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    }
    pendingExpandKey = '';
  }
}

function renderSearchAllTabs() {
  document.getElementById('list-tabs').classList.add('is-searching-all');
  const q = listSearchQuery.toLowerCase();
  const exactRows = [];
  const rows = [];

  ['kanji', 'nomen', 'verben', 'adjektive', 'adverbien', 'ausdruecke'].forEach(tab => {
    getItemsForTab(tab)
      .filter(item => matchesSearch(item, q))
      .forEach(item => {
        const badge = `<span class="list-tab-badge">${TAB_LABELS[tab]}</span>`;
        (isExactMatch(item, q) ? exactRows : rows).push(renderListRow(item, tab, 'switchToTabAndExpand(this.parentElement)', `data-source-tab="${tab}"`, badge));
      });
  });

  // Grammar lives in CONCEPTS now (no list tab); a hit opens the full-screen concept detail.
  CONCEPTS
    .filter(c => matchesConcept(c, q))
    .forEach(c => {
      rows.push(renderConceptRow(c, '<span class="list-tab-badge">Konzept</span>'));
    });

  const listContent = document.getElementById('list-content');
  const dictionaryHtml = renderDictionaryResults(q);
  listContent.innerHTML = exactRows.length + rows.length || dictionaryHtml
    ? [...exactRows, ...rows].join('') + dictionaryHtml
    : `<div class="list-no-results">Keine Ergebnisse für „${escHtml(listSearchQuery)}"</div>`;
  listContent.scrollTop = 0;
}

function switchToTabAndExpand(el) {
  const sourceTab = el.dataset.sourceTab;
  const itemKey = el.dataset.itemKey;

  document.querySelectorAll('.list-tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.list-tab[data-list-tab="${sourceTab}"]`).classList.add('active');

  pendingExpandKey = itemKey;
  renderListTab(sourceTab);
}

function toggleListRow(el) {
  const detail = el.querySelector('.list-row-detail');
  const chevron = el.querySelector('.list-chevron');
  // Details erst beim Aufklappen bauen: alle auf einmal wären ~14.000 DOM-Knoten pro Tab.
  if (!detail.innerHTML) {
    const tab = detail.dataset.tab;
    detail.innerHTML = renderListDetail(getItemsForTab(tab).find(item => item.id === el.dataset.itemKey), tab);
  }
  detail.classList.toggle('visible');
  chevron.classList.toggle('open');
  el.querySelector('.list-row-summary').setAttribute('aria-expanded', String(detail.classList.contains('visible')));
}

function showListScreen() {
  showScreen('list');
  loadDictionary();
  listSearchQuery = '';
  const searchEl = document.getElementById('list-search');
  if (searchEl) searchEl.value = '';
  const firstTab = document.querySelector('.list-tab[data-list-tab="kanji"]');
  document.querySelectorAll('.list-tab').forEach(t => t.classList.remove('active'));
  if (firstTab) firstTab.classList.add('active');
  const scroller = document.getElementById('list-tabs');
  if (scroller) scroller.scrollLeft = 0;
  updateTabScrollFades();
  renderListTab('kanji');
}

// ===== CONCEPTS (read-only N5 grammar reference) =====
function renderConceptDetail(c) {
  const usageHtml = c.usage
    ? `<div class="concept-block-label">Wann benutzt man das?</div>
       <div class="concept-usage">${escHtml(c.usage)}</div>`
    : '';

  const formationHtml = c.formation && c.formation.length
    ? `<div class="concept-block-label">Bildung</div>
       <div class="concept-formation">${c.formation.map(f => `
        <div class="concept-rule">
          <span class="concept-rule-from">${escHtml(f.from)}</span>
          <span class="concept-rule-arrow">→</span>
          <span class="concept-rule-to">${escHtml(f.to)}</span>
          ${f.note ? `<span class="concept-rule-note">${escHtml(f.note)}</span>` : ''}
        </div>`).join('')}</div>`
    : '';

  const tableHtml = c.table && c.table.rows && c.table.rows.length
    ? `<div class="concept-block-label">Übersicht</div>
       <table class="concept-table">
        <thead><tr>${c.table.head.map(h => `<th>${escHtml(h)}</th>`).join('')}</tr></thead>
        <tbody>${c.table.rows.map(r => `<tr>${r.map(cell => `<td>${escHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>`
    : '';

  const pitfallHtml = c.pitfall
    ? `<div class="concept-block-label">Häufiger Fehler</div>
       <div class="concept-pitfall">${escHtml(c.pitfall)}</div>`
    : '';

  const examplesHtml = `<div class="concept-block-label">Beispiele</div>
    <div class="concept-examples">${c.examples.map(ex => `
    <div class="concept-example">
      <div class="concept-example-row">
        <div class="list-detail-jp">${escHtml(ex.jp)}</div>
        ${speakBtn(ex.reading || ex.jp, 'btn-speak-example')}
      </div>
      ${ex.reading ? `<div class="sentence-reading">${escHtml(ex.reading)}</div>` : ''}
      <div class="list-detail-de">${escHtml(ex.de)}</div>
    </div>`).join('')}</div>`;

  return `<div class="concept-summary">${escHtml(c.summary)}</div>${usageHtml}${formationHtml}${tableHtml}${pitfallHtml}${examplesHtml}`;
}

function renderConceptRow(c, badgeHtml) {
  // Concept row is two lines: JP title on top, short German gloss (reading) below.
  const glossHtml = c.reading
    ? `<div class="concept-gloss">${escHtml(c.reading)}</div>` : '';
  const badge = badgeHtml || '';
  return `<div class="list-row concept-nav-row">
    <div class="list-row-summary" role="button" tabindex="0" onclick="openConceptDetail('${escHtml(c.id)}')">
      <div class="list-row-main">
        <div class="list-jp-line">
          <span class="list-jp">${escHtml(c.title)}</span>
        </div>
        ${glossHtml}
      </div>
      ${badge}<span class="list-chevron concept-chevron">›</span>
    </div>
  </div>`;
}

function openConceptDetail(id) {
  const c = CONCEPTS.find(x => x.id === id);
  if (!c) return;
  cancelSpeech();
  state.conceptsScrollTop = window.scrollY;
  state.isConceptFromSearch = document.getElementById('screen-list').classList.contains('active');
  state.isConceptFromStory = document.getElementById('screen-story').classList.contains('active');
  state.isConceptFromForms = document.getElementById('screen-verbforms').classList.contains('active');
  showScreen('concept-detail');
  document.getElementById('concept-detail-title').textContent = c.title;
  document.getElementById('concept-detail-content').innerHTML =
    `<div class="concept-detail concept-detail-screen">
      <div class="concept-detail-reading">${escHtml(c.reading || '')}</div>
      ${renderConceptDetail(c)}
    </div>`;
  document.getElementById('concept-detail-content').scrollTop = 0;
  document.getElementById('concept-detail-back-btn').focus();
}

function leaveConceptDetail() {
  cancelSpeech();
  if (state.isConceptFromSearch) { showScreen('list'); return; }
  if (state.isConceptFromForms) { showScreen('verbforms'); window.scrollTo(0, state.conceptsScrollTop || 0); return; }
  if (state.isConceptFromStory) { showScreen('story'); window.scrollTo(0, state.conceptsScrollTop || 0); return; }
  renderConceptsScreen();
  window.scrollTo(0, state.conceptsScrollTop || 0);
}

// Category display order for the Konzepte screen (communicative grouping).
// Kept here (not derived from array order) so grouping is robust regardless of
// how CONCEPTS is sorted in data/concepts.js.
const CONCEPT_ORDER = [
  "Grundlagen",
  "Partikel",
  "Adjektive & Adverbien",
  "Verbformen & Zeiten",
  "Bitten, Vorschläge & Ratschläge",
  "Wünsche, Absichten & Entscheidungen",
  "Vergleiche & Grad",
  "Gründe & Verbindungen",
  "Geben, Erfahrung & Veränderung",
  "Zeit, Menge & Bewegung",
];

function renderConceptsScreen() {
  showScreen('concepts');
  cancelSpeech();

  const byCat = new Map();
  CONCEPTS.forEach(c => {
    if (!byCat.has(c.category)) byCat.set(c.category, []);
    byCat.get(c.category).push(c);
  });
  const cats = [
    ...CONCEPT_ORDER.filter(k => byCat.has(k)),
    ...[...byCat.keys()].filter(k => !CONCEPT_ORDER.includes(k)),
  ];

  const html = [`<button type="button" class="verbforms-entry" data-verb-forms="">
    <span><strong>Alle Verbformen</strong><br>Was jede Form ausdrückt und wie die drei Gruppen sie bilden</span><span aria-hidden="true">›</span></button>`];
  cats.forEach(cat => {
    html.push(`<div class="concept-category">${escHtml(cat)}</div>`);
    byCat.get(cat).forEach(c => html.push(renderConceptRow(c)));
  });
  document.getElementById('concepts-content').innerHTML = html.join('');
}

// ===== ALLE VERBFORMEN =====
// Nachschlageseite: jede Form mit Bedeutung, Gegenüber und Bildung, für ein Verb des Decks
// oder für je ein Beispiel der drei Gruppen.
const VERB_EXAMPLES = ['飲む', '食べる', 'する'];
const verbForWord = item => getItemsForTab('verben').find(v => v.word === item.word && v.reading === item.reading);
const verbFormsBtn = item => `<button type="button" class="verbforms-link" data-verb-forms="${escHtml(item.word)}">Alle Formen von ${escHtml(item.word)} ansehen</button>`;

function openVerbForms(word) {
  cancelSpeech();
  state.verbFormsFrom = document.querySelector('.screen.active').id.replace('screen-', '');
  state.verbFormsScrollTop = window.scrollY;
  const verbs = getItemsForTab('verben');
  const byGroup = group => verbs.filter(v => drillForms(v)?.group === group);
  const select = document.getElementById('verbforms-select');
  select.innerHTML = `<option value="">${VERB_EXAMPLES.join(' · ')} (ein Beispiel je Gruppe)</option>` + DRILL_GROUPS.map(g => `
    <optgroup label="Gruppe ${g.group} (${g.name})">${byGroup(g.group).map(v =>
      `<option value="${escHtml(v.word)}">${escHtml(v.word)} (${escHtml(v.reading)}) – ${escHtml(v.meaning)}</option>`).join('')}</optgroup>`).join('');
  select.value = word;
  renderVerbForms(word);
  showScreen('verbforms');
}

function leaveVerbForms() {
  cancelSpeech();
  if (state.verbFormsFrom === 'concepts') renderConceptsScreen();
  else showScreen(state.verbFormsFrom);
  window.scrollTo(0, state.verbFormsScrollTop || 0);
}

function renderVerbForms(word) {
  const verbs = getItemsForTab('verben');
  const shown = (word ? [word] : VERB_EXAMPLES).map(w => drillForms(verbs.find(v => v.word === w)));
  const introHtml = word ? `<p class="drill-group-note">${escHtml(shown[0].groupNote)}</p>` : `
    <div class="concept-block-label">So erkennst du die Gruppe</div>
    <ol class="verbforms-steps">
      <li><strong>する oder 来る</strong>, auch am Wortende (勉強する)? Gruppe 3.</li>
      <li><strong>Endet nicht auf る</strong> (飲む, 書く, 買う)? Immer Gruppe 1.</li>
      <li><strong>Vor る steht a, u oder o</strong> (分かる, 作る, 乗る)? Immer Gruppe 1.</li>
      <li><strong>Vor る steht i oder e</strong> (起きる, 食べる)? Fast immer Gruppe 2. Ausnahmen in Gruppe 1: ${verbs.filter(v => /Ausnahme: Vor る/.test(drillForms(v)?.groupNote)).map(v => escHtml(v.word)).join(', ')}.</li>
    </ol>`;
  const blocksHtml = VERB_FORMS.map(form => {
    const rows = shown.map(forms => ({ forms, field: form.key === 'dict' ? { ...forms.given, rule: '' } : forms.fields.find(f => f.key === form.key) }))
      .filter(r => r.field);
    if (!rows.length) return '';
    return `<section class="verbform">
      <h3 class="verbform-title" lang="ja">${escHtml(form.label)}</h3>
      <div class="verbform-says">${escHtml(form.says)} <span class="verbform-example">飲む: „${escHtml(form.example)}“</span></div>
      <div class="verbform-register">${escHtml(form.register)}</div>
      ${rows.map(({ forms, field }) => `<div class="verbform-row">
        <span class="verbform-group" aria-label="Gruppe ${forms.group}">${forms.group}</span>
        <span class="verbform-main"><span class="verbform-word" lang="ja">${escHtml(field.word)}</span>
          <span class="drill-solution-reading" lang="ja">${escHtml(field.reading)}</span>
          ${field.rule ? `<span class="verbform-rule">${escHtml(field.rule)}</span>` : ''}</span>
        ${speakBtn(field.reading.split('／')[0], 'btn-speak-word')}
      </div>`).join('')}
      ${form.concept ? `<button type="button" class="verbforms-link" onclick="openConceptDetail('${form.concept}')">Mehr dazu mit Beispielen</button>` : ''}
    </section>`;
  }).join('');
  document.getElementById('verbforms-content').innerHTML = introHtml + blocksHtml;
}

// ===== GESCHICHTEN =====
// Bildfolge aus data/stories.js: Bild (scenes.js), darunter die Zeilen. Jede Figur hat ihre eigene Stimmhöhe.
const STORY_VOICES = {
  biji: { pitch: 1, name: 'ビジー' },
  mariko: { pitch: 1.3, name: 'マリコ' },
  geenen: { pitch: 0.6, name: 'ゲーネン' },
  maehner: { pitch: 0.8, name: 'メーナー' },
  braun: { pitch: 1.2, name: 'ブラウン' },
  nakayama: { pitch: 0.75, name: '中山' },
};
const isStorySlow = () => localStorage.getItem(STORY_SLOW_KEY) === '1';
const storyVoice = who => STORY_VOICES[who || 'biji'] || STORY_GUESTS[who];
let openStory = null;
let storyPlayback = null;   // Kennung des laufenden Vorlesens; null = steht

function loadStoryProgress() {
  try {
    const all = JSON.parse(localStorage.getItem(STORIES_KEY)) || {};
    // Neu geschriebene Fälle beginnen von vorn, die alten Antworten passen nicht mehr
    const isCurrent = id => (all[id].edition || 1) === (STORIES.find(s => s.id === id)?.edition || 1);
    return Object.fromEntries(Object.entries(all).filter(([id]) => isCurrent(id)));
  } catch { return {}; }
}
function saveStoryProgress(id, changes) {
  const all = loadStoryProgress();
  const edition = STORIES.find(s => s.id === id)?.edition;
  localStorage.setItem(STORIES_KEY, JSON.stringify({ ...all, [id]: { ...all[id], ...changes, edition } }));
}
const hasNewChapter = (story, { isDone, chapters = 0 } = {}) => !isDone && openChapters(story) > chapters;

// Punkt am Tab, solange ein freigeschaltetes Kapitel ungelesen ist
function updateStoryBadge() {
  const progress = loadStoryProgress();
  const hasNews = STORIES.some(s => hasNewChapter(s, progress[s.id]));
  document.getElementById('stories-badge').hidden = !hasNews;
}

function storyStatus(story, progress = {}) {
  const { isDone, chapters = 0 } = progress;
  const total = chapterStarts(story).length;
  if (isDone) return 'Gelesen';
  if (!chapters) return 'Neu';
  if (hasNewChapter(story, progress)) return `Kapitel ${chapters + 1} von ${total} wartet`;
  return chapters < total ? 'Morgen geht es weiter' : 'Angefangen';
}
const storyAnswers = story => loadStoryProgress()[story.id]?.answers || {};

function renderStoriesScreen() {
  showScreen('stories');
  cancelSpeech();
  const progress = loadStoryProgress();
  document.getElementById('stories-content').innerHTML = STORIES.filter(s => openChapters(s) > 0).reverse().map(s => `<button class="story-card" type="button" data-story="${escHtml(s.id)}">
      <span class="story-card-cover" aria-hidden="true">${STORY_COVERS[s.cover]()}</span>
      <span class="story-card-main">
        <span class="story-card-meta">${escHtml(s.number)} · ${storyStatus(s, progress[s.id])}</span>
        <span class="story-card-title" lang="ja">${storyHtml(s.title)}</span>
        <span class="story-card-de">${escHtml(s.titleDe)}</span>
        <span class="story-card-teaser">${escHtml(s.teaser)}</span>
      </span>
    </button>`).join('') + notebookHtml(progress);
}

// Steckbriefe aus Bijis Sicht (data/characters.js); sie wachsen mit jedem gelesenen Fall
function notebookHtml(progress) {
  const cards = knownCharacters(CHARACTERS, id => progress[id]?.isDone).map(({ id, name, role, roleDe, facts, ...drawing }) => {
    const isPerson = Boolean(FIGURES[id]);
    return `<details class="profile">
      <summary>
        <span class="story-avatar" aria-hidden="true">${isPerson ? headSvg(id, { face: drawing.face }) : STORY_GUESTS[id].head()}</span>
        <span class="profile-name"><b lang="ja">${storyHtml(name)}</b><span lang="ja">${storyHtml(role)}</span><small>${escHtml(roleDe)}</small></span>
      </summary>
      <div class="profile-body">
        <div class="figure-tile">${isPerson ? figureSvg(id, { ...drawing, indoors: true }) : catSvg('left')}</div>
        <ul>${facts.map(f => `<li><span lang="ja">${storyHtml(f.jp)}</span><small>${escHtml(f.de)}</small></li>`).join('')}</ul>
      </div>
    </details>`;
  }).join('');
  return `<section class="notebook">
    <h3>Bijis Notizbuch</h3>
    <p>Wer ist wer? Nach jedem gelesenen Fall schreibt Biji etwas dazu. Ob alles stimmt, ist eine andere Frage.</p>
    ${cards}
  </section>`;
}

function showStory(id) {
  openStory = STORIES.find(s => s.id === id);
  if (!openStory) return;
  document.getElementById('story-number').textContent = openStory.number;
  const { chapters = 0, isDone } = loadStoryProgress()[id] || {};
  renderStoryContent();
  showScreen('story');
  // Wer weiterliest, landet beim ersten neuen Kapitel, sonst bei der offenen Frage
  if (!chapters || isDone) return;
  const chapter = document.querySelectorAll('#story-content .story-chapter')[chapters];
  if (chapter) chapter.scrollIntoView();
  else document.querySelector('.story-quiz:has(.story-option:enabled)')?.scrollIntoView({ block: 'center' });
}

const SPEAKER_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg>';

const conceptChip = id => {
  const c = CONCEPTS.find(x => x.id === id);
  return c ? `<button type="button" class="story-concept" data-concept="${escHtml(id)}" aria-label="Grammatik erklären: ${escHtml(c.title)}">${escHtml(c.title)}</button>` : '';
};

// Eingesprochene Zeile; fehlt der Clip, liest die Stimme des Geräts mit der Stimmhöhe der Figur
const storyLineKey = line => `${line.who || 'biji'}|${line.say || storyText(line.jp)}`;
const storyClip = key => STORY_AUDIO[openStory.id]?.clips[key];
// Fassung im eingestellten Tempo: { file, starts }
function storyRecording(key) {
  const { file, starts } = storyClip(key)[isStorySlow() ? 'slow' : 'normal'];
  return { file: `geschichten/${file}`, starts };
}
function speakStoryLine(button, onEnd) {
  const { clip, speak, pitch } = button.dataset;
  const tempo = isStorySlow() ? SLOW_TEMPO : 1;
  const speakLive = () => speakViaTTS(speak, { pitch: Number(pitch), tempo, onEnd });
  if (!clip) { speakLive(); return; }
  const { file, starts } = storyRecording(clip);
  const words = button.closest('.story-bubble').querySelectorAll('.story-spoken');
  const onTime = seconds => {
    const current = seconds === null ? -1 : starts.findLastIndex(start => start <= seconds);
    words.forEach(el => el.classList.toggle('is-now', Number(el.dataset.at) === current));
  };
  playClip(file, { onEnd, onFail: speakLive, onTime });
}

function storyLineHtml(line) {
  const voice = storyVoice(line.who);
  const key = storyLineKey(line);
  const clip = storyClip(key);
  const avatar = !line.who ? '' : `<span class="story-avatar" aria-hidden="true">${STORY_GUESTS[line.who]?.head({ face: 'happy' }) ?? headSvg(line.who, { face: 'happy' })}</span>`;
  return `<div class="story-line ${line.who ? `story-line--talk story-line--${line.who}` : 'story-line--tell'}${line.loud ? ' story-line--loud' : ''}">
    ${avatar}
    <div class="story-bubble">
      ${line.who ? `<span class="story-who" lang="ja">${voice.name}</span>` : ''}
      <p class="story-jp" lang="ja">${clip ? spokenHtml(line.jp, clip.words) : storyHtml(line.jp)}</p>
      <p class="story-de" hidden>${escHtml(line.de)}</p>
      <div class="story-line-tools">
        <button type="button" class="story-mini" data-speak="${escHtml(line.say || storyText(line.jp))}" data-pitch="${voice.pitch}"${clip ? ` data-clip="${escHtml(key)}"` : ''} aria-label="Zeile vorlesen">${SPEAKER_ICON}</button>
        <button type="button" class="story-mini" data-translate aria-expanded="false" aria-label="Übersetzung">DE</button>
        ${line.concept ? conceptChip(line.concept) : ''}
      </div>
    </div>
  </div>`;
}

const clueHtml = ({ jp, de }) => `<span lang="ja">${storyHtml(jp)}</span><span class="story-clue-de">${escHtml(de)}</span>`;

function storyQuizHtml(quiz, index, answers) {
  const answer = answers[index];
  const isAnswered = answer !== undefined;
  const shown = quiz.picture && openStory.parts.slice(0, index).findLast(p => p.scene === quiz.picture);
  const options = quiz.options.map((o, i) => {
    const mark = !isAnswered ? '' : quiz.isGuess ? (i === answer ? ' is-chosen' : '') : o.isRight ? ' is-right' : i === answer ? ' is-wrong' : '';
    if (quiz.scene) {
      const [x, y, radius] = o.spot;
      const at = `left:${(x - radius) / SCENE_WIDTH * 100}%;top:${(y - radius) / SCENE_HEIGHT * 100}%;width:${radius * 200 / SCENE_WIDTH}%`;
      return `<button type="button" class="story-option story-spot${mark}" style="${at}" data-quiz="${index}" data-option="${i}" aria-label="${escHtml(storyText(o.jp))}"${isAnswered ? ' disabled' : ''}></button>`;
    }
    return `<button type="button" class="story-option${mark}" lang="ja" data-quiz="${index}" data-option="${i}"${isAnswered ? ' disabled' : ''}>${storyHtml(o.jp)}</button>`;
  }).join('');
  const result = !isAnswered ? '' : quiz.isGuess ? '<div class="story-result" role="status"><strong>Notiert.</strong> Mal sehen, ob du recht behältst.</div>' : `<div class="story-result" role="status">
    <strong>${quiz.options[answer].isRight ? 'Richtig.' : 'Nicht ganz.'}</strong> ${escHtml(quiz.explanation)}
    ${quiz.clue ? `<div class="story-clue"><small>Für die Fallakte</small>${clueHtml(quiz.clue)}</div>` : ''}
    ${quiz.concept ? `<div class="story-line-tools">${conceptChip(quiz.concept)}</div>` : ''}
  </div>`;
  return `<section class="story-quiz" id="story-quiz-${index}">
    <div class="story-quiz-label">${escHtml(quiz.label)}</div>
    <p class="story-quiz-question" lang="ja">${storyHtml(quiz.question)}</p>
    <p class="story-quiz-de">${escHtml(quiz.questionDe)}</p>
    ${shown ? `<div class="story-picture story-reminder">${sceneSvg(shown)}</div>` : ''}
    ${quiz.isGuess ? `<div class="story-file"><b>Deine Fallakte</b><ol>${storyClues(openStory, answers, index).map(c => `<li>${clueHtml(c)}</li>`).join('')}</ol></div>` : ''}
    ${quiz.scene ? `<div class="story-picture story-search">${sceneSvg(quiz)}${options}</div>${isAnswered ? '' : '<p class="story-search-miss" role="status"></p>'}` : `<div class="story-options">${options}</div>`}
    ${result}
  </section>`;
}

const storyVerdictHtml = ({ jp, verdict, isRight }) => `<section class="story-quiz story-verdict">
    <div class="story-quiz-label">Dein Verdacht</div>
    <p class="story-quiz-question" lang="ja">„${storyHtml(jp)}“</p>
    <div class="story-result"><strong>${isRight ? 'Fall gelöst.' : 'Falsche Fährte.'}</strong> ${escHtml(verdict)}</div>
  </section>`;

function storyPartHtml(part, index, answers) {
  if (part.heading) return `<h3 class="story-chapter"><span lang="ja">${storyHtml(part.heading)}</span><small>${escHtml(part.de)}</small></h3>`;
  if (part.quiz) return storyQuizHtml(part.quiz, index, answers);
  if (part.verdict) return storyVerdictHtml(storyGuess(openStory, answers, part.verdict));
  return `<section class="story-panel">${part.scene ? `<div class="story-picture">${sceneSvg(part)}</div>` : ''}${part.lines.map(storyLineHtml).join('')}</section>`;
}

const detectiveRank = share => (share >= 0.9 ? 'Mariko nickt dir zu.' : share >= 0.6 ? 'Gute Spürnase. Mariko hebt eine Augenbraue.' : 'Biji ist sehr zufrieden mit dir. Mariko eher nicht.');

function storyEndHtml(story, answers) {
  const { right, total } = storyScore(story, answers);
  const words = storyWords(story).map(w => `<li><span lang="ja"><b>${escHtml(w.word)}</b>${w.kana === w.word ? '' : ` ${escHtml(w.kana)}`}</span><span>${escHtml(w.meaning)}</span></li>`).join('');
  return `<div class="story-end">
    <div class="story-end-mark" lang="ja">おわり</div>
    <p class="story-end-score">${right} von ${total} Fragen richtig<br>${detectiveRank(right / total)}</p>
    <h3>Was dahintersteckt</h3>
    ${story.notes.map(n => `<div class="story-note"><b lang="ja">${storyHtml(n.jp)}</b><p>${escHtml(n.de)}</p></div>`).join('')}
    <details class="story-words"><summary>Wörter der Geschichte</summary><ul>${words}</ul></details>
    <button type="button" class="done-btn done-btn--primary" id="story-home-btn">Zu den Geschichten</button>
    <button type="button" class="done-btn" id="story-restart-btn">Noch einmal von vorn</button>
  </div>`;
}

// Was unter den sichtbaren Teilen steht: nichts bei offener Frage, sonst das Ende oder der Hinweis auf morgen
function storyFooterHtml(story, answers) {
  const count = visibleParts(story, answers);
  if (story.parts.slice(0, count).some((p, i) => p.quiz && answers[i] === undefined)) return '';
  if (count === story.parts.length) return storyEndHtml(story, answers);
  return `<div class="story-next">
    <div class="story-end-mark" lang="ja">つづく</div>
    <p>Kapitel ${openChapters(story) + 1} von ${chapterStarts(story).length} erscheint morgen.</p>
  </div>`;
}

function markChaptersSeen(story, answers) {
  const count = visibleParts(story, answers);
  saveStoryProgress(story.id, { chapters: chapterStarts(story).filter(i => i < count).length });
}

function renderStoryContent() {
  const answers = storyAnswers(openStory);
  const count = visibleParts(openStory, answers);
  const el = document.getElementById('story-content');
  el.classList.toggle('no-furigana', localStorage.getItem(FURIGANA_OFF_KEY) === '1');
  el.innerHTML = `<div class="story-title"><h1 lang="ja">${storyHtml(openStory.title)}</h1><p>${escHtml(openStory.titleDe)}</p></div>
    ${openStory.parts.slice(0, count).map((p, i) => storyPartHtml(p, i, answers)).join('')}
    ${storyFooterHtml(openStory, answers)}`;
  const credits = STORY_AUDIO[openStory.id]?.credits;
  document.getElementById('story-credits').textContent = credits ? `Stimmen: ${credits.join(', ')}` : '';
  markChaptersSeen(openStory, answers);
  const furigana = document.getElementById('story-furigana-btn');
  furigana.setAttribute('aria-pressed', String(!el.classList.contains('no-furigana')));
  document.getElementById('story-slow-btn').setAttribute('aria-pressed', String(isStorySlow()));
}

// Neue Teile kommen unten dazu; was schon gelesen ist, bleibt samt aufgeklappter Übersetzungen stehen.
function answerStoryQuiz(index, option) {
  const answers = { ...storyAnswers(openStory), [index]: option };
  if (Object.hasOwn(storyAnswers(openStory), index)) return;
  // Wer noch einmal von vorn liest, hat den Fall trotzdem schon gelesen
  const isDone = loadStoryProgress()[openStory.id]?.isDone || openStory.parts.every((p, i) => !p.quiz || answers[i] !== undefined);
  saveStoryProgress(openStory.id, { answers, isDone });
  const count = visibleParts(openStory, answers);
  const html = openStory.parts.slice(index + 1, count).map((p, i) => storyPartHtml(p, index + 1 + i, answers)).join('');
  document.getElementById(`story-quiz-${index}`).outerHTML = storyQuizHtml(openStory.parts[index].quiz, index, answers) + html + storyFooterHtml(openStory, answers);
  markChaptersSeen(openStory, answers);
}

function showStoryGloss(button) {
  const { word, kana, meaning } = button.dataset;
  const el = document.getElementById('story-gloss');
  el.innerHTML = `<div class="story-gloss-text"><b lang="ja">${escHtml(word)}</b>${kana === word ? '' : ` <span lang="ja">${escHtml(kana)}</span>`}<div>${escHtml(meaning)}</div></div>
    <button type="button" class="story-mini" data-speak="${escHtml(kana)}" aria-label="Aussprache anhören">${SPEAKER_ICON}</button><button type="button" class="story-mini" id="story-gloss-close" aria-label="Schließen">×</button>`;
  el.classList.remove('hidden');
}

// ===== Vorlesen am Stück =====
function setStoryPlayButton(icon, label) {
  const button = document.getElementById('story-play-btn');
  button.textContent = icon;
  button.setAttribute('aria-label', label);
}

function stopStoryPlayback() {
  if (!storyPlayback) return;
  storyPlayback = null;
  cancelSpeech();
  document.querySelectorAll('.story-line.is-spoken').forEach(el => el.classList.remove('is-spoken'));
  setStoryPlayButton('▶', 'Vorlesen');
}

// Beginnt bei der obersten Zeile, die gerade zu sehen ist, und läuft bis zur nächsten Frage
function startStoryPlayback() {
  const top = document.querySelector('.story-header').getBoundingClientRect().bottom;
  const lines = [...document.querySelectorAll('#story-content .story-line')];
  const from = lines.findIndex(l => l.getBoundingClientRect().top >= top - 4);
  if (from < 0) return;
  const run = storyPlayback = {};
  setStoryPlayButton('■', 'Vorlesen stoppen');
  const play = i => {
    if (storyPlayback !== run) return;
    lines[i - 1]?.classList.remove('is-spoken');
    const isPanelEnd = i > from && !lines[i - 1].nextElementSibling;
    if (!lines[i] || (isPanelEnd && lines[i - 1].closest('.story-panel').nextElementSibling?.matches('.story-quiz:not(.story-verdict)'))) { stopStoryPlayback(); return; }
    lines[i].classList.add('is-spoken');
    const { bottom, top: lineTop } = lines[i].getBoundingClientRect();
    if (bottom > window.innerHeight - 20 || lineTop < top) lines[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
    speakStoryLine(lines[i].querySelector('[data-speak]'), () => play(i + 1));
    const next = lines[i + 1]?.querySelector('[data-clip]');   // schon laden, damit keine Pause entsteht
    if (next) loadClip(storyRecording(next.dataset.clip).file).catch(() => {});
  };
  play(from);
}

function initStoryEvents() {
  // Die App bleibt oft über Nacht offen: neues Kapitel beim Zurückkehren zeigen
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (document.querySelector('#screen-story.active .story-next')) renderStoryContent();
    if (document.querySelector('#screen-stories.active')) renderStoriesScreen();
    renderHomeStory();
    updateStoryBadge();
  });
  document.getElementById('stories-back-btn').addEventListener('click', renderHome);
  document.getElementById('story-back-btn').addEventListener('click', renderStoriesScreen);
  document.getElementById('home-story').addEventListener('click', e => showStory(e.currentTarget.dataset.story));
  document.getElementById('stories-content').addEventListener('click', e => {
    const card = e.target.closest('[data-story]');
    if (card) showStory(card.dataset.story);
  });
  const playBtn = document.getElementById('story-play-btn');
  playBtn.hidden = !window.speechSynthesis && !window.AudioContext;
  playBtn.addEventListener('click', () => (storyPlayback ? stopStoryPlayback() : startStoryPlayback()));
  document.getElementById('story-furigana-btn').addEventListener('click', e => {
    const isOff = document.getElementById('story-content').classList.toggle('no-furigana');
    localStorage.setItem(FURIGANA_OFF_KEY, isOff ? '1' : '0');
    e.currentTarget.setAttribute('aria-pressed', String(!isOff));
  });
  // Gilt ab der nächsten Zeile; eine laufende wird nicht unterbrochen
  document.getElementById('story-slow-btn').addEventListener('click', e => {
    const isSlow = !isStorySlow();
    localStorage.setItem(STORY_SLOW_KEY, isSlow ? '1' : '0');
    e.currentTarget.setAttribute('aria-pressed', String(isSlow));
  });
  document.getElementById('story-gloss').addEventListener('click', e => {
    if (e.target.closest('#story-gloss-close')) document.getElementById('story-gloss').classList.add('hidden');
  });
  document.getElementById('story-content').addEventListener('click', e => {
    const option = e.target.closest('[data-option]');
    if (option) { answerStoryQuiz(Number(option.dataset.quiz), Number(option.dataset.option)); return; }
    const search = e.target.closest('.story-search');   // daneben getippt kostet nichts
    if (search?.nextElementSibling?.matches('.story-search-miss')) { search.nextElementSibling.textContent = 'Hier ist nichts Auffälliges. Such weiter.'; return; }
    const word = e.target.closest('.story-word');
    if (word) { showStoryGloss(word); return; }
    const concept = e.target.closest('[data-concept]');
    if (concept) { openConceptDetail(concept.dataset.concept); return; }
    const translate = e.target.closest('[data-translate]');
    if (translate) {
      const de = translate.closest('.story-bubble').querySelector('.story-de');
      de.hidden = !de.hidden;
      translate.setAttribute('aria-expanded', String(!de.hidden));
      return;
    }
    if (e.target.closest('#story-home-btn')) renderStoriesScreen();
    if (e.target.closest('#story-restart-btn')) {
      saveStoryProgress(openStory.id, { answers: {}, isDone: true });
      renderStoryContent();
      window.scrollTo(0, 0);
    }
  });
}

// ===== EVENTS =====
function initEvents() {
  // Delegated audio: capture phase so tapping a 🔊 button doesn't also flip the
  // card or toggle the list row it sits inside.
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-speak]');
    if (!el) return;
    e.stopPropagation();
    stopStoryPlayback();
    if (el.dataset.pitch) speakStoryLine(el);
    else speakJapanese(el.dataset.speak);
  }, true);

  // Alle Verbformen
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-verb-forms]');
    if (btn) openVerbForms(btn.dataset.verbForms);
  });
  document.getElementById('verbforms-back-btn').addEventListener('click', leaveVerbForms);
  document.getElementById('verbforms-select').addEventListener('change', e => renderVerbForms(e.target.value));

  // Start modal: Umfang (nur Durchkonjugieren bei Verben)
  document.querySelectorAll('#modal-scope-toggle .mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.scope = btn.dataset.scope;
      setActive('#modal-scope-toggle .mode-btn', b => b === btn);
    });
  });

  // Gruppe per Taste 1–3 wählen
  document.addEventListener('keydown', e => {
    if (!/^[123]$/.test(e.key) || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (!document.getElementById('screen-session').classList.contains('active') || state.mode !== 'drill') return;
    const btn = document.querySelector(`#drill-panel .group-btn[data-verb-group="${e.key}"]:enabled`);
    if (!btn) return;
    e.preventDefault(); // sonst landet die Ziffer im ersten Feld, das gleich den Fokus bekommt
    btn.click();
  });

  document.addEventListener('keydown', e => {
    if (!e.target.matches('.list-row-summary') || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.target.click();
  });

  // Deck cards open the start modal directly.
  document.querySelectorAll('.deck-card').forEach(card => {
    card.addEventListener('click', () => openStartModal(card.dataset.deck));
  });

  // Audio toggle in the session topbar: mutes only the auto-speak on flip.
  const audioBtn = document.getElementById('audio-toggle');
  const renderAudioToggle = () => {
    const off = isAudioOff();
    audioBtn.textContent = off ? '🔇' : '🔊';
    audioBtn.classList.toggle('off', off);
    audioBtn.setAttribute('aria-pressed', String(!off));
  };
  audioBtn.addEventListener('click', () => {
    if (isAudioOff()) localStorage.removeItem(AUDIO_OFF_KEY);
    else {
      localStorage.setItem(AUDIO_OFF_KEY, '1');
      cancelSpeech();
    }
    renderAudioToggle();
  });
  renderAudioToggle();

  // Start modal: close (×, backdrop, Esc), trap Tab while open
  document.getElementById('start-modal-close').addEventListener('click', dismissStartModal);
  document.getElementById('start-modal').addEventListener('click', e => {
    if (e.target.id === 'start-modal') dismissStartModal();
  });
  document.getElementById('start-modal').addEventListener('keydown', trapModalTab);

  // Start modal: Thema (nur „Sätze“)
  document.querySelectorAll('#modal-topic-toggle .mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.pendingDeck = btn.dataset.topic;
      syncTopicToggle();
    });
  });

  // Start modal: direction toggle
  document.querySelectorAll('#start-modal .dir-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setActive('#start-modal .dir-btn', b => b === btn);
      state.direction = btn.dataset.dir;
    });
  });

  // Start modal: form toggle (nur Verben — Wörterbuchform vs. ます-Form)
  document.querySelectorAll('#modal-form-toggle .mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setActive('#modal-form-toggle .mode-btn', b => b === btn);
      state.form = btn.dataset.form;
    });
  });

  // Start modal: count toggle
  document.querySelectorAll('#start-modal .count-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setActive('#start-modal .count-btn', b => b === btn);
      state.roundSize = parseInt(btn.dataset.count);
    });
  });

  // Start modal: Start button
  document.getElementById('modal-start-btn').addEventListener('click', () => {
    const deck = state.pendingDeck;
    if (!deck) return;
    if (COMPARE_DECKS[deck]) localStorage.setItem(SENTENCE_TOPIC_KEY, deck);
    saveModalPrefs(deck, state.mode, state.direction, state.roundSize, state.form, state.drillGroups);
    closeStartModal();
    startSession(deck, state.direction);
  });

  // Flip button
  document.getElementById('flip-btn').addEventListener('click', () => { if (!isFreshCard()) flipCard(); });

  // MC "Weiter" — advance after an answer is revealed
  document.getElementById('mc-continue-btn').addEventListener('click', advanceCard);

  // Durchkonjugieren: derselbe Button prüft erst und geht dann weiter.
  document.getElementById('drill-btn').addEventListener('click', () => {
    if (state.drillChecked) {
      if (Date.now() - state.drillCheckedAt < DRILL_ADVANCE_GUARD_MS) return;
      advanceDrill();
    } else if (!isFreshCard()) checkDrill();
  });

  // Flashcard click / Enter to flip (MC flips itself after an answer)
  const flashcardEl = document.getElementById('flashcard');
  flashcardEl.addEventListener('click', () => {
    if (state.mode === 'mc' || isFreshCard()) return;
    if (!state.flipped) flipCard();
  });
  flashcardEl.addEventListener('keydown', e => {
    if (state.mode === 'mc') return;
    if (e.key === 'Enter' && !state.flipped) { e.preventDefault(); flipCard(); }
  });

  // Rating buttons
  document.querySelectorAll('.rating-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      rateCard(parseInt(btn.dataset.rating));
    });
  });

  // Back button
  document.getElementById('back-btn').addEventListener('click', () => {
    cancelSpeech();
    renderHome();
  });

  // Done buttons
  document.getElementById('done-home-btn').addEventListener('click', () => {
    renderHome();
  });

  document.getElementById('done-again-btn').addEventListener('click', () => {
    if ((state.caughtUp || state.freePractice) && state.lastDeck) { startFreeRound(state.lastDeck); return; }
    if (state.lastDeck) startSession(state.lastDeck, state.direction);
    else renderHome();
  });

  // Onboarding panel: dismiss (Los geht's / ×)
  document.getElementById('onboard-start').addEventListener('click', dismissOnboard);
  document.getElementById('onboard-close').addEventListener('click', dismissOnboard);

  // Bottom nav
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      switch (tab.dataset.nav) {
        case 'home':     renderHome(); break;
        case 'stories':  renderStoriesScreen(); break;
        case 'list':     showListScreen(); break;
        case 'concepts': renderConceptsScreen(); break;
      }
    });
  });
  document.getElementById('concepts-back-btn').addEventListener('click', () => {
    cancelSpeech();
    renderHome();
  });
  document.getElementById('concept-detail-back-btn').addEventListener('click', leaveConceptDetail);
  initStoryEvents();
  window.addEventListener('popstate', handlePopState);

  // List back button
  document.getElementById('list-back-btn').addEventListener('click', () => renderHome());

  // List search
  const listSearchEl = document.getElementById('list-search');
  if (listSearchEl) {
    listSearchEl.addEventListener('input', e => {
      listSearchQuery = e.target.value.trim();
      if (listSearchQuery) {
        renderSearchAllTabs();
      } else {
        const activeTab = document.querySelector('.list-tab.active');
        renderListTab(activeTab ? activeTab.dataset.listTab : 'kanji');
      }
    });
  }

  // List tabs
  document.querySelectorAll('.list-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.list-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      tab.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      renderListTab(tab.dataset.listTab);
    });
  });

  const tabScroller = document.getElementById('list-tabs');
  if (tabScroller) {
    const wrap = tabScroller.parentElement;
    updateTabScrollFades = () => {
      const max = tabScroller.scrollWidth - tabScroller.clientWidth;
      wrap.classList.toggle('can-scroll-left', tabScroller.scrollLeft > 1);
      wrap.classList.toggle('can-scroll-right', tabScroller.scrollLeft < max - 1);
    };
    tabScroller.addEventListener('scroll', updateTabScrollFades, { passive: true });
    window.addEventListener('resize', updateTabScrollFades);
    updateTabScrollFades();
  }

  // iOS/WebKit: the fixed tabbar's backdrop-filter layer can survive a
  // rotation as a stale snapshot in the old orientation's width — after
  // landscape → portrait only the leftmost tab stays visible. Re-inserting
  // the bar after the rotation settles forces a fresh layout + layer.
  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      const bar = document.getElementById('tabbar');
      if (!bar) return;
      bar.style.display = 'none';
      void bar.offsetHeight;
      bar.style.display = '';
    }, 350);
  });

  // Android verkleinert die Seite, sobald die Tastatur aufgeht — das Feld bleibt im Bild.
  window.addEventListener('resize', () => {
    if (document.activeElement.matches('.drill-input')) document.activeElement.scrollIntoView({ block: 'nearest' });
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    const modal = document.getElementById('start-modal');
    if (modal && !modal.classList.contains('hidden')) {
      if (e.key === 'Escape') { dismissStartModal(); return; }
      return;
    }

    const screen = document.querySelector('.screen.active');
    if (!screen) return;

    if (screen.id === 'screen-session') {
      // Im Drill tippt man in Felder: Leertaste und Ziffern gehören dem Eingabefeld.
      // Enter übernehmen die Felder bzw. der fokussierte Button selbst.
      if (isTypingMode(state.mode)) {
        // Escape gehört im Eingabefeld der IME (Umwandlung abbrechen) bzw. dem Feld selbst;
        // zum Verlassen gibt es den Zurück-Button.
        if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229
            && !(e.target.closest && e.target.closest('.drill-input'))) renderHome();
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button')) return;
      if (state.mode === 'mc') {
        if (state.flipped) {
          if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            advanceCard();
          }
        } else {
          if (e.code === 'Space' || e.key === ' ') {
            e.preventDefault();
            flipCard();
          } else {
            const mcBtns = document.querySelectorAll('.mc-btn:not([disabled])');
            if (e.key === '1' && mcBtns[0]) mcBtns[0].click();
            if (e.key === '2' && mcBtns[1]) mcBtns[1].click();
            if (e.key === '3' && mcBtns[2]) mcBtns[2].click();
            if (e.key === '4' && mcBtns[3]) mcBtns[3].click();
          }
        }
      } else {
        if (e.code === 'Space' || e.key === ' ') {
          e.preventDefault();
          if (!state.flipped) flipCard();
        }
        if (state.flipped) {
          if (e.key === '1') rateCard(1);
          if (e.key === '3') rateCard(3);
        }
      }
      if (e.key === 'Escape') renderHome();
    }
  });
}

// ===== INIT =====
function init() {
  history.scrollRestoration = 'manual';   // showScreen setzt die Position selbst
  initEvents();
  initSpeech();
  // Warm the TTS engine on the first user gesture (autoplay policy requires one).
  window.addEventListener('pointerdown', warmSpeech, { once: true });
  window.addEventListener('keydown', warmSpeech, { once: true });
  window.addEventListener('pointerdown', unlockAudioSession, { once: true });
  window.addEventListener('keydown', unlockAudioSession, { once: true });
  document.addEventListener('visibilitychange', resumeAudioSession);
  renderHome();
  // Splash is a loading cover, not a brand pause. Fast launch (warm PWA reload,
  // local file): the icon never visibly painted — remove it without a fade, a
  // fade here caused the old one-frame flicker. Slow (cold) load: the splash has
  // been covering the gap for a while already, so fade it out now.
  const splash = document.getElementById('splash');
  if (splash) {
    if (performance.now() < 400) splash.remove();
    else splash.classList.add('hidden');
  }
}

init();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      // updateViaCache 'none': never serve sw.js (or its imports) from the HTTP
      // cache during update checks, so a new worker is detected on every launch.
      const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update();
      });

      // A new worker calls skipWaiting + claims clients, firing controllerchange.
      // Reload only while home is showing — never mid-session; other screens
      // defer via swPendingReload until the user returns home (see renderHome).
      // The very first install claims the page too; that is no update, so no reload.
      let isControlled = !!navigator.serviceWorker.controller;
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading) return;
        if (!isControlled) { isControlled = true; return; }
        const home = document.getElementById('screen-home');
        if (home && home.classList.contains('active')) {
          reloading = true;
          location.reload();
        } else {
          swPendingReload = true;
        }
      });
    } catch (_) {}
  });
}
