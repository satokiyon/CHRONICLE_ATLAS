import type { DivineMiracleChoice, MiracleTarget, Nation, NotablePerson } from './types';

interface NationMiracleTemplate {
  kind: string;
  icon: string;
  tag: string;
  accentColor: string;
  build: (n: Nation, hasActiveCrisis: boolean) => {
    title: string;
    description: string;
    effectSummary: string;
  };
}

interface PersonMiracleTemplate {
  kind: string;
  icon: string;
  tag: string;
  accentColor: string;
  onlyIfDead?: boolean;
  build: (p: NotablePerson) => {
    title: string;
    description: string;
    effectSummary: string;
  };
}

const NATION_MIRACLE_POOL: NationMiracleTemplate[] = [
  {
    kind: 'golden_age',
    icon: '☀',
    tag: '祝福・繁栄',
    accentColor: '#b5862e',
    build: (n) => ({
      title: '豊穣と黄金期の祝福',
      description: `${n.name}の大河と大地が聖なる光に満たされ、空前の豊作と繁栄が訪れる。`,
      effectSummary: '黄金期突入 ／ 人口+25% ／ 安定度+25 ／ 文化+28 ／ 経済+26',
    }),
  },
  {
    kind: 'economic_prosperity',
    icon: '⚖',
    tag: '富強・経済',
    accentColor: '#2b6e58',
    build: (n) => ({
      title: '黄金交易と富強の祝福',
      description: `${n.name}の街道と港湾に万国の富と商船が集い、通貨信用と市場が奇跡的な活況を呈する。`,
      effectSummary: '経済+45 ／ 文化+14 ／ 人口+10% ／ 安定度+12',
    }),
  },
  {
    kind: 'enlightened_governance',
    icon: '🏛',
    tag: '法理・政治',
    accentColor: '#4a6b82',
    build: (n) => ({
      title: '賢明なる統治と憲政の奇跡',
      description: `${n.name}の議会と官僚機構に公正と叡智が宿り、腐敗が一掃されて万民が信頼する盤石の統治体制が築かれる。`,
      effectSummary: '政治+45 ／ 経済+14 ／ 安定度+24',
    }),
  },
  {
    kind: 'tech_enlightenment',
    icon: '⚙',
    tag: '啓示・科学',
    accentColor: '#2c688a',
    build: (n) => ({
      title: '天啓の科学革命',
      description: `${n.name}の学者たちの夢に幾何学と理性の真理が降り、技術が一気に数世紀進む。`,
      effectSummary: '科学技術+45 ／ 経済+15 ／ 都市人口増加',
    }),
  },
  {
    kind: 'magic_awakening',
    icon: '✦',
    tag: '神秘・魔導',
    accentColor: '#7d4b8a',
    build: (n) => ({
      title: '星霊の魔導覚醒',
      description: `${n.name}の地下を走る魔力脈が共鳴し、失われた古代の秘術が鮮やかに甦る。`,
      effectSummary: '魔導・神秘+45 ／ 安定度+12',
    }),
  },
  {
    kind: 'divine_aegis',
    icon: '🛡',
    tag: '武威・守護',
    accentColor: '#a63429',
    build: (n) => ({
      title: '不敗の聖軍降臨',
      description: `天の加護を受けた守護騎士団が${n.name}に結成され、国境と都を鉄壁の盾で守る。`,
      effectSummary: '軍事力+45 ／ 安定度+15',
    }),
  },
  {
    kind: 'sacred_expansion',
    icon: '🌿',
    tag: '拡張・開拓',
    accentColor: '#2e6f4e',
    build: (n) => ({
      title: '大開拓と領土拡張の奇跡',
      description: `${n.name}の辺境に肥沃な草原と街道が拓かれ、周辺の土地が次々と帰属する。`,
      effectSummary: '周辺領土を大幅拡大 ／ 人口+15% ／ 経済+16',
    }),
  },
  {
    kind: 'grand_peace',
    icon: '🕊',
    tag: '外交・調和',
    accentColor: '#3f7688',
    build: (n) => ({
      title: '大調和の和平奇跡',
      description: `憎しみの霧が晴れ、${n.name}と交戦・敵対していた隣国との間に歴史的な和解と同盟が結ばれる。`,
      effectSummary: '戦争終結・同盟締結 ／ 政治+28 ／ 経済+18 ／ 文化+16 ／ 安定度+22',
    }),
  },
  {
    kind: 'summon_hero',
    icon: '★',
    tag: '偉人降臨',
    accentColor: '#c28a24',
    build: (n) => ({
      title: '稀代の偉人の降臨',
      description: `星々の導きのもと、${n.name}に歴史を大きく動かす新たな英雄・奇才・天才が産声を上げる。`,
      effectSummary: '新たな高名な偉人が誕生 ／ 文化+18 ／ 政治+10',
    }),
  },
  {
    kind: 'cultural_renaissance',
    icon: '🎼',
    tag: '芸術・文化',
    accentColor: '#8a528a',
    build: (n) => ({
      title: '文化ルネサンスの閃光',
      description: `音楽・建築・詩歌の霊感が${n.name}の都に降り注ぎ、万国が羨む傑作群が誕生する。`,
      effectSummary: '文化・芸術+48 ／ 経済+12 ／ 安定度+14',
    }),
  },
  {
    kind: 'trial_of_fire',
    icon: '☄',
    tag: '試練・変革',
    accentColor: '#b04827',
    build: (n) => ({
      title: '試練の紅き流星（劇的変革）',
      description: `あえて過酷な天の試練を下し、${n.name}の旧体制を刷新して不死鳥のごとく軍事と科学を飛躍させる。`,
      effectSummary: '安定度-18 ／ 科学+36 ／ 軍事+40 ／ 政治+18 ／ 経済-10',
    }),
  },
  {
    kind: 'miracle_city',
    icon: '🏛',
    tag: '都市・繁栄',
    accentColor: '#3b7352',
    build: (n) => ({
      title: '聖泉湧出・新都建設',
      description: `${n.name}の領内に清らかな聖泉が湧き出し、一夜にして新たな繁栄都市が築かれる。`,
      effectSummary: '新都市建設 ／ 人口大幅増 ／ 経済+22 ／ 政治+10 ／ 安定度+10',
    }),
  },
  {
    kind: 'crisis_blessing',
    icon: '✧',
    tag: '聖なる加護',
    accentColor: '#7a2255',
    build: (n, hasActiveCrisis) => ({
      title: hasActiveCrisis ? '世界的脅威への聖なる加護' : '万象調和の聖域',
      description: hasActiveCrisis
        ? `${n.name}の祈りが天に届き、国際共闘連合に奇跡の力が宿って世界的脅威の撃退が大きく前進する。`
        : `${n.name}全土に静謐な聖域の加護が降り、科学・魔導・文化・軍事・経済・政治が均衡よく底上げされる。`,
      effectSummary: hasActiveCrisis
        ? '世界的脅威の対処進捗+35% ／ 政治+16 ／ 安定度+20'
        : '全6能力+22 ／ 安定度+18',
    }),
  },
  {
    kind: 'rival_reversal',
    icon: '⚡',
    tag: '運命・逆転',
    accentColor: '#9e322a',
    build: (n) => ({
      title: '運命の覇権宣言',
      description: `天運が${n.name}に味方し、宿敵国の勢いを挫いて大陸の主導権を一気に奪い取る。`,
      effectSummary: '軍事+32 ／ 文化+22 ／ 政治+18 ／ 敵対国の安定度・政治低下',
    }),
  },
];

