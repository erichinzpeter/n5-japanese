// Steckbriefe der Figuren: „Bijis Notizbuch“ im Tab „Geschichten“, geschrieben aus Bijis Sicht (er versteht vieles falsch).
// Was wirklich stimmt, steht in tools/neuer-fall.md.
//
// after: 'fall-N' an der Figur = erscheint, wenn dieser Fall gelesen ist; an einem Eintrag ebenso.
// Nach jedem neuen Fall kommen Einträge dazu, alte bleiben stehen. Text: [漢字|かんじ] = Lesung wie in data/stories.js.
const CHARACTERS = [
  {
    id: 'biji', name: 'ビジー', role: '[名探偵|めいたんてい]', roleDe: 'Meisterdetektiv', pose: 'cross', face: 'proud',
    facts: [
      { jp: 'ぼくは[日本|にほん]で[一番|いちばん]いい[探偵|たんてい]です。', de: 'Ich bin der beste Detektiv Japans.' },
      { jp: '[毎日|まいにち]とても[忙|いそが]しいです。', de: 'Ich bin jeden Tag sehr beschäftigt.' },
      { jp: 'まちがえません。ときどき、わざとまちがえます。', de: 'Ich irre mich nie. Manchmal irre ich mich mit Absicht.' },
      { after: 'fall-1', jp: '[目|め]を[閉|と]じて[考|かんが]えます。「グーグー」と[音|おと]がします。', de: 'Ich denke mit geschlossenen Augen nach. Dabei macht es „Chrr, chrr“.' },
      { after: 'fall-1', jp: '[大切|たいせつ]なこと：ぼくのくつを[取|と]った[人|ひと]は、まだわかりません。', de: 'Wichtig: Wer meine Schuhe genommen hat, ist noch unklar.' },
    ],
  },
  {
    id: 'mariko', name: 'マリコ', role: 'ぼくの[助手|じょしゅ]', roleDe: 'Meine Assistentin', pose: 'think', face: 'neutral',
    facts: [
      { jp: 'いつも[本|ほん]を[読|よ]んでいます。きっと[暇|ひま]ですね。', de: 'Sie liest immer Bücher. Sie hat wohl nicht so viel zu tun.' },
      { jp: '[静|しず]かな[人|ひと]です。ぼくの[話|はなし]をよく[聞|き]いてくれます。', de: 'Sie ist ein ruhiger Mensch. Mir hört sie immer gut zu.' },
      { after: 'fall-1', jp: '[質問|しつもん]がとても[多|おお]いです。「[今|いま]、[何時|なんじ]ですか。」[時計|とけい]がありませんからね。', de: 'Sie stellt sehr viele Fragen. „Wie spät ist es jetzt?“ Sie hat eben keine Uhr.' },
      { after: 'fall-1', jp: 'ときどき、ぼくの[考|かんが]えを、ぼくより[先|さき]に[言|い]います。', de: 'Manchmal spricht sie meine Gedanken vor mir aus.' },
    ],
  },
  {
    id: 'geenen', name: 'ゲーネン', role: '[警察|けいさつ]の[署長|しょちょう]', roleDe: 'Polizeichef', pose: 'phone', hold: 'receiver', face: 'happy',
    facts: [
      { jp: 'いつもぼくに[仕事|しごと]をくれます。', de: 'Er gibt mir immer die Aufträge.' },
      { jp: '「さすがビジーさん！」とよく[言|い]います。そのとおりです。', de: 'Er sagt oft „Auf Sie ist eben Verlass, Biji!“. Da hat er recht.' },
      { jp: '[日本|にほん]の[文化|ぶんか]が[大好|だいす]きです。', de: 'Er liebt die japanische Kultur.' },
      { after: 'fall-1', jp: 'お[風呂|ふろ]の[後|あと]で、いつも[冷|つめ]たい[牛乳|ぎゅうにゅう]を[飲|の]みます。', de: 'Nach dem Bad trinkt er immer kalte Milch.' },
    ],
  },
  {
    id: 'nakayama', after: 'fall-1', name: '[中山|なかやま]', role: '[旅館|りょかん]の[主人|しゅじん]', roleDe: 'Wirt im Gasthaus', pose: 'bow', face: 'happy', view: 'side',
    facts: [
      { jp: '[山|やま]の[中|なか]の[古|ふる]い[旅館|りょかん]で[働|はたら]いています。', de: 'Er arbeitet in einem alten Gasthaus in den Bergen.' },
      { jp: 'スリッパの[話|はなし]が[好|す]きです。', de: 'Er redet gern über Pantoffeln.' },
      { jp: 'ぼくの[前|まえ]では、あまり[話|はな]しません。ぼくは[有名|ゆうめい]ですから。', de: 'Vor mir sagt er nicht viel. Ich bin eben berühmt.' },
    ],
  },
  {
    id: 'yamada', after: 'fall-1', name: '[山田|やまだ]', role: '[古道具屋|ふるどうぐや]さん', roleDe: 'Händler für alte Sachen', pose: 'shrug', face: 'happy',
    facts: [
      { jp: '[歌|うた]と[温泉|おんせん]が[好|す]きです。', de: 'Er mag Lieder und heiße Quellen.' },
      { jp: 'お[腹|なか]が[弱|よわ]いですから、[牛乳|ぎゅうにゅう]は[一本|いっぽん]だけです。', de: 'Er hat einen empfindlichen Magen, deshalb nur eine Flasche Milch.' },
      { jp: '[犯人|はんにん]じゃありませんでした。[今回|こんかい]は。', de: 'Er war nicht der Täter. Dieses Mal.' },
    ],
  },
  {
    id: 'cat', after: 'fall-1', name: '[猫|ねこ]', role: '？？？', roleDe: 'Streng geheim',
    facts: [
      { jp: 'ひみつです。ここには[書|か]きません。', de: 'Das ist geheim. Hier schreibe ich nichts auf.' },
      { jp: '[百歳|ひゃくさい]です。[話|はな]します。[肩|かた]が[痛|いた]いです。……あっ。', de: 'Sie ist hundert. Sie spricht. Ihr tut die Schulter weh. … Oh.' },
    ],
  },
];

if (typeof module !== 'undefined' && module.exports) module.exports = { CHARACTERS };
