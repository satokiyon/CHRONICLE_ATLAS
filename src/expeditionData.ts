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
  '学術院先史発掘隊',
  '深層遺跡踏査部隊',
];

export const EXPEDITION_LEADER_NAMES = [
  // --- 初期メンバー（12名） ---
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

  // --- 西洋・古典冒険家風（40名） ---
  'ユリアン・グレイ',
  'クララ・ヴェイル',
  'レオナルド・クロウ',
  'エレナ・マリス',
  'マルクス・ソーン',
  'ソフィア・ブラン',
  'ヴィクトル・ヘイズ',
  'アメリア・ホーク',
  'セバスチャン・リード',
  'クロエ・スターリング',
  'エドガー・フリント',
  'ヴィオラ・マーシュ',
  'ルーカス・バーン',
  'リディア・フォレスト',
  'アーサー・ペンローズ',
  'ディアナ・モロー',
  'ヘンリー・グレン',
  'シャルロット・ベイル',
  'コンラッド・ウェスト',
  'エヴリン・ドレイク',
  'フェリックス・ハート',
  'ミランダ・ブルック',
  'テオドール・グラント',
  'ロザリー・チェイス',
  'ローレンス・ストーン',
  'ナタリア・クロス',
  'オスカー・ロウ',
  'ベアトリス・ケイン',
  'ダニエル・フォックス',
  'カミーユ・ランス',
  'ガブリエル・ノックス',
  'アリシア・ウィンター',
  'シモン・メルサー',
  'コレット・ヴァイン',
  'ラファエル・デューン',
  'シルヴィア・ローク',
  'ハーヴェイ・クイン',
  'ジュリア・カーター',
  'アラン・コルベット',
  'フローラ・ベネット',

  // --- 和風・東洋風（24名） ---
  'カズマ・タチバナ',
  'アヤメ・キサラギ',
  'ソウタ・ミナヅキ',
  'カエデ・シラヌイ',
  'リクト・カザマ',
  'ミヅキ・ツキノ',
  'ユウト・アサギ',
  'サクラ・ユキシロ',
  'ハヤト・クロガネ',
  'ヒナタ・スメラギ',
  'レイジ・ヤガミ',
  'コトハ・ミカヅキ',
  'タイガ・ホムラ',
  'ツバキ・アマノ',
  'ジン・ナガレ',
  'ナギサ・シノノメ',
  'スバル・アカツキ',
  'チハヤ・キリシマ',
  'リョウ・フウジン',
  'ミコト・ヤシロ',
  'コウキ・セト',
  'アカリ・ホシノ',
  'レンヤ・クサナギ',
  'ユヅキ・ワカバ',

  // --- 北欧・ケルト・高地風（20名） ---
  'シグルド・フロスト',
  'フレイヤ・リンド',
  'ソーレン・ホルム',
  'アストリッド・ベルグ',
  'エリック・ストーム',
  'イングリッド・ダル',
  'ビョルン・スカイル',
  'シグリッド・ヴァル',
  'ハラルド・クレイグ',
  'リンネア・ノルド',
  'マグヌス・エイナル',
  'ヒルダ・ロッホ',
  'レイフ・グレンデル',
  'マーヤ・ソルベルグ',
  'トール・アイアン',
  'カリン・フィヨルド',
  'フィン・マクラウド',
  'ブリジット・ローワン',
  'カラム・ヘザー',
  'エイリーン・ケルト',

  // --- 中東・砂漠・交易都市風（18名） ---
  'タリク・アルマン',
  'ライラ・サフィール',
  'ファリド・ザハール',
  'ヤスミン・ナディール',
  'ラシード・カマル',
  'サミラ・ハキム',
  'カリーム・ダウー',
  'ナディア・ラシド',
  'オマル・ジャミル',
  'ザイナ・ミルザ',
  'ハサン・ファルーク',
  'アミラ・スレイマン',
  'イブラヒム・サード',
  'マリアム・カディル',
  'ナシル・ハリム',
  'ソラヤ・バルク',
  'サイード・マルク',
  'ヌール・アズハル',

  // --- 地中海・ラテン・海洋冒険家風（18名） ---
  'マルコ・ヴェント',
  'ルチア・マレーナ',
  'マテオ・コスタ',
  'イザベラ・デルソル',
  'ロレンツォ・ファーロ',
  'キアラ・ロッソ',
  'ディエゴ・ナバロ',
  'カルメン・リオ',
  'ヴァスコ・シエラ',
  'アドリアナ・ルナ',
  'エンリコ・ポルト',
  'ヴァレンティナ・フローレス',
  'ニコラス・アズール',
  'セレナ・カプリ',
  'パオロ・モンテ',
  'エステラ・コルテス',
  'ジュリオ・アルコ',
  'フランチェスカ・オンダ',

  // --- 星辰・学術院・ファンタジー／SF風（12名） ---
  'オリオン・ヴェガ',
  'リラ・アストラ',
  'カシウス・ノヴァ',
  'セラフィナ・ルクス',
  'ゼファー・アルカ',
  'エステリア・クレスト',
  'ルシアン・オルビス',
  'アウロラ・セレスト',
  'カエサル・リゲル',
  'ミネルヴァ・クォーツ',
  'ヴァレリウス・エーテル',
  'ノヴァ・ステラ',
];

export type DiscoveryPolarity = 'positive' | 'mixed' | 'negative';

export interface ExpeditionOutcomeTemplate {
  id: string;
  kind: ExpeditionOutcomeKind;
  polarity: DiscoveryPolarity;
  genreAffinity: CivGenre | 'any';
  relicTitle: string;
  headlineTag: string;
  descTemplate: (team: string, leader: string, nation: string, site: string) => string;
  leftNote: (leader: string, relic: string) => string;
  rightNote: (site: string) => string;
  techDelta: number;
  magicDelta: number;
  cultureDelta: number;
  militaryDelta: number;
  economyDelta: number;
  politicsDelta: number;
  stabilityDelta: number;
  spawnHeroChance: number;
}

interface CompactDiscoveryDef {
  id: string;
  kind: ExpeditionOutcomeKind;
  polarity: DiscoveryPolarity;
  genre: CivGenre | 'any';
  relic: string;
  tag: string;
  chamber: string;
  impact: string;
  quote: string;
  note: string;
  d: {
    t?: number; // tech
    m?: number; // magic
    c?: number; // culture
    mil?: number; // military
    e?: number; // economy
    p?: number; // politics
    s?: number; // stability
  };
  hero?: number;
}

function buildOutcome(def: CompactDiscoveryDef): ExpeditionOutcomeTemplate {
  return {
    id: def.id,
    kind: def.kind,
    polarity: def.polarity,
    genreAffinity: def.genre,
    relicTitle: def.relic,
    headlineTag: def.tag,
    descTemplate: (team, leader, nation, site) =>
      `${nation}の${team}（隊長${leader}）が「${site}」の${def.chamber}で「${def.relic}」を発見。${def.impact.replace(/\{nation\}/g, nation)}`,
    leftNote: (leader, relic) => `隊長${leader}の記録：「${def.quote.replace(/\{relic\}/g, relic)}」`,
    rightNote: (site) => `「${def.note.replace(/\{site\}/g, site)}」`,
    techDelta: def.d.t ?? 0,
    magicDelta: def.d.m ?? 0,
    cultureDelta: def.d.c ?? 0,
    militaryDelta: def.d.mil ?? 0,
    economyDelta: def.d.e ?? 0,
    politicsDelta: def.d.p ?? 0,
    stabilityDelta: def.d.s ?? 0,
    spawnHeroChance: def.hero ?? (def.polarity === 'negative' ? 0.08 : 0.16),
  };
}