const PERSON_MIRACLE_POOL: PersonMiracleTemplate[] = [
  {
    kind: 'longevity_blessing',
    icon: '⏳',
    tag: '延命・祝福',
    accentColor: '#2e6f4e',
    build: (p) => ({
      title: '不老長寿の聖杯',
      description: `${p.name}に時の加護が授けられ、寿命が大きく延びて数世代にわたり歴史を導き続ける。`,
      effectSummary: '寿命を大幅延長 ／ 名声+18 ／ 伝記に新章追加',
    }),
  },
  {
    kind: 'divine_epiphany',
    icon: '💡',
    tag: '天啓・発見',
    accentColor: '#2c688a',
    build: (p) => ({
      title: '天啓の大発明・大著述',
      description: `${p.name}が神の啓示を受け、時代を数百年先取りする不朽の大発見を成し遂げる。`,
      effectSummary: '名声+25 ／ 所属国の科学+35・文化+25・経済+16 ／ 伝記更新',
    }),
  },
  {
    kind: 'arcane_ascension',
    icon: '✦',
    tag: '魔導覚醒',
    accentColor: '#7d4b8a',
    build: (p) => ({
      title: '星辰魔導の究極覚醒',
      description: `星々の囁きを聴いた${p.name}が、秘匿されていた究極の魔導真理へと到達する。`,
      effectSummary: '名声+24 ／ 所属国の魔導+40 ／ 伝記更新',
    }),
  },
  {
    kind: 'war_god_blessing',
    icon: '⚔',
    tag: '戦神の加護',
    accentColor: '#a63429',
    build: (p) => ({
      title: '無双の戦神の加護',
      description: `${p.name}に神がかり的な采配と武勇が宿り、不敗の伝説として諸国に名を轟かせる。`,
      effectSummary: '名声+24 ／ 所属国の軍事+38 ／ 伝記更新',
    }),
  },
  {
    kind: 'healing_miracle',
    icon: '🌿',
    tag: '慈愛・癒し',
    accentColor: '#3b7352',
    build: (p) => ({
      title: '万民を癒す慈愛の奇跡',
      description: `${p.name}が病と飢えに苦しむ人々を癒し、国内の対立を融和させる聖者として讃えられる。`,
      effectSummary: '名声+22 ／ 所属国の安定度+28・人口+15%・政治+16 ／ 伝記更新',
    }),
  },
  {
    kind: 'diplomatic_miracle',
    icon: '🕊',
    tag: '大調停',
    accentColor: '#3f7688',
    build: (p) => ({
      title: '敵国をも魅了する大調停',
      description: `${p.name}が単身で敵対国の宮廷へ赴き、奇跡的な弁舌で戦火を止め同盟へと導く。`,
      effectSummary: '所属国の戦争終結・同盟締結 ／ 政治+28・経済+16 ／ 名声+26 ／ 伝記更新',
    }),
  },
  {
    kind: 'mythic_apotheosis',
    icon: '👑',
    tag: '神話昇華',
    accentColor: '#b5862e',
    build: (p) => ({
      title: '生ける神話への昇華',
      description: `${p.name}の偉業が神話の域に達し、新たな異名「神寵の${p.title}」として永遠に刻まれる。`,
      effectSummary: '名声100到達 ／ 異名昇格 ／ 所属国に黄金期・文化+32・政治+18',
    }),
  },
  {
    kind: 'fateful_upheaval',
    icon: '⚡',
    tag: '劇的転機',
    accentColor: '#b04827',
    build: (p) => ({
      title: '宿命を覆す禁断の一手',
      description: `${p.name}が大胆不敵な奇策で歴史のうねりを呼び起こし、宿敵国を震撼させる。`,
      effectSummary: '名声+22 ／ 軍事+26・科学+22・政治+14 ／ 敵対国の安定度低下',
    }),
  },
  {
    kind: 'pilgrimage_blessing',
    icon: '🧭',
    tag: '巡礼・開拓',
    accentColor: '#4a6b82',
    build: (p) => ({
      title: '約束の地への大巡礼',
      description: `${p.name}が開拓団を率いて未踏の地を拓き、所属国の版図と威信を大きく広げる。`,
      effectSummary: '所属国の領土拡大 ／ 名声+20 ／ 伝記更新',
    }),
  },
  {
    kind: 'resurrection',
    icon: '✧',
    tag: '奇跡の蘇生',
    accentColor: '#c28a24',
    onlyIfDead: true,
    build: (p) => ({
      title: '奇跡の再臨・現世への蘇生',
      description: `歴史の彼方へ去った${p.name}が、まばゆい光とともに再び現世へ蘇り時代を動かし始める。`,
      effectSummary: '人物が復活・活動再開 ／ 名声+20 ／ 伝記に再臨章追加',
    }),
  },
];

