import type { CivGenre, ExpeditionOutcomeKind } from './types';

export interface MythicDungeonTemplate {
  name: string;
  formerNationName: string;
  genre: CivGenre;
  religion: string;
  artStyle: string;
  musicStyle: string;
  color: string;
}

export const MYTHIC_DUNGEON_TEMPLATES: MythicDungeonTemplate[] = [
  {
    name: '星辰の地下迷宮',
    formerNationName: '先史星詠み王朝',
    genre: 'fantasy',
    religion: '星辰軌道信仰',
    artStyle: '星図象嵌石刻',
    musicStyle: '水晶鐘の残響',
    color: '#6d5488',
  },
  {
    name: '沈める機械都市の地下壕',
    formerNationName: '太古歯車文明',
    genre: 'scifi',
    religion: '永劫機関論',
    artStyle: '真鍮精密幾何様式',
    musicStyle: '自動オルガンの余韻',
    color: '#466f80',
  },
  {
    name: '忘却の黒曜石神殿',
    formerNationName: '黒曜の古代帝国',
    genre: 'historical',
    religion: '地母と太陽の祭祀',
    artStyle: '黒曜石浮彫様式',
    musicStyle: '石笛と太鼓の古楽',
    color: '#7a593c',
  },
  {
    name: '太古竜の眠る霊廟',
    formerNationName: '竜脈守護の古民',
    genre: 'fantasy',
    religion: '大竜脈共鳴信仰',
    artStyle: '鱗紋青銅彫刻',
    musicStyle: '低音角笛の鎮魂曲',
    color: '#824b3d',
  },
  {
    name: '深淵の時計塔遺跡',
    formerNationName: '時律の先駆者たち',
    genre: 'scifi',
    religion: '時間軸観測学派',
    artStyle: '天球儀建築様式',
    musicStyle: '振り子と弦の静謐曲',
    color: '#4f6678',
  },
  {
    name: '霧の巨石円陣と地下回廊',
    formerNationName: '霧の巨石部族連合',
    genre: 'historical',
    religion: '巨石と精霊の古道',
    artStyle: '螺旋紋巨石彫刻',
    musicStyle: '竪琴と風の詠唱',
    color: '#526e58',
  },
  {
    name: '翡翠の封印書庫',
    formerNationName: '翡翠大図書館国家',
    genre: 'historical',
    religion: '知恵の灯火信仰',
    artStyle: '翡翠彩陶・細密画',
    musicStyle: '竹笛と古箏の調べ',
    color: '#3f7363',
  },
  {
    name: '蒼穹結晶の墜落跡',
    formerNationName: '星海渡来の先駆船団',
    genre: 'scifi',
    religion: '星海回帰思想',
    artStyle: '結晶流線形様式',
    musicStyle: '共鳴ガラスの和音',
    color: '#4a648c',
  },
];

export const EXPEDITION_TEAM_PREFIXES = [
  '王立遺跡調査団',
  '自由冒険者ギルド遠征隊',
  '古代迷宮踏破隊',
  '魔導考古学調査隊',
  '辺境探検家協会',
  '星図測量・発掘遠征団',
];

export const EXPEDITION_LEADER_NAMES = [
  'アルト・ヴァレン',
  'セレス・ノア',
  'カイル・ロンド',
  'ミナ・ソラリス',
  'レン・ハルバート',
  'イリス・フェルン',
  'トウマ・カガミ',
  'ノエル・クレイ',
  'ハルカ・アオイ',
  'ギデオン・アッシュ',
  'リナ・ヴェルデ',
  'シオン・クロノ',
];

export interface ExpeditionOutcomeTemplate {
  kind: ExpeditionOutcomeKind;
  relicTitle: string;
  headlineTag: string;
  descTemplate: (team: string, leader: string, nation: string, site: string) => string;
  leftNote: (leader: string, relic: string) => string;
  rightNote: (site: string) => string;
  techDelta: number;
  magicDelta: number;
  cultureDelta: number;
  militaryDelta: number;
  stabilityDelta: number;
  spawnHeroChance: number;
}