// ============================================================================
// 遺跡・迷宮発掘カタログ（計105パターン）
// - プラス効果: 69種（lost_tech 23 / mythic_relic 23 / forgotten_lore 23）
// - 諸刃の剣（恩恵＋代償）: 20種
// - 純マイナス効果（災厄・事故・呪い・汚染・損失）: 16種
// ============================================================================
const COMPACT_DISCOVERIES: readonly CompactDiscoveryDef[] = [
  // --- 1. プラス効果：失われた科学・産業技術 (23種) ---
  {
    id: 'tech_star_calculator', kind: 'lost_tech', polarity: 'positive', genre: 'scifi',
    relic: '太古の星図演算機構', tag: '失われた技術', chamber: '最奥の観測室',
    impact: '精密な歯車と光導管の解読により、{nation}の科学技術と航海術が一気に飛躍した。',
    quote: '『{relic}』の設計思想は現代より数世紀進んでいる。', note: '{site}に眠っていた英知が新たな時代へ蘇った。',
    d: { t: 22, c: 8, mil: 8, s: 4 }, hero: 0.2,
  },
  {
    id: 'tech_perpetual_core', kind: 'lost_tech', polarity: 'positive', genre: 'scifi',
    relic: '古代炉心の永久動力設計板', tag: '失われた技術', chamber: '地下動力室',
    impact: '高効率な熱機関理論の実用化により、{nation}の産業と防衛力が大きく向上した。',
    quote: '『{relic}』が示した動力制御は我が国の産業を根底から変える。', note: '{site}の鼓動が時を超えて再び世界を廻し始めた。',
    d: { t: 24, e: 14, mil: 10 }, hero: 0.2,
  },
  {
    id: 'tech_lost_alloy', kind: 'lost_tech', polarity: 'positive', genre: 'any',
    relic: '失われた合金鍛造の秘伝書', tag: '失われた技術', chamber: '封印鍛冶場',
    impact: '軽量かつ強靭な古代合金の再現に成功し、{nation}の武具と建造技術が刷新された。',
    quote: '錆一つ浮かぬ古代武具の秘密が『{relic}』に刻まれていたのだ。', note: '{site}の匠の技が現代の鍛冶師たちに受け継がれた。',
    d: { t: 18, mil: 14, e: 8, s: 3 },
  },
  {
    id: 'tech_photon_reactor', kind: 'lost_tech', polarity: 'positive', genre: 'scifi',
    relic: '光子炉の結晶設計図', tag: '失われた技術', chamber: '結晶発電区画',
    impact: '清浄な光エネルギー変換技術が確立され、{nation}の都市機能と科学が飛躍した。',
    quote: '『{relic}』の炉心構造は驚くほど静かで美しい。', note: '{site}から届いた光が夜の街を明るく照らし出した。',
    d: { t: 26, e: 12, c: 6 },
  },
  {
    id: 'tech_gravity_core', kind: 'lost_tech', polarity: 'positive', genre: 'scifi',
    relic: '古文明の重力制御コア', tag: '失われた技術', chamber: '浮遊回廊',
    impact: '重量物輸送と高層建築の革命が起き、{nation}の土木技術と航空戦力が躍進した。',
    quote: '巨石を羽のように浮かべる原理が『{relic}』の中にあった。', note: '{site}の浮遊石の謎がついに科学の言葉で解き明かされた。',
    d: { t: 24, mil: 12, c: 8 },
  },
  {
    id: 'tech_quantum_tablet', kind: 'lost_tech', polarity: 'positive', genre: 'scifi',
    relic: '星間航行の量子記録板', tag: '失われた技術', chamber: '星海制御室',
    impact: '超精密な通信・演算理論がもたらされ、{nation}の学術と情報網が急成長した。',
    quote: '『{relic}』の微細な格子に莫大な知識が折り畳まれていた。', note: '{site}の記録板は遠い星々への道標となった。',
    d: { t: 25, c: 10, p: 6 },
  },
  {
    id: 'tech_aqueduct_blueprint', kind: 'lost_tech', polarity: 'positive', genre: 'historical',
    relic: '古代大地下水道網の測量図', tag: '失われた技術', chamber: '貯水神殿',
    impact: '衛生設備と灌漑網が劇的に改善され、{nation}の農業生産と民の暮らしが安定した。',
    quote: '数千年経っても水が澄み渡る秘密が『{relic}』に記されていた。', note: '{site}の治水術が再び大地を潤した。',
    d: { t: 14, e: 16, s: 10 },
  },
  {
    id: 'tech_ancient_lens', kind: 'lost_tech', polarity: 'positive', genre: 'historical',
    relic: '水晶研磨レンズと望遠鏡部品', tag: '失われた技術', chamber: '天頂観測塔',
    impact: '光学技術と天文学・顕微鏡学が同時に進歩し、{nation}の科学水準が大きく伸びた。',
    quote: '『{relic}』を覗けば、月のクレーターも微細な命も鮮明に見える。', note: '{site}のレンズは人々の視界を宇宙と微細世界へ広げた。',
    d: { t: 20, c: 10, e: 6 },
  },
  {
    id: 'tech_herbal_distiller', kind: 'lost_tech', polarity: 'positive', genre: 'historical',
    relic: '古代医療蒸留器と薬学銅板', tag: '失われた技術', chamber: '施療院跡',
    impact: '清潔な製薬技術と外科知識が普及し、{nation}の疫病耐性と国内安定が大きく高まった。',
    quote: '『{relic}』のおかげで、これまで治せなかった熱病に道が開けた。', note: '{site}の医術が数多の命を救う礎となった。',
    d: { t: 16, s: 12, e: 8 },
  },
  {
    id: 'tech_seismic_damper', kind: 'lost_tech', polarity: 'positive', genre: 'historical',
    relic: '免震組積造の建築模型', tag: '失われた技術', chamber: '王宮基壇',
    impact: '大地震にも崩れぬ耐震建築術が復活し、{nation}の都市防災と土木技術が飛躍した。',
    quote: '数千年の地震を耐え抜いた柱の仕組みが『{relic}』で解明された。', note: '{site}の堅牢な知恵が新時代の都を守った。',
    d: { t: 16, c: 8, s: 10 },
  },
  {
    id: 'tech_optical_telegraph', kind: 'lost_tech', polarity: 'positive', genre: 'scifi',
    relic: '光信号中継塔の鏡面機構', tag: '失われた技術', chamber: '通信尖塔',
    impact: '遠隔地との即時連絡網が整備され、{nation}の行政統治と軍事連携が格段に速くなった。',
    quote: '光の点滅だけで百里先へ指令が届く『{relic}』は見事だ。', note: '{site}の通信技術が広大な領土を一つに結んだ。',
    d: { t: 18, p: 12, mil: 8 },
  },
  {
    id: 'tech_seed_vault', kind: 'lost_tech', polarity: 'positive', genre: 'any',
    relic: '永久氷室の高収量古代種子庫', tag: '失われた技術', chamber: '氷結保存庫',
    impact: '干魃にも強い古代作物の発芽に成功し、{nation}の食糧事情と経済が大きく潤った。',
    quote: '数千年の眠りから覚めた『{relic}』が豊かな穂を実らせた。', note: '{site}の種子は飢饉を退ける希望の糧となった。',
    d: { t: 12, e: 20, s: 10 },
  },
  {
    id: 'tech_geothermal_turbine', kind: 'lost_tech', polarity: 'positive', genre: 'scifi',
    relic: '地熱蒸気タービンの設計巻物', tag: '失われた技術', chamber: '地底機関室',
    impact: '火山帯の地熱を工場と暖房に活かす技術が広まり、{nation}の工業生産が急伸した。',
    quote: '大地の熱を自在に操る『{relic}』はまさに産業の宝だ。', note: '{site}の蒸気技術が寒冷地にも豊かな暮らしをもたらした。',
    d: { t: 22, e: 16, s: 4 },
  },
  {
    id: 'tech_clockwork_automaton', kind: 'lost_tech', polarity: 'positive', genre: 'scifi',
    relic: '精密自動織機と歯車計算機', tag: '失われた技術', chamber: '工房跡',
    impact: '複雑な織物と会計計算の自動化が進み、{nation}の軽工業と商業が一気に活性化した。',
    quote: '『{relic}』の滑らかな歯車の噛み合いは芸術品そのものだ。', note: '{site}の機巧技術が街の工房に新たな活気を生んだ。',
    d: { t: 18, e: 16, c: 8 },
  },
  {
    id: 'tech_deep_diving_bell', kind: 'lost_tech', polarity: 'positive', genre: 'scifi',
    relic: '耐圧潜水球の青銅設計図', tag: '失われた技術', chamber: '沈没船渠',
    impact: '深海資源の回収と海難救助が可能となり、{nation}の海洋産業と海軍力が強化された。',
    quote: '『{relic}』があれば暗黒の海溝の底まで安全に降りられる。', note: '{site}の技術が未知の深海への扉を開いた。',
    d: { t: 18, e: 12, mil: 8 },
  },
  {
    id: 'tech_airship_hull', kind: 'lost_tech', polarity: 'positive', genre: 'scifi',
    relic: '軽量気嚢と飛空艇竜骨の設計板', tag: '失われた技術', chamber: '天空発着場',
    impact: '長距離空路の開拓が一気に進み、{nation}の交易圏と偵察能力が飛躍的に拡大した。',
    quote: '雲海を越える船の構造が『{relic}』に余すところなく描かれていた。', note: '{site}の翼が再び大空へと羽ばたいた。',
    d: { t: 20, e: 12, mil: 10 },
  },
  {
    id: 'tech_clean_smelter', kind: 'lost_tech', polarity: 'positive', genre: 'historical',
    relic: '高効率反射炉の築炉記録', tag: '失われた技術', chamber: '製錬区画',
    impact: '少ない燃料で高純度の鋼を精錬できるようになり、{nation}の鉱工業が大きく発展した。',
    quote: '『{relic}』の送風構造を再現しただけで鉄の質が劇的に変わった。', note: '{site}の炉火が新たな工業時代の幕を開けた。',
    d: { t: 18, e: 14, mil: 8 },
  },
  {
    id: 'tech_water_purifier', kind: 'lost_tech', polarity: 'positive', genre: 'any',
    relic: '多層鉱石ろ過槽の浄水装置', tag: '失われた技術', chamber: '浄水回廊',
    impact: '塩水や濁流を飲料水へ変える技術が確立し、{nation}の辺境開拓と公衆衛生が進んだ。',
    quote: '『{relic}』を通しただけで泥水が清水のように澄み渡った。', note: '{site}の浄水術が乾いた土地に新たな街を生んだ。',
    d: { t: 15, e: 10, s: 12 },
  },
  {
    id: 'tech_concrete_formula', kind: 'lost_tech', polarity: 'positive', genre: 'historical',
    relic: '火山灰水硬セメントの調合碑', tag: '失われた技術', chamber: '港湾防波堤跡',
    impact: '海中でも硬化する堅牢な建材が復活し、{nation}の港湾・橋梁・城壁建設が加速した。',
    quote: '波に洗われるほど硬くなる『{relic}』の調合は驚異的だ。', note: '{site}の建材技術が新たな大港湾を支えた。',
    d: { t: 16, e: 14, mil: 6 },
  },
  {
    id: 'tech_compass_astrolabe', kind: 'lost_tech', polarity: 'positive', genre: 'historical',
    relic: '精密アストロラーベと磁気羅針盤', tag: '失われた技術', chamber: '航海士の間',
    impact: '嵐の夜でも正確な緯度経度が測れるようになり、{nation}の遠洋航海が飛躍した。',
    quote: '『{relic}』を手にした船長たちは、もはや霧の海を恐れない。', note: '{site}の星測器が新航路の発見を導いた。',
    d: { t: 16, e: 14, c: 6 },
  },
  {
    id: 'tech_glass_greenhouse', kind: 'lost_tech', polarity: 'positive', genre: 'historical',
    relic: '太陽熱蓄熱温室の硝子構造図', tag: '失われた技術', chamber: '王立植物園跡',
    impact: '厳冬期でも薬草や果樹を育てられるようになり、{nation}の生活水準と商業が向上した。',
    quote: '雪の中でも花が咲く『{relic}』の保温設計は実に見事だ。', note: '{site}の緑の知恵が冬の都に彩りを添えた。',
    d: { t: 14, e: 12, c: 8, s: 6 },
  },
  {
    id: 'tech_printing_matrix', kind: 'lost_tech', polarity: 'positive', genre: 'historical',
    relic: '古代金属活字と輪転印刷機の原型', tag: '失われた技術', chamber: '記録印刷室',
    impact: '書物と技術書の大量複製が可能となり、{nation}の識字率と学術水準が急速に向上した。',
    quote: '『{relic}』により、一部の特権だった知識が万民の手に届く。', note: '{site}から蘇った活字が知の革命を広げた。',
    d: { t: 16, c: 18, p: 8 },
  },
  {
    id: 'tech_acoustic_hall', kind: 'lost_tech', polarity: 'positive', genre: 'historical',
    relic: '共鳴音響建築の設計幾何板', tag: '失われた技術', chamber: '円形劇場跡',
    impact: '議場や劇場の音響設計が飛躍し、{nation}の芸術文化と公開討論の質が高まった。',
    quote: '囁き声さえ最後列まで届く『{relic}』の幾何学に息を呑んだ。', note: '{site}の響きが現代の音楽堂に受け継がれた。',
    d: { t: 12, c: 20, p: 6 },
  },

  // --- 2. プラス効果：神話級魔導・神秘遺物 (23種) ---
  {
    id: 'relic_star_crown', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '星霊共鳴の王冠', tag: '神話級遺物', chamber: '星光の祭壇',
    impact: '淡い星光を宿す秘宝の帰還により、{nation}の魔導体系と文化が大きく花開いた。',
    quote: '『{relic}』に触れた瞬間、迷宮全体が穏やかな和音で満ちた。', note: '{site}の神話が真実であったことをその輝きが証明した。',
    d: { m: 24, c: 14, s: 6 }, hero: 0.24,
  },
  {
    id: 'relic_jade_chalice', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '不滅の翡翠聖杯', tag: '神話級遺物', chamber: '深層回廊',
    impact: '聖杯の清らかな加護と神秘の力は、{nation}の民に深い安寧と誇りをもたらした。',
    quote: '幾重もの仕掛けを越えた先に『{relic}』は静かに待っていた。', note: '{site}から蘇った秘宝は吟遊詩人たちに歌い継がれた。',
    d: { m: 20, c: 16, s: 10 }, hero: 0.2,
  },
  {
    id: 'relic_leyline_staff', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '竜脈の共鳴魔導杖', tag: '神話級遺物', chamber: '地脈の祭室',
    impact: '大地の魔力を調律する秘宝は、{nation}の魔導師団に計り知れない恩恵を与えた。',
    quote: '『{relic}』は大地の脈動を聴くための鍵だったのだ。', note: '{site}の魔導が現代の空へと解き放たれた。',
    d: { m: 26, c: 10, mil: 8 }, hero: 0.22,
  },
  {
    id: 'relic_sacred_tree_codex', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '古聖樹の治癒魔導書', tag: '神話級遺物', chamber: '根の聖域',
    impact: '生命力を穏やかに循環させる治癒術式が復元され、{nation}の医療と安定が大きく向上した。',
    quote: '『{relic}』の頁からは今も森の息吹が香り立っている。', note: '{site}の慈愛の魔導が民の傷を癒やした。',
    d: { m: 20, c: 10, s: 12 },
  },
  {
    id: 'relic_wind_harp', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '精霊契約の風鳴竪琴', tag: '神話級遺物', chamber: '風抜ける尖塔',
    impact: '嵐を鎮め順風を呼ぶ精霊音楽が蘇り、{nation}の航海と芸術文化が黄金期を迎えた。',
    quote: '『{relic}』が一音鳴るだけで、荒れていた風が一瞬で凪いだ。', note: '{site}の旋律が港町の守護歌となった。',
    d: { m: 18, c: 18, e: 10 },
  },
  {
    id: 'relic_prism_barrier', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '虹彩結界の守護宝珠', tag: '神話級遺物', chamber: '宝物殿',
    impact: '都市全体を災害や砲火から守る防衛結界術が確立され、{nation}の防衛力と安心感が高まった。',
    quote: '『{relic}』が放つ七色の光膜はあらゆる災厄を柔らかく弾いた。', note: '{site}の守護宝珠が都の新たな盾となった。',
    d: { m: 20, mil: 12, s: 10 },
  },
  {
    id: 'relic_alchemy_crucible', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '白銀賢者の錬金坩堝', tag: '神話級遺物', chamber: '秘密錬成室',
    impact: '希少金属と高品質な薬液を精製する秘術が蘇り、{nation}の魔導産業と財政が潤った。',
    quote: '『{relic}』の炉壁に刻まれた紋様は現代錬金術の到達点を超えている。', note: '{site}の錬金術が豊かな富と知恵をもたらした。',
    d: { m: 18, t: 10, e: 16 },
  },
  {
    id: 'relic_moon_mirror', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '月影の真実鏡', tag: '神話級遺物', chamber: '水鏡の殿堂',
    impact: '偽りや幻術を見抜く神秘の鏡が宮廷へ献上され、{nation}の政治と司法の信頼性が高まった。',
    quote: '『{relic}』の前ではいかなる嘘も霧のように晴れ渡る。', note: '{site}の鏡は公正な統治の象徴となった。',
    d: { m: 16, p: 16, s: 8 },
  },
  {
    id: 'relic_phoenix_brazier', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '消えぬ蒼火の聖火台', tag: '神話級遺物', chamber: '聖火礼拝堂',
    impact: '薪も油も要らず温もりを放つ聖火が都へ運ばれ、{nation}の象徴と魔導研究の核となった。',
    quote: '幾千年も燃え続ける『{relic}』の青火は手に触れても穏やかに温かい。', note: '{site}の灯火が新たな王都の心臓部に灯された。',
    d: { m: 22, c: 12, s: 8 },
  },
  {
    id: 'relic_aurora_compass', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '極光精霊の導き羅針', tag: '神話級遺物', chamber: '氷晶祭壇',
    impact: '魔力脈と豊かな鉱脈を正確に指し示す秘宝により、{nation}の資源開発と魔導が躍進した。',
    quote: '『{relic}』の針が示した場所を掘れば、必ず豊かな脈が現れる。', note: '{site}の羅針盤が大陸の眠れる富を掘り起こした。',
    d: { m: 16, e: 18, t: 6 },
  },
  {
    id: 'relic_dream_loom', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '夢織りの星糸機', tag: '神話級遺物', chamber: '織姫の石室',
    impact: '魔力を帯びた美しい星糸織物が復活し、{nation}の工芸品は大陸最高級の交易品となった。',
    quote: '『{relic}』が紡ぐ布は夜空の星々をそのまま閉じ込めたようだ。', note: '{site}の織物技術が諸国の王侯を魅了した。',
    d: { m: 14, c: 18, e: 14 },
  },
  {
    id: 'relic_thunder_drum', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '雷鳴喚びの青銅鼓', tag: '神話級遺物', chamber: '山頂祭祀場',
    impact: '干魃時に雨雲を呼ぶ気象魔導の秘儀が蘇り、{nation}の農業と軍の士気が大きく高まった。',
    quote: '『{relic}』を三度打ち鳴らすと、乾ききった空に恵みの雨が降った。', note: '{site}の鼓が豊作と勝利を呼ぶ象徴となった。',
    d: { m: 18, e: 12, mil: 8, s: 6 },
  },
  {
    id: 'relic_crystal_bell', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '静謐の水晶鐘', tag: '神話級遺物', chamber: '鐘楼跡',
    impact: '人々の不安や戦乱の傷を和らげる浄化の音色が広まり、{nation}の治安と文化が安定した。',
    quote: '『{relic}』の残響を聴いた瞬間、隊員たちの疲れが嘘のように消えた。', note: '{site}の水晶鐘は平和の祈りとして鳴り響いた。',
    d: { m: 14, c: 16, s: 14 },
  },
  {
    id: 'relic_dragon_scale_shield', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '古竜鱗の守護大盾', tag: '神話級遺物', chamber: '竜騎士の墓所',
    impact: '魔導と物理の双方を弾く防具鍛造法が解析され、{nation}の防衛軍が鉄壁となった。',
    quote: '『{relic}』の重厚な輝きは古の守護者たちの誇りそのものだ。', note: '{site}の盾が国境を守る騎士たちの象徴となった。',
    d: { m: 14, mil: 18, s: 6 },
  },
  {
    id: 'relic_time_sandglass', kind: 'mythic_relic', polarity: 'positive', genre: 'scifi',
    relic: '逆行砂時計の結晶体', tag: '神話級遺物', chamber: '時律の祭壇',
    impact: '物質の劣化を遅らせる保存魔導・時間工学が発展し、{nation}の食糧備蓄と学術が進歩した。',
    quote: '『{relic}』の砂が落ちる間、周囲の果実が一切傷まなかった。', note: '{site}の時の秘宝が悠久の保存術をもたらした。',
    d: { m: 18, t: 16, e: 8 },
  },
  {
    id: 'relic_coral_crown', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '潮汐調律の珊瑚冠', tag: '神話級遺物', chamber: '海底神殿',
    impact: '高潮や海難を防ぐ潮汐魔導が復活し、{nation}の海運と沿岸都市の繁栄が盤石となった。',
    quote: '『{relic}』を掲げると、荒波が穏やかな鏡面のように静まった。', note: '{site}の珊瑚冠が海洋国家の新たな守護宝となった。',
    d: { m: 18, e: 14, s: 8 },
  },
  {
    id: 'relic_spirit_fountain_stone', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '聖泉湧出の霊石', tag: '神話級遺物', chamber: '枯れた泉の底',
    impact: '清らかな湧き水を呼び戻す霊石が発見され、{nation}の乾燥地帯に豊かな緑が広がった。',
    quote: '『{relic}』を据えた瞬間、枯れていた井戸から透き通る水が溢れ出た。', note: '{site}の霊石が大地に新たな命を吹き込んだ。',
    d: { m: 16, e: 14, s: 12 },
  },
  {
    id: 'relic_celestial_globe', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '星詠みの浮遊天球儀', tag: '神話級遺物', chamber: '星暦の間',
    impact: '星辰の運行と魔力の満ち引きを予測する秘術が完成し、{nation}の魔導と暦法が頂点に達した。',
    quote: '支えもなく空中で回転し続ける『{relic}』は宇宙の縮図だ。', note: '{site}の天球儀が王立学院の至宝となった。',
    d: { m: 20, t: 12, c: 12 },
  },
  {
    id: 'relic_silver_flute', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '幻獣親和の白銀笛', tag: '神話級遺物', chamber: '森の祭壇',
    impact: '野生の幻獣や騎獣と心を通わせる秘儀が伝わり、{nation}の騎兵団と生態調和が進んだ。',
    quote: '『{relic}』を吹くと、警戒していた白鹿たちが穏やかに歩み寄ってきた。', note: '{site}の笛が人と自然を結ぶ架け橋となった。',
    d: { m: 14, mil: 12, c: 12, s: 6 },
  },
  {
    id: 'relic_amber_lantern', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '霧晴らしの琥珀灯', tag: '神話級遺物', chamber: '見張り塔跡',
    impact: '濃霧や瘴気を払う清浄な光が再現され、{nation}の街道安全と辺境開拓が進んだ。',
    quote: '『{relic}』の温かな光が差す場所には、不気味な霧が一歩も近づけない。', note: '{site}の灯火が旅人たちを安全に導いた。',
    d: { m: 16, e: 10, s: 10 },
  },
  {
    id: 'relic_obsidian_quill', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '記憶転写の黒曜羽ペン', tag: '神話級遺物', chamber: '書記官の墓室',
    impact: '膨大な魔導書や史書の高速写本が可能となり、{nation}の図書館と教育水準が飛躍した。',
    quote: '『{relic}』は語り手の言葉を誤りなく美しい文字へと紡ぎ出す。', note: '{site}の秘宝が知の継承を何倍にも加速させた。',
    d: { m: 14, c: 20, p: 6 },
  },
  {
    id: 'relic_golden_lotus', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '万象調和の黄金蓮', tag: '神話級遺物', chamber: '蓮池の聖堂',
    impact: '科学と魔導の干渉を抑える調和原理が発見され、{nation}の技術と神秘が美しく融合した。',
    quote: '『{relic}』のそばでは魔導具も精密機械も互いを高め合うように動く。', note: '{site}の黄金蓮が新たな調和の時代を告げた。',
    d: { m: 16, t: 16, c: 10, s: 6 },
  },
  {
    id: 'relic_emerald_seal', kind: 'mythic_relic', polarity: 'positive', genre: 'fantasy',
    relic: '誓約守護の翡翠印璽', tag: '神話級遺物', chamber: '条約の神殿',
    impact: '条約と法の尊厳を象徴する古代印璽が発見され、{nation}の外交信用と国内秩序が高まった。',
    quote: '『{relic}』に刻まれた古の平和の誓いは今も色褪せていない。', note: '{site}の印璽が諸国との信頼を強固にした。',
    d: { m: 12, p: 18, c: 10, s: 8 },
  },

  // --- 3. プラス効果：歴史的至宝・学術文献・産業遺産 (23種) ---
  {
    id: 'lore_genesis_tablets', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '先史文明の創世石板群', tag: '忘れられた伝承', chamber: '地下書庫',
    impact: '失われていた創世神話と古代言語の解読が進み、{nation}で空前の文化ルネサンスが起きた。',
    quote: '『{relic}』に刻まれていたのは、かつてこの星を生きた人々の静かな祈りだった。', note: '{site}の沈黙が破られ、幾千年前の声が現代へ蘇った。',
    d: { c: 26, t: 8, s: 8 },
  },
  {
    id: 'lore_great_epic', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '失われた大叙事詩と星詠みの古巻', tag: '忘れられた伝承', chamber: '詩人の墓廟',
    impact: '美しい詩句と古代の統治哲学が{nation}の芸術・音楽・法制度に深い感銘を与えた。',
    quote: '金銀よりも尊い宝がある。『{relic}』は我々の魂を豊かにしてくれた。', note: '{site}の古巻が宮廷音楽と朗読会の源泉となった。',
    d: { c: 24, m: 6, s: 10 },
  },
  {
    id: 'lore_golden_code', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '失われた王朝の黄金法典', tag: '忘れられた伝承', chamber: '王立議場跡',
    impact: '公正な税制と市民保護の理念が再発見され、{nation}の統治機構と国内安定が大きく進歩した。',
    quote: '『{relic}』の条文は現代の法律よりも民への慈しみに満ちている。', note: '{site}の法典が新たな憲章の礎となった。',
    d: { p: 22, c: 14, s: 10 },
  },
  {
    id: 'lore_clay_library', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '古代大図書館の粘土板群', tag: '忘れられた伝承', chamber: '焼成書庫',
    impact: '数万枚の行政・天文・商業記録が解読され、{nation}の歴史学と経済学が一気に花開いた。',
    quote: '炎に焼かれたおかげで『{relic}』は数千年も文字を保ち続けたのだ。', note: '{site}の図書館が再び知の都を照らした。',
    d: { c: 20, t: 12, e: 10 },
  },
  {
    id: 'lore_royal_seal_epic', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '伝説王の玉璽と年代記', tag: '忘れられた伝承', chamber: '玉座の間',
    impact: '古帝国の興亡の教訓と正統な儀礼が継承され、{nation}の威信と政治的結束が高まった。',
    quote: '『{relic}』が語る滅亡の戒めこそ、今我々が学ぶべき真の宝だ。', note: '{site}の歴史が新たな王朝の誇りとなった。',
    d: { c: 18, p: 16, s: 8 },
  },
  {
    id: 'lore_silk_trade_ledger', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '隊商帝国の複式帳簿と交易地図', tag: '忘れられた伝承', chamber: '隊商宿の地下倉',
    impact: '高度な信用取引と安全な交易路の記録が活用され、{nation}の商業と金融網が大きく成長した。',
    quote: '『{relic}』にはオアシスごとの湧き水と為替の仕組みまで記されていた。', note: '{site}の商魂が現代の市場を活気づけた。',
    d: { e: 22, p: 10, c: 8 },
  },
  {
    id: 'lore_ancient_symphony', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '黄金時代の宮廷楽譜と古楽器群', tag: '忘れられた伝承', chamber: '音楽堂跡',
    impact: '失われた和声法と楽器製作技術が復元され、{nation}の音楽文化が大陸中から称賛された。',
    quote: '『{relic}』を復元演奏した夜、聴衆の多くが涙を流した。', note: '{site}の調べが千年の時を超えて再び響き渡った。',
    d: { c: 26, s: 10 },
  },
  {
    id: 'lore_world_sea_charts', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '古航海士の大洋海図集', tag: '忘れられた伝承', chamber: '灯台地下室',
    impact: '季節風と海流の精密な記録により、{nation}の遠洋交易と海洋進出が安全かつ迅速になった。',
    quote: '『{relic}』に描かれた暗礁と潮流は今でも驚くほど正確だ。', note: '{site}の海図が大航海時代の新たな扉を開いた。',
    d: { e: 18, t: 12, c: 8 },
  },
  {
    id: 'lore_military_treatise', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '不敗軍師の兵法竹簡', tag: '忘れられた伝承', chamber: '軍議の間',
    impact: '最小の犠牲で国境を守る洗練された兵法が広まり、{nation}の防衛力と戦術水準が向上した。',
    quote: '戦わずして勝つ要諦が『{relic}』の冒頭に記されていた。', note: '{site}の兵法書が士官学校の必読書となった。',
    d: { mil: 18, p: 10, c: 8 },
  },
  {
    id: 'lore_diplomatic_archives', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '万国和平会議の外交文書群', tag: '忘れられた伝承', chamber: '外交公文書館',
    impact: '多国間調停と不戦条約の知恵が再評価され、{nation}の外交力と国際的信望が高まった。',
    quote: '『{relic}』には幾度もの戦乱を話し合いで止めた先人たちの軌跡がある。', note: '{site}の外交記録が新たな和平の指針となった。',
    d: { p: 20, c: 12, s: 8 },
  },
  {
    id: 'lore_botanical_scrolls', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '薬草と染料の彩色博物図譜', tag: '忘れられた伝承', chamber: '薬園跡',
    impact: '希少な薬草と鮮やかな天然染料の製法が復活し、{nation}の医療と工芸産業が栄えた。',
    quote: '『{relic}』の鮮やかな色彩は千年経っても全く褪せていない。', note: '{site}の博物誌が新たな名産品を生み出した。',
    d: { c: 14, e: 16, t: 8 },
  },
  {
    id: 'lore_golden_treasury', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '古王朝の無傷の金貨・宝飾庫', tag: '忘れられた伝承', chamber: '隠し宝物庫',
    impact: '膨大な金銀財宝が公共事業と学術振興に投じられ、{nation}の財政が一気に潤った。',
    quote: '『{relic}』の輝きは国庫を潤し、街の橋と学府を新しく築けるほどだ。', note: '{site}の財宝が民の繁栄のために解き放たれた。',
    d: { e: 26, s: 6, c: 6 },
  },
  {
    id: 'lore_ceramic_kiln', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '青磁・白磁の秘伝釉薬帳', tag: '忘れられた伝承', chamber: '大登り窯跡',
    impact: '透き通るような幻の陶磁器が再現され、{nation}の工芸輸出と芸術評価が急上昇した。',
    quote: '『{relic}』の焼成温度と灰の配合こそ、誰も再現できなかった幻の秘法だ。', note: '{site}の窯の技が都の名工たちに蘇った。',
    d: { c: 18, e: 18 },
  },
  {
    id: 'lore_math_papyrus', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '零と幾何学の古代数学書', tag: '忘れられた伝承', chamber: '学府の回廊',
    impact: '高度な代数学と測量幾何学が普及し、{nation}の科学・建築・徴税制度が洗練された。',
    quote: '『{relic}』の美しい証明に学者たちは夜を徹して歓喜した。', note: '{site}の数理が学問の新時代を切り拓いた。',
    d: { t: 18, c: 14, p: 8 },
  },
  {
    id: 'lore_mural_gallery', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '極彩色の地下壁画回廊', tag: '忘れられた伝承', chamber: '大祭壇回廊',
    impact: '壮麗な壁画芸術が全国から巡礼者と芸術家を集め、{nation}の文化と観光経済が栄えた。',
    quote: '松明の光に浮かび上がった『{relic}』の美しさに言葉を失った。', note: '{site}の壁画が世界遺産級の至宝として保護された。',
    d: { c: 24, e: 10, s: 6 },
  },
  {
    id: 'lore_astronomical_calendar', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '誤差なき太陽暦の石刻盤', tag: '忘れられた伝承', chamber: '日時計広場',
    impact: '農作業と季節風の予測精度が飛躍的に高まり、{nation}の収穫量と暦法が安定した。',
    quote: '『{relic}』は百年単位の閏年まで完璧に計算し尽くしていた。', note: '{site}の暦が大陸の標準暦として採用された。',
    d: { t: 14, e: 14, c: 10, s: 6 },
  },
  {
    id: 'lore_rosetta_stele', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '三言語対訳の古代石碑', tag: '忘れられた伝承', chamber: '境界神殿',
    impact: '未解読だった各地の古文書が一斉に読めるようになり、{nation}の学術界が沸き立った。',
    quote: '『{relic}』こそ、失われた歴史の扉をすべて開く万能の鍵だ。', note: '{site}の石碑が幾つもの古代文明の記憶を繋いだ。',
    d: { c: 22, t: 14, p: 6 },
  },
  {
    id: 'lore_philosopher_dialogues', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '古代哲人の対話篇全集', tag: '忘れられた伝承', chamber: '思索の庭園跡',
    impact: '寛容と理性を重んじる思想が市民に広まり、{nation}の政治的成熟と文化が深まった。',
    quote: '『{relic}』の一節が、対立していた議会の空気を穏やかに変えた。', note: '{site}の知恵が対話と調和の文化を育んだ。',
    d: { c: 18, p: 16, s: 10 },
  },
  {
    id: 'lore_ancient_theatre', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '失われた悲喜劇の戯曲群', tag: '忘れられた伝承', chamber: '仮面庫',
    impact: '名作戯曲の上演ブームが巻き起こり、{nation}の演劇文化と民衆の活気が大きく高まった。',
    quote: '千年前の喜劇で今の観客が腹を抱えて笑う姿に感動した。', note: '{site}の戯曲が都の劇場に笑顔と涙を届けた。',
    d: { c: 24, s: 8, e: 6 },
  },
  {
    id: 'lore_terrace_farming', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '雲上棚田と輪作農法の石板', tag: '忘れられた伝承', chamber: '穀物倉庫跡',
    impact: '山岳地帯でも豊かな収穫を得る農法が広まり、{nation}の食糧自給と人口基盤が強まった。',
    quote: '急斜面を黄金の穂で満たす知恵が『{relic}』に詰まっていた。', note: '{site}の農法が山間の村々を豊かに変えた。',
    d: { e: 18, s: 12, t: 6 },
  },
  {
    id: 'lore_culinary_codex', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '香辛料と発酵保存食の古レシピ帳', tag: '忘れられた伝承', chamber: '宮廷厨房跡',
    impact: '長期保存食と豊かな食文化が普及し、{nation}の遠征能力と庶民の幸福度が向上した。',
    quote: '『{relic}』の保存食があれば、長い冬も遠洋航海も恐るるに足らず。', note: '{site}の味覚が街の酒場と食卓を賑わせた。',
    d: { c: 14, e: 14, s: 10 },
  },
  {
    id: 'lore_shipbuilding_scroll', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '外洋大型宝船の造船絵巻', tag: '忘れられた伝承', chamber: '古造船所跡',
    impact: '防水隔壁と多檣帆を備えた大型船が建造され、{nation}の海上交易と海軍力が飛躍した。',
    quote: '『{relic}』の船体構造は荒波の中でもびくともしない堅牢さだ。', note: '{site}の造船術が新たな海洋時代を拓いた。',
    d: { t: 14, e: 16, mil: 10 },
  },
  {
    id: 'lore_guild_charter', kind: 'forgotten_lore', polarity: 'positive', genre: 'historical',
    relic: '自由都市同盟の自治憲章', tag: '忘れられた伝承', chamber: '旧市庁舎跡',
    impact: '職人ギルドと自治市の調和モデルが導入され、{nation}の都市経済と政治安定が向上した。',
    quote: '『{relic}』は自由と秩序を両立させた見事な統治の記録だ。', note: '{site}の憲章が市民社会の新たな規範となった。',
    d: { p: 16, e: 16, s: 8 },
  },

  // --- 4. 諸刃の剣（大きな恩恵＋明確な代償：20種） ---
  {
    id: 'mixed_golem_guardian', kind: 'ancient_curse', polarity: 'mixed', genre: 'fantasy',
    relic: '古代石像守護者との死闘と戦利品', tag: '守護者覚醒', chamber: '封印の門',
    impact: '覚醒した石像守護者との激闘で国内に動揺が走ったが、討伐により{nation}の軍略と魔導が大きく鍛えられた。',
    quote: '石の巨人が目覚めた時は終わりを覚悟したが、生還した兵は誰よりも強くなった。', note: '{site}は今も無謀な冒険者を試す生きた試練の場だ。',
    d: { mil: 16, m: 12, s: -9, e: -4 }, hero: 0.34,
  },
  {
    id: 'mixed_curse_seal_ritual', kind: 'ancient_curse', polarity: 'mixed', genre: 'fantasy',
    relic: '迷宮の古き呪詛と封魔術式', tag: '古代の呪い', chamber: '禁室',
    impact: '溢れ出した瘴気で一時混乱が生じたものの、決死の封魔から{nation}は高度な結界魔導を習得した。',
    quote: '古代文明が封じたものには理由がある。だが我々はその代償から多くを学んだ。', note: '{site}の呪詛を乗り越えた記録は畏敬とともに語り継がれた。',
    d: { m: 18, c: 6, s: -11, p: -4 }, hero: 0.28,
  },
  {
    id: 'mixed_unstable_reactor', kind: 'lost_tech', polarity: 'mixed', genre: 'scifi',
    relic: '不安定な高出力反物質炉片', tag: '危険技術', chamber: '隔離炉心室',
    impact: '回収時の暴走事故で多大な修復費を要したが、解析された理論が{nation}の科学技術を飛躍させた。',
    quote: '一歩間違えば街ごと吹き飛ぶ代物だが、その理論的価値は計り知れない。', note: '{site}の禁断エネルギーは希望と恐怖の両面をもたらした。',
    d: { t: 28, mil: 10, s: -12, e: -10 },
  },
  {
    id: 'mixed_cursed_gold', kind: 'forgotten_lore', polarity: 'mixed', genre: 'historical',
    relic: '呪われし王墓の莫大な黄金', tag: '禁断の財宝', chamber: '王墓玄室',
    impact: '莫大な黄金が{nation}の国庫を満たした反面、配分をめぐる汚職と怪異の噂で国内が不安定化した。',
    quote: '『{relic}』の輝きは人の目を眩ませ、同時に欲望と不和を呼び覚ます。', note: '{site}の黄金は豊かさと引き換えに宮廷の平和を揺るがした。',
    d: { e: 26, s: -12, p: -10 },
  },
  {
    id: 'mixed_heretical_scripture', kind: 'forgotten_lore', polarity: 'mixed', genre: 'historical',
    relic: '禁断の異端創世聖典', tag: '禁書発掘', chamber: '隠匿書庫',
    impact: '既存の教義を覆す記述が激しい宗教論争と動揺を招いたが、{nation}の哲学と文化は深く刺激された。',
    quote: '『{relic}』を公開すれば社会が揺れる。だが真実を再び埋めることはできぬ。', note: '{site}の禁書は人々に痛みと目覚めの双方をもたらした。',
    d: { c: 22, m: 10, s: -12, p: -8 },
  },
  {
    id: 'mixed_berserker_helm', kind: 'mythic_relic', polarity: 'mixed', genre: 'fantasy',
    relic: '戦神の狂戦士兜', tag: '魔具発掘', chamber: '血塗られた武具庫',
    impact: '兵の闘志を極限まで高める魔具により{nation}の軍事力は急伸したが、好戦的風潮で治安と文化が荒れた。',
    quote: '『{relic}』を被った兵は傷を恐れぬが、その瞳には危うい狂気が宿る。', note: '{site}の魔具は勝利と引き換えに穏やかな心を奪った。',
    d: { mil: 24, m: 8, s: -10, c: -8 },
  },
  {
    id: 'mixed_elixir_of_frenzy', kind: 'mythic_relic', polarity: 'mixed', genre: 'fantasy',
    relic: '禁断の身体強化錬金秘薬', tag: '禁忌錬金', chamber: '地下実験場',
    impact: '驚異的な身体能力をもたらす製法が{nation}の軍と技術を進歩させたが、副作用への懸念で社会不安が広がった。',
    quote: '『{relic}』の効能は本物だが、人の理を超える力には必ず代償が伴う。', note: '{site}の秘薬は倫理と力の狭間で激しい議論を呼んだ。',
    d: { mil: 16, t: 14, m: 10, s: -12, p: -6 },
  },
  {
    id: 'mixed_ancient_ai_terminal', kind: 'lost_tech', polarity: 'mixed', genre: 'scifi',
    relic: '冷徹な古代統治演算端末', tag: '超古代AI', chamber: '中枢電算室',
    impact: '圧倒的な計算能力が{nation}の科学と経済を押し上げた一方、人間の裁量を軽視する助言が政治対立を生んだ。',
    quote: '『{relic}』は完璧な最適解を示すが、そこには人の情けが一欠片もない。', note: '{site}の機械知性は効率と人間性の相克を突きつけた。',
    d: { t: 24, e: 14, p: -10, c: -8 },
  },
  {
    id: 'mixed_forbidden_weapon_plan', kind: 'lost_tech', polarity: 'mixed', genre: 'scifi',
    relic: '焦土兵器の封印設計図', tag: '禁断兵器', chamber: '軍事機密庫',
    impact: '圧倒的な抑止力を手にした{nation}の軍事力は跳ね上がったが、周辺警戒と国内の反発で安定が低下した。',
    quote: '『{relic}』を手にすれば無敵になれる……だが世界を焼き尽くす覚悟が要る。', note: '{site}の兵器図面は大陸の均衡を危うく揺らした。',
    d: { mil: 26, t: 12, p: -10, s: -10 },
  },
  {
    id: 'mixed_blood_alchemy_array', kind: 'mythic_relic', polarity: 'mixed', genre: 'fantasy',
    relic: '代償を喰らう赤熱錬成陣', tag: '禁忌術式', chamber: '深紅の祭室',
    impact: '莫大な魔力を生み出す術式により{nation}の魔導は飛躍したが、周辺土壌の枯渇で経済と安定が損なわれた。',
    quote: '『{relic}』は凄まじい魔力を生む代わりに、大地の潤いを吸い尽くす。', note: '{site}の禁忌術式は繁栄と荒廃を同時に刻んだ。',
    d: { m: 26, e: -10, s: -10 },
  },
  {
    id: 'mixed_memory_crystal', kind: 'mythic_relic', polarity: 'mixed', genre: 'scifi',
    relic: '記憶転写の禁断水晶球', tag: '精神遺物', chamber: '思念の間',
    impact: '古代の高度な学術知識が一気に吸収され{nation}の科学・文化が伸びたが、記憶混濁の犠牲者が出て動揺が走った。',
    quote: '『{relic}』を覗いた学者は千年の知恵を得たが、自分の名を忘れてしまった。', note: '{site}の水晶は人の心の脆さを知らしめた。',
    d: { t: 16, c: 18, s: -12 },
  },
  {
    id: 'mixed_tax_surveillance_system', kind: 'lost_tech', polarity: 'mixed', genre: 'historical',
    relic: '古帝国の完全監視徴税台帳術', tag: '覇権統治術', chamber: '帝国監察庁跡',
    impact: '税収と行政効率が劇的に改善した反面、過度な管理統制が{nation}の市民の不満と文化停滞を招いた。',
    quote: '『{relic}』の通りに統治すれば国庫は満ちるが、街から笑い声が消える。', note: '{site}の統治術は富国と自由の相克を呼び起こした。',
    d: { e: 20, p: 12, s: -10, c: -10 },
  },
  {
    id: 'mixed_soul_forge', kind: 'mythic_relic', polarity: 'mixed', genre: 'fantasy',
    relic: '魂魄炉の魔剣鍛造設備', tag: '魔剣炉', chamber: '地下溶鉱炉',
    impact: '異様な切れ味を誇る魔剣の量産で{nation}の軍事と魔導が急増したが、炉の瘴気で治安と安定が低下した。',
    quote: '『{relic}』で打たれた刃は鉄をも斬るが、鍛冶場には不気味な呻きが響く。', note: '{site}の炉は強大な武力と暗い影を同時に生んだ。',
    d: { mil: 20, m: 14, s: -12, p: -6 },
  },
  {
    id: 'mixed_deep_oil_gusher', kind: 'lost_tech', polarity: 'mixed', genre: 'historical',
    relic: '古代黒油井の掘削機構', tag: '黒油噴出', chamber: '深層掘削坑',
    impact: '豊富な燃料資源の噴出で{nation}の経済と技術が急成長したが、黒煙と汚染で環境と住民の安定が悪化した。',
    quote: '『{relic}』から噴き出した黒い油は莫大な富だが、川と空を黒く染めた。', note: '{site}の地下資源は産業革命と公害の双方をもたらした。',
    d: { e: 24, t: 12, s: -10, c: -6 },
  },
  {
    id: 'mixed_ancient_mercenary_automata', kind: 'lost_tech', polarity: 'mixed', genre: 'scifi',
    relic: '起動可能な古代自律機兵群', tag: '自律機兵', chamber: '格納庫',
    impact: '再起動した機兵団が{nation}の戦力を激増させたが、維持費の膨張と暴走懸念で財政・安定が圧迫された。',
    quote: '『{relic}』は頼もしい戦力だが、時折命令外の方向へ照準を向けるのが恐ろしい。', note: '{site}の鉄の兵士たちは畏怖の眼差しで見つめられた。',
    d: { mil: 24, t: 10, e: -12, s: -8 },
  },
  {
    id: 'mixed_clairvoyant_orb', kind: 'mythic_relic', polarity: 'mixed', genre: 'fantasy',
    relic: '未来断片を映す千里眼の宝珠', tag: '予見宝珠', chamber: '預言の塔',
    impact: '外交と軍事の先読みが可能となり{nation}の政治・魔導が向上したが、不吉な未来像の拡散で民心が揺らいだ。',
    quote: '『{relic}』は勝利の道も示すが、避けられぬ災いの影までも映し出してしまう。', note: '{site}の宝珠は知恵と不安の双方を都へ運んだ。',
    d: { p: 16, m: 16, s: -12 },
  },
  {
    id: 'mixed_phantom_currency_press', kind: 'lost_tech', polarity: 'mixed', genre: 'historical',
    relic: '古代紙幣印刷原版と信用手形論', tag: '金融劇薬', chamber: '旧造幣局',
    impact: '近代的な紙幣流通で{nation}の商業は一気に拡大したが、急激な物価変動と投機熱で安定が大きく揺らいだ。',
    quote: '『{relic}』は市場を爆発的に膨らませたが、同時にバブルの嵐も呼んだ。', note: '{site}の金融術は繁栄と恐慌の紙一重を教えた。',
    d: { e: 22, p: 8, s: -12 },
  },
  {
    id: 'mixed_siren_resonator', kind: 'mythic_relic', polarity: 'mixed', genre: 'fantasy',
    relic: '海魔魅了の共鳴貝笛', tag: '魅了遺物', chamber: '海蝕洞',
    impact: '海獣を使役して制海権と魔導を大きく伸ばした反面、不気味な音色が沿岸住民の心を乱し安定を損ねた。',
    quote: '『{relic}』の音色に巨鯨さえ従うが、長く聴いた船乗りは正気を保てない。', note: '{site}の貝笛は海の覇権と引き換えに静けさを奪った。',
    d: { m: 18, mil: 14, s: -10, c: -6 },
  },
  {
    id: 'mixed_war_chronicle_propaganda', kind: 'forgotten_lore', polarity: 'mixed', genre: 'historical',
    relic: '古覇王の選民思想碑文', tag: '覇権思想', chamber: '凱旋門地下',
    impact: '強烈な愛国心と士気高揚で{nation}の軍事・文化は昂ぶったが、排外主義の強まりで外交政治が傷ついた。',
    quote: '『{relic}』の力強い言葉は民を奮い立たせたが、他国への寛容さを削いだ。', note: '{site}の碑文は誇りと傲慢の境界を問いかけた。',
    d: { mil: 18, c: 12, p: -12, s: -6 },
  },
  {
    id: 'mixed_chrono_accelerator', kind: 'lost_tech', polarity: 'mixed', genre: 'scifi',
    relic: '局所時間加速装置', tag: '時間干渉', chamber: '時計塔最深部',
    impact: '研究と作物育成の速度が跳ね上がり{nation}の技術・経済が伸びたが、時空歪みによる異変で国内が騒然となった。',
    quote: '『{relic}』の中では一日が一月に相当するが、周囲の時計がすべて狂い始めた。', note: '{site}の時の機械は禁断の加速と代償をもたらした。',
    d: { t: 22, e: 14, s: -14 },
  },

  // --- 5. 純マイナス効果（災厄・事故・呪い・汚染・経済損失：16種） ---
  {
    id: 'neg_dormant_plague', kind: 'ancient_curse', polarity: 'negative', genre: 'any',
    relic: '休眠していた古代疫病の壺', tag: '疫病漏洩', chamber: '密閉埋葬室',
    impact: '封印の壺が破損して未知の熱病が帰還隊から国内へ広まり、{nation}の安定と経済が大きく損なわれた。',
    quote: '『{relic}』の封蝋を切った瞬間、甘く腐った冷気が肺の奥まで入り込んだ……', note: '{site}の発掘は医療体制の脆さを痛感させる苦い災厄となった。',
    d: { s: -16, e: -12, p: -6 },
  },
  {
    id: 'neg_defense_trap_explosion', kind: 'ancient_curse', polarity: 'negative', genre: 'scifi',
    relic: '古代防衛トラップの連鎖暴発', tag: '罠暴発', chamber: '防衛回廊',
    impact: '誤作動した自動防衛機構の爆撃により調査隊と護衛部隊が大損害を受け、{nation}の軍事と財政が痛手を負った。',
    quote: '退路を塞がれ、天井から光の雨が降り注いだ……生還できたのが奇跡だ。', note: '{site}の防衛装置は数千年経っても侵入者を容赦なく拒んだ。',
    d: { mil: -14, e: -10, s: -8 },
  },
  {
    id: 'neg_toxic_miasma', kind: 'ancient_curse', polarity: 'negative', genre: 'fantasy',
    relic: '地下断層からの猛毒瘴気噴出', tag: '瘴気流出', chamber: '深層裂け目',
    impact: '発掘の衝撃で地下に溜まっていた猛毒瘴気が噴き出し、{nation}の周辺農地と都市の安定が深刻な被害を受けた。',
    quote: '紫の霧が谷底から這い上がり、周囲の草木が一夜で枯れ果てた。', note: '{site}の周囲はしばらく立ち入り禁止の汚染地帯となった。',
    d: { e: -14, s: -14, c: -4 },
  },
  {
    id: 'neg_tunnel_collapse', kind: 'ancient_curse', polarity: 'negative', genre: 'historical',
    relic: '大崩落事故と調査団の壊滅', tag: '発掘大崩落', chamber: '老朽地下神殿',
    impact: '大規模な崩落により莫大な発掘投資と優秀な技師団が失われ、{nation}の経済と国内士気が大きく落ち込んだ。',
    quote: '轟音とともに天井が落ち、我々の数年の準備も仲間も闇の奥へ飲まれた。', note: '{site}の悲劇は無理な発掘計画への重い戒めとなった。',
    d: { e: -16, t: -6, s: -10 },
  },
  {
    id: 'neg_forged_history_scandal', kind: 'ancient_curse', polarity: 'negative', genre: 'historical',
    relic: '王家の正統性を揺るがす偽史・暴露文書', tag: '政治危機', chamber: '秘密公文書館',
    impact: '建国の暗部と陰謀を暴く古文書が流出して国内世論が激しく分裂し、{nation}の政治と安定が大きく揺らいだ。',
    quote: '『{relic}』の内容が街に広まった瞬間、議会は大混乱に陥った。', note: '{site}から掘り起こされた過去は現在の権威を根底から揺さぶった。',
    d: { p: -16, s: -14, c: -4 },
  },
  {
    id: 'neg_ancient_parasite', kind: 'ancient_curse', polarity: 'negative', genre: 'any',
    relic: '作物を喰い荒らす古代休眠虫の拡散', tag: '害虫災厄', chamber: '穀物貯蔵室',
    impact: '石棺の隙間から逃げ出した古代の害虫が周辺の畑へ繁殖し、{nation}の農業経済と食糧事情が悪化した。',
    quote: '小さな甲虫だと思って見逃したことが、これほどの凶作を招くとは……', note: '{site}から放たれた古の虫害は数年にわたり農民を苦しめた。',
    d: { e: -18, s: -10 },
  },
  {
    id: 'neg_mana_contamination', kind: 'ancient_curse', polarity: 'negative', genre: 'fantasy',
    relic: '暴走魔素の汚染結晶', tag: '魔力汚染', chamber: '廃棄魔導炉',
    impact: 'ひび割れた汚染結晶から乱れた魔素が拡散し、{nation}の魔導具と術式体系に深刻な障害が発生した。',
    quote: '『{relic}』の周囲ではあらゆる魔導具が火花を散らして壊れていく。', note: '{site}の魔力汚染の浄化には長い歳月を要した。',
    d: { m: -14, t: -6, s: -10 },
  },
  {
    id: 'neg_magnetic_anomaly', kind: 'ancient_curse', polarity: 'negative', genre: 'scifi',
    relic: '狂乱磁気発生装置の誤起動', tag: '磁気障害', chamber: '動力変電室',
    impact: '起動してしまった異常磁場装置により羅針盤や通信・精密機器が狂い、{nation}の技術と交易が停滞した。',
    quote: '止め方すら分からぬ『{relic}』のせいで、周囲の計器がすべて使い物にならない。', note: '{site}から放たれる磁気嵐が周辺航路を混乱させた。',
    d: { t: -12, e: -12, mil: -6 },
  },
  {
    id: 'neg_tablet_of_madness', kind: 'ancient_curse', polarity: 'negative', genre: 'fantasy',
    relic: '正気を蝕む深淵の石板', tag: '精神汚染', chamber: '禁忌礼拝堂',
    impact: '石板の異様な文様を写し取った学者や市民の間に不眠と狂騒が広まり、{nation}の文化と治安が傷ついた。',
    quote: '『{relic}』を見た者は皆、同じ不気味な囁きを夢に聴くようになった。', note: '{site}の石板は直ちに鉛の箱へ再封印された。',
    d: { c: -12, s: -14, p: -6 },
  },
  {
    id: 'neg_corrosive_sludge', kind: 'ancient_curse', polarity: 'negative', genre: 'scifi',
    relic: '金属を溶かす古代腐食液の流出', tag: '腐食災害', chamber: '化学貯蔵槽',
    impact: '破損した貯蔵槽から流出した強腐食液が河川と港湾設備を傷め、{nation}の経済と軍備に損害を与えた。',
    quote: '鉄の錨が一晩でボロボロに朽ちるほどの劇薬が『{relic}』から流れ出た。', note: '{site}の遺物は時として毒そのものでもあると思い知らされた。',
    d: { e: -14, mil: -10, s: -8 },
  },
  {
    id: 'neg_rogue_drones', kind: 'ancient_curse', polarity: 'negative', genre: 'scifi',
    relic: '無差別攻撃を行う古代監視機群の覚醒', tag: '機兵暴走', chamber: '警備中枢',
    impact: '遺跡から飛び出した制御不能の監視機群が周辺都市を襲撃し、鎮圧のため{nation}の軍事力と安定が削られた。',
    quote: '奴らは敵も味方も区別せず、動くものすべてを排除しようとした。', note: '{site}の警備網は今もなお無断侵入者を許さない。',
    d: { mil: -14, s: -12, e: -6 },
  },
  {
    id: 'neg_leyline_backflow', kind: 'ancient_curse', polarity: 'negative', genre: 'fantasy',
    relic: '地脈の逆流と局地群発地震', tag: '地脈暴走', chamber: '地脈制御盤',
    impact: '制御石を動かした途端に地脈が逆流して群発地震が発生し、{nation}の魔導施設と街並みが損壊した。',
    quote: '足元から地鳴りが響き、地脈の奔流が制御不能に陥った。', note: '{site}の地下構造には迂闊に触れてはならぬと記された。',
    d: { m: -10, e: -12, s: -12 },
  },
  {
    id: 'neg_cursed_inheritance', kind: 'ancient_curse', polarity: 'negative', genre: 'historical',
    relic: '偽の王権継承証書と貴族内紛', tag: '内紛勃発', chamber: '旧貴族墓所',
    impact: '発掘された怪しげな領有権証書を盾に地方貴族が反発し、{nation}の政治統率と治安が大きく乱れた。',
    quote: '『{relic}』を巡って名門貴族同士が訴訟と私闘を始めてしまった。', note: '{site}の古文書は恩恵ではなく内紛の火種を運んできた。',
    d: { p: -16, s: -12, mil: -4 },
  },
  {
    id: 'neg_powder_magazine_blast', kind: 'ancient_curse', polarity: 'negative', genre: 'historical',
    relic: '古代火薬庫の誘爆事故', tag: '大爆発', chamber: '地下弾薬庫',
    impact: '松明の火が乾いた古代火薬に引火して大爆発が起き、{nation}の調査拠点と周辺集落が大きな被害を受けた。',
    quote: '一瞬の閃光の後、丘の斜面ごと吹き飛ぶ凄まじい爆風が襲った。', note: '{site}の爆発音は隣国の都まで響き渡ったという。',
    d: { mil: -10, e: -14, s: -10 },
  },
  {
    id: 'neg_counterfeit_relic_fraud', kind: 'ancient_curse', polarity: 'negative', genre: 'historical',
    relic: '空洞の偽遺跡と大規模発掘詐欺', tag: '発掘失敗', chamber: '空の石室',
    impact: '莫大な国費を投じた発掘が空振りに終わり、さらに不正経理が発覚して{nation}の財政と信用が大きく傷ついた。',
    quote: '期待された秘宝は何一つなく、残ったのは膨大な借金と失望だけだった。', note: '{site}の発掘失敗は議会で激しい責任追及を招いた。',
    d: { e: -16, p: -12, s: -6 },
  },
  {
    id: 'neg_withered_seal_backlash', kind: 'ancient_curse', polarity: 'negative', genre: 'fantasy',
    relic: '古結界の破損による魔獣群の湧出', tag: '魔獣湧出', chamber: '結界石の広間',
    impact: '結界石を動かしたことで地下道から凶暴な魔獣の群れが溢れ出し、{nation}の辺境防衛と安定が痛手を負った。',
    quote: '結界が解けた瞬間、暗闇の奥から無数の赤い瞳がこちらを睨んだ。', note: '{site}の再封鎖が完了するまで辺境は戦々恐々としていた。',
    d: { mil: -12, s: -14, e: -8 },
  },
];