function shufflePick<T>(items: T[], count: number, rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, count);
}

export function buildNationMiracleChoices(
  nation: Nation,
  hasActiveCrisis: boolean,
  rng: () => number
): DivineMiracleChoice[] {
  const target: MiracleTarget = { type: 'nation', id: nation.id };
  let picked: NationMiracleTemplate[];

  if (hasActiveCrisis) {
    const crisisTpl = NATION_MIRACLE_POOL.find((t) => t.kind === 'crisis_blessing')!;
    const rest = NATION_MIRACLE_POOL.filter((t) => t.kind !== 'crisis_blessing');
    picked = shufflePick([crisisTpl, ...shufflePick(rest, 3, rng)], 4, rng);
  } else {
    picked = shufflePick(NATION_MIRACLE_POOL, 4, rng);
  }

  return picked.map((tpl, idx) => {
    const built = tpl.build(nation, hasActiveCrisis);
    return {
      id: `mir_${tpl.kind}_${idx}_${Math.floor(rng() * 100000)}`,
      kind: tpl.kind,
      target,
      targetName: nation.name,
      icon: tpl.icon,
      tag: tpl.tag,
      title: built.title,
      description: built.description,
      effectSummary: built.effectSummary,
      accentColor: tpl.accentColor,
    };
  });
}

export function buildPersonMiracleChoices(
  person: NotablePerson,
  rng: () => number
): DivineMiracleChoice[] {
  const target: MiracleTarget = { type: 'person', id: person.id };
  let picked: PersonMiracleTemplate[];

  if (!person.alive) {
    const resTpl = PERSON_MIRACLE_POOL.find((t) => t.kind === 'resurrection')!;
    const others = PERSON_MIRACLE_POOL.filter((t) => !t.onlyIfDead);
    picked = shufflePick([resTpl, ...shufflePick(others, 3, rng)], 4, rng);
  } else {
    const livingPool = PERSON_MIRACLE_POOL.filter((t) => !t.onlyIfDead);
    picked = shufflePick(livingPool, 4, rng);
  }

  return picked.map((tpl, idx) => {
    const built = tpl.build(person);
    return {
      id: `mir_${tpl.kind}_${idx}_${Math.floor(rng() * 100000)}`,
      kind: tpl.kind,
      target,
      targetName: person.name,
      icon: tpl.icon,
      tag: tpl.tag,
      title: built.title,
      description: built.description,
      effectSummary: built.effectSummary,
      accentColor: tpl.accentColor,
    };
  });
}
