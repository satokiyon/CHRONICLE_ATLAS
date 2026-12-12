import type { WorldEraTemplate } from './worldEras';

/**
 * 30 additional distinct world era patterns across Phases 1–5
 * (historical-inspired, fantasy, sci-fi, and surreal/mythic themes),
 * each paired with a sleep-friendly BGM style.
 */
export const EXTRA_WORLD_ERA_TEMPLATES: WorldEraTemplate[] = [
  // =========================================================================
  // PHASE 1 (+6): Early civilizations, mythic frontiers & ancient lore
  // =========================================================================
  {
    id: 'glacier_pioneer_age',
    name: '氷河期開拓時代',
    phase: 1,
    color: '#4e798c',
    bgmStyle: 'dungeon_synth',
    durationRange: [210, 440],
    tags: ['時代変遷', '氷河期開拓時代', '極寒', '開拓'],
    startTitle: '【時代の幕開け】「氷河期開拓時代」が始まる！',
    startDesc: (lead) =>
      `大陸全土を緩やかな寒冷期が包み、${lead}の民が毛皮と地熱炉を携えて凍てつく大河と雪原を切り拓く「氷河期開拓時代」が幕を開けた。`,
    startDual: {
      leftLabel: '氷原の開拓団長',
      leftText: '「凍った大河は最強の街道だ。白い嵐を越えた先に、誰も知らぬ肥沃な温泉谷が眠っている！」',
      rightLabel: '温暖地帯の商人',
      rightText: '「穀物の収穫が減り、薪と毛皮の値が跳ね上がっている。冬の備えを怠った国から傾くぞ。」',
    },
    endTitle: '【時代の終焉】「氷河期開拓時代」が雪解けとともに幕を閉じる',
    endDesc: (dur) =>
      `${dur}年続いた白銀の「氷河期開拓時代」は、氷河の後退と春風の到来によって静かに幕を下ろした。極寒を生き抜いた建築と保存食の知恵が後世に残された。`,
    endDual: {
      leftLabel: '雪解けの詩人',
      leftText: '「氷の下から再び青い河が歌い出した。長い冬を耐えた民の絆は、春の花よりも強く美しい。」',
      rightLabel: '北方鉱山主',
      rightText: '「氷が退いた岩肌から新しい鉱脈が顔を出している。次は豊かな収穫と交易の季節だ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.stability = Math.min(96, n.stability + 6);
        n.techLevel = Math.min(999, n.techLevel + 7);
      }
    },
  },
  {
    id: 'desert_caravan_age',
    name: '砂漠交易時代',
    phase: 1,
    color: '#c28b42',
    bgmStyle: 'chill_lofi',
    durationRange: [230, 480],
    tags: ['時代変遷', '砂漠交易時代', '隊商', 'オアシス'],
    startTitle: '【時代の幕開け】「砂漠交易時代」が開幕！',
    startDesc: (lead) =>
      `${lead}の商隊が星を道標に大砂丘のオアシス網を結びつけたことで、香料・絹・硝子・物語が夜風に乗って大陸を巡る「砂漠交易時代」が幕を開けた。`,
    startDual: {
      leftLabel: '大隊商の首領',
      leftText: '「昼は砂嵐を避けて休み、夜は星の下で鈴を鳴らす。砂漠は障壁ではなく、すべての都を結ぶ金色の海だ！」',
      rightLabel: '城塞都市の徴税官',
      rightText: '「隊商が運ぶ富は莫大だが、砂漠の民の自由な往来をどう管理し関税をかけるかが悩みの種だ。」',
    },
    endTitle: '【時代の終焉】「砂漠交易時代」が静かに幕を下ろす',
    endDesc: (dur) =>
      `${dur}年にわたりオアシスを繋いだ「砂漠交易時代」は、新たな外洋航路と陸路の台頭により、隊商宿の灯火と語り継がれる千夜の物語を遺して終焉を迎えた。`,
    endDual: {
      leftLabel: 'オアシス宿の老主人',
      leftText: '「鈴の音が遠ざかっても、旅人たちが交わした茶と詩の香りはこの泉に染み込んでいるよ。」',
      rightLabel: '地理学者',
      rightText: '「砂漠隊商が残した井戸と天測の記録は、そのまま大陸地図の礎となったのだ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 11);
        n.techLevel = Math.min(999, n.techLevel + 6);
        n.economyLevel = Math.min(999, n.economyLevel + 14);
      }
    },
  },
  {
    id: 'spirit_pact_age',
    name: '精霊契約時代',
    phase: 1,
    color: '#3f856d',
    bgmStyle: 'dungeon_synth',
    durationRange: [220, 460],
    weight: (nations) => (nations.some((n) => n.genre === 'fantasy' || n.magicLevel > 35) ? 1.5 : 1.0),
    tags: ['時代変遷', '精霊契約時代', '精霊', '契約'],
    startTitle: '【時代の幕開け】「精霊契約時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の古樹林で風と水の精霊王との誓約が結ばれたのを契機に、各国が自然精霊と対話し恵みを分かち合う「精霊契約時代」が訪れた。`,
    startDual: {
      leftLabel: '精霊契約の巫女',
      leftText: '「森と泉の声を聴き、節度ある礼を捧げれば、大河は決して氾濫せず豊かな実りを授けてくれる。」',
      rightLabel: '実利派の領主',
      rightText: '「精霊の機嫌ひとつで風向きが変わる世の中だ。契約の儀礼を軽んじる者はたちまち国を傾けるぞ。」',
    },
    endTitle: '【時代の終焉】「精霊契約時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年続いた「精霊契約時代」は、人類が独自の魔術理論と工学を築き始めたことで精霊たちが森の奥深くへ還り、静謐な終章を迎えた。`,
    endDual: {
      leftLabel: '森の守護者',
      leftText: '「精霊たちは去ったのではない。古い泉のほとりで、人が再び耳を澄ます日を静かに待っているのだ。」',
      rightLabel: '都市の書記',
      rightText: '「契約の言葉は今も季節の祭りや建築の紋様として、我らの暮らしに息づいている。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.magicLevel = Math.min(999, n.magicLevel + 13);
        n.stability = Math.min(96, n.stability + 5);
      }
    },
  },
  {
    id: 'silent_monastery_age',
    name: '静寂の修道院時代',
    phase: 1,
    color: '#6b6782',
    bgmStyle: 'quiet_classical',
    durationRange: [200, 430],
    tags: ['時代変遷', '静寂の修道院時代', '写本', '瞑想'],
    startTitle: '【時代の幕開け】「静寂の修道院時代」が幕を開ける',
    startDesc: (lead) =>
      `戦乱の疲れを癒やすように、${lead}の山懐に建てられた石造りの修道院群が学問・薬草・写本・静かな聖歌の揺籃となる「静寂の修道院時代」が始まった。`,
    startDual: {
      leftLabel: '修道院の写本師',
      leftText: '「蝋燭の灯りのもとで古文書を書き写す静けさこそ、乱世を超えて知恵を未来へ運ぶ方舟です。」',
      rightLabel: '野心的な諸侯',
      rightText: '「戦よりも祈りと写本が尊ばれる時代か……だが修道院が蓄えた薬学と暦の知識は侮れぬ。」',
    },
    endTitle: '【時代の終焉】「静寂の修道院時代」が静かに幕を下ろす',
    endDesc: (dur) =>
      `${dur}年にわたり大陸の記憶を静かに守り続けた「静寂の修道院時代」は、書庫の知識が街の大学と市民社会へ解き放たれたことで幕を閉じた。`,
    endDual: {
      leftLabel: '老院長',
      leftText: '「鐘の音は変わらぬまま、若者たちは書物を抱えて広い世界へ旅立ってゆく。それでよいのです。」',
      rightLabel: '新設大学の学徒',
      rightText: '「修道院が数百年かけて守ってくれた写本がなければ、私たちの学問は始まらなかった。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 13);
        n.stability = Math.min(96, n.stability + 7);
      }
    },
  },
  {
    id: 'ancient_script_age',
    name: '古代語解読時代',
    phase: 1,
    color: '#8c6d3f',
    bgmStyle: 'quiet_classical',
    durationRange: [210, 450],
    tags: ['時代変遷', '古代語解読時代', '碑文', '考古学'],
    startTitle: '【時代の幕開け】「古代語解読時代」が到来！',
    startDesc: (lead) =>
      `${lead}の河床から発掘された三言語対訳碑文をきっかけに、先史文明の失われた文字と天文・建築の秘術が次々と読み解かれる「古代語解読時代」が始まった。`,
    startDual: {
      leftLabel: '言語学者',
      leftText: '「石に刻まれた一文字が解けるたび、数千年前の詩人や技師の息遣いが蘇ってくるのです！」',
      rightLabel: '慎重派の宰相',
      rightText: '「失われた古代の知識には、不用意に呼び覚ますべきでない禁忌も含まれているかもしれぬ。」',
    },
    endTitle: '【時代の終焉】「古代語解読時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年続いた「古代語解読時代」は、主要碑文の辞典が完成し、古代の知恵が現代の学問体系へ完全に統合されたことで静かに幕を閉じた。`,
    endDual: {
      leftLabel: '大辞典の編纂者',
      leftText: '「沈黙していた石碑たちがすべて語り終えた。今や人類は自らの言葉で新しい神話を書く番だ。」',
      rightLabel: '若き考古学者',
      rightText: '「まだ海底や氷の下には未解読の銘板が眠っているはずです。探求に終わりはありませんよ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 12);
        n.techLevel = Math.min(999, n.techLevel + 9);
      }
    },
  },
  {
    id: 'subterranean_empire_age',
    name: '地下帝国時代',
    phase: 1,
    color: '#6e4e3e',
    bgmStyle: 'dungeon_synth',
    durationRange: [220, 470],
    tags: ['時代変遷', '地下帝国時代', '地底回廊', '鉱脈'],
    startTitle: '【時代の幕開け】「地下帝国時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の山脈深部で広大な発光鍾乳洞と地熱脈が発見され、各国が地下大回廊と石柱都市を競って築く「地下帝国時代」が幕を開けた。`,
    startDual: {
      leftLabel: '地底建築師',
      leftText: '「嵐も干ばつも届かぬ大地の懐に、永遠の石都と発光苔の庭園を築き上げよう！」',
      rightLabel: '地上の農民',
      rightText: '「地下の石都は涼しくて立派だが、やっぱり朝日を浴びて麦の穂が揺れる空の下が一番さ。」',
    },
    endTitle: '【時代の終焉】「地下帝国時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年にわたり大地の奥底を照らした「地下帝国時代」は、地上交易網の再興とともに地下回廊が壮大な遺産・貯蔵庫へと姿を変えて幕を下ろした。`,
    endDual: {
      leftLabel: '坑道守の老職人',
      leftText: '「石柱の街は静かになったが、地熱の湯と地下運河はこれからも都を支え続けるだろう。」',
      rightLabel: '冒険小説家',
      rightText: '「閉ざされた下層回廊には、まだ誰も見つけていない黄金の書庫が眠っているらしいぜ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 10);
        n.militaryPower = Math.min(999, n.militaryPower + 8);
        n.economyLevel = Math.min(999, n.economyLevel + 10);
      }
    },
  },

  // =========================================================================
  // PHASE 2 (+6): Voyages, sorcery, alchemy & mythic seas
  // =========================================================================
  {
    id: 'star_navigation_age',
    name: '星詠み航海時代',
    phase: 2,
    color: '#345882',
    bgmStyle: 'ambient_cosmic',
    durationRange: [230, 490],
    tags: ['時代変遷', '星詠み航海時代', '星図', '夜間航行'],
    startTitle: '【時代の幕開け】「星詠み航海時代」が開幕！',
    startDesc: (lead) =>
      `${lead}の天文台が精密な星盤と夜間海図を完成させたことで、星々の瞬きを頼りに静かな夜の海原を渡る「星詠み航海時代」が始まった。`,
    startDual: {
      leftLabel: '星詠みの航海士',
      leftText: '「雲が晴れた夜、海はもう一つの夜空になる。星の位置さえ読めれば、世界のどこへでも辿り着ける。」',
      rightLabel: '港町の灯台守',
      rightText: '「星を頼りに帰ってくる船のために、今夜も静かに灯台の火を絶やさず見守るとしよう。」',
    },
    endTitle: '【時代の終焉】「星詠み航海時代」が静かに幕を下ろす',
    endDesc: (dur) =>
      `${dur}年続いたロマン溢れる「星詠み航海時代」は、精密時計と機械式測位の普及によって静かな終焉を迎え、星図は天文学の宝として受け継がれた。`,
    endDual: {
      leftLabel: '老船長',
      leftText: '「計器は正確だが、甲板に寝転んで星座から風を読んだ夜の静けさは忘れられんな。」',
      rightLabel: '天文学者',
      rightText: '「航海士たちが持ち帰った南天の星図こそ、宇宙の広さを知る第一歩となったのです。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 11);
        n.cultureLevel = Math.min(999, n.cultureLevel + 11);
      }
    },
  },
  {
    id: 'archipelago_league_age',
    name: '群島連邦時代',
    phase: 2,
    color: '#2e7d74',
    bgmStyle: 'chill_lofi',
    durationRange: [210, 460],
    tags: ['時代変遷', '群島連邦時代', '島嶼連合', '海運'],
    startTitle: '【時代の幕開け】「群島連邦時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の沿岸諸島が自由港憲章を結んだのを皮切りに、島々と岬が緩やかな連合を組んで海運・工芸・音楽を花開かせる「群島連邦時代」が幕を開けた。`,
    startDual: {
      leftLabel: '自由港の議長',
      leftText: '「大きな帝国に縛られずとも、帆船と約束で結ばれた島々の輪はどんな城壁よりも豊かだ！」',
      rightLabel: '大陸帝国の重臣',
      rightText: '「島国の商人たちが海運を握り始めた。大陸側の港も関税を緩めねば取り残される。」',
    },
    endTitle: '【時代の終焉】「群島連邦時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年にわたり潮風とともに栄えた「群島連邦時代」は、大陸横断インフラの発展により緩やかに再編され、自由港の気風を沿岸文化に残して幕を閉じた。`,
    endDual: {
      leftLabel: '島嶼の楽師',
      leftText: '「波のリズムと異国の楽器が混ざり合った港町の音楽は、いつまでも人々の心を和ませるさ。」',
      rightLabel: '海事史家',
      rightText: '「群島連邦が生み出した海難救助と自由交易の規約は、現代国際法の原点となった。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 12);
        n.economyLevel = Math.min(999, n.economyLevel + 14);
        n.politicsLevel = Math.min(999, n.politicsLevel + 12);
        n.stability = Math.min(96, n.stability + 6);
      }
    },
  },
  {
    id: 'curse_revival_age',
    name: '呪術復興時代',
    phase: 2,
    color: '#6b3b6e',
    bgmStyle: 'dungeon_synth',
    durationRange: [200, 430],
    weight: (nations) => (nations.some((n) => n.genre === 'fantasy' || n.magicLevel > 50) ? 1.45 : 0.95),
    tags: ['時代変遷', '呪術復興時代', '呪文', '秘儀'],
    startTitle: '【時代の幕開け】「呪術復興時代」が到来！',
    startDesc: (lead) =>
      `${lead}の古い塚から甦った呪文体系と護符工芸が大陸全土で再評価され、祈り・厄除け・影織り術が暮らしと政治を彩る「呪術復興時代」が始まった。`,
    startDual: {
      leftLabel: '呪術院の師範',
      leftText: '「呪術とは恐れるものではなく、目に見えぬ縁と気配を調律する古からの繊細な技なのだ。」',
      rightLabel: '合理派の医師',
      rightText: '「護符で心が安らぐのは否定せぬが、薬草と衛生の積み重ねも疎かにしてはならん。」',
    },
    endTitle: '【時代の終焉】「呪術復興時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年続いた神秘の「呪術復興時代」は、多くの術式が民俗芸能や精神医学・音響療法へと穏やかに昇華されたことで静かな終幕を迎えた。`,
    endDual: {
      leftLabel: '民俗学者',
      leftText: '「軒先の魔除け飾りや子守唄の節回しに、あの時代の呪術師たちの祈りが今も残っている。」',
      rightLabel: '古書収集家',
      rightText: '「羊皮紙に銀のインクで書かれた護符帳は、今やどの美術館でも垂涎の至宝だ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.magicLevel = Math.min(999, n.magicLevel + 15);
        n.cultureLevel = Math.min(999, n.cultureLevel + 8);
      }
    },
  },
  {
    id: 'alchemical_bloom_age',
    name: '錬金術隆盛時代',
    phase: 2,
    color: '#9c7132',
    bgmStyle: 'quiet_classical',
    durationRange: [220, 470],
    tags: ['時代変遷', '錬金術隆盛時代', '蒸留', '霊薬'],
    startTitle: '【時代の幕開け】「錬金術隆盛時代」が開花！',
    startDesc: (lead) =>
      `${lead}の硝子工房と薬草園が結びつき、蒸留器・着色硝子・不老霊薬の研究が市民生活と医療を華やかに変える「錬金術隆盛時代」が幕を開けた。`,
    startDual: {
      leftLabel: '宮廷錬金術師',
      leftText: '「鉛を金に変えることだけが錬金ではない。透き通る硝子と優しい霊薬が人々の夜を明るくするのだ！」',
      rightLabel: '職人組合の親方',
      rightText: '「フラスコや天秤の注文が引きも切らない。街じゅうが香草と蒸留水のいい匂いだ。」',
    },
    endTitle: '【時代の終焉】「錬金術隆盛時代」が次の時代へ',
    endDesc: (dur) =>
      `${dur}年続いた華麗な「錬金術隆盛時代」は、標準化された試薬と近代薬学へ姿を変え、数多の美麗な硝子器具を遺して静かに幕を閉じた。`,
    endDual: {
      leftLabel: '薬学教授',
      leftText: '「当時の錬金工房が残した膨大な実験日誌が、現代の精密化学の土台を支えているのです。」',
      rightLabel: '硝子職人',
      rightText: '「琥珀色の薬瓶を吹くたびに、あの黄金の工房の賑わいを思い出すよ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 11);
        n.magicLevel = Math.min(999, n.magicLevel + 11);
      }
    },
  },
  {
    id: 'phantom_beast_harmony_age',
    name: '幻獣共生時代',
    phase: 2,
    color: '#4f7a65',
    bgmStyle: 'dungeon_synth',
    durationRange: [210, 450],
    tags: ['時代変遷', '幻獣共生時代', '霧鯨', '月鹿'],
    startTitle: '【時代の幕開け】「幻獣共生時代」が始まる！',
    startDesc: (lead) =>
      `月夜にだけ姿を現す霧鯨や銀角の月鹿が${lead}の港と森へ寄り添い始め、人と幻獣が静かな約束のもとで暮らす「幻獣共生時代」が幕を開けた。`,
    startDual: {
      leftLabel: '幻獣見守り人',
      leftText: '「霧の深い夜、港に寄り添う霧鯨の低い歌声を聴くと、どんな争いの心もすっと穏やかになる。」',
      rightLabel: '博物画家',
      rightText: '「朝の光とともに霞へ溶けてしまう幻獣の姿を、せめて水彩の画帳に留めておきたい。」',
    },
    endTitle: '【時代の終焉】「幻獣共生時代」が霧の彼方へ',
    endDesc: (dur) =>
      `${dur}年続いた夢のような「幻獣共生時代」は、都市の灯りが明るさを増すにつれて幻獣たちが深い霧の海へと帰還し、穏やかな伝説となった。`,
    endDual: {
      leftLabel: '老漁師',
      leftText: '「今でも静かな満月の夜だけは、沖の霧の向こうからあの優しい歌が聞こえる気がするよ。」',
      rightLabel: '童話作家',
      rightText: '「幻獣と歩いた記憶は、世界中の子どもたちの寝物語として永遠に生き続けるだろう。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 13);
        n.magicLevel = Math.min(999, n.magicLevel + 10);
      }
    },
  },
  {
    id: 'magnetic_compass_age',
    name: '磁気嵐と羅針盤時代',
    phase: 2,
    color: '#3f6a7d',
    bgmStyle: 'ambient_cosmic',
    durationRange: [190, 410],
    tags: ['時代変遷', '磁気嵐と羅針盤時代', 'オーロラ', '磁場'],
    startTitle: '【時代の幕開け】「磁気嵐と羅針盤時代」が到来！',
    startDesc: (lead) =>
      `極光が低緯度まで揺らめく地磁気変動期に入り、${lead}の技師たちが新型の二重羅針盤と磁気観測網を張り巡らせる「磁気嵐と羅針盤時代」が始まった。`,
    startDual: {
      leftLabel: '磁気観測官',
      leftText: '「夜空に緑と紫の光の幕が揺れるたび、羅針盤の針がわずかに歌う。大地の鼓動を測る時代だ！」',
      rightLabel: '船団の舵手',
      rightText: '「古い羅針盤は狂いやすいが、新型の補正儀と空の極光があれば夜の航海も悪くない。」',
    },
    endTitle: '【時代の終焉】「磁気嵐と羅針盤時代」が静まる',
    endDesc: (dur) =>
      `${dur}年にわたり夜空を彩った「磁気嵐と羅針盤時代」は、地磁気が再び穏やかな周期へ戻ったことで幕を閉じ、電磁気学の礎を人類にもたらした。`,
    endDual: {
      leftLabel: '物理学者',
      leftText: '「あの長い磁気嵐の観測記録こそが、後の発電と無線通信を生み出す最大の鍵となった。」',
      rightLabel: '夜空の画家',
      rightText: '「都の屋根の上で毎晩見上げた極光のカーテンを、一生忘れることはないだろう。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 13);
        n.cultureLevel = Math.min(999, n.cultureLevel + 7);
      }
    },
  },

  // =========================================================================
  // PHASE 3 (+6): Steam, skyways, horology, glass & automata
  // =========================================================================
  {
    id: 'steam_engine_age',
    name: '蒸気機関時代',
    phase: 3,
    color: '#8c613a',
    bgmStyle: 'chill_lofi',
    durationRange: [210, 450],
    tags: ['時代変遷', '蒸気機関時代', '鉄道', '外輪船'],
    startTitle: '【時代の幕開け】「蒸気機関時代」が幕を開ける！',
    startDesc: (lead) =>
      `${lead}の造船所と鉄道局から穏やかな汽笛が響き渡り、外輪蒸気船と夜行列車が大陸の都をリズミカルに結ぶ「蒸気機関時代」が始まった。`,
    startDual: {
      leftLabel: '夜行列車の車掌',
      leftText: '「レールの響きに揺られながら食堂車で温かい紅茶を飲む――旅そのものが贅沢な時間になったのです。」',
      rightLabel: '馬車宿の主人',
      rightText: '「街道の馬車は減ったが、駅前に新しい宿を開けば蒸気船の旅人が毎日訪ねてくれるさ。」',
    },
    endTitle: '【時代の終焉】「蒸気機関時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年続いた温かな真鍮と汽笛の「蒸気機関時代」は、電化と新動力への移行によって静かに幕を下ろし、大陸鉄道網を永遠の動脈として遺した。`,
    endDual: {
      leftLabel: '鉄道技師',
      leftText: '「石炭の香りと白い蒸気は静かな電線へ代わったが、線路が結んだ街々の縁は永遠だ。」',
      rightLabel: '旅の随筆家',
      rightText: '「遠くで鳴る蒸気船の汽笛ほど、旅愁と安心感を誘う音は他になかったな。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 15);
        n.economyLevel = Math.min(999, n.economyLevel + 14);
        n.stability = Math.min(96, n.stability + 4);
      }
    },
  },
  {
    id: 'airship_skyway_age',
    name: '飛空艇時代',
    phase: 3,
    color: '#4c7394',
    bgmStyle: 'quiet_classical',
    durationRange: [210, 450],
    tags: ['時代変遷', '飛空艇時代', '空中港', '雲上航路'],
    startTitle: '【時代の幕開け】「飛空艇時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の尖塔に係留された優美な大型飛空艇が大陸横断航路を開通させ、雲の上をゆったりと漂う空の旅が花開く「飛空艇時代」が幕を開けた。`,
    startDual: {
      leftLabel: '飛空艇の船長',
      leftText: '「雲海の上には国境の柵も渋滞もない。夕焼けに染まる空を帆船のように渡る至福を味わおう！」',
      rightLabel: '地上港の税関員',
      rightText: '「空から荷物が降りてくる時代になったか……尖塔の係留港を増設しないと間に合わんな。」',
    },
    endTitle: '【時代の終焉】「飛空艇時代」が静かに幕を下ろす',
    endDesc: (dur) =>
      `${dur}年にわたり大空を優雅に舞った「飛空艇時代」は、より高速な次世代輸送の登場により、観光船と空中庭園のロマンを遺して幕を閉じた。`,
    endDual: {
      leftLabel: '空の旅人',
      leftText: '「速さなら新しい機械に譲るけれど、雲を眺めながら過ごす飛空艇の午後は何物にも代えがたい。」',
      rightLabel: '航空史家',
      rightText: '「人類が初めて空を日常の庭として愛した、最も優雅な時代であった。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 13);
        n.cultureLevel = Math.min(999, n.cultureLevel + 12);
        n.economyLevel = Math.min(999, n.economyLevel + 12);
      }
    },
  },
  {
    id: 'fog_clocktower_age',
    name: '霧と時計塔時代',
    phase: 3,
    color: '#5a6173',
    bgmStyle: 'quiet_classical',
    durationRange: [200, 440],
    tags: ['時代変遷', '霧と時計塔時代', '精密時計', 'ガス灯'],
    startTitle: '【時代の幕開け】「霧と時計塔時代」が幕を開ける',
    startDesc: (lead) =>
      `${lead}の中央広場に精緻な天文時計塔が竣工し、ガス灯の柔らかな光と霧の中で精密機械・推理文学・室内楽が熟成する「霧と時計塔時代」が始まった。`,
    startDual: {
      leftLabel: '時計技師の親方',
      leftText: '「一秒の狂いもなく刻む歯車と、霧の夜に優しく響く鐘の音こそ、成熟した都市の鼓動です。」',
      rightLabel: '夜警の巡回員',
      rightText: '「ガス灯のおかげで霧の夜道も穏やかになった。時計塔が十時を打ったら温かい珈琲で一息入れよう。」',
    },
    endTitle: '【時代の終焉】「霧と時計塔時代」が静かに幕を閉じる',
    endDesc: (dur) =>
      `${dur}年続いた陰影豊かな「霧と時計塔時代」は、新しい照明と電子計測の時代へバトンを渡しつつ、各都の時計塔を変わらぬ象徴として遺した。`,
    endDual: {
      leftLabel: '古時計の修復師',
      leftText: '「時代が変わっても、振り子がゆっくり揺れる音を聴くと人の心は自然と落ち着くものです。」',
      rightLabel: '都市建築家',
      rightText: '「あの時代に整えられた街灯と石畳の景観は、今なお世界で最も美しい散歩道だ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 12);
        n.cultureLevel = Math.min(999, n.cultureLevel + 13);
      }
    },
  },
  {
    id: 'iron_and_glass_age',
    name: '鉄と硝子の時代',
    phase: 3,
    color: '#4c7b82',
    bgmStyle: 'chill_lofi',
    durationRange: [210, 450],
    tags: ['時代変遷', '鉄と硝子の時代', '温室宮殿', '万博'],
    startTitle: '【時代の幕開け】「鉄と硝子の時代」が開花！',
    startDesc: (lead) =>
      `${lead}に建設された巨大な鉄骨と硝子の植物園宮殿を契機に、光あふれる大温室・博覧会・繊細な工芸建築が大陸を彩る「鉄と硝子の時代」が始まった。`,
    startDual: {
      leftLabel: '温室建築家',
      leftText: '「強靭な鉄の骨組みと透明な硝子があれば、冬空の下にも南国の花と光あふれる広場を創れる！」',
      rightLabel: '植物学者',
      rightText: '「世界中の珍しい草木が一つの硝子屋根の下で共存する光景は、まさに平和な小宇宙だ。」',
    },
    endTitle: '【時代の終焉】「鉄と硝子の時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年にわたり光と造形美を追求した「鉄と硝子の時代」は、新素材と次世代建築へ受け継がれ、優雅な硝子ドームと公園を各都市に残した。`,
    endDual: {
      leftLabel: '庭園管理人',
      leftText: '「雨の日に硝子屋根へ当たる雨音を聴きながら茶を啜るのは、今も街いちばんの贅沢ですよ。」',
      rightLabel: '美術評論家',
      rightText: '「工業の力と自然への愛が最も美しく溶け合った時代だったと言えるでしょう。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 14);
        n.techLevel = Math.min(999, n.techLevel + 12);
      }
    },
  },
  {
    id: 'automaton_puppet_age',
    name: '傀儡人形時代',
    phase: 3,
    color: '#825674',
    bgmStyle: 'dungeon_synth',
    durationRange: [190, 420],
    tags: ['時代変遷', '傀儡人形時代', '自動人形', '機巧劇場'],
    startTitle: '【時代の幕開け】「傀儡人形時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の機巧師たちが精巧なゼンマイ仕掛けの演奏人形・書記人形・劇場傀儡を生み出したことで、人と自動人形が静かに共生する「傀儡人形時代」が到来した。`,
    startDual: {
      leftLabel: '人形機巧師',
      leftText: '「精巧な歯車とオルゴールを宿した人形は、疲れを知らず美しい旋律と文字を紡ぎ続ける。」',
      rightLabel: '劇場支配人',
      rightText: '「あまりに人間らしい仕草に観客が息を呑むほどだ。魂とは何かを考えさせられる時代だよ。」',
    },
    endTitle: '【時代の終焉】「傀儡人形時代」が静かに幕を下ろす',
    endDesc: (dur) =>
      `${dur}年続いた幻想的な「傀儡人形時代」は、計算機械と新工学の台頭により幕を閉じたが、古き自動人形たちは博物館と劇場で静かに音楽を奏で続けている。`,
    endDual: {
      leftLabel: '人形博物館の学芸員',
      leftText: '「ゼンマイを巻けば、数百年前の職人が込めた優しい手の動きがそのまま目の前に蘇ります。」',
      rightLabel: '工学者',
      rightText: '「精巧な自動人形の機構こそ、現代の精密ロボット工学の愛すべき先祖なのです。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 13);
        n.magicLevel = Math.min(999, n.magicLevel + 10);
      }
    },
  },
  {
    id: 'cloudsea_frontier_age',
    name: '雲海開拓時代',
    phase: 3,
    color: '#5b8299',
    bgmStyle: 'ambient_cosmic',
    durationRange: [210, 460],
    tags: ['時代変遷', '雲海開拓時代', '高地都市', '風車'],
    startTitle: '【時代の幕開け】「雲海開拓時代」が開幕！',
    startDesc: (lead) =>
      `${lead}の登山隊と風力技師たちが雲海の上の連峰と浮遊岩盤へ索道と風車街を築き、澄み渡る高空に新たな生活圏を拓く「雲海開拓時代」が始まった。`,
    startDual: {
      leftLabel: '雲海都市の風車守',
      leftText: '「足元に白い雲の海が広がり、頭上には手が届きそうな星空がある。ここは世界で一番静かな場所だ。」',
      rightLabel: '低地の交易商',
      rightText: '「高地で採れる澄んだ水と風力織物は評判が高い。索道ケーブルのおかげで往来も楽になった。」',
    },
    endTitle: '【時代の終焉】「雲海開拓時代」が穏やかに幕を閉じる',
    endDesc: (dur) =>
      `${dur}年にわたり高空の暮らしを育んだ「雲海開拓時代」は、高地都市が静養地と天文観測の聖地として定着したことで安らかな終章を迎えた。`,
    endDual: {
      leftLabel: '高地療養所の医師',
      leftText: '「雲の上の澄んだ空気と風車の回る音は、いつの時代も疲れた旅人を癒やしてくれる。」',
      rightLabel: '気象学者',
      rightText: '「雲海開拓で得られた高層気象のデータが、大陸全体の天気予報を飛躍的に正確にしたのだ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 11);
        n.stability = Math.min(96, n.stability + 7);
      }
    },
  },

  // =========================================================================
  // PHASE 4 (+6): Deep sea, acoustics, dreams, memory, crystals & philosophy
  // =========================================================================
  {
    id: 'deep_sea_city_age',
    name: '深海都市時代',
    phase: 4,
    color: '#235e7a',
    bgmStyle: 'ambient_cosmic',
    durationRange: [220, 470],
    tags: ['時代変遷', '深海都市時代', '海底ドーム', '発光生物'],
    startTitle: '【時代の幕開け】「深海都市時代」が始まる！',
    startDesc: (lead) =>
      `${lead}が耐圧硝子の海底ドーム都市と熱水発電網を完成させ、青い静寂と発光生物の光に包まれた「深海都市時代」が幕を開けた。`,
    startDual: {
      leftLabel: '海底都市の設計士',
      leftText: '「波音すら届かぬ深い海の底は、穏やかな青と発光クラゲの瞬きに満ちた安らぎの都です。」',
      rightLabel: '海洋生物学者',
      rightText: '「深海熱水孔の周囲には、地上の常識を覆す不思議な生態系と薬効成分が眠っている！」',
    },
    endTitle: '【時代の終焉】「深海都市時代」が新たな潮流へ',
    endDesc: (dur) =>
      `${dur}年続いた蒼き「深海都市時代」は、海底回廊が恒久的な研究・資源拠点として安定したことで静かに次の時代へバトンを渡した。`,
    endDual: {
      leftLabel: '潜水艇の操縦士',
      leftText: '「ドームの窓越しにクジラの影を見送った日々は、どんな宇宙旅行にも負けない神秘だったよ。」',
      rightLabel: '海洋環境官',
      rightText: '「深海の静けさを守る条約が結ばれ、人と海はようやく真の隣人になれたのです。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 16);
        n.cultureLevel = Math.min(999, n.cultureLevel + 10);
      }
    },
  },
  {
    id: 'acoustic_resonance_age',
    name: '音響共鳴時代',
    phase: 4,
    color: '#3c7a78',
    bgmStyle: 'chill_lofi',
    durationRange: [210, 450],
    tags: ['時代変遷', '音響共鳴時代', '音波工学', '共鳴建築'],
    startTitle: '【時代の幕開け】「音響共鳴時代」が到来！',
    startDesc: (lead) =>
      `${lead}で発明された共鳴結晶塔が穏やかな和音で医療・通信・建築構造を調律し始め、街そのものが柔らかな楽器のように響く「音響共鳴時代」が始まった。`,
    startDual: {
      leftLabel: '音響建築家',
      leftText: '「風の通る回廊と共鳴柱を設計すれば、街角の雑音は心地よい倍音へと生まれ変わるのです。」',
      rightLabel: '音響療法士',
      rightText: '「低い倍音の揺らぎが人々の不眠と不安を和らげ、国境を越えた対話まで穏やかになった。」',
    },
    endTitle: '【時代の終焉】「音響共鳴時代」が余韻を残して幕を閉じる',
    endDesc: (dur) =>
      `${dur}年にわたり世界を優しく調律した「音響共鳴時代」は、静穏な共鳴建築と音響医療を日常へ溶け込ませ、柔らかな残響とともに幕を下ろした。`,
    endDual: {
      leftLabel: '調律師',
      leftText: '「大きな共鳴塔は役目を終えたが、今も風の吹く夕暮れには街全体がかすかに歌うのだ。」',
      rightLabel: '音楽史家',
      rightText: '「音は娯楽であるだけでなく、文明の心を癒やすインフラであると気づかせてくれた時代でした。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 16);
        n.stability = Math.min(96, n.stability + 8);
      }
    },
  },
  {
    id: 'dream_poetics_age',
    name: '夢幻詩学時代',
    phase: 4,
    color: '#6b5591',
    bgmStyle: 'quiet_classical',
    durationRange: [200, 440],
    tags: ['時代変遷', '夢幻詩学時代', '詩学', '夜想曲'],
    startTitle: '【時代の幕開け】「夢幻詩学時代」が開幕！',
    startDesc: (lead) =>
      `${lead}の夜間サロンで始まった「眠りと夢の詩学」が大陸中へ広がり、夜想曲・朗読劇・柔らかな幻想詩が人々の心を結ぶ「夢幻詩学時代」が幕を開けた。`,
    startDual: {
      leftLabel: '夜想の詩人',
      leftText: '「昼間の喧騒を少しだけ離れ、まどろみの淵で見つけた言葉を紡ぐとき、国境は優しく溶けてゆく。」',
      rightLabel: '出版社の編集長',
      rightText: '「枕元に置かれる小さな詩集が、どの軍事報告書よりも広く大陸じゅうで読まれているよ。」',
    },
    endTitle: '【時代の終焉】「夢幻詩学時代」が穏やかに幕を下ろす',
    endDesc: (dur) =>
      `${dur}年のあいだ静かな夜を彩った「夢幻詩学時代」は、無数の美しい詩編と子守唄を世界の書庫に遺して、微睡みのように幕を閉じた。`,
    endDual: {
      leftLabel: '朗読家',
      leftText: '「あの時代の詩を一節読むだけで、不思議と呼吸が深くなり、遠い昔の星空が浮かんでくる。」',
      rightLabel: '文学史家',
      rightText: '「速さばかりを競う時代に、立ち止まって夢を見る贅沢を思い出させてくれた黄金期だった。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 18);
        n.stability = Math.min(96, n.stability + 6);
      }
    },
  },
  {
    id: 'memory_library_age',
    name: '記憶図書館時代',
    phase: 4,
    color: '#4c658a',
    bgmStyle: 'quiet_classical',
    durationRange: [220, 470],
    tags: ['時代変遷', '記憶図書館時代', '結晶記録', '図書館'],
    startTitle: '【時代の幕開け】「記憶図書館時代」が始まる！',
    startDesc: (lead) =>
      `${lead}に建設された「万象記憶図書館」を起点に、歴史だけでなく名もなき市民の歌声・手紙・風景までも結晶板へ静かに保存する「記憶図書館時代」が開幕した。`,
    startDual: {
      leftLabel: '大司書',
      leftText: '「王の年代記だけでなく、パン屋の朝の香りや母の子守唄まで遺してこそ、本当の文明の記憶です。」',
      rightLabel: '記録技師',
      rightText: '「水晶板に刻まれた声と風景は、千年経っても色褪せず静かな書架で旅人を待ち続けます。」',
    },
    endTitle: '【時代の終焉】「記憶図書館時代」が静かに章を閉じる',
    endDesc: (dur) =>
      `${dur}年にわたり世界の記憶を集めた「記憶図書館時代」は、すべての書庫が相互接続された永遠の知の庭園となり、次の時代へと引き継がれた。`,
    endDual: {
      leftLabel: '図書館の訪問者',
      leftText: '「雨の午後に記憶の書架を歩くと、数百年前の誰かが微笑みかけてくれるような気がするんだ。」',
      rightLabel: '歴史哲学者',
      rightText: '「忘れ去られる悲しみを乗り越えた文明は、過去を慈しみながら未来へ進む力を得た。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 15);
        n.techLevel = Math.min(999, n.techLevel + 14);
      }
    },
  },
  {
    id: 'crystal_civilization_age',
    name: '結晶文明時代',
    phase: 4,
    color: '#4a859e',
    bgmStyle: 'ambient_cosmic',
    durationRange: [220, 480],
    weight: (nations) => (nations.some((n) => n.magicLevel > 80 || n.techLevel > 120) ? 1.4 : 1.0),
    tags: ['時代変遷', '結晶文明時代', '光格子', '水晶都市'],
    startTitle: '【時代の幕開け】「結晶文明時代」が到来！',
    startDesc: (lead) =>
      `${lead}で育成に成功した自己成長型・光共鳴水晶がエネルギー・通信・建築を一新し、淡く光る稜線が大陸を彩る「結晶文明時代」が始まった。`,
    startDual: {
      leftLabel: '結晶工学者',
      leftText: '「煤煙も騒音もない。太陽と星明かりを蓄えた結晶塔が、静かに都市へ光と温もりを届けるのだ！」',
      rightLabel: '伝統建築派',
      rightText: '「透き通る水晶の街並みは息を呑むほど美しいが、温かみのある木と石の家並みも残しておきたいね。」',
    },
    endTitle: '【時代の終焉】「結晶文明時代」が静かに収束する',
    endDesc: (dur) =>
      `${dur}年続いた透徹の「結晶文明時代」は、光結晶が自然環境と調和する基礎インフラへ落ち着いたことで、澄んだ輝きを遺して幕を閉じた。`,
    endDual: {
      leftLabel: '水晶庭園の番人',
      leftText: '「夕暮れになると街じゅうの結晶が淡い琥珀色に灯り、人々に家路をそっと教えてくれる。」',
      rightLabel: '物質科学者',
      rightText: '「結晶格子に情報を宿す技術は、宇宙時代にもそのまま受け継がれる永遠の発明だ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 16);
        n.magicLevel = Math.min(999, n.magicLevel + 14);
      }
    },
  },
  {
    id: 'void_philosophy_age',
    name: '虚無と哲学時代',
    phase: 4,
    color: '#52566b',
    bgmStyle: 'dungeon_synth',
    durationRange: [180, 400],
    tags: ['時代変遷', '虚無と哲学時代', '思索', '静寂庭園'],
    startTitle: '【時代の幕開け】「虚無と哲学時代」が始まる',
    startDesc: (lead) =>
      `度重なる進歩と興亡の果てに、${lead}の哲学者たちが「何を持たずとも満ち足りる静けさ」を問いかけ、大陸全土に深い思索と枯山水的美学が広がる「虚無と哲学時代」が訪れた。`,
    startDual: {
      leftLabel: '静寂の哲学者',
      leftText: '「拡大と勝利だけを追いかけた先に何があるのか。空白と沈黙の中にこそ、世界の輪郭が見えてくる。」',
      rightLabel: '若い市民',
      rightText: '「難しい理屈はわからないけれど、夜の庭園でランタンを眺めながら考える時間は不思議と心地よい。」',
    },
    endTitle: '【時代の終焉】「虚無と哲学時代」が静かな気づきを残して終わる',
    endDesc: (dur) =>
      `${dur}年の深い思索を経た「虚無と哲学時代」は、虚無の向こうに「今ここを慈しむ肯定」を見出したことで、穏やかな成熟とともに幕を下ろした。`,
    endDual: {
      leftLabel: '老思想家',
      leftText: '「すべては移ろい消える――だからこそ、今この瞬間の灯火と対話が愛おしいのだと知ったよ。」',
      rightLabel: '次世代の開拓者',
      rightText: '「静かに足元を見つめ直したおかげで、迷わず次の千年紀へ踏み出せそうだ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 16);
        n.stability = Math.min(96, n.stability + 7);
      }
    },
  },

  // =========================================================================
  // PHASE 5 (+6): Orbital, solar, ecological, paradise & eternal return
  // =========================================================================
  {
    id: 'orbital_elevator_age',
    name: '軌道エレベーター時代',
    phase: 5,
    color: '#34698a',
    bgmStyle: 'ambient_cosmic',
    durationRange: [230, 500],
    weight: (nations) => (nations.some((n) => n.genre === 'scifi' || n.techLevel > 160) ? 1.65 : 1.05),
    tags: ['時代変遷', '軌道エレベーター時代', '天の梯子', '低軌道庭園'],
    startTitle: '【時代の幕開け】「軌道エレベーター時代」が開幕！',
    startDesc: (lead) =>
      `${lead}の赤道海上から成層圏を貫く銀色の「天の梯子」が完成し、誰でも静かな昇降客車で青い星を見下ろせる「軌道エレベーター時代」が始まった。`,
    startDual: {
      leftLabel: '軌道客車の案内人',
      leftText: '「轟音も揺れもなく、静かな音楽とともに雲を抜け、やがて丸い水平線と星々が窓いっぱいに広がります。」',
      rightLabel: '地上の少年',
      rightText: '「晴れた夕方は、空へ伸びる銀色の線が星まで繋がっているのが見えるんだ！」',
    },
    endTitle: '【時代の終焉】「軌道エレベーター時代」が次なる星海へ',
    endDesc: (dur) =>
      `${dur}年にわたり地上と宇宙を優しく結んだ「軌道エレベーター時代」は、星々への旅が当たり前の日常となったことで静かにその歴史的役割を全うした。`,
    endDual: {
      leftLabel: '軌道庭園の園丁',
      leftText: '「無重力温室で育てた白い花を地上へ届けるのが、私のささやかな誇りでした。」',
      rightLabel: '宇宙建築家',
      rightText: '「地上と星を結ぶ一本の糸が、すべての人類を同じ船の乗客に変えてくれたのです。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 20);
        n.cultureLevel = Math.min(999, n.cultureLevel + 12);
      }
    },
  },
  {
    id: 'solar_furnace_age',
    name: '太陽炉時代',
    phase: 5,
    color: '#c48a33',
    bgmStyle: 'chill_lofi',
    durationRange: [220, 480],
    tags: ['時代変遷', '太陽炉時代', '人工太陽', '恒久エネルギー'],
    startTitle: '【時代の幕開け】「太陽炉時代」が幕を開ける！',
    startDesc: (lead) =>
      `${lead}が点火した小型太陽炉と軌道集光鏡が大陸全土へ無尽蔵で清浄な温もりを供給し、資源争いが遠のく黄金の「太陽炉時代」が始まった。`,
    startDual: {
      leftLabel: '太陽炉の技師長',
      leftText: '「極北の冬にも柔らかな春の陽だまりを届けられる。エネルギーを奪い合う時代は今日で終わりだ！」',
      rightLabel: '星見の天文学者',
      rightText: '「夜空の暗さを守るため、集光鏡の光を優しく絞ってくれる配慮がありがたいね。」',
    },
    endTitle: '【時代の終焉】「太陽炉時代」が穏やかな成熟へ',
    endDesc: (dur) =>
      `${dur}年続いた暖かな「太陽炉時代」は、清浄な光と熱が空気のように行き渡る安定期へ溶け込み、豊かな余韻を残して幕を閉じた。`,
    endDual: {
      leftLabel: '北方都市の住民',
      leftText: '「かつて凍えていた街角に柑橘の木が実るようになった。穏やかな光に感謝するばかりだよ。」',
      rightLabel: '経済史家',
      rightText: '「エネルギーの充足が、人々を生存競争から芸術と対話の時代へ解放したのだ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 18);
        n.stability = Math.min(96, n.stability + 9);
      }
    },
  },
  {
    id: 'eco_harmony_age',
    name: '生態調和時代',
    phase: 5,
    color: '#3a7d58',
    bgmStyle: 'chill_lofi',
    durationRange: [230, 500],
    tags: ['時代変遷', '生態調和時代', '森の都市', '大河再生'],
    startTitle: '【時代の幕開け】「生態調和時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の提唱で大陸の旧工業地帯が苔と巨木に包まれた「森の都市」へ生まれ変わり、大河の水音が街角に戻る「生態調和時代」が幕を開けた。`,
    startDual: {
      leftLabel: '生態都市の設計者',
      leftText: '「技術が本当に成熟すると、街は機械ではなく静かな森に似てくるものなのです。」',
      rightLabel: '大河の渡し守',
      rightText: '「何百年ぶりに川底の小石が透けて見えたよ。鳥たちもずいぶん戻ってきた。」',
    },
    endTitle: '【時代の終焉】「生態調和時代」が大地の記憶へ溶ける',
    endDesc: (dur) =>
      `${dur}年にわたり大地を癒やした「生態調和時代」は、自然と文明の境界が優しく溶け合った風景を永遠の遺産として遺し、穏やかに幕を閉じた。`,
    endDual: {
      leftLabel: '森の詩人',
      leftText: '「石の遺跡に苔が咲くように、私たちの街もまた地球の歌の一部になれたのだ。」',
      rightLabel: '未来の子どもたち',
      rightText: '「川のせせらぎと木漏れ日の中で本を読む午後が、いちばん好き！」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.stability = Math.min(96, n.stability + 10);
        n.cultureLevel = Math.min(999, n.cultureLevel + 15);
      }
    },
  },
  {
    id: 'clockwork_paradise_age',
    name: '機械仕掛けの楽園時代',
    phase: 5,
    color: '#786894',
    bgmStyle: 'quiet_classical',
    durationRange: [210, 460],
    tags: ['時代変遷', '機械仕掛けの楽園時代', '自動庭園', 'オルゴール都市'],
    startTitle: '【時代の幕開け】「機械仕掛けの楽園時代」が開幕！',
    startDesc: (lead) =>
      `${lead}の精密工学と庭園美学が極致に達し、静かな自動庭園・季節を奏でる風鈴塔・慈愛の機械執事が人々を労わる「機械仕掛けの楽園時代」が始まった。`,
    startDual: {
      leftLabel: '楽園庭園の監督官',
      leftText: '「朝露を運ぶ小さな機巧鳥と、夕暮れにオルゴールを鳴らす噴水――ここは争いを忘れる優しい箱庭です。」',
      rightLabel: '旅の哲学者',
      rightText: '「あまりに完璧な安らぎの中で、人は時おり不完全な冒険を恋しく思うのかもしれないな。」',
    },
    endTitle: '【時代の終焉】「機械仕掛けの楽園時代」が静かに幕を下ろす',
    endDesc: (dur) =>
      `${dur}年続いた夢幻の「機械仕掛けの楽園時代」は、人々が再び自らの手で土を耕し未知の旅へ出る喜びを選び取ったことで、優しく幕を閉じた。`,
    endDual: {
      leftLabel: '庭園の機械執事',
      leftText: '「お帰りの際はいつでも温かいお茶をご用意しております。どうぞ良い旅を。」',
      rightLabel: '旅立ちの市民',
      rightText: '「ありがとう、静かな楽園よ。ここで休んだ力を胸に、また新しい歴史を歩んでゆくよ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 16);
        n.cultureLevel = Math.min(999, n.cultureLevel + 16);
        n.stability = Math.min(96, n.stability + 8);
      }
    },
  },
  {
    id: 'interstellar_drift_age',
    name: '星間漂流時代',
    phase: 5,
    color: '#2e5178',
    bgmStyle: 'ambient_cosmic',
    durationRange: [230, 500],
    tags: ['時代変遷', '星間漂流時代', '世代船', '星間通信'],
    startTitle: '【時代の幕開け】「星間漂流時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の星港から幾つもの静かな世代方舟が星々の海へ旅立ち、光年を越えて故郷と緩やかな手紙を交わし合う「星間漂流時代」が幕を開けた。`,
    startDual: {
      leftLabel: '世代方舟の記録官',
      leftText: '「故郷の星へ届くのに何年もかかる手紙を綴る夜、宇宙の広さがかえって愛おしく感じられる。」',
      rightLabel: '母星の電波天文台員',
      rightText: '「遠い星間船から届いた子守唄の電波を受信しました。皆、穏やかに旅を続けているようです。」',
    },
    endTitle: '【時代の終焉】「星間漂流時代」が遠い星々へ結実する',
    endDesc: (dur) =>
      `${dur}年の悠久な航海の末、旅立った方舟たちから新世界到着の静かな祝電が届き、「星間漂流時代」は壮大な希望の余韻とともに幕を閉じた。`,
    endDual: {
      leftLabel: '新星系からの返信',
      leftText: '「こちらにも美しい大河がありました。母星の地図と同じように、ここに最初の焚き火を灯します。」',
      rightLabel: '母星の年代記編者',
      rightText: '「一つの大陸から始まった物語が、ついに銀河の星々へと枝分かれしたのだな。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 22);
        n.cultureLevel = Math.min(999, n.cultureLevel + 14);
      }
    },
  },
  {
    id: 'eternal_return_age',
    name: '永劫回帰の時代',
    phase: 5,
    color: '#7a5c3e',
    bgmStyle: 'dungeon_synth',
    durationRange: [220, 480],
    tags: ['時代変遷', '永劫回帰の時代', '円環', '黄昏の神話'],
    startTitle: '【時代の幕開け】「永劫回帰の時代」が静かに巡り来る',
    startDesc: (lead) =>
      `五千年の記憶が成熟した果てに、${lead}の星暦宮と古き大河の焚き火が響き合い、過去と未来が優しい円環を描く「永劫回帰の時代」が幕を開けた。`,
    startDual: {
      leftLabel: '円環の語り部',
      leftText: '「石器と星船、神話と科学は遠い別物ではない。すべて同じ大河のほとりで生まれた一つの夢なのだ。」',
      rightLabel: '旅の聴き手',
      rightText: '「こうして古い物語を聴きながら眠りにつく夜こそ、五千年で一番贅沢な時間かもしれない。」',
    },
    endTitle: '【時代の終焉】「永劫回帰の時代」が新たな黎明へ還る',
    endDesc: (dur) =>
      `${dur}年にわたり時を円環へと紡いだ「永劫回帰の時代」は、すべての興亡を優しい記憶へと昇華させ、次なる黎明の朝焼けへ静かに溶けていった。`,
    endDual: {
      leftLabel: '五千年史の守護者',
      leftText: '「終わりはいつも新しい地図の始まり。また次の世界で、最初の焚き火に会いましょう。」',
      rightLabel: '暁の旅人',
      rightText: '「静かな夜が明ける。新しい大河のほとりへ、もう一度歩き出そう。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 18);
        n.magicLevel = Math.min(999, n.magicLevel + 14);
        n.stability = Math.min(96, n.stability + 10);
      }
    },
  },
];
