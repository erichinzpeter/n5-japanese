// Was die Verbformen ausdrücken (Durchkonjugieren und Seite „Alle Verbformen“).
// key:      Feld aus drill.js; 'dict' ist die vorgegebene Wörterbuchform
// says:     was man damit sagt
// example:  dasselbe auf Deutsch am Beispiel 飲む (trinken)
// register: wem gegenüber
// cue:      allgemeine Aufgabe für Verben ohne eigene Situation in data/situations.js
// concept:  Thema in data/concepts.js oder null
const VERB_FORMS = [
  { key: "dict", label: "Wörterbuchform", says: "Etwas passiert, regelmäßig oder in Zukunft.", example: "ich trinke, ich werde trinken", register: "locker: Familie und Freunde", cue: null, concept: "c-dictionary-form" },
  { key: "masu", label: "ます-Form", says: "Etwas passiert, regelmäßig oder in Zukunft.", example: "ich trinke, ich werde trinken", register: "höflich: Fremde, Kollegen, Chef", cue: "Sag höflich, dass es passiert oder passieren wird.", concept: "c-masu-form" },
  { key: "nai", label: "ない-Form", says: "Etwas passiert nicht.", example: "ich trinke nicht", register: "locker: Familie und Freunde", cue: "Sag einer Freundin, dass es nicht passiert.", concept: "c-nai-form" },
  { key: "masen", label: "ません-Form", says: "Etwas passiert nicht.", example: "ich trinke nicht", register: "höflich: Fremde, Kollegen, Chef", cue: "Sag höflich, dass es nicht passiert.", concept: "c-masu-form" },
  { key: "ta", label: "た-Form", says: "Etwas ist passiert.", example: "ich habe getrunken", register: "locker: Familie und Freunde", cue: "Erzähl einer Freundin, dass es passiert ist.", concept: "c-ta-form" },
  { key: "mashita", label: "ました-Form", says: "Etwas ist passiert.", example: "ich habe getrunken", register: "höflich: Fremde, Kollegen, Chef", cue: "Sag höflich, dass es passiert ist.", concept: "c-masu-form" },
  { key: "nakatta", label: "なかった-Form", says: "Etwas ist nicht passiert.", example: "ich habe nicht getrunken", register: "locker: Familie und Freunde", cue: "Erzähl einer Freundin, dass es nicht passiert ist.", concept: "c-nakatta-form" },
  { key: "masendeshita", label: "ませんでした-Form", says: "Etwas ist nicht passiert.", example: "ich habe nicht getrunken", register: "höflich: Fremde, Kollegen, Chef", cue: "Sag höflich, dass es nicht passiert ist.", concept: "c-masu-form" },
  { key: "te", label: "て-Form", says: "Verbindet: „… und dann …“. Mit ください wird daraus eine Bitte, mit もいいです eine Erlaubnis.", example: "ich trinke und …", register: "beides: Das Satzende entscheidet, ob es höflich ist", cue: "Der Satz geht danach weiter: „… und dann …“ oder „bitte …“.", concept: "c-te-form" },
  { key: "teimasu", label: "ています-Form", says: "Etwas läuft gerade, ist Gewohnheit oder ein Zustand.", example: "ich trinke gerade", register: "höflich: Fremde, Kollegen, Chef", cue: "Sag höflich, dass es gerade läuft oder so ist.", concept: "c-te-iru" },
  { key: "tai", label: "たい-Form", says: "Du möchtest etwas tun. Nur über dich selbst oder als Frage.", example: "ich möchte trinken", register: "locker; mit です dahinter höflich", cue: "Sag, dass du das tun möchtest.", concept: "c-tai" },
  { key: "mashou", label: "ましょう-Form", says: "Du schlägst etwas Gemeinsames vor.", example: "lass uns trinken", register: "höflich: Kollegen, Bekannte", cue: "Schlag vor, es gemeinsam zu tun.", concept: "c-mashou-masenka" },
  { key: "nakereba", label: "なければなりません-Form", says: "Etwas ist nötig, du hast keine Wahl.", example: "ich muss trinken", register: "höflich: Fremde, Kollegen, Chef", cue: "Sag höflich, dass es sein muss.", concept: null },
];

// Verben, die keine freie Entscheidung beschreiben oder bei denen „ich möchte“, „lass uns“ und
// „ich muss“ ohne passende Situation seltsam klingen. たい, ましょう und なければなりません
// werden bei ihnen nur mit eigener Situation gefragt.
const UNWILLED_VERBS = [
  "ある", "分かる", "知る", "困る", "終わる", "始まる", "止まる", "思う", "なる", "着く", "怒る", "落とす",
  "かかる", "変わる", "混む", "死ぬ", "すく", "違う", "届く", "直る", "開く", "降る", "もらう", "いただく",
  "忘れる", "疲れる", "生まれる", "遅れる", "落ちる", "できる", "増える", "くれる",
  "けがをする", "失敗する", "合格する", "せきをする",
];