export const EXPEDITION_OUTCOMES: Record<ExpeditionOutcomeKind, ExpeditionOutcomeTemplate[]> = {
  lost_tech: [
    {
      kind: 'lost_tech',
      relicTitle: '太古の星図演算機構',
      headlineTag: '失われた技術',
      descTemplate: (team, leader, nation, site) =>
        `${nation}の${team}（隊長${leader}）が「${site}」の最奥から「太古の星図演算機構」を回収。精密な歯車と光導管の構造解読により、${nation}の科学技術と測量・航海術が一気に飛躍した。`,
      leftNote: (leader, relic) => `隊長${leader}の手記：「『${relic}』の設計思想は現代より数世紀進んでいる。歴史の空白が埋まった瞬間だ。」`,
      rightNote: (site) => `「${site}に眠っていた失われし英知が、ついに新たな時代の光の下へと蘇った。」`,
      techDelta: 22,
      magicDelta: 0,
      cultureDelta: 8,
      militaryDelta: 10,
      stabilityDelta: 4,
      spawnHeroChance: 0.2,
    },
    {
      kind: 'lost_tech',
      relicTitle: '古代炉心の永久動力設計板',
      headlineTag: '失われた技術',
      descTemplate: (team, leader, nation, site) =>
        `${nation}から派遣された${team}が「${site}」の地下動力室を突破し、「古代炉心の永久動力設計板」を発見。新たな動力機関の実用化により、${nation}の産業と防衛力が大きく向上した。`,
      leftNote: (leader, relic) => `隊長${leader}の報告：「『${relic}』が示した熱機関とエネルギー制御の理論は、我が国の産業を根底から変えるだろう。」`,
      rightNote: (site) => `「かつて${site}を動かしていた鼓動が、時を超えて再び世界を廻し始めた。」`,
      techDelta: 25,
      magicDelta: 4,
      cultureDelta: 6,
      militaryDelta: 12,
      stabilityDelta: 2,
      spawnHeroChance: 0.22,
    },
    {
      kind: 'lost_tech',
      relicTitle: '失われた合金鍛造の秘伝書',
      headlineTag: '失われた技術',
      descTemplate: (team, leader, nation, site) =>
        `${team}の冒険者たちが「${site}」の封印鍛冶場から「失われた合金鍛造の秘伝書」を持ち帰った。軽量かつ強靭な古代合金の再現に成功し、${nation}の技術と軍備が刷新された。`,
      leftNote: (leader, relic) => `隊長${leader}の談：「錆一つ浮かぬ古代武具の秘密が『${relic}』に刻まれていたのだ。」`,
      rightNote: (site) => `「${site}の奥底で守られていた匠の技が、後世の鍛冶師たちに受け継がれた。」`,
      techDelta: 18,
      magicDelta: 0,
      cultureDelta: 8,
      militaryDelta: 14,
      stabilityDelta: 4,
      spawnHeroChance: 0.18,
    },
  ],
  mythic_relic: [
    {
      kind: 'mythic_relic',
      relicTitle: '星霊共鳴の王冠',
      headlineTag: '神話級遺物',
      descTemplate: (team, leader, nation, site) =>
        `${nation}の${team}（隊長${leader}）が「${site}」の祭壇にて神話級遺物「星霊共鳴の王冠」を発見。淡い星光を宿す秘宝の帰還により、${nation}の魔導体系と文化が大きく花開いた。`,
      leftNote: (leader, relic) => `隊長${leader}の記録：「『${relic}』に手を触れた瞬間、迷宮全体が穏やかな和音で満ちた。」`,
      rightNote: (site) => `「${site}の神話が単なるお伽噺ではなかったことを、その輝きが証明した。」`,
      techDelta: 4,
      magicDelta: 24,
      cultureDelta: 14,
      militaryDelta: 6,
      stabilityDelta: 6,
      spawnHeroChance: 0.26,
    },
    {
      kind: 'mythic_relic',
      relicTitle: '不滅の翡翠聖杯',
      headlineTag: '神話級遺物',
      descTemplate: (team, leader, nation, site) =>
        `${team}が「${site}」の深層回廊を踏破し、伝説の秘宝「不滅の翡翠聖杯」を持ち帰った。聖杯の加護と神秘の力は${nation}の民に深い安寧と誇りをもたらした。`,
      leftNote: (leader, relic) => `隊長${leader}の言葉：「幾重もの仕掛けを越えた先に、『${relic}』は静かに我々を待っていた。」`,
      rightNote: (site) => `「${site}から蘇った秘宝は、諸国の吟遊詩人たちによって新たな伝説として歌い継がれた。」`,
      techDelta: 0,
      magicDelta: 20,
      cultureDelta: 16,
      militaryDelta: 4,
      stabilityDelta: 10,
      spawnHeroChance: 0.22,
    },
    {
      kind: 'mythic_relic',
      relicTitle: '竜脈の共鳴魔導杖',
      headlineTag: '神話級遺物',
      descTemplate: (team, leader, nation, site) =>
        `${nation}の冒険者たちによる${team}が「${site}」の最深部から「竜脈の共鳴魔導杖」を獲得。大地の魔力を調律する秘宝は${nation}の魔導師団に計り知れない恩恵を与えた。`,
      leftNote: (leader, relic) => `隊長${leader}の証言：「『${relic}』は単なる杖ではなく、大地の脈動を聴くための鍵だった。」`,
      rightNote: (site) => `「${site}の封印が解かれ、神話時代の魔導が現代の空へと解き放たれた。」`,
      techDelta: 6,
      magicDelta: 26,
      cultureDelta: 10,
      militaryDelta: 10,
      stabilityDelta: 4,
      spawnHeroChance: 0.24,
    },
  ],
  ancient_curse: [
    {
      kind: 'ancient_curse',
      relicTitle: '古代石像守護者との死闘と凱旋',
      headlineTag: '守護者覚醒',
      descTemplate: (team, leader, nation, site) =>
        `「${site}」の封印を解いた${nation}の${team}（隊長${leader}）の前に、太古の石像守護者が覚醒！激闘の末に守護者を鎮めた遠征隊は満身創痍で帰還し、国内に一時的な動揺が走ったものの、実戦経験と古の戦術が${nation}の軍略と魔導を大きく鍛えた。`,
      leftNote: (leader, _relic) => `隊長${leader}の手記：「石の巨人が目を覚ました時は終わりを覚悟した……だが、生きて戻った仲間たちは誰よりも強くなった。」`,
      rightNote: (site) => `「${site}は今も生きた試練の場として、無謀な冒険者たちを試し続けている。」`,
      techDelta: 4,
      magicDelta: 12,
      cultureDelta: 6,
      militaryDelta: 15,
      stabilityDelta: -6,
      spawnHeroChance: 0.34,
    },
    {
      kind: 'ancient_curse',
      relicTitle: '迷宮の古き呪詛と封魔の儀',
      headlineTag: '古代の呪い',
      descTemplate: (team, leader, nation, site) =>
        `${nation}の${team}が「${site}」の禁室を開いた際、古の呪詛と瘴気が一時的に溢れ出した。${leader}らの決死の封魔儀式により大事には至らず、災厄の記録から${nation}は高度な結界魔導と危機対応術を習得した。`,
      leftNote: (leader, _relic) => `隊長${leader}の警告：「古代文明が封じたものには、それ相応の理由がある。この教訓を忘れてはならない。」`,
      rightNote: (site) => `「${site}の呪詛を乗り越えた物語は、畏敬と戒めを込めて夜ごとの語草となった。」`,
      techDelta: 4,
      magicDelta: 16,
      cultureDelta: 8,
      militaryDelta: 8,
      stabilityDelta: -8,
      spawnHeroChance: 0.28,
    },
  ],
  forgotten_lore: [
    {
      kind: 'forgotten_lore',
      relicTitle: '先史文明の創世石板群',
      headlineTag: '忘れられた伝承',
      descTemplate: (team, leader, nation, site) =>
        `${nation}の${team}（隊長${leader}）が「${site}」の地下書庫から「先史文明の創世石板群」を完全な状態で発見。失われていた世界創世の物語と古代言語の解読が進み、${nation}で空前の文化・学術ルネサンスが起きた。`,
      leftNote: (leader, relic) => `隊長${leader}の感慨：「『${relic}』に刻まれていたのは、かつてこの星を生きた人々の静かな祈りだった。」`,
      rightNote: (site) => `「${site}の沈黙が破られ、幾千年前の声が現代の書物に書き写された。」`,
      techDelta: 10,
      magicDelta: 6,
      cultureDelta: 26,
      militaryDelta: 0,
      stabilityDelta: 9,
      spawnHeroChance: 0.18,
    },
    {
      kind: 'forgotten_lore',
      relicTitle: '失われた大叙事詩と星詠みの古巻',
      headlineTag: '忘れられた伝承',
      descTemplate: (team, leader, nation, site) =>
        `${team}が「${site}」の奥から「失われた大叙事詩と星詠みの古巻」を救出した。美しい詩句と古代の統治哲学は${nation}の芸術・音楽・法制度に深い感銘を与え、国全体の安定と品格を高めた。`,
      leftNote: (leader, relic) => `隊長${leader}の言葉：「金銀よりも尊い宝がある。『${relic}』は我々の魂を豊かにしてくれた。」`,
      rightNote: (site) => `「${site}から持ち帰られた古巻は、夜更けの朗読会や宮廷音楽の源泉となった。」`,
      techDelta: 6,
      magicDelta: 8,
      cultureDelta: 24,
      militaryDelta: 2,
      stabilityDelta: 10,
      spawnHeroChance: 0.18,
    },
  ],
};
