// Geschichten zum Lesen, als Bildfolge mit den Figuren aus figures.js und den Bildern aus scenes.js.
//
// Text:  [漢字|かんじ] = Lesung über dem Kanji, {Wort|Bedeutung} = antippbares Wort (darf Lesungen enthalten, nicht in Antworten)
// Zeile: who (ohne who = Erzähler Biji), jp, de, concept = Thema aus data/concepts.js,
//        say = Text fürs Vorlesen, wenn die Stimme ein Kanji sonst falsch läse, loud = Schrei, sound = Geräusch im Bild,
//        tone = Tonlage der Stimme (je Figur in tools/story-voices.json)
// start: 'JJJJ-MM-TT' = an diesem Tag erscheint Kapitel 1, danach täglich eins; ohne start ist alles offen
// Erschienene Geschichten nicht mehr umbauen: Der Lesestand hängt an der Nummer des Teils.
// Neue Geschichte schreiben: tools/neuer-fall.md
//
// Teil:  { heading } | { scene, cast, lines } | { quiz }; hinter einem quiz geht es erst nach der Antwort weiter
const STORIES = [
  {
    id: 'fall-1',
    number: 'Fall 1',
    title: '[消|き]えた[招|まね]き[猫|ねこ]',
    titleDe: 'Die verschwundene Winkekatze',
    teaser: 'Ein altes Gasthaus im Schnee. Nachts um zwei verschwindet etwas. Und eine Aussage stimmt nicht.',
    cover: 'cat',
    parts: [
      { heading: '[雪|ゆき]の[旅館|りょかん]', de: 'Das Gasthaus im Schnee' },
      {
        scene: 'inn',
        cast: [
          { id: 'biji', pose: 'walk', face: 'worried', view: 'side', x: 86, size: 0.62 },
          { id: 'mariko', pose: 'carry', hold: 'handbag', face: 'happy', view: 'side', x: 36, size: 0.62 },
        ],
        lines: [
          { jp: '[十二月|じゅうにがつ]の[夜|よる]です。[山|やま]の[中|なか]は、{[雪|ゆき]|Schnee}で{まっ[白|しろ]|ganz weiß}です。', de: 'Eine Nacht im Dezember. In den Bergen ist alles weiß vom Schnee.' },
          { jp: 'ぼくの[名前|なまえ]はビジーです。[毎日|まいにち]とても{[忙|いそが]しい|beschäftigt}です。でも、[今日|きょう]はマリコさんと{[温泉|おんせん]|heiße Quelle, Thermalbad}に[来|き]ました。', de: 'Ich heiße Biji. Ich bin jeden Tag sehr beschäftigt. Aber heute bin ich mit Mariko zu einer heißen Quelle gekommen.' },
          { who: 'biji', jp: 'ぼくの[電話|でんわ]は、ここでは{つながりません|keine Verbindung bekommen (つながる)}。バスも、もうありません！', de: 'Mein Telefon hat hier keinen Empfang. Und es fährt auch kein Bus mehr!' },
          { who: 'mariko', tone: 'froh', jp: 'いいですね。{やっと|endlich}{ゆっくり|in Ruhe, langsam}できます。', de: 'Schön. Endlich haben wir mal Ruhe.' },
        ],
      },
      {
        scene: 'entrance',
        cast: [
          { id: 'nakayama', pose: 'bow', face: 'happy', view: 'side', indoors: true, x: 74, y: 178, size: 0.74 },
          { id: 'mariko', pose: 'stand', face: 'happy', view: 'side', flip: true, indoors: true, x: 232, y: 178, size: 0.74 },
          { id: 'biji', pose: 'stand', face: 'worried', view: 'side', flip: true, indoors: true, x: 302, y: 178, size: 0.74 },
        ],
        lines: [
          { who: 'nakayama', jp: 'いらっしゃいませ。[外|そと]は[寒|さむ]かったでしょう。', de: 'Herzlich willkommen. Draußen war es bestimmt kalt.', concept: 'c-deshou' },
          { who: 'nakayama', jp: 'くつは、ここで{[脱|ぬ]いで|ausziehen (脱ぐ)}ください。{ろうか|Flur}では{スリッパ|Hausschuhe, Pantoffeln}を{[履|は]きます|an den Füßen tragen (履く)}。', de: 'Die Schuhe ziehen Sie bitte hier aus. Im Flur trägt man Pantoffeln.', concept: 'c-te-kudasai' },
          { who: 'nakayama', jp: 'トイレには、トイレのスリッパがあります。トイレの[外|そと]では、{[履|は]かないで|nicht an den Füßen tragen (履く)}ください。', de: 'In der Toilette gibt es eigene Toilettenpantoffeln. Außerhalb der Toilette tragen Sie die bitte nicht.', concept: 'c-nai-form' },
          { jp: '{げんかん|Eingangsbereich, in dem man die Schuhe auszieht}に、くつが{[四足|よんそく]|vier Paar (足 zählt Schuhe)}あります。ぼくのくつ、マリコさんのくつ、[中山|なかやま]さんのくつ。そして、{もう[一人|ひとり]|noch eine weitere Person}の{お[客|きゃく]さん|Gast}のくつです。', say: 'げんかんに、くつがよんそくあります。ぼくのくつ、マリコさんのくつ、中山さんのくつ。そして、もう一人のお客さんのくつです。', de: 'Im Eingang stehen vier Paar Schuhe. Meine, Marikos und die von Nakayama. Und die eines weiteren Gastes.', concept: 'c-zaehler' },
        ],
      },
      {
        scene: 'alcove',
        cast: [
          { id: 'biji', pose: 'point', face: 'surprised', view: 'side', indoors: true, x: 52, size: 0.74 },
          { id: 'nakayama', pose: 'stand', face: 'worried', view: 'side', flip: true, indoors: true, x: 306, size: 0.74 },
        ],
        lines: [
          { jp: '[部屋|へや]に[入|はい]る[前|まえ]に、[大|おお]きい{[招|まね]き[猫|ねこ]|Winkekatze, Glücksfigur}を[見|み]ました。[右|みぎ]の[手|て]を{[上|あ]げて|heben (上げる)}います。', de: 'Bevor wir ins Zimmer gingen, sahen wir eine große Winkekatze. Sie hob die rechte Pfote.', concept: 'c-reihenfolge' },
          { who: 'nakayama', jp: 'この[猫|ねこ]は、[明日|あした]で{[百歳|ひゃくさい]|hundert Jahre alt}になります。', de: 'Diese Katze wird morgen hundert Jahre alt.', concept: 'c-naru' },
          { who: 'biji', jp: '[百歳|ひゃくさい]！ {さわって|anfassen (さわる)}もいいですか。', de: 'Hundert! Darf ich sie anfassen?', concept: 'c-temo-ii' },
          { who: 'nakayama', jp: 'いいえ。さわらないほうがいいですよ。……{[怒|おこ]ります|wütend werden (怒る)}から。', de: 'Nein. Fassen Sie sie besser nicht an. … Sonst wird da jemand wütend.', concept: 'c-hou-ga-ii' },
          { jp: 'ぼくは「だれが？」と[聞|き]きました。[中山|なかやま]さんは、[何|なに]も[言|い]いませんでした。', de: '„Wer?“, fragte ich. Nakayama sagte nichts.' },
        ],
      },

      { heading: '[夜|よる]の[二時|にじ]', de: 'Zwei Uhr nachts' },
      {
        scene: 'futon',
        cast: [{ id: 'biji', pose: 'write', face: 'worried', x: 150, y: 208, size: 0.9, behind: true }],
        lines: [
          { jp: '[夜|よる]の[二時|にじ]です。マリコさんはもう[寝|ね]ています。ぼくは、まだ[寝|ね]ていません。', de: 'Es ist zwei Uhr nachts. Mariko schläft schon. Ich schlafe noch nicht.', concept: 'c-mada-teinai' },
          { jp: '{ふとん|japanisches Bett auf dem Boden}の[中|なか]で[仕事|しごと]をしていました。{[忙|いそが]しい|beschäftigt}[人|ひと]は、[温泉|おんせん]でも[忙|いそが]しいです。', de: 'Ich habe im Futon gearbeitet. Wer beschäftigt ist, ist es auch an der heißen Quelle.', concept: 'c-te-iru' },
          { who: 'nakayama', jp: 'いない！ [猫|ねこ]がいない！！', de: 'Sie ist weg! Die Katze ist weg!!', loud: true },
        ],
      },
      {
        scene: 'alcoveEmpty',
        cast: [
          { id: 'nakayama', pose: 'cheer', face: 'worried', marks: ['sweat'], indoors: true, x: 62, size: 0.74 },
          { id: 'mariko', pose: 'cross', face: 'neutral', indoors: true, x: 272, size: 0.72 },
          { id: 'biji', pose: 'stand', face: 'surprised', view: 'side', flip: true, indoors: true, x: 330, size: 0.7 },
        ],
        lines: [
          { jp: 'ぼくは{[走|はし]って|rennen (走る)}[行|い]きました。[招|まね]き[猫|ねこ]の{[場所|ばしょ]|Platz, Ort}には、[何|なに]もありません。', de: 'Ich rannte hin. Am Platz der Winkekatze war nichts.' },
          { who: 'nakayama', jp: '{さっき|eben, vorhin}まで、ここにいました！', de: 'Eben war sie noch hier!', concept: 'c-kara-made' },
          { who: 'mariko', jp: 'だれも{[動|うご]かないで|sich nicht bewegen (動く)}ください。これは{[事件|じけん]|Vorfall, Kriminalfall}です。', de: 'Niemand bewegt sich. Das hier ist ein Fall.' },
          { jp: 'マリコさんの[目|め]が{[光|ひか]りました|leuchten, funkeln (光る)}。', de: 'Marikos Augen funkelten.' },
        ],
      },
      {
        scene: 'snow',
        cast: [
          { id: 'mariko', pose: 'point', face: 'neutral', view: 'side', indoors: true, x: 52, size: 0.76 },
          { id: 'biji', pose: 'stand', face: 'surprised', view: 'side', flip: true, indoors: true, x: 318, size: 0.72 },
        ],
        lines: [
          { who: 'mariko', jp: '[外|そと]を[見|み]てください。[雪|ゆき]は、[十時|じゅうじ]に{やみました|aufhören, von Regen oder Schnee (やむ)}。でも、[雪|ゆき]の[上|うえ]に{[足|あし]あと|Fußspur}がありません。', de: 'Sehen Sie nach draußen. Um zehn hat es aufgehört zu schneien. Aber im Schnee sind keine Fußspuren.' },
          { who: 'biji', jp: 'くつも、まだ[四足|よんそく]あります。', say: 'くつも、まだよんそくあります。', de: 'Auch die Schuhe sind noch alle da, vier Paar.' },
          { who: 'mariko', jp: 'だれも[外|そと]に[出|で]ていません。だから、{[犯人|はんにん]|Täter, Täterin}は、まだこの{[旅館|りょかん]|traditionelles japanisches Gasthaus}の[中|なか]にいます。', de: 'Niemand ist hinausgegangen. Also ist der Täter noch hier im Gasthaus.' },
        ],
      },

      { heading: '[三|みっ]つの{ヒント|Hinweis}', de: 'Drei Hinweise' },
      {
        scene: 'fridge',
        cast: [
          { id: 'geenen', pose: 'shrug', face: 'happy', indoors: true, x: 176, size: 0.76 },
          { id: 'mariko', pose: 'think', face: 'neutral', indoors: true, x: 62, size: 0.76 },
        ],
        lines: [
          { jp: 'もう[一人|ひとり]のお[客|きゃく]さんは、ゲーネンさんです。{ひげ|Bart}に、[白|しろ]い[物|もの]が{ついて|haften, dran sein (つく)}います。', de: 'Der andere Gast ist Geenen. An seinem Bart hängt etwas Weißes.' },
          { who: 'mariko', jp: 'ゲーネンさん。さっき、[何|なに]をしていましたか。', de: 'Geenen-san. Was haben Sie vorhin gemacht?' },
          { who: 'geenen', jp: '[温泉|おんせん]に[入|はい]ったり、{[歌|うた]|Lied}を[歌|うた]ったりしていました。それから、{[牛乳|ぎゅうにゅう]|Milch}を[飲|の]みました。', de: 'Ich habe gebadet, gesungen und so weiter. Und dann habe ich Milch getrunken.', concept: 'c-tari-tari' },
          { who: 'geenen', tone: 'feurig', jp: 'お[風呂|ふろ]の[後|あと]で、[冷|つめ]たい[牛乳|ぎゅうにゅう]！ これが[日本|にほん]の{[文化|ぶんか]|Kultur}でしょう！', de: 'Nach dem Bad eine kalte Milch! Das ist doch japanische Kultur!' },
          { who: 'mariko', jp: '[何本|なんぼん][飲|の]みましたか。', de: 'Wie viele Flaschen?' },
          { who: 'geenen', jp: '[一本|いっぽん]だけです。お[腹|なか]が{[弱|よわ]い|schwach, empfindlich}ですから。', de: 'Nur eine. Ich habe nämlich einen empfindlichen Magen.', concept: 'c-dake' },
          { jp: 'でも、{[冷蔵庫|れいぞうこ]|Kühlschrank}の[上|うえ]に、{[空|から]|leer}の{びん|Flasche}が[二本|にほん]ありました。', say: 'でも、冷蔵庫の上に、からのびんが二本ありました。', de: 'Aber auf dem Kühlschrank standen zwei leere Flaschen.' },
        ],
      },
      {
        scene: 'corridor',
        cast: [
          { id: 'biji', pose: 'point', face: 'surprised', view: 'side', indoors: true, x: 58, size: 0.76 },
          { id: 'mariko', pose: 'think', face: 'neutral', indoors: true, x: 318, size: 0.72 },
        ],
        lines: [
          { who: 'biji', jp: 'マリコさん！ トイレのスリッパがありません！', de: 'Mariko! Die Toilettenpantoffeln sind weg!' },
          { jp: 'ろうかに、スリッパが{[片方|かたほう]|einer von einem Paar}だけ{[落|お]ちて|herunterfallen, daliegen (落ちる)}いました。[温泉|おんせん]のほうを{[向|む]いて|in eine Richtung zeigen (向く)}います。', de: 'Im Flur lag ein einzelner Pantoffel. Er zeigte in Richtung Bad.' },
          { who: 'mariko', jp: '{だれか|jemand}が、トイレのスリッパでろうかを[歩|ある]きましたね。', de: 'Da ist wohl jemand mit Toilettenpantoffeln durch den Flur gelaufen.' },
          { who: 'biji', jp: 'えっ！ {そんな|so ein, solch}こと、{[人間|にんげん]|Mensch}はしませんよ！', de: 'Was?! So etwas tut doch kein Mensch!' },
          { who: 'mariko', jp: 'そうですね。……[人間|にんげん]は、しません。', de: 'Stimmt. … Ein Mensch nicht.' },
        ],
      },
      {
        quiz: {
          label: 'Dein Verdacht',
          question: '[中山|なかやま]さんは、{へんな|seltsam}ことを[言|い]いました。どれですか。',
          questionDe: 'Nakayama hat etwas Seltsames gesagt. Was war es?',
          options: [
            { jp: '「[外|そと]は[寒|さむ]かったでしょう。」' },
            { jp: '「いない！ [猫|ねこ]がいない！」', isRight: true },
            { jp: '「くつは、ここで[脱|ぬ]いでください。」' },
          ],
          explanation: 'Eine Figur ist ein Ding. Fehlt sie, heißt es ない (von あります). いない sagt man normalerweise nur, wenn ein Mensch oder ein Tier fehlt (von います). Nakayama spricht über die Katze also, als würde sie leben.',
          concept: 'c-arimasu-imasu',
        },
      },

      { heading: '「ない」と「いない」', de: '„Nicht da“ und „nicht da“' },
      {
        scene: 'accuse',
        cast: [
          { id: 'mariko', pose: 'point', face: 'angry', view: 'side', indoors: true, x: 92, size: 0.84 },
          { id: 'nakayama', pose: 'stand', face: 'worried', marks: ['sweat'], indoors: true, x: 280, size: 0.84 },
        ],
        lines: [
          { who: 'mariko', jp: '[中山|なかやま]さん。さっき、「[猫|ねこ]がいない」と[言|い]いましたね。', de: 'Nakayama-san. Sie haben vorhin gesagt: „Neko ga inai.“' },
          { who: 'nakayama', jp: 'は、はい……。', de: 'J-ja …' },
          { who: 'mariko', jp: '[物|もの]は「ない」です。[人|ひと]や{[動物|どうぶつ]|Tier}は「いない」です。[招|まね]き[猫|ねこ]は[物|もの]ですよ。どうして「いない」と[言|い]いましたか。', de: 'Bei Dingen sagt man „nai“. Bei Menschen und Tieren „inai“. Eine Winkekatze ist ein Ding. Warum haben Sie „inai“ gesagt?', concept: 'c-arimasu-imasu' },
          { jp: '[中山|なかやま]さんの[顔|かお]が、{だんだん|allmählich}{[青|あお]く|青くなる: blass werden, wörtlich „blau werden“}なりました。', de: 'Nakayama wurde langsam bleich.' },
        ],
      },
      {
        scene: 'legend',
        cast: [{ id: 'nakayama', pose: 'stand', face: 'neutral', indoors: true, x: 180, size: 0.8 }],
        sound: 'ピチャ…ピチャ…',
        lines: [
          { who: 'nakayama', jp: '[日本|にほん]には、[古|ふる]い[話|はなし]があります。[物|もの]は、[百歳|ひゃくさい]で{[生|い]き[物|もの]|Lebewesen}になります。', de: 'In Japan gibt es eine alte Geschichte. Mit hundert Jahren werden Dinge lebendig.' },
          { who: 'nakayama', jp: '「{つくもがみ|Gegenstand, der nach hundert Jahren eine Seele bekommt}」です。', de: 'Man nennt sie „Tsukumogami“.' },
          { who: 'biji', jp: 'でも、[百歳|ひゃくさい]は[明日|あした]でしょう？', de: 'Aber hundert wird sie doch erst morgen, oder?' },
          { who: 'mariko', jp: 'ビジーさん。[今|いま]、[何時|なんじ]ですか。', de: 'Biji. Wie spät ist es jetzt?' },
          { jp: '{[時計|とけい]|Uhr}を[見|み]ました。[二時半|にじはん]です。[明日|あした]は、もう[今日|きょう]です。', de: 'Ich sah auf die Uhr. Halb drei. Morgen ist schon heute.' },
          { jp: 'そのとき、[温泉|おんせん]から{[音|おと]|Geräusch}がしました。', de: 'In diesem Moment kam ein Geräusch aus dem Bad.' },
        ],
      },
      {
        scene: 'bathDoor',
        cast: [
          { id: 'mariko', pose: 'walk', face: 'neutral', view: 'side', indoors: true, x: 178, size: 0.76 },
          { id: 'biji', pose: 'shrug', face: 'worried', marks: ['sweat'], indoors: true, x: 70, size: 0.76 },
        ],
        lines: [
          { who: 'mariko', jp: '[行|い]きましょう。', de: 'Gehen wir.', concept: 'c-mashou-masenka' },
          { who: 'biji', jp: '[朝|あさ]にしませんか。ぼくは[九時|くじ]に{[会議|かいぎ]|Besprechung}があります。', de: 'Wollen wir das nicht morgen früh machen? Ich habe um neun eine Besprechung.', concept: 'c-ni-suru' },
          { who: 'biji', jp: 'あっ、マリコさん！ {[服|ふく]|Kleidung}を[着|き]て[温泉|おんせん]に[入|はい]ってはいけません！', de: 'Ah, Mariko! Man darf nicht mit Kleidung ins Bad!', concept: 'c-te-wa-ikemasen' },
          { who: 'mariko', jp: '[今|いま]は、お[風呂|ふろ]より[事件|じけん]のほうが{[大切|たいせつ]|wichtig}です。', de: 'Gerade ist der Fall wichtiger als das Bad.', concept: 'c-yori' },
        ],
      },
      {
        scene: 'bath',
        cast: [],
        lines: [
          { jp: '{お[湯|ゆ]|heißes Wasser}の[中|なか]に、[猫|ねこ]がいました。', de: 'Im heißen Wasser saß die Katze.' },
          { jp: '{[頭|あたま]|Kopf}の[上|うえ]に、[小|ちい]さいタオルがあります。{そば|neben, in der Nähe}に、トイレのスリッパがあります。{ひげ|Bart, bei Tieren: Schnurrhaare}に、[白|しろ]い[物|もの]がついています。', de: 'Auf dem Kopf lag ein kleines Handtuch. Daneben lag ein Toilettenpantoffel. An den Schnurrhaaren hing etwas Weißes.' },
          { who: 'cat', jp: 'ドアを{[閉|し]めて|schließen (閉める)}ください。[寒|さむ]いです。', de: 'Machen Sie bitte die Tür zu. Es ist kalt.' },
          { jp: '[猫|ねこ]が[話|はな]しました。', de: 'Die Katze hat gesprochen.' },
          { who: 'cat', jp: 'わたしは[百年間|ひゃくねんかん]、{ずっと|die ganze Zeit}[手|て]を[上|あ]げていました。だから、{[肩|かた]|Schulter}がとても{[痛|いた]い|schmerzhaft; es tut weh}です。', de: 'Ich habe hundert Jahre lang ununterbrochen die Pfote gehoben. Deshalb tut mir die Schulter furchtbar weh.' },
          { who: 'mariko', tone: 'genervt', jp: '……お[湯|ゆ]に[入|はい]る[前|まえ]に、{[体|からだ]|Körper}を{[洗|あら]いました|waschen (洗う)}か。', de: '… Haben Sie sich gewaschen, bevor Sie ins Wasser gegangen sind?' },
          { who: 'cat', jp: '{もちろん|natürlich, selbstverständlich}です。ここは[日本|にほん]ですよ。', de: 'Selbstverständlich. Wir sind hier in Japan.' },
          { who: 'cat', jp: '[朝|あさ]{までに|bis spätestens}[帰|かえ]ります。ですから、だれにも[言|い]わないでください。', de: 'Bis zum Morgen bin ich zurück. Also sagen Sie es bitte niemandem.' },
        ],
      },

      { heading: '[左|ひだり]の[手|て]', de: 'Die linke Pfote' },
      {
        scene: 'alcoveMorning',
        cast: [
          { id: 'nakayama', pose: 'stand', face: 'happy', view: 'side', indoors: true, x: 58, size: 0.74 },
          { id: 'mariko', pose: 'stand', face: 'happy', view: 'side', flip: true, indoors: true, x: 306, size: 0.74 },
        ],
        lines: [
          { jp: '{[次|つぎ]|nächster}の[朝|あさ]、[猫|ねこ]はいつもの[場所|ばしょ]にいました。「ありました」ではありません。「いました」です。', de: 'Am nächsten Morgen war die Katze wieder an ihrem Platz. Nicht „arimashita“. „Imashita“.' },
          { jp: '[猫|ねこ]の[前|まえ]に、[百円|ひゃくえん]がありました。[牛乳|ぎゅうにゅう]のお[金|かね]です。', de: 'Vor der Katze lagen hundert Yen. Das Geld für die Milch.' },
          { who: 'nakayama', jp: '{よかった|zum Glück, wie gut}。{[何|なに]もありませんでした|hier: es ist nichts passiert}ね。', de: 'Zum Glück. Es ist nichts passiert, nicht wahr?' },
          { who: 'mariko', jp: 'はい。[何|なに]もありませんでした。', de: 'Ja. Es ist nichts passiert.' },
        ],
      },
      {
        scene: 'compare',
        cast: [],
        lines: [
          { who: 'biji', jp: 'でも、マリコさん！ {[昨日|きのう]|gestern}は[右|みぎ]の[手|て]を[上|あ]げていました。[今日|きょう]は……[左|ひだり]の[手|て]です！', de: 'Aber Mariko! Gestern hat sie die rechte Pfote gehoben. Heute … ist es die linke!' },
          { who: 'mariko', jp: '[右|みぎ]の[手|て]はお[金|かね]を{[呼|よ]びます|herbeirufen (呼ぶ)}。[左|ひだり]の[手|て]は、お[客|きゃく]さんを[呼|よ]びます。', de: 'Die rechte Pfote ruft Geld herbei. Die linke ruft Gäste herbei.' },
          { jp: 'そのとき、[旅館|りょかん]の[電話|でんわ]が{[鳴|な]りました|klingeln (鳴る)}。', de: 'In diesem Moment klingelte das Telefon des Gasthauses.' },
          { who: 'nakayama', jp: 'はい、[中山|なかやま][旅館|りょかん]です。……えっ！ [三十人|さんじゅうにん]ですか！？', de: 'Ja, Gasthaus Nakayama. … Was?! Dreißig Personen!?', loud: true },
        ],
      },
      {
        scene: 'busStop',
        cast: [
          { id: 'biji', pose: 'run', face: 'worried', view: 'side', marks: ['speed'], indoors: true, x: 150, size: 0.78 },
          { id: 'mariko', pose: 'point', face: 'surprised', view: 'side', flip: true, x: 300, size: 0.76 },
        ],
        lines: [
          { jp: '[猫|ねこ]は[何|なに]も[言|い]いませんでした。でも、[少|すこ]し{[笑|わら]って|lachen, lächeln (笑う)}いました。', de: 'Die Katze sagte nichts. Aber sie lächelte ein bisschen.' },
          { who: 'biji', jp: 'もう[九時|くじ][五分|ごふん]です！ [会議|かいぎ]！', de: 'Es ist schon fünf nach neun! Die Besprechung!' },
          { jp: 'バスに[乗|の]る[前|まえ]に、マリコさんがぼくの[足|あし]を[見|み]ました。', de: 'Bevor wir in den Bus stiegen, sah Mariko auf meine Füße.', concept: 'c-koutsuu' },
          { who: 'mariko', tone: 'genervt', jp: 'ビジーさん。それ、トイレのスリッパですよ。', de: 'Biji. Das da sind Toilettenpantoffeln.' },
        ],
      },
      {
        quiz: {
          label: 'Frage 1 von 3',
          question: 'マリコさんは、どうして「[犯人|はんにん]は[旅館|りょかん]の[中|なか]にいます」と[言|い]いましたか。',
          questionDe: 'Warum sagte Mariko, der Täter sei noch im Gasthaus?',
          options: [
            { jp: 'トイレのスリッパがありませんでしたから。' },
            { jp: '[雪|ゆき]の[上|うえ]に[足|あし]あとがありませんでしたから。', isRight: true },
            { jp: 'ゲーネンさんが[歌|うた]を[歌|うた]いましたから。' },
          ],
          explanation: 'Es schneite nicht mehr, im Schnee waren keine Spuren, und alle vier Paar Schuhe standen noch im Eingang. から am Satzende nennt den Grund.',
          concept: 'c-kara-node',
        },
      },
      {
        quiz: {
          label: 'Frage 2 von 3',
          question: '[牛乳|ぎゅうにゅう]のびんは[二本|にほん]ありました。{[二本|にほん]とも|alle beide Flaschen}、ゲーネンさんが[飲|の]みましたか。',
          questionDe: 'Es gab zwei Milchflaschen. Hat Geenen beide ausgetrunken?',
          options: [
            { jp: 'いいえ。[一本|いっぽん]は、[猫|ねこ]が[飲|の]みました。', isRight: true },
            { jp: 'はい。[二本|にほん]とも、ゲーネンさんが[飲|の]みました。' },
            { jp: 'いいえ。[一本|いっぽん]は、ビジーさんが[飲|の]みました。' },
          ],
          explanation: 'Geenen trank 一本だけ, nur eine. Die andere trank die Katze: Auch an ihren Schnurrhaaren hing etwas Weißes, und am Morgen lagen hundert Yen für die Milch da.',
          concept: 'c-dake',
        },
      },
      {
        quiz: {
          label: 'Frage 3 von 3',
          question: '[次|つぎ]の[朝|あさ]、[旅館|りょかん]の[電話|でんわ]が[鳴|な]りました。どうしてですか。',
          questionDe: 'Am nächsten Morgen klingelte das Telefon. Warum wohl?',
          options: [
            { jp: '[猫|ねこ]が[牛乳|ぎゅうにゅう]を[飲|の]みましたから。' },
            { jp: 'ビジーさんの[会議|かいぎ]がありましたから。' },
            { jp: '[猫|ねこ]が[左|ひだり]の[手|て]を[上|あ]げていましたから。', isRight: true },
          ],
          explanation: 'Die linke Pfote ruft Gäste herbei. So hat sich die Katze für das Bad und das Schweigen bedankt: mit dreißig Gästen.',
        },
      },
    ],
    notes: [
      { jp: 'げんかんとスリッパ', de: 'Straßenschuhe bleiben im Eingang, im Flur trägt man Pantoffeln, auf Tatami-Matten geht man nur in Socken oder barfuß. Für die Toilette stehen oft eigene Pantoffeln bereit. Damit im Flur aufzutauchen ist ein klassisches Missgeschick.' },
      { jp: '[温泉|おんせん]', de: 'Ins Bad geht man ohne Kleidung und erst, nachdem man sich gründlich gewaschen hat. Das kleine Handtuch kommt nicht ins Wasser, deshalb legen es viele auf den Kopf. Eine kalte Milch danach hat Tradition.' },
      { jp: 'つくもがみ', de: 'Im japanischen Volksglauben können Gegenstände nach rund hundert Jahren eine Seele bekommen, etwa Schirme, Laternen oder Sandalen.' },
      { jp: '[招|まね]き[猫|ねこ]', de: 'Die Katze winkt nicht, sie ruft herbei: In Japan zeigt die Handfläche dabei nach unten. Meist heißt es, die rechte Pfote bringe Geld und die linke Gäste.' },
    ],
  },
];

if (typeof module !== 'undefined' && module.exports) module.exports = { STORIES };