export const EXCAVATION_DISCOVERY_CATALOG: readonly ExpeditionOutcomeTemplate[] =
  COMPACT_DISCOVERIES.map(buildOutcome);

export const EXPEDITION_OUTCOMES: Record<ExpeditionOutcomeKind, ExpeditionOutcomeTemplate[]> = {
  lost_tech: EXCAVATION_DISCOVERY_CATALOG.filter((d) => d.kind === 'lost_tech'),
  mythic_relic: EXCAVATION_DISCOVERY_CATALOG.filter((d) => d.kind === 'mythic_relic'),
  ancient_curse: EXCAVATION_DISCOVERY_CATALOG.filter((d) => d.kind === 'ancient_curse'),
  forgotten_lore: EXCAVATION_DISCOVERY_CATALOG.filter((d) => d.kind === 'forgotten_lore'),
};

/**
 * 遺跡のジャンルと指定比率（プラス約65%・諸刃の剣約20%・純マイナス約15%）に基づき、
 * 105パターンのカタログから発見イベントを選択する。
 */
export function pickExcavationDiscovery(
  formerGenre: CivGenre,
  rng: () => number,
  forcedKind?: ExpeditionOutcomeKind
): ExpeditionOutcomeTemplate {
  if (forcedKind) {
    const pool = EXPEDITION_OUTCOMES[forcedKind];
    return pool[Math.floor(rng() * pool.length)];
  }

  const roll = rng();
  const targetPolarity: DiscoveryPolarity =
    roll < 0.65 ? 'positive' : roll < 0.85 ? 'mixed' : 'negative';

  const byPolarity = EXCAVATION_DISCOVERY_CATALOG.filter((d) => d.polarity === targetPolarity);
  // 70%の確率で遺跡のジャンル（scifi / fantasy / historical）と親和性の高い発見を優先
  if (rng() < 0.7) {
    const genreMatched = byPolarity.filter(
      (d) => d.genreAffinity === formerGenre || d.genreAffinity === 'any'
    );
    if (genreMatched.length > 0) {
      return genreMatched[Math.floor(rng() * genreMatched.length)];
    }
  }
  return byPolarity[Math.floor(rng() * byPolarity.length)];
}
