// Geschichten zum Lesen, als Bildfolge mit den Figuren aus figures.js und den Bildern aus scenes.js.
//
// Text:  [漢字|かんじ] = Lesung über dem Kanji, {Wort|Bedeutung} = antippbares Wort (darf Lesungen enthalten, nicht in Antworten)
// Zeile: who (ohne who = Erzähler Biji), jp, de, concept = Thema aus data/concepts.js,
//        say = Text fürs Vorlesen, wenn die Stimme ein Kanji sonst falsch läse, loud = Schrei
// Bild:  scene, cast, sound = Geräusch im Bild (soundAt: [x, y])
// quiz:  label, question, options (genau eine isRight), explanation, concept, clue = Eintrag in die Fallakte
//        picture = Schauplatz eines früheren Bildes, das über den Antworten noch einmal erscheint; Pflicht, wenn die Frage auf ein Bild verweist
//        scene + spot: [x, y, Radius] je Antwort = Spurensuche: getippt wird ins Bild
//        id + isGuess = eigener Verdacht, nicht gewertet; { verdict: id } löst ihn später auf (Antwort: verdict)
// start: 'JJJJ-MM-TT' = an diesem Tag erscheint Kapitel 1, danach täglich eins; ohne start ist alles offen
// Erschienene Geschichten nicht mehr umbauen: Der Lesestand hängt an der Nummer des Teils. Geht es nicht anders, edition erhöhen:
//        Der Fall gilt dann wieder als neu.
// Neue Geschichte schreiben: tools/neuer-fall.md
//
// Teil:  { heading } | { scene, cast, lines } | { quiz }; hinter einem quiz geht es erst nach der Antwort weiter
const STORIES = [
  {
    id: 'fall-1',
    edition: 2,
    number: 'Fall 1',
    title: '[消|き]えた[招|まね]き[猫|ねこ]',
    titleDe: 'Die verschwundene Winkekatze',
    teaser: 'Ein Auftrag vom Polizeichef: eine Nacht lang eine alte Winkekatze bewachen. Kein Problem für den besten Detektiv Japans. Sagt er.',
    cover: 'cat',
    parts: [
      { heading: '[日本|にほん]で[一番|いちばん]いい{[探偵|たんてい]|Detektiv}', de: 'Der beste Detektiv Japans' },
      {
        scene: 'office',
        cast: [
          { id: 'biji', pose: 'hold', hold: 'receiver', face: 'worried', indoors: true, x: 118, size: 0.8 },
          { id: 'mariko', pose: 'read', face: 'neutral', indoors: true, x: 282, size: 0.78 },
        ],
        lines: [
          { jp: 'ぼくの[名前|なまえ]はビジーです。[探偵|たんてい]です。[毎日|まいにち]とても{[忙|いそが]しい|beschäftigt}です。', de: 'Ich heiße Biji. Ich bin Detektiv. Ich bin jeden Tag sehr beschäftigt.' },
          { jp: 'ぼくは[日本|にほん]で[一番|いちばん]いい[探偵|たんてい]ですから。', de: 'Ich bin nämlich der beste Detektiv Japans.', concept: 'c-kara-node' },
          { jp: 'マリコさんは、ぼくの{[助手|じょしゅ]|Assistent, Assistentin}です。いつも[本|ほん]を[読|よ]んでいます。きっと{[暇|ひま]|nichts zu tun haben}ですね。', de: 'Mariko ist meine Assistentin. Sie liest immer Bücher. Sie hat wohl nicht so viel zu tun.', concept: 'c-te-iru' },
          { who: 'biji', jp: 'マリコさん、たいへんです！ ぼくの[電話|でんわ]がありません！', de: 'Mariko, es ist etwas Schlimmes passiert! Mein Telefon ist weg!' },
          { who: 'mariko', jp: 'ビジーさん。[今|いま]、[手|て]に{[持|も]って|in der Hand halten (持つ)}いますよ。', de: 'Biji. Sie haben es gerade in der Hand.' },
          { who: 'biji', jp: '……{[正解|せいかい]|richtige Antwort}です！ [今|いま]のは、テストでした。', de: '… Richtig! Das war ein Test.' },
        ],
      },
      {
        scene: 'police',
        cast: [{ id: 'geenen', pose: 'phone', hold: 'receiver', face: 'worried', x: 146, y: 226, size: 1 }],
        lines: [
          { jp: 'そのとき、[電話|でんわ]が{[鳴|な]りました|klingeln (鳴る)}。ゲーネンさんです。{[警察|けいさつ]|Polizei}の{[署長|しょちょう]|Chef einer Polizeiwache}で、いつもぼくに[仕事|しごと]をくれます。', de: 'In diesem Moment klingelte das Telefon. Es war Geenen. Er ist der Polizeichef und gibt mir immer die Aufträge.', concept: 'c-ageru-morau-kureru' },
          { who: 'geenen', jp: 'ビジーさん！ [山|やま]の{[旅館|りょかん]|traditionelles japanisches Gasthaus}に、[古|ふる]い{[招|まね]き[猫|ねこ]|Winkekatze, Glücksfigur}があります。[明日|あした]で{[百歳|ひゃくさい]|hundert Jahre alt}になります。', de: 'Biji! In einem Gasthaus in den Bergen steht eine alte Winkekatze. Morgen wird sie hundert Jahre alt.', concept: 'c-naru' },
          { who: 'geenen', jp: '[旅館|りょかん]の[中山|なかやま]さんは、とても{[心配|しんぱい]して|sich Sorgen machen (心配する)}います。「{[今夜|こんや]|heute Nacht, heute Abend}、きっと[何|なに]かあります」と[言|い]っています。', de: 'Nakayama vom Gasthaus macht sich große Sorgen. „Heute Nacht passiert bestimmt etwas“, sagt er.' },
          { who: 'geenen', jp: '{[一晩|ひとばん]|eine Nacht}だけ、[猫|ねこ]を{[守|まも]って|beschützen, bewachen (守る)}ください。', de: 'Bewachen Sie die Katze bitte, nur eine Nacht.', concept: 'c-te-kudasai' },
          { who: 'biji', jp: '{だいじょうぶ|in Ordnung, kein Problem}です！ {どろぼう|Dieb}は、ぼくの[名前|なまえ]を[聞|き]いて、すぐ[家|いえ]に[帰|かえ]ります！', de: 'Kein Problem! Wenn ein Dieb meinen Namen hört, geht er sofort nach Hause!' },
          { who: 'geenen', jp: '{さすが|wie nicht anders zu erwarten, als Lob: Auf dich ist Verlass}ビジーさん！ [仕事|しごと]の[後|あと]で、{[温泉|おんせん]|heiße Quelle, Thermalbad}に[入|はい]ってください。それから、[冷|つめ]たい{[牛乳|ぎゅうにゅう]|Milch}！ これが[日本|にほん]の{[文化|ぶんか]|Kultur}でしょう！', de: 'Auf Sie ist eben Verlass, Biji! Gehen Sie nach der Arbeit in die heiße Quelle. Und dann eine kalte Milch! Das ist doch japanische Kultur!', concept: 'c-deshou' },
          { jp: '[電話|でんわ]の[後|あと]で、マリコさんが[聞|き]きました。「[旅館|りょかん]は、どこの[山|やま]にありますか。」……あっ。', de: 'Nach dem Telefonat fragte Mariko: „In welchen Bergen liegt das Gasthaus?“ … Oh.' },
          { who: 'mariko', jp: 'だいじょうぶです。{[地図|ちず]|Landkarte}は、もう{かばん|Tasche}の[中|なか]にあります。', de: 'Kein Problem. Die Karte ist schon in meiner Tasche.' },
        ],
      },
      {
        quiz: {
          label: 'Mitdenken',
          question: '[今日|きょう]、[招|まね]き[猫|ねこ]は[何歳|なんさい]ですか。',
          questionDe: 'Wie alt ist die Winkekatze heute?',
          options: [
            { jp: '[九十九歳|きゅうじゅうきゅうさい]です。', isRight: true },
            { jp: '[百歳|ひゃくさい]です。' },
            { jp: '[百一歳|ひゃくいっさい]です。' },
          ],
          explanation: 'Geenen sagt 明日で百歳になります. 〜になります heißt „wird“: Hundert ist sie erst morgen, heute also noch 99.',
          concept: 'c-naru',
          clue: { jp: '[猫|ねこ]は[明日|あした]で[百歳|ひゃくさい]になります。', de: 'Die Katze wird morgen hundert Jahre alt.' },
        },
      },
      {
        quiz: {
          label: 'Der Auftrag',
          question: 'ビジーさんとマリコさんは、[今夜|こんや][何|なに]をしますか。',
          questionDe: 'Was sollen Biji und Mariko heute Nacht tun?',
          options: [
            { jp: 'どろぼうの[家|いえ]に[行|い]きます。' },
            { jp: '[古|ふる]い[猫|ねこ]を[買|か]います。' },
            { jp: '[朝|あさ]まで[猫|ねこ]を[守|まも]ります。', isRight: true },
          ],
          explanation: 'Geenen sagt 一晩だけ、猫を守ってください: bewachen, nur eine Nacht. 守る heißt beschützen oder bewachen.',
          clue: { jp: '[中山|なかやま]さんは「[今夜|こんや]、きっと[何|なに]かあります」と[言|い]っています。', de: 'Nakayama ist sicher, dass heute Nacht etwas passiert.' },
        },
      },

      { heading: '[雪|ゆき]の[旅館|りょかん]', de: 'Das Gasthaus im Schnee' },
      {
        scene: 'inn',
        cast: [
          { id: 'biji', pose: 'point', face: 'proud', view: 'side', flip: true, x: 58, size: 0.62 },
          { id: 'mariko', pose: 'point', face: 'neutral', view: 'side', x: 124, size: 0.62 },
        ],
        lines: [
          { jp: '[十二月|じゅうにがつ]の[夜|よる]です。[山|やま]の[中|なか]は、{[雪|ゆき]|Schnee}で{まっ[白|しろ]|ganz weiß}です。', de: 'Eine Nacht im Dezember. In den Bergen ist alles weiß vom Schnee.' },
          { who: 'biji', jp: '[旅館|りょかん]は、こちらです！ ぼくは[道|みち]をよく[知|し]っています！', de: 'Zum Gasthaus geht es hier lang! Ich kenne den Weg genau!' },
          { jp: 'ぼくたちは[一時間|いちじかん][歩|ある]きました。', de: 'Wir gingen eine Stunde lang zu Fuß.' },
          { who: 'mariko', jp: 'ビジーさん。[旅館|りょかん]は、{バス[停|てい]|Bushaltestelle}の[前|まえ]ですよ。', de: 'Biji. Das Gasthaus ist direkt an der Bushaltestelle.' },
          { who: 'biji', jp: 'もちろん、[知|し]っています。{[先|さき]に|zuerst, vorher}、[山|やま]を{[調|しら]べました|untersuchen (調べる)}。', de: 'Das weiß ich natürlich. Ich habe erst einmal den Berg untersucht.' },
        ],
      },
      {
        scene: 'entrance',
        cast: [
          { id: 'nakayama', pose: 'bow', face: 'happy', view: 'side', indoors: true, x: 74, y: 178, size: 0.74 },
          { id: 'mariko', pose: 'stand', face: 'happy', view: 'side', flip: true, indoors: true, x: 232, y: 178, size: 0.74 },
          { id: 'biji', pose: 'cross', face: 'proud', indoors: true, x: 302, y: 178, size: 0.74 },
        ],
        lines: [
          { who: 'nakayama', jp: 'いらっしゃいませ。[外|そと]は[寒|さむ]かったでしょう。', de: 'Herzlich willkommen. Draußen war es bestimmt kalt.' },
          { who: 'nakayama', jp: 'くつは、ここで{[脱|ぬ]いで|ausziehen (脱ぐ)}ください。{ろうか|Flur}では、{スリッパ|Hausschuhe, Pantoffeln}を{[履|は]いて|an den Füßen tragen (履く)}ください。', de: 'Die Schuhe ziehen Sie bitte hier aus. Im Flur tragen Sie bitte die Pantoffeln.', concept: 'c-kleidung' },
          { who: 'nakayama', jp: 'トイレには、トイレのスリッパがあります。トイレの[外|そと]では、{[履|は]かないで|nicht an den Füßen tragen (履く)}ください。', de: 'In der Toilette gibt es eigene Toilettenpantoffeln. Außerhalb der Toilette tragen Sie die bitte nicht.', concept: 'c-nai-form' },
          { who: 'biji', jp: '{もちろん|natürlich, selbstverständlich}です。いい[探偵|たんてい]は、いつも{[足|あし]もと|die Stelle, wo die Füße stehen}を[見|み]ています。', de: 'Selbstverständlich. Ein guter Detektiv achtet immer auf seine Füße.' },
          { jp: '{げんかん|Eingangsbereich, in dem man die Schuhe auszieht}に、くつがあります。ぼくのくつ、マリコさんのくつ、[中山|なかやま]さんのくつ……。{もう[一人|ひとり]|noch eine weitere Person}、{お[客|きゃく]さん|Gast}がいますね。', de: 'Im Eingang stehen Schuhe. Meine, Marikos, die von Nakayama … Da ist wohl noch ein Gast.' },
        ],
      },
      {
        scene: 'alcove',
        cast: [
          { id: 'biji', pose: 'point', face: 'surprised', view: 'side', indoors: true, x: 52, size: 0.74 },
          { id: 'nakayama', pose: 'cheer', face: 'worried', marks: ['sweat'], indoors: 'tatami', x: 306, size: 0.72 },
        ],
        lines: [
          { jp: '[部屋|へや]に、[大|おお]きい[招|まね]き[猫|ねこ]がありました。[右手|みぎて]を{[上|あ]げて|heben (上げる)}います。', de: 'Im Zimmer stand eine große Winkekatze. Sie hob die rechte Pfote.' },
          { who: 'nakayama', jp: 'お[客|きゃく]さま、スリッパ！ {たたみ|Matten aus Reisstroh}の[上|うえ]では、スリッパを[脱|ぬ]いでください！', de: 'Mein Herr, die Pantoffeln! Auf den Tatami ziehen Sie die Pantoffeln bitte aus!' },
          { who: 'biji', jp: '{わざと|mit Absicht}です。たたみを[調|しら]べていました。……[猫|ねこ]に{さわって|anfassen (さわる)}もいいですか。', de: 'Das war Absicht. Ich habe die Tatami untersucht. … Darf ich die Katze anfassen?', concept: 'c-temo-ii' },
          { who: 'nakayama', jp: 'さわらないほうがいいですよ。……{[怒|おこ]ります|wütend werden (怒る)}から。', de: 'Fassen Sie sie besser nicht an. … Sonst wird da jemand wütend.', concept: 'c-hou-ga-ii' },
          { who: 'mariko', jp: 'だれが[怒|おこ]りますか。', de: 'Wer wird dann wütend?' },
          { jp: '[中山|なかやま]さんは、[何|なに]も[言|い]いませんでした。{[有名|ゆうめい]|berühmt}な[探偵|たんてい]の[前|まえ]ですからね。', de: 'Nakayama sagte nichts. Kein Wunder, so vor einem berühmten Detektiv.' },
        ],
      },

      {
        quiz: {
          label: 'Spurensuche',
          question: '[絵|え]を[見|み]てください。げんかんに、くつは{[何足|なんぞく]|wie viele Paar}ありますか。',
          questionDe: 'Sieh dir das Bild an: Wie viele Paar Schuhe stehen im Eingang?',
          picture: 'entrance',
          options: [
            { jp: '[三足|さんぞく]あります。' },
            { jp: '[四足|よんそく]あります。', isRight: true },
            { jp: '[八足|はっそく]あります。' },
          ],
          explanation: '足 zählt Paare, nicht einzelne Schuhe. Vier Paar gehören vier Menschen: Biji, Mariko, Nakayama und einem Gast, den noch niemand gesehen hat.',
          concept: 'c-zaehler',
          clue: { jp: 'くつは[四足|よんそく]です。[旅館|りょかん]に[四人|よにん]います。', de: 'Vier Paar Schuhe, vier Menschen im Haus.' },
        },
      },
      {
        quiz: {
          label: 'Zugehört?',
          question: '[中山|なかやま]さんは、[一|ひと]つの{[質問|しつもん]|Frage}に{[答|こた]えません|antworten (答える)}でした。どの[質問|しつもん]ですか。',
          questionDe: 'Auf eine Frage hat Nakayama nicht geantwortet. Auf welche?',
          options: [
            { jp: '「[猫|ねこ]にさわってもいいですか。」' },
            { jp: '「だれが[怒|おこ]りますか。」', isRight: true },
            { jp: '「トイレはどこにありますか。」' },
          ],
          explanation: 'Auf だれが怒りますか sagt er nichts: 何も言いませんでした. Nakayama verschweigt also etwas.',
          clue: { jp: '[猫|ねこ]にさわると、だれかが[怒|おこ]ります。だれですか。', de: 'Wer die Katze anfasst, macht jemanden wütend. Aber wen?' },
        },
      },

      { heading: '[夜|よる]の[二時|にじ]', de: 'Zwei Uhr nachts' },
      {
        scene: 'guard',
        cast: [{ id: 'biji', pose: 'cross', face: 'proud', x: 84, y: 214, size: 0.78, indoors: 'tatami' }],
        lines: [
          { jp: '[夜|よる]の[十時|じゅうじ]です。[雪|ゆき]が{やみました|aufhören, von Regen oder Schnee (やむ)}。とても[静|しず]かです。', de: 'Es ist zehn Uhr abends. Es hat aufgehört zu schneien. Alles ist ganz still.' },
          { jp: 'マリコさんは、[隣|となり]の[部屋|へや]にいます。ぼくは、[一人|ひとり]で[猫|ねこ]を[守|まも]っています。', de: 'Mariko ist im Zimmer nebenan. Ich bewache die Katze allein.' },
          { who: 'biji', jp: 'どろぼうさん！ {いつでも|jederzeit}[来|き]てください！ ぼくは[朝|あさ]まで[寝|ね]ません！', de: 'Liebe Diebe! Kommt, wann immer ihr wollt! Ich schlafe bis zum Morgen nicht!', concept: 'c-kara-made' },
          { jp: 'お[茶|ちゃ]を[飲|の]みました。{まんじゅう|gedämpftes Gebäck mit süßer Füllung}を[四|よっ]つ[食|た]べました。{[座布団|ざぶとん]|Sitzkissen}は、とても{やわらかい|weich}です。', de: 'Ich trank Tee. Ich aß vier Manju. Das Sitzkissen ist sehr weich.' },
        ],
      },
      {
        scene: 'doze',
        cast: [],
        sound: 'グー…グー…',
        soundAt: [96, 34],
        lines: [
          { jp: 'ぼくは[目|め]を{[閉|と]じました|schließen, von Augen oder Büchern (閉じる)}。[寝|ね]ていません。{[考|かんが]えて|nachdenken (考える)}いました。', de: 'Ich schloss die Augen. Ich habe nicht geschlafen. Ich habe nachgedacht.' },
          { jp: '「グー、グー」は、ぼくが[考|かんが]える{[音|おと]|Geräusch}です。', de: '„Chrr, chrr“ ist das Geräusch, das ich beim Nachdenken mache.' },
          { who: 'nakayama', jp: 'いない！ [猫|ねこ]がいない！！', de: 'Sie ist weg! Die Katze ist weg!!', loud: true },
        ],
      },
      {
        scene: 'alcoveEmpty',
        cast: [
          { id: 'nakayama', pose: 'cheer', face: 'worried', marks: ['sweat'], indoors: 'tatami', x: 62, size: 0.74 },
          { id: 'mariko', pose: 'cross', face: 'neutral', indoors: 'tatami', x: 258, size: 0.7 },
          { id: 'biji', pose: 'stand', face: 'surprised', indoors: 'tatami', x: 326, size: 0.8 },
        ],
        lines: [
          { jp: '[夜|よる]の[二時|にじ]です。[招|まね]き[猫|ねこ]の{[場所|ばしょ]|Platz, Ort}には、[何|なに]もありません。', de: 'Es ist zwei Uhr nachts. Am Platz der Winkekatze ist nichts.' },
          { who: 'nakayama', jp: '[十二時|じゅうにじ]には、まだここにいました！', de: 'Um zwölf war sie noch hier!' },
          { who: 'mariko', jp: 'ビジーさん。[寝|ね]ていましたか。', de: 'Biji. Haben Sie geschlafen?' },
          { who: 'biji', jp: 'いいえ！ ぼくは{ずっと|die ganze Zeit}[起|お]きていました！', de: 'Nein! Ich war die ganze Zeit wach!' },
        ],
      },
      {
        quiz: {
          label: 'Verhör',
          question: 'ビジーさんは「ずっと[起|お]きていました」と[言|い]いました。{[本当|ほんとう]|wahr, die Wahrheit}ですか。{しょうこ|Beweis}はどこにありますか。',
          questionDe: 'Biji sagt, er sei die ganze Zeit wach gewesen. Tippe auf den Beweis, dass das nicht stimmt.',
          scene: 'alcoveEmpty',
          cast: [
            { id: 'nakayama', pose: 'cheer', face: 'worried', marks: ['sweat'], indoors: 'tatami', x: 62, size: 0.74 },
            { id: 'mariko', pose: 'cross', face: 'neutral', indoors: 'tatami', x: 258, size: 0.7 },
            { id: 'biji', pose: 'stand', face: 'surprised', indoors: 'tatami', x: 326, size: 0.8 },
          ],
          options: [
            { jp: '[中山|なかやま]さんの[顔|かお]', spot: [62, 96, 27] },
            { jp: 'マリコさんの[顔|かお]', spot: [258, 101, 25] },
            { jp: 'ビジーさんのほっぺた', spot: [330, 86, 30], isRight: true },
          ],
          explanation: 'Auf seiner Wange sind Streifen: der Abdruck vom Sitzkissen. ずっと起きていました stimmt also nicht. Wir wissen nur, was Nakayama sagt: Um zwölf war die Katze noch da.',
          concept: 'c-te-iru',
          clue: { jp: '[猫|ねこ]は、[十二時|じゅうにじ]と[二時|にじ]の{[間|あいだ]|Zeitraum dazwischen}に[消|き]えました。だれも[見|み]ていません。', de: 'Die Katze verschwand zwischen zwölf und zwei. Niemand hat es gesehen.' },
        },
      },
      {
        lines: [
          { who: 'mariko', jp: '{ほっぺた|Wange}に、[座布団|ざぶとん]の{あと|Abdruck, Spur}がありますよ。', de: 'Sie haben da den Abdruck vom Sitzkissen auf der Wange.' },
          { who: 'biji', jp: 'これは……{[古|ふる]い|alt}{[傷|きず]|Wunde, Narbe}です！', de: 'Das ist … eine alte Narbe!' },
          { who: 'mariko', jp: 'だれも{[動|うご]かないで|sich nicht bewegen (動く)}ください。これは{[事件|じけん]|Vorfall, Kriminalfall}です。', de: 'Niemand bewegt sich. Das hier ist ein Fall.' },
          { who: 'biji', jp: 'あっ。それは、ぼくが[言|い]いたかったです。', de: 'Ach. Das wollte ich doch sagen.', concept: 'c-tai' },
        ],
      },
      {
        scene: 'snow',
        cast: [
          { id: 'mariko', pose: 'point', face: 'neutral', view: 'side', indoors: true, x: 52, size: 0.76 },
          { id: 'biji', pose: 'stand', face: 'surprised', view: 'side', flip: true, indoors: true, x: 318, size: 0.72 },
        ],
        lines: [
          { who: 'mariko', jp: '[外|そと]を[見|み]てください。[雪|ゆき]は[十時|じゅうじ]にやみました。でも、[雪|ゆき]の[上|うえ]に{[足|あし]あと|Fußspur}がありません。げんかんの[前|まえ]にも、ありません。', de: 'Sehen Sie nach draußen. Um zehn hat es aufgehört zu schneien. Aber im Schnee sind keine Fußspuren. Auch vor dem Eingang nicht.' },
          { who: 'mariko', jp: 'げんかんのくつも、まだ{[四足|よんそく]|vier Paar (足 zählt Schuhe)}あります。', say: 'げんかんのくつも、まだよんそくあります。', de: 'Auch die Schuhe im Eingang sind noch alle da, vier Paar.' },
          { jp: 'マリコさんは、ぼくの[顔|かお]を[見|み]ました。ぼくは[考|かんが]えました。[長|なが]い[時間|じかん]、[考|かんが]えました。', de: 'Mariko sah mich an. Ich überlegte. Ich überlegte sehr lange.' },
        ],
      },
      {
        quiz: {
          label: 'Kombiniere',
          question: '{[犯人|はんにん]|Täter, Täterin}は、[今|いま]どこにいますか。',
          questionDe: 'Wo ist der Täter jetzt? Schneller als Biji!',
          options: [
            { jp: '[雪|ゆき]の[中|なか]にいます。' },
            { jp: '[旅館|りょかん]の[中|なか]にいます。', isRight: true },
            { jp: 'バス[停|てい]にいます。' },
          ],
          explanation: 'Die Katze verschwand nach zwölf, geschneit hat es nur bis zehn. Wer danach hinausging, hätte Spuren hinterlassen. Und alle Schuhe sind noch da.',
          concept: 'c-kara-node',
          clue: { jp: '[足|あし]あとがありません。だれも[外|そと]に[出|で]ていません。', de: 'Keine Fußspuren. Niemand hat das Haus verlassen.' },
        },
      },
      {
        scene: 'accuse',
        cast: [
          { id: 'biji', pose: 'cheer', face: 'laugh', marks: ['joy'], indoors: true, x: 120, size: 0.84 },
          { id: 'mariko', pose: 'cross', face: 'neutral', indoors: true, x: 282, size: 0.78 },
        ],
        lines: [
          { who: 'biji', jp: 'わかりました！ [犯人|はんにん]は、まだこの[旅館|りょかん]の[中|なか]にいます！', de: 'Ich habe es! Der Täter ist noch hier im Gasthaus!', loud: true },
          { who: 'mariko', jp: 'そうですね。', de: 'So ist es.' },
          { jp: '{やっぱり|wie gedacht, eben doch}、ぼくは{[天才|てんさい]|Genie}です。', de: 'Ich bin eben doch ein Genie.' },
          { who: 'mariko', jp: 'では、ビジーさん。もう[一人|ひとり]のお[客|きゃく]さんは、[今|いま]どこですか。', de: 'Nun denn, Biji. Wo ist eigentlich der andere Gast?' },
        ],
      },

      { heading: '[三人|さんにん]の[犯人|はんにん]', de: 'Drei Täter' },
      {
        scene: 'fridge',
        cast: [
          { id: 'yamada', pose: 'shrug', face: 'happy', indoors: true, x: 176, size: 0.76 },
          { id: 'mariko', pose: 'think', face: 'neutral', indoors: true, x: 62, size: 0.76 },
        ],
        lines: [
          { jp: 'もう[一人|ひとり]のお[客|きゃく]さんは、[山田|やまだ]さんです。[古|ふる]い[物|もの]を[売|う]っています。[口|くち]の[上|うえ]に、[白|しろ]い[物|もの]が{ついて|haften, dran sein (つく)}います。', de: 'Der andere Gast ist Yamada. Er verkauft alte Sachen. Über seinem Mund hängt etwas Weißes.' },
          { who: 'mariko', jp: '[山田|やまだ]さん。[今夜|こんや]、[何|なに]をしていましたか。', de: 'Herr Yamada. Was haben Sie heute Abend gemacht?' },
          { who: 'yamada', jp: '[十二時|じゅうにじ]まで、[温泉|おんせん]に[入|はい]ったり、{[歌|うた]|Lied}を[歌|うた]ったりしていました。それから、[牛乳|ぎゅうにゅう]を[飲|の]みました。', de: 'Bis zwölf habe ich gebadet, gesungen und so weiter. Und dann habe ich Milch getrunken.', concept: 'c-tari-tari' },
          { who: 'mariko', jp: '[何本|なんぼん][飲|の]みましたか。', de: 'Wie viele Flaschen?' },
          { who: 'yamada', jp: '[一本|いっぽん]だけです。お[腹|なか]が{[弱|よわ]い|schwach, empfindlich}ですから。', de: 'Nur eine. Ich habe nämlich einen empfindlichen Magen.', concept: 'c-dake' },
        ],
      },
      {
        quiz: {
          label: 'Spurensuche',
          question: '[山田|やまだ]さんの[話|はなし]と{[違|ちが]う|anders sein, nicht stimmen}[物|もの]は、どこにありますか。',
          questionDe: 'Etwas im Bild passt nicht zu dem, was Yamada sagt. Tippe darauf.',
          scene: 'fridge',
          cast: [{ id: 'yamada', pose: 'shrug', face: 'happy', indoors: true, x: 176, size: 0.76 }],
          options: [
            { jp: '[時計|とけい]', spot: [118, 62, 25] },
            { jp: '[山田|やまだ]さんの[口|くち]', spot: [176, 100, 25] },
            { jp: '[牛乳|ぎゅうにゅう]のびん', spot: [293, 58, 30], isRight: true },
          ],
          explanation: 'Yamada sagt 一本だけ, nur eine Flasche. Auf dem Kühlschrank stehen aber zwei leere. Entweder lügt er, oder jemand anderes hatte auch Durst. びん heißt Flasche.',
          concept: 'c-dake',
          clue: { jp: '[牛乳|ぎゅうにゅう]のびんは[二本|にほん]あります。[山田|やまだ]さんは「[一本|いっぽん]だけです」と[言|い]いました。', de: 'Zwei leere Milchflaschen. Yamada will nur eine getrunken haben.' },
        },
      },
      {
        scene: 'accuse',
        cast: [
          { id: 'mariko', pose: 'cross', face: 'neutral', indoors: true, x: 322, y: 200, size: 0.66 },
          { id: 'nakayama', pose: 'stand', face: 'worried', indoors: true, x: 256, y: 202, size: 0.68 },
          { id: 'yamada', pose: 'stand', face: 'surprised', marks: ['sweat'], indoors: true, x: 184, size: 0.76 },
          { id: 'biji', pose: 'point', face: 'angry', view: 'side', indoors: true, x: 62, size: 0.84 },
        ],
        lines: [
          { who: 'biji', jp: '[犯人|はんにん]は、[山田|やまだ]さんです！ [古|ふる]い[猫|ねこ]がほしいでしょう！', de: 'Der Täter sind Sie, Herr Yamada! Sie wollen doch die alte Katze haben!', loud: true, concept: 'c-hoshii' },
          { who: 'yamada', jp: 'ほしいです。でも、[私|わたし]じゃありません！', de: 'Haben will ich sie schon. Aber ich war es nicht!' },
          { who: 'nakayama', jp: 'あの[猫|ねこ]は、とても{[重|おも]い|schwer}です。{[昔|むかし]|früher, vor langer Zeit}、[三人|さんにん]で{[運|はこ]びました|tragen, transportieren (運ぶ)}。', de: 'Die Katze ist sehr schwer. Früher haben wir sie einmal zu dritt getragen.' },
          { who: 'biji', jp: 'わかりました！ [犯人|はんにん]は[三人|さんにん]です！ [山田|やまだ]さんと、[中山|なかやま]さんと……マリコさん！', de: 'Ich habe es! Es sind drei Täter! Yamada, Nakayama und … Mariko!' },
          { who: 'mariko', jp: '……ビジーさん。お[茶|ちゃ]をたくさん[飲|の]みましたね。トイレは、あちらですよ。', de: '… Biji. Sie haben viel Tee getrunken. Die Toilette ist dort drüben.' },
        ],
      },
      {
        scene: 'corridor',
        cast: [
          { id: 'biji', pose: 'cheer', face: 'worried', marks: ['sweat'], indoors: true, x: 8, y: 196, size: 0.66, turn: 90 },
          { id: 'mariko', pose: 'think', face: 'neutral', indoors: true, x: 318, size: 0.72 },
        ],
        lines: [
          { who: 'biji', jp: 'マリコさん！ トイレのスリッパがありません！', de: 'Mariko! Die Toilettenpantoffeln sind weg!' },
          { jp: 'ぼくは、ろうかで{ころびました|hinfallen (ころぶ)}。[目|め]の[前|まえ]に、スリッパが{[片方|かたほう]|einer von einem Paar}だけありました。', de: 'Ich fiel im Flur hin. Direkt vor meinen Augen lag ein einzelner Pantoffel.' },
          { who: 'biji', jp: '{[見|み]つけました|finden (見つける)}！ わざところびました！', de: 'Gefunden! Ich bin mit Absicht hingefallen!' },
          { who: 'mariko', jp: 'だれかが、トイレのスリッパでろうかを[歩|ある]きましたね。', de: 'Da ist wohl jemand mit Toilettenpantoffeln durch den Flur gelaufen.' },
          { who: 'biji', jp: 'えっ！ {そんな|so ein, solch}こと、{[人間|にんげん]|Mensch}はしませんよ！', de: 'Was?! So etwas tut doch kein Mensch!' },
          { who: 'mariko', jp: '……そうですね。', de: '… Stimmt.' },
        ],
      },
      {
        quiz: {
          label: 'Spurensuche',
          question: 'だれかが、トイレのスリッパで[歩|ある]きました。どこへ[行|い]きましたか。',
          questionDe: 'Jemand ist mit den Toilettenpantoffeln gelaufen. Wohin? Schau dir das Bild genau an.',
          picture: 'corridor',
          options: [
            { jp: '[温泉|おんせん]へ[行|い]きました。', isRight: true },
            { jp: 'トイレへ[行|い]きました。' },
            { jp: '[外|そと]へ[行|い]きました。' },
          ],
          explanation: 'Die Spitze des Pantoffels zeigt auf den Vorhang mit dem Zeichen ゆ. Es steht für heißes Wasser und hängt vor vielen Bädern.',
          concept: 'c-e',
          clue: { jp: 'トイレのスリッパが、ろうかに[片方|かたほう]だけあります。[温泉|おんせん]のほうを{[向|む]いて|in eine Richtung zeigen (向く)}います。', de: 'Ein einzelner Toilettenpantoffel im Flur, die Spitze zeigt zum Bad.' },
        },
      },
      {
        quiz: {
          label: 'Das Verhör noch einmal',
          question: '[中山|なかやま]さんは、{へんな|seltsam}ことを[言|い]いました。どれですか。',
          questionDe: 'Nakayama hat etwas Seltsames gesagt. Was? Achte auf die Grammatik.',
          options: [
            { jp: '「いない！ [猫|ねこ]がいない！」', isRight: true },
            { jp: '「たたみの[上|うえ]では、スリッパを[脱|ぬ]いでください！」' },
            { jp: '「あの[猫|ねこ]は、とても[重|おも]いです。」' },
          ],
          explanation: 'Fehlt ein Ding, heißt es ない, von あります. Nakayama sagt aber いない, und auch ここにいました statt ありました. Ein Versehen, mitten in der Aufregung?',
          concept: 'c-arimasu-imasu',
          clue: { jp: '[中山|なかやま]さんは「[猫|ねこ]がない」じゃなくて、「[猫|ねこ]がいない」と[言|い]いました。', de: 'Nakayama sagte „inai“ statt „nai“.' },
        },
      },
      {
        quiz: {
          id: 'verdacht',
          isGuess: true,
          label: 'Dein Verdacht',
          question: 'だれが[猫|ねこ]を[取|と]りましたか。',
          questionDe: 'Wer hat die Katze genommen? Lies deine Akte und leg dich fest, bevor es Mariko tut. Ob du recht hast, erfährst du im nächsten Kapitel.',
          options: [
            { jp: '[山田|やまだ]さんが[取|と]りました。', verdict: 'Er wollte die Katze haben, und sein Milchbart sah verdächtig aus. Aber er hat wirklich nur gebadet, gesungen und eine Flasche getrunken. Allein hätte er sie auch nicht tragen können.' },
            { jp: '[中山|なかやま]さんが[取|と]りました。', verdict: 'Guter Riecher: Er hat etwas verschwiegen. Gestohlen hat er sie aber nicht, er ahnte nur, was heute Nacht passieren könnte.' },
            { jp: 'だれも[取|と]っていません。', verdict: 'Richtig kombiniert. Zu schwer für einen allein, keine Spuren im Schnee und niemand, der es gewesen sein kann: Dann ist die Katze selbst gegangen.', isRight: true },
          ],
        },
      },

      { heading: '「ない」と「いない」', de: '„Nicht da“ und „nicht da“' },
      {
        scene: 'accuse',
        cast: [
          { id: 'mariko', pose: 'think', face: 'neutral', indoors: true, x: 92, size: 0.84 },
          { id: 'nakayama', pose: 'stand', face: 'worried', marks: ['sweat'], indoors: true, x: 280, size: 0.84 },
        ],
        lines: [
          { who: 'mariko', jp: '[中山|なかやま]さん。{さっき|eben, vorhin}、「[猫|ねこ]がいない」と[言|い]いましたね。', de: 'Herr Nakayama. Sie haben vorhin gesagt: „Neko ga inai.“' },
          { who: 'nakayama', jp: 'は、はい……。', de: 'J-ja …' },
          { who: 'mariko', jp: '[物|もの]は「ない」です。[人|ひと]や{[動物|どうぶつ]|Tier}は「いない」です。[招|まね]き[猫|ねこ]は[物|もの]ですよ。どうして「いない」と[言|い]いましたか。', de: 'Bei Dingen sagt man „nai“. Bei Menschen und Tieren „inai“. Eine Winkekatze ist ein Ding. Warum haben Sie „inai“ gesagt?', concept: 'c-arimasu-imasu' },
          { jp: '[中山|なかやま]さんの[顔|かお]が、{だんだん|allmählich}{[青|あお]く|青くなる: blass werden, wörtlich „blau werden“}なりました。', de: 'Nakayama wurde langsam bleich.' },
          { who: 'biji', jp: 'ぼくも、それを[聞|き]くつもりでした。', de: 'Genau das wollte ich auch gerade fragen.', concept: 'c-tsumori' },
        ],
      },
      {
        scene: 'legend',
        cast: [{ id: 'nakayama', pose: 'stand', face: 'neutral', indoors: true, x: 180, size: 0.8 }],
        lines: [
          { who: 'nakayama', jp: '[日本|にほん]には、[古|ふる]い[話|はなし]があります。[物|もの]は、[百歳|ひゃくさい]で{[生|い]き[物|もの]|Lebewesen}になります。', de: 'In Japan gibt es eine alte Geschichte. Mit hundert Jahren werden Dinge lebendig.' },
          { who: 'nakayama', jp: '「{つくもがみ|Gegenstand, der nach hundert Jahren eine Seele bekommt}」です。', de: 'Man nennt sie „Tsukumogami“.' },
          { who: 'biji', jp: 'ははは！ でも、[百歳|ひゃくさい]は[明日|あした]でしょう？', de: 'Hahaha! Aber hundert wird sie doch erst morgen, oder?' },
          { who: 'mariko', jp: 'ビジーさん。[今|いま]、[何時|なんじ]ですか。', de: 'Biji. Wie spät ist es jetzt?' },
          { who: 'biji', jp: '[二時半|にじはん]です。……それが、どうしましたか。', de: 'Halb drei. … Ja, und?' },
        ],
      },
      {
        quiz: {
          label: 'Kombiniere',
          question: 'マリコさんは、どうして[時間|じかん]を[聞|き]きましたか。',
          questionDe: 'Warum hat Mariko nach der Uhrzeit gefragt?',
          options: [
            { jp: '[山田|やまだ]さんが[寝|ね]ていますから。' },
            { jp: 'もう[朝|あさ]ですから。' },
            { jp: '[猫|ねこ]は、もう[百歳|ひゃくさい]ですから。', isRight: true },
          ],
          explanation: 'Um Mitternacht hat ein neuer Tag angefangen. Das „morgen“ von gestern Abend ist jetzt heute, und die Katze ist seit zweieinhalb Stunden hundert.',
          clue: { jp: '[猫|ねこ]は[夜|よる]の[十二時|じゅうにじ]に[百歳|ひゃくさい]になりました。', de: 'Seit Mitternacht ist die Katze hundert.' },
        },
      },
      {
        scene: 'bathDoor',
        sound: 'ピチャ…',
        soundAt: [284, 120],
        cast: [
          { id: 'mariko', pose: 'walk', face: 'neutral', view: 'side', indoors: true, x: 178, size: 0.76 },
          { id: 'biji', pose: 'shrug', face: 'worried', marks: ['sweat'], indoors: true, x: 70, size: 0.76 },
        ],
        lines: [
          { who: 'mariko', jp: 'もう[十二時|じゅうにじ]を{[過|す]ぎました|vorbei sein, überschreiten (過ぎる)}よ。「[明日|あした]」は、もう[今日|きょう]です。', de: 'Es ist schon nach zwölf. „Morgen“ ist jetzt heute.' },
          { jp: 'そのとき、[温泉|おんせん]から{[音|おと]がしました|ein Geräusch war zu hören}。', de: 'In diesem Moment kam ein Geräusch aus dem Bad.' },
          { who: 'mariko', jp: '[行|い]きましょう。', de: 'Gehen wir.', concept: 'c-mashou-masenka' },
          { who: 'biji', jp: 'ぼくは、ここでドアを[守|まも]ります。……{[怖|こわ]く|Angst haben, unheimlich (怖い)}ないですよ。', de: 'Ich bewache hier die Tür. … Ich habe keine Angst.' },
          { who: 'biji', jp: 'あっ、マリコさん！ {[服|ふく]|Kleidung}を[着|き]て[温泉|おんせん]に[入|はい]ってはいけません！', de: 'Ah, Mariko! Man darf nicht mit Kleidung ins Bad!', concept: 'c-te-wa-ikemasen' },
          { who: 'mariko', jp: '[今|いま]は、お[風呂|ふろ]より[事件|じけん]のほうが{[大切|たいせつ]|wichtig}です。', de: 'Gerade ist der Fall wichtiger als das Bad.', concept: 'c-yori' },
        ],
      },
      {
        scene: 'bath',
        cast: [],
        lines: [
          { jp: '{お[湯|ゆ]|heißes Wasser}の[中|なか]に、[猫|ねこ]がいました。{[頭|あたま]|Kopf}の[上|うえ]に、[小|ちい]さいタオルがあります。', de: 'Im heißen Wasser saß die Katze. Auf dem Kopf hatte sie ein kleines Handtuch.' },
          { who: 'cat', jp: 'ドアを{[閉|し]めて|schließen (閉める)}ください。[寒|さむ]いです。', de: 'Machen Sie bitte die Tür zu. Es ist kalt.' },
          { jp: '[猫|ねこ]が[話|はな]しました。', de: 'Die Katze hat gesprochen.' },
        ],
      },
      {
        quiz: {
          label: 'Spurensuche',
          question: 'だれが{[二本目|にほんめ]|die zweite Flasche}の[牛乳|ぎゅうにゅう]を[飲|の]みましたか。しょうこはどこにありますか。',
          questionDe: 'Wer hat die zweite Flasche Milch getrunken? Tippe auf den Beweis.',
          scene: 'bath',
          cast: [],
          options: [
            { jp: 'スリッパ', spot: [66, 98, 32] },
            { jp: 'タオル', spot: [180, 72, 25] },
            { jp: '[牛乳|ぎゅうにゅう]のふた', spot: [304, 101, 28], isRight: true },
          ],
          explanation: 'Auf dem Stein liegt der Pappdeckel einer Milchflasche (ふた). Yamada trank seine Milch erst nach dem Bad, von ihm ist er also nicht. Die Katze hat sich am Kühlschrank bedient und den Deckel mitgebracht. Links liegt übrigens der andere Pantoffel.',
          clue: { jp: '[二本目|にほんめ]の[牛乳|ぎゅうにゅう]は、[猫|ねこ]が[飲|の]みました。', de: 'Die zweite Milch hat die Katze getrunken.' },
        },
      },
      {
        scene: 'faint',
        cast: [
          { id: 'mariko', pose: 'stand', face: 'neutral', view: 'side', flip: true, indoors: true, x: 268, y: 176, size: 0.74 },
          { id: 'biji', pose: 'stand', face: 'sleepy', indoors: true, x: 344, y: 205, size: 0.7, turn: -90 },
        ],
        lines: [
          { who: 'mariko', jp: 'やっぱり、[人間|にんげん]じゃありませんでしたね。', de: 'Es war also wirklich kein Mensch.' },
          { jp: 'ぼくも、[中|なか]に[入|はい]りました。そして、[猫|ねこ]の[頭|あたま]にさわりました。', de: 'Auch ich ging hinein. Und fasste der Katze an den Kopf.' },
          { who: 'cat', jp: 'さわらないでください！ [怒|おこ]りますよ！', de: 'Nicht anfassen! Sonst werde ich wütend!', loud: true },
          { jp: 'ぼくは、{[床|ゆか]|Fußboden}で[少|すこ]し[休|やす]みました。', de: 'Ich ruhte mich ein wenig auf dem Fußboden aus.' },
          { who: 'biji', jp: 'だいじょうぶです。[床|ゆか]を[調|しら]べています。', de: 'Alles in Ordnung. Ich untersuche den Boden.' },
          { who: 'cat', jp: '[私|わたし]は[百年間|ひゃくねんかん]、ずっと[手|て]を[上|あ]げていました。ですから、{[肩|かた]|Schulter}がとても{[痛|いた]い|schmerzhaft; es tut weh}です。', de: 'Ich habe hundert Jahre lang ununterbrochen die Pfote gehoben. Deshalb tut mir die Schulter furchtbar weh.' },
          { who: 'mariko', jp: '……お[湯|ゆ]に[入|はい]る[前|まえ]に、{[体|からだ]|Körper}を{[洗|あら]いました|waschen (洗う)}か。', de: '… Haben Sie sich gewaschen, bevor Sie ins Wasser gegangen sind?', concept: 'c-reihenfolge' },
          { who: 'cat', jp: 'もちろんです。ここは[日本|にほん]ですよ。', de: 'Selbstverständlich. Wir sind hier in Japan.' },
          { who: 'cat', jp: '[朝|あさ]{までに|bis spätestens}[帰|かえ]ります。だれにも[言|い]わないでください。', de: 'Bis zum Morgen bin ich zurück. Sagen Sie es bitte niemandem.' },
          { who: 'mariko', jp: '[本当|ほんとう]に、[朝|あさ]までに[帰|かえ]りますか。', de: 'Sind Sie bis zum Morgen wirklich zurück?' },
          { who: 'cat', jp: '……{たぶん|wahrscheinlich, vielleicht}。', de: '… Wahrscheinlich.' },
        ],
      },
      { verdict: 'verdacht' },

      { heading: '[左手|ひだりて]', de: 'Die linke Pfote' },
      {
        scene: 'alcoveMorning',
        cast: [
          { id: 'nakayama', pose: 'stand', face: 'happy', view: 'side', indoors: 'tatami', x: 58, size: 0.74 },
          { id: 'mariko', pose: 'stand', face: 'happy', view: 'side', flip: true, indoors: 'tatami', x: 306, size: 0.74 },
        ],
        lines: [
          { jp: '{[次|つぎ]|nächster}の[朝|あさ]、[猫|ねこ]はいつもの[場所|ばしょ]にありました。', de: 'Am nächsten Morgen stand die Katze wieder an ihrem Platz.' },
          { who: 'mariko', jp: 'ビジーさん。「いました」ですよ。', de: 'Biji. Es heißt „imashita“.' },
          { jp: '[猫|ねこ]の[前|まえ]に、[百円|ひゃくえん]がありました。[牛乳|ぎゅうにゅう]のお[金|かね]です。トイレのスリッパも、トイレに[帰|かえ]っていました。', de: 'Vor der Katze lagen hundert Yen. Das Geld für die Milch. Auch die Toilettenpantoffeln waren in die Toilette zurückgekehrt.' },
          { who: 'nakayama', jp: '{よかった|zum Glück, wie gut}。{[何|なに]もありませんでした|hier: es ist nichts passiert}ね。', de: 'Zum Glück. Es ist nichts passiert, nicht wahr?' },
          { who: 'mariko', jp: 'はい。[何|なに]もありませんでした。', de: 'Ja. Es ist nichts passiert.' },
        ],
      },
      {
        quiz: {
          label: 'Spurensuche',
          question: '[昨日|きのう]の[猫|ねこ]と、[今日|きょう]の[猫|ねこ]は[同|おな]じですか。[違|ちが]うところはどこですか。',
          questionDe: 'Etwas an der Katze ist anders als gestern. Tippe darauf.',
          scene: 'alcoveMorning',
          cast: [],
          options: [
            { jp: '[猫|ねこ]のお[腹|なか]', spot: [180, 146, 25] },
            { jp: '[猫|ねこ]の[手|て]', spot: [212, 92, 27], isRight: true },
            { jp: '[猫|ねこ]の[耳|みみ]', spot: [164, 78, 25] },
          ],
          explanation: 'Gestern hob sie die rechte Pfote (右手), heute die linke (左手). Rechts und links gelten aus Sicht der Katze.',
          clue: { jp: '[昨日|きのう]は[右手|みぎて]、[今日|きょう]は[左手|ひだりて]です。', de: 'Gestern die rechte Pfote, heute die linke.' },
        },
      },
      {
        scene: 'call',
        cast: [
          { id: 'biji', pose: 'phone', hold: 'receiver', face: 'proud', indoors: true, x: 88, size: 0.8 },
          { id: 'geenen', pose: 'phone', hold: 'receiver', face: 'surprised', x: 262, size: 0.8 },
        ],
        lines: [
          { jp: 'ぼくは、ゲーネンさんに[電話|でんわ]をかけました。', de: 'Ich rief Geenen an.' },
          { who: 'biji', jp: 'ゲーネンさん！ ぼくが{やりました|tun, machen (やる)}！ [全部|ぜんぶ]、ぼくがやりました！', de: 'Geenen! Ich war es! Alles, das war alles ich!' },
          { who: 'geenen', jp: 'えっ！？ ビジーさんが[犯人|はんにん]ですか！？', de: 'Was?! Sie sind der Täter?!' },
          { who: 'mariko', jp: 'ビジーさん。それは、[犯人|はんにん]の{[言葉|ことば]|Wort, Worte}です。', de: 'Biji. So reden Täter.' },
          { who: 'biji', jp: '……ぼくが、[猫|ねこ]を[守|まも]りました。[猫|ねこ]は、ここにいます！', de: '… Ich habe die Katze beschützt. Sie ist hier!' },
          { who: 'geenen', jp: 'さすがビジーさん！ [犯人|はんにん]はだれでしたか。', de: 'Auf Sie ist eben Verlass, Biji! Und wer war der Täter?' },
          { who: 'biji', jp: 'それは……{ひみつ|Geheimnis}です！', de: 'Das ist … ein Geheimnis!' },
          { who: 'geenen', jp: 'かっこいい！', de: 'Wie cool!' },
        ],
      },
      {
        scene: 'compare',
        cast: [],
        lines: [
          { who: 'biji', jp: 'あっ、マリコさん！ {[昨日|きのう]|gestern}は[右手|みぎて]を[上|あ]げていました。[今日|きょう]は……[左手|ひだりて]です！', de: 'Ah, Mariko! Gestern hat sie die rechte Pfote gehoben. Heute … ist es die linke!' },
          { who: 'mariko', jp: 'よく[見|み]ていますね。[右手|みぎて]はお[金|かね]を{[呼|よ]びます|herbeirufen (呼ぶ)}。[左手|ひだりて]は、お[客|きゃく]さんを[呼|よ]びます。', de: 'Gut beobachtet. Die rechte Pfote ruft Geld herbei. Die linke ruft Gäste herbei.' },
        ],
      },
      {
        quiz: {
          label: 'Was passiert gleich?',
          question: '[今日|きょう]、[旅館|りょかん]に[何|なに]が[来|き]ますか。',
          questionDe: 'Was kommt heute wohl ins Gasthaus?',
          options: [
            { jp: 'たくさんのお[金|かね]が[来|き]ます。' },
            { jp: 'たくさんのお[客|きゃく]さんが[来|き]ます。', isRight: true },
            { jp: 'たくさんの[猫|ねこ]が[来|き]ます。' },
          ],
          explanation: 'Heute ist die linke Pfote oben, und die ruft Gäste. Und die rechte Schulter darf sich endlich ausruhen.',
        },
      },
      {
        scene: 'call',
        cast: [
          { id: 'nakayama', pose: 'phone', hold: 'receiver', face: 'surprised', indoors: true, x: 88, size: 0.8 },
          { id: 'geenen', pose: 'phone', hold: 'receiver', face: 'laugh', x: 262, size: 0.8 },
        ],
        lines: [
          { jp: 'そのとき、[旅館|りょかん]の[電話|でんわ]が[鳴|な]りました。', de: 'In diesem Moment klingelte das Telefon des Gasthauses.' },
          { who: 'nakayama', jp: 'はい、[中山|なかやま][旅館|りょかん]です。……えっ！ [三十人|さんじゅうにん]ですか！？', de: 'Ja, Gasthaus Nakayama. … Was?! Dreißig Personen!?', loud: true },
          { who: 'geenen', jp: '[警察|けいさつ]の{[忘年会|ぼうねんかい]|Feier zum Jahresende}は、そこにします！ [温泉|おんせん]と[牛乳|ぎゅうにゅう]！', de: 'Die Jahresabschlussfeier der Polizei machen wir bei Ihnen! Heiße Quelle und Milch!', concept: 'c-ni-suru' },
          { jp: '[猫|ねこ]は[何|なに]も[言|い]いませんでした。でも、[少|すこ]し{[笑|わら]って|lachen, lächeln (笑う)}いました。', de: 'Die Katze sagte nichts. Aber sie lächelte ein bisschen.' },
        ],
      },
      {
        scene: 'busStop',
        cast: [
          { id: 'biji', pose: 'run', face: 'worried', view: 'side', marks: ['speed'], indoors: 'wc', x: 150, size: 0.78 },
          { id: 'mariko', pose: 'point', face: 'neutral', view: 'side', flip: true, x: 300, size: 0.76 },
        ],
        lines: [
          { jp: 'ぼくはトイレに[行|い]きました。それから、{[急|いそ]いで|sich beeilen (急ぐ)}バス[停|てい]に[行|い]きました。', de: 'Ich ging zur Toilette. Danach lief ich schnell zur Bushaltestelle.' },
          { who: 'biji', jp: 'マリコさん！ どろぼうです！ ぼくのくつがありません！', de: 'Mariko! Ein Dieb! Meine Schuhe sind weg!' },
          { who: 'mariko', jp: 'ビジーさん。[足|あし]もとを[見|み]てください。', de: 'Biji. Sehen Sie mal auf Ihre Füße.' },
          { who: 'biji', jp: '……トイレのスリッパ！ わかりました！ [犯人|はんにん]はぼくのくつを[取|と]って、これを{[置|お]きました|hinstellen, hinlegen (置く)}！', de: '… Toilettenpantoffeln! Ich habe es! Der Täter hat meine Schuhe genommen und mir die hier hingestellt!' },
          { who: 'mariko', jp: '……バスに[乗|の]りましょう。', de: '… Steigen wir in den Bus.', concept: 'c-koutsuu' },
          { jp: 'もう[次|つぎ]の[事件|じけん]です。[天才|てんさい]は、[今日|きょう]も[忙|いそが]しいです。', de: 'Schon der nächste Fall. Ein Genie hat auch heute viel zu tun.' },
        ],
      },
      {
        quiz: {
          label: 'Bijis neuer Fall',
          question: 'ビジーさんのくつは、[今|いま]どこにありますか。',
          questionDe: 'Wo sind Bijis Schuhe jetzt?',
          options: [
            { jp: 'どろぼうの[家|いえ]にあります。' },
            { jp: 'バスの[中|なか]にあります。' },
            { jp: '[旅館|りょかん]のげんかんにあります。', isRight: true },
          ],
          explanation: 'Er ist direkt von der Toilette zum Bus gelaufen. Seine Schuhe stehen noch da, wo er sie ausgezogen hat.',
          concept: 'c-arimasu-imasu',
        },
      },
    ],
    notes: [
      { jp: 'げんかんとスリッパ', de: 'Straßenschuhe bleiben im Eingang, im Flur trägt man Pantoffeln, auf Tatami-Matten geht man nur in Socken oder barfuß. Für die Toilette stehen oft eigene Pantoffeln bereit. Damit im Flur aufzutauchen ist ein klassisches Missgeschick.' },
      { jp: '[温泉|おんせん]', de: 'Ins Bad geht man ohne Kleidung und erst, nachdem man sich gründlich gewaschen hat. Das kleine Handtuch kommt nicht ins Wasser, deshalb legen es viele auf den Kopf. Eine kalte Milch danach hat Tradition.' },
      { jp: 'つくもがみ', de: 'Im japanischen Volksglauben können Gegenstände nach rund hundert Jahren eine Seele bekommen, etwa Schirme, Laternen oder Sandalen. Tsukumo ist zugleich eine alte Lesung für 九十九, neunundneunzig.' },
      { jp: '[招|まね]き[猫|ねこ]', de: 'Die Katze winkt nicht, sie ruft herbei: In Japan zeigt die Handfläche dabei nach unten. Meist heißt es, die rechte Pfote bringe Geld und die linke Gäste.' },
      { jp: '「ぼくがやりました」', de: 'やりました kann „geschafft!“ heißen. Mit が wird daraus aber „Ich war es“, der typische Satz, mit dem in Krimis jemand gesteht.' },
      { jp: '[忘年会|ぼうねんかい]', de: 'Wörtlich „Feier, um das Jahr zu vergessen“. Im Dezember feiern viele Firmen und Vereine so, manche mit Übernachtung an einer heißen Quelle.' },
    ],
  },
];

if (typeof module !== 'undefined' && module.exports) module.exports = { STORIES };
