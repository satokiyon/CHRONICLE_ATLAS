import { pick } from './civData';
import { INDUSTRY_EVENT_BLUEPRINTS, pickIndustryBlueprintBySector } from './industryEvents';
import { generateMythicDawnEvent } from './mythicDawnEvents';
import {
  MYTHIC_DAWN_END_YEAR,
  type BiomeType,
  type DiplomacyState,
  type EventCategory,
  type IndustrySector,
  type MapEffect,
  type Nation,
  type NotablePerson,
} from './types';

export const BIOME_LABELS_JA: Record<BiomeType, string> = {
  deep_ocean: '深海',
  shallow_ocean: '浅海',
  coast: '沿岸海域',
  fertile_basin: '肥沃な大河流域',
  plains: '広大な平原',
  forest: '深緑の森林地帯',
  desert: '灼熱の大砂漠',
  wasteland: '荒涼たる荒野',
  hills: '連なる丘陵地帯',
  mountain: '険しい山岳地帯',
  snow_peak: '万年雪の高峰',
};

export interface EventGenContext {
  nation: Nation;
  rival: Nation | null;
  ally: Nation | null;
  neighbor: Nation | null;
  aliveNationCount: number;
  inCrisis: boolean;
  capitalName: string;
  secondaryCityName: string | null;
  biome: BiomeType;
  biomeLabel: string;
  year: number;
  mythicDawnEndYear?: number;
  eraName: string;
  livingHero: NotablePerson | null;
  rng: () => number;
}

export interface EventOutcomeDelta {
  triggerSchism?: boolean;
  suppressDefaultSchismEvent?: boolean;
  schismWar?: boolean;
  unifyWithNationId?: string;
  borderSkirmish?: { targetId: string; cells: number; setWar?: boolean };
  alliancePact?: { targetId: string; statBoost?: 'tech' | 'culture' | 'military' | 'magic' | 'economy' | 'politics' };
  popFactor?: number;
  relationShift?: { targetId: string; next: DiplomacyState };
  heroFameDelta?: number;
  heroChapter?: { title: string; prose: string; rivalFootnote: string };
  buildMegastructure?: {
    name: string;
    cityName: string;
    categoryLabel?: string;
    architectNote?: string;
  };
}

export interface GeneratedProceduralEvent {
  templateId: string;
  category: EventCategory;
  title: string;
  description: string;
  importance: 1 | 2 | 3;
  tags: string[];
  involveRival?: boolean;
  involveAlly?: boolean;
  involveNeighbor?: boolean;
  involveHero?: boolean;
  dualNote: {
    leftLabel: string;
    leftText: string;
    rightLabel: string;
    rightText: string;
  };
  effect: {
    color: string;
    label: string;
    kind: MapEffect['kind'];
    radius: number;
  };
  apply: (ctx: EventGenContext) => EventOutcomeDelta;
}

export type EventBlueprint = {
  id: string;
  weight?: (ctx: EventGenContext) => number;
  build: (ctx: EventGenContext) => Omit<GeneratedProceduralEvent, 'templateId'>;
};

function rName(ctx: EventGenContext): string {
  return ctx.rival?.name ?? '周辺諸国';
}

function otherRivalName(ctx: EventGenContext, excludeId: string): string {
  if (ctx.rival && ctx.rival.id !== excludeId) return ctx.rival.name;
  return '周辺諸国';
}

function aName(ctx: EventGenContext): string {
  return ctx.ally?.name ?? '友好諸国';
}

function cityOrCap(ctx: EventGenContext): string {
  return ctx.secondaryCityName && ctx.rng() < 0.45 ? ctx.secondaryCityName : ctx.capitalName;
}

function clampStat(val: number, min = 5, max = 999): number {
  return Math.max(min, Math.min(max, val));
}

function clampStab(val: number): number {
  return Math.max(15, Math.min(98, val));
}

// ============================================================================
// Combinatorial Vocabulary Banks (multiplies diversity across all blueprints)
// ============================================================================

const BUBBLE_ASSETS = [
  '希少チューリップ球根', '南海交易会社の株式', '星石鉱山の採掘債券',
  '翡翠ガラス工芸品', '異国香辛料の先物証書', '深海真珠の積荷手形',
  '魔導結晶の採掘権', '天空都市の不動産証券', '名馬の血統証書',
];

const CURRENCY_ITEMS = [
  '銀貨の品位低下', '不換紙幣の無制限増刷', '戦費調達のための緊急国債乱発',
  '銅貨の過剰鋳造', '魔石裏付け証券の空売り',
];

const EMBARGO_GOODS = [
  '鉄鉱石と鋼材', '穀物と塩', '希少香辛料と薬草', '絹織物と染料',
  '魔導結晶と精密歯車', '造船用木材と帆布', '燃料油と石炭',
];

const REVOLUTION_SPARKS = [
  '苛酷な塩税と人頭税の引き上げ', 'パンと穀物価格の三倍高騰', '不平等な身分特権への怒り',
  '敗戦賠償を庶民に転嫁した増税令', '出版検閲と集会禁止令の強行',
];

const CORRUPTION_SCANDALS = [
  '王室造船所の架空発注疑惑', '徴税請負人による巨額横領事件', '穀物備蓄倉の不正横流し',
  '官職売買と試験問題漏洩スキャンダル', '公共運河建設を巡る秘密リベート疑惑',
];

const ARCHAEOLOGY_SITES = [
  '砂漠の地下に眠る環状石造都市', '大河の河底から姿を現した沈没神殿',
  '密林に呑まれた階段ピラミッド群', '火山灰に封じられた古代港湾都市',
  '氷河の後退で露出した太古の天文台', '断崖に穿たれた千柱の岩窟王宮',
];

const OOPARTS_RELICS = [
  '精密な差動歯車を備えた青銅天球儀', '数千年前の地層から出土した壺型電池',
  '現在の技術でも再現不能な水晶光学レンズ', '未知の合金で鍛えられた星図プレート',
  '音階で開閉する古代の自動水門機構', '極微細な幾何学紋様が刻まれた黒曜石円盤',
];

const QUANTUM_PHENOMENA = [
  '遠隔地間で同時反転する量子もつれ結晶', '観測者の有無で性質を変える二重スリット霧',
  '絶対零度付近で抵抗が消える超流動金属', '時間順序が揺らぐ真空ゆらぎ共鳴器',
  '壁をすり抜けるトンネル効果粒子束',
];

const MATH_CONJECTURES = [
  '素数分布の黄金螺旋予想', '高次元多面体の充填定理', '非線形大河渦流の完全解',
  '無限級数と調和音階の統一証明', '四色地図投影の位相幾何予想', '三体天体軌道の周期解定理',
];

const FOLKLORE_RITUALS = [
  '千年に一度の仮面豊穣祭', '川面に灯籠を流す祖霊送りの夜祭',
  '白鹿の角を掲げる冬至の火焚き儀礼', '無言で塩を撒く境界鎮めの古俗',
  '星降る夜の歌垣と古語詠唱祭', '麦わら巨人を焼く厄払いの収穫祭',
];

const URBAN_LEGENDS = [
  { name: '霧の夜に現れる無人の幽霊列車', detail: '終電後の線路や旧街道に汽笛だけが響き、乗り合わせた者は百年前の都へ運ばれるという噂' },
  { name: '影を持たない巡礼商人', detail: '交易路の宿場町に現れ、相場を完璧に言い当てる見返りに「昨日の記憶」を一つ買い取るという怪談' },
  { name: '深夜に十三段目が増える時計塔の階段', detail: '満月の夜に増えた一段を踏むと、別の歴史を辿った自分の声が聞こえるという都市伝説' },
  { name: '海図に載っていない白い灯台島', detail: '遭難しかけた船乗りを導くが、翌朝戻ると海面しか残っていないという船乗りたちの語り草' },
  { name: '路地裏の自動演奏オルゴール', detail: '誰も住まない空き家から毎晩聴こえる旋律を覚えた者は、失くした宝の在処を夢に見るという噂' },
  { name: '消えた十三番目の駅伝宿場', detail: '古い地図には確かに記されているのに、実際に歩くと必ず手前の森へ戻されてしまう幻の村の伝承' },
];

const CULINARY_DISHES = [
  '七種香辛料の黄金煮込み', '大河産白身魚の柑橘マリネと香草焼き',
  '百年熟成の黒酢と発酵チーズの饗宴料理', '星露蜂蜜と焙煎木の実の宮廷菓子',
  '秘伝の出汁で仕立てた薬膳スープ', '火山岩窯で焼き上げた香味フラットブレッド',
  '青磁碗で供される玉露茶懐石と蓮の実粥', '香り高いカカオ香辛料の太陽王宮飲料と玉蜀黍包み焼き',
  '発光海藻と深海貝の潮汐蒸し料理',
];

const FAMINE_CROPS = [
  '耐寒性の高い紫塊茎芋', '塩害地でも育つ高栄養雑穀', '干ばつに強い豆類と保存乾麺',
  '栄養豊富な食用海藻の発酵ペースト', '短期間で収穫できる黄金蕎麦',
];

const ARCH_WONDERS = [
  '螺旋状に雲を貫く白亜の大尖塔', '大峡谷を一跨ぎにする片持ち梁（カンチレバー）大吊橋',
  '三層の地下水路を備えた巨大な地底都市回廊', '囁き声が最上段まで響く黄金比の音響大円形劇場',
  '夏至の光が祭壇を射抜く光学ステンドグラス大聖堂', '海上に浮かぶ防波堤兼用の環状運河市場',
  '釘を一本も使わず組み上げられた朱塗りの九重木造大楼閣', '密林を貫き春分の光を導く巨石階段ピラミッド大天文台',
  '深海熱水と生体発光で蒼く輝く海底珊瑚ドーム城塞',
];

const OCCULT_DISCIPLINES = [
  { field: '記憶地図学', desc: '人々の記憶から失われた街並みや廃村を、残存する歌と夢の断片から地図へ復元する想像学術' },
  { field: '影言語学', desc: '日時計や燭台が落とす影の角度と揺らぎから、古代の儀礼文や死者の囁きを解読する秘学' },
  { field: '夢織り学院（オネイロマンシー）', desc: '共有夢の中で遠隔地の学者や外交官が会合し、芸術と条約を練り上げる睡眠学術' },
  { field: '時間魔術（クロノマンシー）', desc: '砂時計の粒子干渉を用いて数秒先の未来や過去の残響を観測する禁断の時空研究' },
  { field: '幽体力学（エクト・メカニクス）', desc: '霊魂の質量と共鳴周波数を天秤と微分方程式で厳密に記述しようとする異端理学' },
  { field: '音響呪術（ソノ・ソーサリー）', desc: '特定の和音と倍音列によって石材を浮揚させたり城壁の亀裂を修復する響鳴術' },
  { field: '運命幾何学', desc: '星辰の配置と大数法則の統計学を融合させ、国家の盛衰を幾何図形で予測する秘術体系' },
];

const REAL_INVENTIONS: Array<{
  name: string;
  minYear: number;
  maxYear: number;
  domain: string;
  desc: string;
  effectStat: 'tech' | 'culture' | 'military' | 'pop';
  tags: string[];
}> = [
  {
    name: '金属活版印刷機',
    minYear: 200,
    maxYear: 3000,
    domain: '情報・出版',
    desc: '書物の複製速度が百倍に跳ね上がり、識字率の上昇とともに学術論文や風刺パンフレットが一気に大陸中へ広まった。',
    effectStat: 'culture',
    tags: ['発明', '実在発明', '活版印刷', '情報革命'],
  },
  {
    name: '磁気羅針盤と精密六分儀',
    minYear: 100,
    maxYear: 2800,
    domain: '航海・測量',
    desc: '濃霧や夜の海でも正確な方位と緯度を割り出せるようになり、外洋航海と遠隔地交易が飛躍的に安全になった。',
    effectStat: 'tech',
    tags: ['発明', '実在発明', '羅針盤', '大航海'],
  },
  {
    name: '高圧蒸気機関と自動織機',
    minYear: 900,
    maxYear: 4000,
    domain: '動力・産業',
    desc: '人力と水車に頼っていた生産現場が石炭と蒸気の動力へ転換。工場制工業と鉄道敷設の扉が一気に開かれた。',
    effectStat: 'tech',
    tags: ['発明', '実在発明', '蒸気機関', '産業革命'],
  },
  {
    name: '種痘法と予防ワクチン',
    minYear: 600,
    maxYear: 5000,
    domain: '医学・公衆衛生',
    desc: '致死性の流行病に対する免疫獲得法が確立され、乳幼児死亡率が劇的に低下。都市人口が爆発的に増加し始めた。',
    effectStat: 'pop',
    tags: ['発明', '実在発明', 'ワクチン', '医学'],
  },
  {
    name: '有線電信機と海底ケーブル',
    minYear: 1400,
    maxYear: 5000,
    domain: '通信・情報',
    desc: '早馬で一ヶ月かかった国境の報せが数分で首都へ届くようになり、金融相場・外交交渉・軍事指揮の速度が一変した。',
    effectStat: 'tech',
    tags: ['発明', '実在発明', '電信', '通信革命'],
  },
  {
    name: '半導体トランジスタと集積回路',
    minYear: 2400,
    maxYear: 5000,
    domain: '電子工学・計算',
    desc: '指先ほどの結晶片に数百万の論理回路を刻む技術が誕生し、超高速計算機と自動化社会の幕が開けた。',
    effectStat: 'tech',
    tags: ['発明', '実在発明', '半導体', '電子工学'],
  },
  {
    name: '光学望遠鏡と複式顕微鏡',
    minYear: 500,
    maxYear: 3800,
    domain: '光学・理学',
    desc: '極大の星々と極小の微生物が同時に人類の視界へ入り、天文学と病原菌学という二つの科学革命が同時に勃発した。',
    effectStat: 'tech',
    tags: ['発明', '実在発明', '望遠鏡', '顕微鏡', '理学'],
  },
  {
    name: '航海用クロノメーター（精密時計）',
    minYear: 700,
    maxYear: 3500,
    domain: '時計工学・航海',
    desc: '荒波と寒暖差の中でも狂わない精密時計が完成し、長年の難題だった「経度の正確な測定」がついに解決された。',
    effectStat: 'tech',
    tags: ['発明', '実在発明', '時計', '経度'],
  },
  {
    name: '抗生物質と無菌外科手術',
    minYear: 1600,
    maxYear: 5000,
    domain: '医療・生化学',
    desc: '青カビの培養液から抽出された奇跡の抗菌薬と消毒術により、かつて不治だった感染症と戦傷の救命率が劇的に向上した。',
    effectStat: 'pop',
    tags: ['発明', '実在発明', '抗生物質', '医療'],
  },
  {
    name: '銀板写真術と活動写真機',
    minYear: 1500,
    maxYear: 5000,
    domain: '光学・芸術',
    desc: '光と銀塩で現実の一瞬を永遠に定着させる技術が誕生。肖像画の常識を覆し、新たな視覚芸術と報道文化を生んだ。',
    effectStat: 'culture',
    tags: ['発明', '実在発明', '写真', '芸術'],
  },
  {
    name: '無線ラジオ放送と長距離電波通信',
    minYear: 1800,
    maxYear: 5000,
    domain: '電波・メディア',
    desc: '見えない電磁波が声と音楽を国境の彼方まで運ぶ時代が到来。夜の街角にラジオの音色が流れ、国民意識が一体化した。',
    effectStat: 'culture',
    tags: ['発明', '実在発明', 'ラジオ', '無線通信'],
  },
  {
    name: '空中窒素固定法と化学肥料',
    minYear: 1700,
    maxYear: 5000,
    domain: '化学・農業',
    desc: '「空気からパンを作る」と讃えられた触媒反応の発明により、農地の収穫量が倍増し慢性的な飢饉の恐怖が遠のいた。',
    effectStat: 'pop',
    tags: ['発明', '実在発明', '化学肥料', '農業革命'],
  },
  {
    name: '交流送電網と白熱電灯',
    minYear: 1600,
    maxYear: 5000,
    domain: '電力・インフラ',
    desc: '遠方の水力発電所から首都へ高圧送電する網が整い、夜の闇を照らす電灯が都市生活と夜間経済を劇的に変えた。',
    effectStat: 'tech',
    tags: ['発明', '実在発明', '電力', 'インフラ'],
  },
  {
    name: '動力航空機と成層圏気球',
    minYear: 1900,
    maxYear: 5000,
    domain: '航空・輸送',
    desc: '鳥のように大空を駆ける翼が実用化され、山脈や海峡といった古来の自然障壁がわずか数時間で越えられるようになった。',
    effectStat: 'military',
    tags: ['発明', '実在発明', '航空機', '輸送'],
  },
];

const IMAGINARY_INVENTIONS: Array<{
  name: string;
  domain: string;
  desc: string;
  effectStat: 'magic' | 'tech' | 'culture' | 'military';
  tags: string[];
}> = [
  {
    name: 'エーテル推進飛空艇',
    domain: '幻想航空工学',
    desc: '大気中の希薄なエーテルを圧縮して揚力と推進力を得る銀色の船体が進水。雲海を往く空の交易路が新たに拓かれた。',
    effectStat: 'tech',
    tags: ['発明', '想像上の発明', '飛空艇', 'エーテル'],
  },
  {
    name: '夢記録プリズム',
    domain: '睡眠光学・芸術',
    desc: '枕元に置くだけで眠りの中で見た夢を七色の光結晶へ定着させ、翌朝に壁面へ投影できる不思議な光学装置が話題を呼んだ。',
    effectStat: 'culture',
    tags: ['発明', '想像上の発明', '夢記録', '幻想装置'],
  },
  {
    name: '重力反転アンカー',
    domain: '反重力力学',
    desc: '打ち込んだ周囲十メートルの重力ベクトルを反転させる黒曜石と超伝導コイルの錨。巨石建築と要塞攻略の常識を粉砕した。',
    effectStat: 'military',
    tags: ['発明', '想像上の発明', '反重力', '超技術'],
  },
  {
    name: '記憶蒸留器',
    domain: '錬金神経学',
    desc: '忘れがたい悲しみや熟練職人の技を琥珀色の雫として抽出・保存できるガラス蒸留器。継承と忘却の倫理を巡り大論争が起きた。',
    effectStat: 'magic',
    tags: ['発明', '想像上の発明', '記憶蒸留', '錬金術'],
  },
  {
    name: '永久魔力織機',
    domain: '魔導繊維工学',
    desc: '大地の竜脈から微弱な魔力を吸い上げ、月の光を織り込んだ耐火・防寒布を昼夜休まず織り続ける自動織機が稼働した。',
    effectStat: 'magic',
    tags: ['発明', '想像上の発明', '魔力織機', '産業'],
  },
  {
    name: '雲海収穫帆',
    domain: '気象建築',
    desc: '高山の尾根に張り巡らせた極細金属網の巨大帆が、通り抜ける雲から清冽な真水を大量に凝結させ、乾燥地帯を緑地へ変えた。',
    effectStat: 'tech',
    tags: ['発明', '想像上の発明', '気象制御', '治水'],
  },
  {
    name: '影縫い鏡',
    domain: '光学呪術',
    desc: '映し出した対象の影を一時的に固定する銀鏡装置。防犯と捕縛に革命をもたらしたが、影を盗む怪盗団の出現も噂されている。',
    effectStat: 'magic',
    tags: ['発明', '想像上の発明', '影縫い', '呪術装置'],
  },
  {
    name: '時止め懐中時計',
    domain: '時空精密工学',
    desc: '竜頭を押し込むと術者の周囲三歩だけ時間の流れが百分の一になるという伝説の試作時計。外科手術と決闘の双方で注目された。',
    effectStat: 'magic',
    tags: ['発明', '想像上の発明', '時間制御', '時計'],
  },
  {
    name: '万語共鳴耳飾り',
    domain: '音響言語学',
    desc: '装着者の鼓膜に異国の言葉や獣の鳴き声の意図を直接響かせる双子水晶の耳飾り。国際外交と辺境交易の壁が一気に下がった。',
    effectStat: 'culture',
    tags: ['発明', '想像上の発明', '翻訳装置', '外交'],
  },
  {
    name: '星屑発電炉',
    domain: '天体エネルギー',
    desc: '夜空から降り注ぐ微細な宇宙塵と星光を捕集して電力へ変換するドーム型発電炉。燃料枯渇知らずの都市インフラが誕生した。',
    effectStat: 'tech',
    tags: ['発明', '想像上の発明', '星屑炉', 'エネルギー'],
  },
  {
    name: '感情調律パイプオルガン',
    domain: '心理音響学',
    desc: '都市の中央広場に据えられた巨大オルガンが、聴衆の不安や怒りを和らげる微細倍音を奏で、暴動寸前の街を静めたという。',
    effectStat: 'culture',
    tags: ['発明', '想像上の発明', '音響', '芸術'],
  },
  {
    name: '幻影立体海図投影機',
    domain: '光学測量',
    desc: '机上に大陸と潮流を立体光の模型として浮かび上がらせる水晶投影機。艦隊司令部と大商会の会議室に不可欠な神器となった。',
    effectStat: 'military',
    tags: ['発明', '想像上の発明', '立体投影', '航海'],
  },
];

const INVENTOR_ARCHETYPES = [
  '無名の町工場の時計職人', '宮廷を追放された変わり者の技師', '港町の倉庫に籠もる若き女流発明家',
  '辺境の修道院で研究を続けた老学者', '鍛冶ギルドの異端児', '盲目の音響工芸師',
  '大図書館の整理係だった独学の天才', '退役した元砲兵技官',
];

const INVENTOR_SPARKS = [
  '失敗作の副産物を捨てずに観察したことから',
  '古代遺跡の壁画に描かれた奇妙な図形をヒントに',
  '長引く戦時封鎖を打開しようと不眠不休で試作を重ね',
  '酒場での「絶対に不可能だ」という賭けをきっかけに',
  '大嵐の夜に落ちた雷の痕跡を解析した末に',
];

const UNIFICATION_TREATIES = [
  '大河連邦統合憲章', '二重王冠・同君連合条約', '関税・通貨・国防完全統合協定',
  '星辰共和連邦の結成宣言', '永遠の兄弟国家合邦条約',
];

const SCHISM_CAUSES = [
  '辺境総督府の課税自治権を巡る決裂', '宗教・思想路線を巡る東西の対立',
  '王位・議長職の後継を巡る二派分裂', '中央集権派と地方連邦派の武力衝突',
  '新旧技術エリート層の深刻な亀裂',
];

const STRUGGLE_FLASHPOINTS = [
  '国境大河の航行権と関税所', '肥沃な国境盆地の鉱脈と穀倉地帯',
  '海峡の戦略諸島と中継港', '古代遺跡の領有権と発掘権',
  '大陸縦断街道の要衝関門',
];

const ALLIANCE_PACTS = [
  { name: '蒼穹相互防衛・学術同盟', stat: 'tech' as const },
  { name: '黄金大河通商・関税同盟', stat: 'economy' as const },
  { name: '鉄壁国境軍事攻守同盟', stat: 'military' as const },
  { name: '星脈共鳴・魔導研究同盟', stat: 'magic' as const },
  { name: '永世友好・国際協調大協約', stat: 'politics' as const },
  { name: '大河芸術・学術文化同盟', stat: 'culture' as const },
];

const GENETIC_ENGINEERING_TOPICS = [
  { name: '耐塩・耐干ばつ黄金稲のゲノム設計', domain: '農業遺伝子工学', fantasy: false },
  { name: '遺伝性難病を根治する標的塩基修復療法', domain: '医療遺伝子工学', fantasy: false },
  { name: '光合成で夜間も街路を照らす発光街路樹', domain: '合成生物学', fantasy: true },
  { name: '琥珀と凍土のDNAから蘇った古代巨獣', domain: '古生物復元工学', fantasy: true },
  { name: '自己修復する生体高分子建築外皮', domain: '生体材料工学', fantasy: true },
  { name: '細胞老化を遅延させるテロメア制御薬', domain: '長寿生命工学', fantasy: false },
];

const MAGICAL_BIOLOGY_CREATURES = [
  { name: '竜脈の魔力を浄化する「蒼鱗サンゴ林」', effect: '沿岸の魔力汚染を吸収し豊かな漁場と霊薬素材をもたらした' },
  { name: '星光を蜜へ変換する「月翅ミツバチ」', effect: '治癒力と魔力回復作用を備えた希少蜂蜜の量産を可能にした' },
  { name: '呪いの瘴気を分解する「聖浄菌糸ネットワーク」', effect: '荒廃地と疫病流行区の土壌を数ヶ月で肥沃な農地へ再生させた' },
  { name: '結晶骨格を持つ「共鳴翼獣（グリフォン亜種）」', effect: '高山の強風を自在に舞い、長距離通信と山岳救助の要となった' },
  { name: '生きた船体へと成長する「世界樹枝の造船木」', effect: '海難で損傷しても自ら傷を塞ぐ不沈の帆船群を誕生させた' },
  { name: '記憶の断片を花弁に宿す「追憶蓮」', effect: '失われた古語や先人の技術を花粉の共鳴から読み解く研究が開花した' },
];

const AEROSPACE_PROJECTS = [
  { name: '世界初の人工衛星「星見一号」', kind: 'realistic' as const, desc: '大気圏外から大陸全土の気象と地形を観測する軌道通信網の第一歩が刻まれた。' },
  { name: '月面着陸・帰還有人探査計画', kind: 'realistic' as const, desc: '多段式ロケットで蒼い衛星の大地へ降り立った飛行士の一歩が、万国の民に畏敬と夢を与えた。' },
  { name: '成層圏・軌道エレベーター基礎塔', kind: 'scifi' as const, desc: '超高強度カーボン繊維ケーブルで地表と静止軌道を結ぶ壮大な宇宙港計画が始動した。' },
  { name: '太陽帆深宇宙探査機「蒼穹の旅人」', kind: 'realistic' as const, desc: '光の圧力だけで外惑星帯へと旅立った銀色の帆が、太陽系外縁の未知のデータを送り始めた。' },
  { name: 'エーテル帆走星間観測船', kind: 'fantasy' as const, desc: '魔導星図と反重力結晶を組み合わせた白銀の艦が大気の海を越え、星々の海へと漕ぎ出した。' },
  { name: '軌道鏡面発電・小惑星採掘プラットフォーム', kind: 'scifi' as const, desc: '宇宙空間の無限の太陽光と希少鉱物を地上へ送る新産業が、資源の常識を根底から覆した。' },
];

const WEAPONS_TECHS = [
  { name: '精密旋条（ライフリング）後装砲と鋼鉄装甲艦', era: 'realistic' as const, desc: '射程と命中精度が飛躍的に跳ね上がり、従来の城壁と木造帆船の戦術が一夜で時代遅れとなった。' },
  { name: '複合ねじりバネ式超長距離投石機と攻城塔', era: 'historical' as const, desc: '幾何学と材料力学の粋を集めた攻城兵器群が、難攻不落を誇った山岳要塞の防壁を打ち砕いた。' },
  { name: '電磁加速レールガンと自律迎撃防空網', era: 'scifi' as const, desc: '火薬を用いず超音速で弾体を射出する電磁砲と光学迎撃網が、大陸の軍事バランスを一変させた。' },
  { name: 'ルーン刻印・共鳴魔導ゴーレム重装師団', era: 'fantasy' as const, desc: '鍛冶工学と魔導回路を融合させた自律巨兵が戦線へ配備され、敵軍の騎兵突撃を真正面から受け止めた。' },
  { name: '音響衝撃波砲と光学迷彩偵察機', era: 'scifi' as const, desc: '城壁を共振破壊する指向性音響兵器と不可視の偵察翼が、情報戦と要塞戦の常識を塗り替えた。' },
  { name: '精密電波探知（レーダー）と誘導防空システム', era: 'realistic' as const, desc: '濃霧や夜陰に紛れた奇襲部隊を百キロ先から捕捉する技術が確立され、防衛戦術に革命が起きた。' },
];

const LITERATURE_WORKS = [
  { title: '大河叙事詩『五千年の舟歌』', style: '国民的叙事詩', desc: '名もなき船頭と王女が戦乱の大河を下る長編詩が、世代を超えて暗誦される不朽の古典となった。' },
  { title: '連作風刺小説『時計塔の愚者たち』', style: '社会風刺文学', desc: '官僚と貴族の滑稽な権力争いを痛烈かつ軽妙に描いた連載小説が、庶民の爆笑と議論を巻き起こした。' },
  { title: '幻想長編『霧の図書館と七つの影』', style: '魔術的リアリズム', desc: '地図に存在しない都市を旅する司書の物語が、幻想文学という新たな文芸潮流を大陸中に広げた。' },
  { title: '悲劇戯曲『国境の薔薇と鉄の誓い』', style: '古典悲劇', desc: '敵対する二国の若者たちの宿命を描いた五幕劇が、毎夜劇場の客席を涙で満たしている。' },
  { title: '科学空想小説『星海の果ての年代記』', style: '空想科学文学', desc: '未来の宇宙航海と人工知能の孤独を描いた物語が、次世代の科学者や技術者たちに強烈な霊感を与えた。' },
  { title: '随筆・紀行全集『大陸辺境の食卓と風』', style: '紀行・随筆文学', desc: '辺境の村々の暮らしと方言を温かな筆致で綴った旅日記が、異文化理解の架け橋となった。' },
];

const HISTORIOGRAPHY_THEMES = [
  { title: '百巻大史書『大陸通史・批判校訂版』', focus: '史料批判学', desc: '王室の誇張された戦勝碑文を一次史料と照合して検証する近代史料批判の方法論が確立された。' },
  { title: '比較文明論『大河帝国はなぜ興り滅ぶか』', focus: '比較歴史学', desc: '気候変動・物流・制度疲労の観点から歴代王朝の興亡法則を解き明かした大著が政界と学界を震撼させた。' },
  { title: '民衆史叢書『名もなき農民と職人の千年』', focus: '社会史・オーラルヒストリー', desc: '王侯将相だけでなく市井の帳簿・手紙・民謡から歴史を再構築する新しい歴史学が脚光を浴びた。' },
  { title: '外交文書全集『密約と国境線の五百年』', focus: '外交史学', desc: '封印されていた旧宮廷の秘密条約と暗号電文が公開編纂され、過去の戦争の真因が白日の下に晒された。' },
  { title: '幻想史学『失われた時間軸と分岐年代記』', focus: '比較時空史学', desc: '古代遺跡の矛盾する暦記録から「もう一つの歴史の可能性」を探る独創的な史学派が熱狂的支持を集めた。' },
];

const POLITICAL_SCIENCE_THEORIES = [
  { title: '『社会契約と市民主権論』', school: '立憲・民主政治学', desc: '統治の正当性は王の血統ではなく市民の合意にあると論じた名著が、議会改革と人権思想の礎となった。' },
  { title: '『現実政治と勢力均衡の技法』', school: 'リアリズム国際政治学', desc: '美辞麗句を排し国益・抑止力・同盟力学を冷徹に分析した統治論が、大陸中の外交官の必読書となった。' },
  { title: '『連邦制と多文化自治の設計』', school: '比較制度政治学', desc: '多様な民族・種族・都市が分裂せず共生するための分権制度と二院制モデルが体系化された。' },
  { title: '『集団安全保障と国際法廷構想』', school: '国際関係論', desc: '戦争を違法化し多国間協議と仲裁裁判で紛争を解決する国際機構の青写真が初めて提唱された。' },
  { title: '『数理選挙論と熟議民主主義モデル』', school: '数理・制度政治学', desc: '投票の逆説を克服する新選挙方式と市民抽選議会の理論が、停滞していた政党政治に新風を吹き込んだ。' },
  { title: '『魔導・超技術時代の統治倫理と監査制』', school: '先端技術政治学', desc: '強大な魔術や自動演算機関の独占が専制を生まぬよう、透明な市民監査院の設置を説いた画期的論文が注目された。' },
];

// ============================================================================
// Master Blueprint Registry (~60 distinct multi-combinatorial blueprints)
// ============================================================================

const EVENT_BLUEPRINTS: EventBlueprint[] = [
  // --------------------------------------------------------------------------
  // 1. REAL-WORLD INSPIRED ECONOMY & FINANCE (経済・金融)
  // --------------------------------------------------------------------------
  {
    id: 'econ_speculative_bubble',
    build: (ctx) => {
      const asset = pick(BUBBLE_ASSETS, ctx.rng);
      const city = cityOrCap(ctx);
      const crash = ctx.rng() < 0.65;
      return {
        category: 'economy_politics',
        title: crash
          ? `【金融恐慌】${ctx.nation.name}、「${asset}」投機バブルが大崩壊！`
          : `【投機熱狂】${ctx.nation.name}の${city}で「${asset}」が空前の高騰`,
        description: crash
          ? `${city}の取引所で過熱していた「${asset}」の相場が一夜にして暴落。担保割れを起こした両替商や豪商が連鎖倒産し、国中の景気が凍りついた。`
          : `「${asset}」の価格が半年で十倍に跳ね上がり、${ctx.nation.name}では貴族から水夫までが家財を売って買いに殺到する空前の投機ブームが巻き起こった。`,
        importance: crash ? 3 : 2,
        tags: ['経済', '金融バブル', crash ? '恐慌' : '投機', asset, ctx.nation.name],
        involveRival: true,
        dualNote: {
          leftLabel: crash ? `${ctx.nation.name}大蔵省の緊急布告` : `${city}取引所の熱狂`,
          leftText: crash
            ? `「過度な投機は国家の礎を蝕む。直ちに債務猶予令と取引所規制を発動する！」`
            : `「今買わぬ者は一生後悔する！ ${asset}こそ時代が生んだ黄金の山だ！」`,
          rightLabel: `${rName(ctx)}の経済評`,
          rightText: crash
            ? `「${ctx.nation.name}の浮かれたバブルがついに弾けたか。安売りされる優良資産を買い叩く好機だ。」`
            : `「球根や紙切れに邸宅一軒の値がつくとは正気の沙汰ではない。破綻は時間の問題だろう。」`,
        },
        effect: {
          color: crash ? '#9e3a2e' : '#b5862e',
          label: crash ? 'バブル崩壊' : '投機バブル',
          kind: crash ? 'battle' : 'golden',
          radius: crash ? 64 : 52,
        },
        apply: ({ nation }) => {
          if (crash) {
            nation.economyLevel = clampStat(nation.economyLevel - 18);
            nation.politicsLevel = clampStat(nation.politicsLevel - 6);
            nation.stability = clampStab(nation.stability - 15);
            if (nation.stability < 38) nation.eraStatus = '衰退';
          } else {
            nation.economyLevel = clampStat(nation.economyLevel + 14);
            nation.cultureLevel = clampStat(nation.cultureLevel + 10);
            nation.stability = clampStab(nation.stability - 4);
          }
          return {};
        },
      };
    },
  },
  {
    id: 'econ_hyperinflation',
    build: (ctx) => {
      const cause = pick(CURRENCY_ITEMS, ctx.rng);
      return {
        category: 'economy_politics',
        title: `【悪性インフレ】${ctx.nation.name}、${cause}で物価が暴騰`,
        description: `${cause}が引き金となり、${ctx.nation.name}の通貨信用が急落。パン一斤を買うのに手押し車いっぱいの貨幣が必要となる異常事態に陥り、物々交換へ逆戻りする地域も現れた。`,
        importance: 3,
        tags: ['経済', 'ハイパーインフレ', '通貨危機', '貨幣改鋳'],
        involveRival: true,
        dualNote: {
          leftLabel: '市民市場の悲鳴',
          leftText: `「朝と夕方で麦の値段が二倍になる！ 給金をもらった瞬間に現物へ換えねば紙屑になるぞ！」`,
          rightLabel: `${rName(ctx)}の商館報告`,
          rightText: `「${ctx.nation.name}の貨幣での決済は全面停止せよ。これからは金塊か我が国通貨のみを受け取れ。」`,
        },
        effect: { color: '#a63429', label: '悪性インフレ', kind: 'battle', radius: 60 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel - 20);
          nation.politicsLevel = clampStat(nation.politicsLevel - 10);
          nation.stability = clampStab(nation.stability - 16);
          nation.eraStatus = '衰退';
          return {};
        },
      };
    },
  },
  {
    id: 'econ_currency_reform',
    build: (ctx) => {
      const standard =
        ctx.nation.genre === 'fantasy'
          ? '純魔石本位制'
          : ctx.nation.genre === 'scifi'
            ? '量子認証クレジット制'
            : '金銀複本位制と中央銀行制度';
      return {
        category: 'economy_politics',
        title: `【通貨改革】${ctx.nation.name}、${standard}と統一度量衡を確立`,
        description: `乱立していた地方通貨と度量衡を整理すべく、${ctx.nation.name}は中央銀行を創設し「${standard}」へ移行。為替の安定と信用創造により商業と投資が一気に活性化した。`,
        importance: 2,
        tags: ['経済', '通貨改革', '中央銀行', '度量衡統一'],
        involveRival: true,
        dualNote: {
          leftLabel: '財務長官の演説',
          leftText: `「確かな信用こそ国の血管。${ctx.nation.name}の新通貨は大陸の基軸となるであろう！」`,
          rightLabel: `${rName(ctx)}の銀行家`,
          rightText: `「${ctx.nation.name}の通貨が国際決済の標準になりつつある。我らも金融制度の近代化を急がねば。」`,
        },
        effect: { color: '#2b6e58', label: '通貨改革', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel + 22);
          nation.politicsLevel = clampStat(nation.politicsLevel + 10);
          nation.stability = clampStab(nation.stability + 12);
          nation.techLevel = clampStat(nation.techLevel + 10);
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          if (nation.eraStatus === '停滞' || nation.eraStatus === '衰退') nation.eraStatus = '安定期';
          return {};
        },
      };
    },
  },
  {
    id: 'econ_trade_embargo',
    weight: (ctx) => (ctx.rival ? 1.4 : 0.4),
    build: (ctx) => {
      const good = pick(EMBARGO_GOODS, ctx.rng);
      const rival = rName(ctx);
      return {
        category: 'economy_politics',
        title: `【禁輸・関税戦争】${ctx.nation.name}、${rival}に対し「${good}」の全面禁輸を発令`,
        description: `外交摩擦を受け、${ctx.nation.name}は戦略物資である「${good}」の対${rival}輸出を禁止し報復関税を導入。国境では密貿易船団が暗躍し、国際価格が乱高下した。`,
        importance: 2,
        tags: ['経済', '禁輸令', '関税戦争', '地政学', good],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}通商院の声明`,
          leftText: `「不当な競争と挑発には経済の刃で応える。${good}の供給網は我が国が握っているのだ。」`,
          rightLabel: `${rival}の対抗宣言`,
          rightText: `「${ctx.nation.name}の禁輸など逆効果だ！ 代替航路を開拓し、国産化で倍返しにしてくれる！」`,
        },
        effect: { color: '#b06d27', label: '禁輸・関税戦', kind: 'ripple', radius: 56 },
        apply: ({ nation, rival: rv }) => {
          nation.economyLevel = clampStat(nation.economyLevel - 8);
          nation.politicsLevel = clampStat(nation.politicsLevel + 6);
          nation.stability = clampStab(nation.stability - 4);
          if (rv && rv.alive) {
            rv.economyLevel = clampStat(rv.economyLevel - 10);
            if (nation.relations[rv.id] === 'neutral') {
              return { relationShift: { targetId: rv.id, next: 'rival' } };
            }
          }
          return {};
        },
      };
    },
  },
  {
    id: 'econ_guild_monopoly',
    build: (ctx) => {
      const deregulate = ctx.rng() < 0.52;
      const city = cityOrCap(ctx);
      return {
        category: 'economy_politics',
        title: deregulate
          ? `【楽市・自由市場改革】${ctx.nation.name}、旧ギルドの独占特権を解体`
          : `【ギルド独占】${ctx.nation.name}の豪商組合が主要市場を寡占`,
        description: deregulate
          ? `${city}の新興商人たちの訴えを受け、${ctx.nation.name}は長年価格を吊り上げていた特権ギルドの独占を廃止。自由競争によって新商品と起業家が次々と生まれた。`
          : `有力ギルドが宮廷への巨額献金と引き換えに主要物資の独占販売権を獲得。品質は均一化されたものの、物価上昇と新規参入の阻害が市民の不満を呼んだ。`,
        importance: 2,
        tags: ['経済', 'ギルド', deregulate ? '自由市場' : '独占', '商業'],
        dualNote: {
          leftLabel: deregulate ? '新興商人層の歓声' : '大ギルド長老の主張',
          leftText: deregulate
            ? `「座と特権の壁が崩れた！ 腕と知恵さえあれば誰でも商売できる時代の到来だ！」`
            : `「無秩序な安売り合戦は職人の誇りを壊す。厳格なギルド統制こそ品質の保証だ。」`,
          rightLabel: deregulate ? '旧特権ギルドの嘆き' : '中小職人・市民の不満',
          rightText: deregulate
            ? `「三百年の伝統を一日で壊すとは……粗悪品が市場に溢れても知らぬぞ！」`
            : `「組合の印がなければパン一つ焼けぬとは。金持ちだけが肥え太る仕組みではないか。」`,
        },
        effect: {
          color: deregulate ? '#2e6f4e' : '#8c5322',
          label: deregulate ? '自由市場改革' : 'ギルド独占',
          kind: deregulate ? 'golden' : 'ripple',
          radius: 50,
        },
        apply: ({ nation }) => {
          if (deregulate) {
            nation.economyLevel = clampStat(nation.economyLevel + 18);
            nation.politicsLevel = clampStat(nation.politicsLevel + 8);
            nation.techLevel = clampStat(nation.techLevel + 10);
            nation.cultureLevel = clampStat(nation.cultureLevel + 12);
            nation.stability = clampStab(nation.stability + 6);
          } else {
            nation.economyLevel = clampStat(nation.economyLevel - 10);
            nation.politicsLevel = clampStat(nation.politicsLevel - 8);
            nation.stability = clampStab(nation.stability - 8);
            nation.cultureLevel = clampStat(nation.cultureLevel + 4);
          }
          return {};
        },
      };
    },
  },
  {
    id: 'econ_maritime_joint_stock',
    build: (ctx) => {
      const city = cityOrCap(ctx);
      return {
        category: 'economy_politics',
        title: `【海洋交易ブーム】${ctx.nation.name}、世界初の株式会社「遠洋大商会」を設立`,
        description: `大航海の莫大なリスクを分散するため、${city}で市民が小口出資できる株式会社が誕生。香辛料・絹・希少鉱物を運ぶ大船団が莫大な配当を生み、空前の商業黄金期をもたらした。`,
        importance: 2,
        tags: ['経済', '海洋交易', '株式会社', '大航海'],
        involveRival: true,
        dualNote: {
          leftLabel: '株主総会の熱気',
          leftText: `「船一隻が帰港するだけで出資金が五倍になる！ 次の航路へさらに十隻を建造せよ！」`,
          rightLabel: `${rName(ctx)}の海事評議会`,
          rightText: `「${ctx.nation.name}は市民の貯蓄まで艦隊資金に変えてしまった。この資本力には脅威を感じる。」`,
        },
        effect: { color: '#2f7c78', label: '海洋交易ブーム', kind: 'golden', radius: 58 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel + 24);
          nation.politicsLevel = clampStat(nation.politicsLevel + 6);
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.cultureLevel = clampStat(nation.cultureLevel + 14);
          nation.stability = clampStab(nation.stability + 8);
          return { popFactor: 1.07 };
        },
      };
    },
  },
  {
    id: 'econ_price_revolution_mine',
    build: (ctx) => {
      const mineral = pick(['大銀鉱脈', '黄金砂鉱床', '希少魔石鉱脈', '高純度レアメタル鉱床'], ctx.rng);
      return {
        category: 'economy_politics',
        title: `【価格革命】${ctx.nation.name}の${ctx.biomeLabel}で「${mineral}」を発見！`,
        description: `未曾有の規模を誇る「${mineral}」が発見され、${ctx.nation.name}の国庫は一夜にして潤った。一方で急激な富の流入は物価上昇と周辺国の嫉妬を同時に呼び起こした。`,
        importance: 2,
        tags: ['経済', '鉱脈発見', '価格革命', mineral],
        involveRival: true,
        dualNote: {
          leftLabel: '鉱山監督官の報告',
          leftText: `「掘っても掘っても尽きぬ富の脈だ！ これで百年分の艦隊と大聖堂が建てられる！」`,
          rightLabel: `${rName(ctx)}の懸念`,
          rightText: `「${ctx.nation.name}の銀と鉱石が大陸市場に溢れ、我が国の物価まで引き上げられている……」`,
        },
        effect: { color: '#d4a64a', label: '大鉱脈発見', kind: 'golden', radius: 58 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel + 20);
          nation.militaryPower = clampStat(nation.militaryPower + 12);
          nation.techLevel = clampStat(nation.techLevel + 8);
          return { popFactor: 1.06 };
        },
      };
    },
  },
  {
    id: 'econ_public_works_newdeal',
    build: (ctx) => {
      const project = pick(['大陸横断大運河網', '全土防波堤と干拓農地', '石畳高速街道と駅伝網', '水力発電と公営住宅群'], ctx.rng);
      return {
        category: 'economy_politics',
        title: `【大公共事業】${ctx.nation.name}、「${project}」計画で不況から劇的復興`,
        description: `停滞する景気と失業を打開するため、${ctx.nation.name}は国債を発行して「${project}」を断行。数十万人の雇用と物流革新を同時に生み出し、国勢を力強く立て直した。`,
        importance: 2,
        tags: ['経済', '公共事業', '復興政策', 'インフラ'],
        dualNote: {
          leftLabel: '建設現場の労働者',
          leftText: `「仕事とパンが戻ってきた！ 俺たちが掘ったこの道は孫の代まで国を支えるんだ！」`,
          rightLabel: '緊縮財政派の批判',
          rightText: `「将来の世代へ借金を先送りする放漫政策だ。インフレの再燃をどう責任取るつもりか。」`,
        },
        effect: { color: '#2e6f4e', label: '大公共事業', kind: 'ripple', radius: 58 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel + 18);
          nation.politicsLevel = clampStat(nation.politicsLevel + 10);
          nation.stability = clampStab(nation.stability + 15);
          nation.techLevel = clampStat(nation.techLevel + 10);
          if (nation.eraStatus === '停滞' || nation.eraStatus === '衰退') nation.eraStatus = '興隆';
          return { popFactor: 1.08 };
        },
      };
    },
  },

  // --- New Dedicated Economy Events ---
  {
    id: 'econ_free_port_trade_fair',
    weight: () => 1.3,
    build: (ctx) => {
      const city = cityOrCap(ctx);
      const fairName = pick(['万国大交易市', '自由港関税撤廃大博覧会', '大河・外洋合同商品取引祭'], ctx.rng);
      return {
        category: 'economy_politics',
        title: `【大交易繁栄】${ctx.nation.name}の${city}で「${fairName}」が開幕！`,
        description: `関税特区と自由港制度を設けた${city}に大陸中の商船と隊商が集結。「${fairName}」を通じて莫大な決済資金と異国文化が流入し、${ctx.nation.name}は大陸経済の中心地へと躍り出た。`,
        importance: 2,
        tags: ['経済', '自由港', '大交易市', '商業繁栄'],
        involveRival: true,
        dualNote: {
          leftLabel: `${city}商業会議所の歓喜`,
          leftText: `「関税の壁を取り払えば、富は川のように自然と集まるのだ！ 港の倉庫が足りないほどだぞ！」`,
          rightLabel: `${rName(ctx)}の税関長`,
          rightText: `「我が国の港に寄るはずだった商船まで${ctx.nation.name}へ流れている。対抗して自由貿易特区を設けねば。」`,
        },
        effect: { color: '#2b6e58', label: '大交易繁栄', kind: 'golden', radius: 58 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel + 22);
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          nation.politicsLevel = clampStat(nation.politicsLevel + 6);
          nation.stability = clampStab(nation.stability + 6);
          return { popFactor: 1.06 };
        },
      };
    },
  },
  {
    id: 'econ_tax_reform_progressive',
    weight: () => 1.2,
    build: (ctx) => {
      const fair = ctx.rng() < 0.6;
      return {
        category: 'economy_politics',
        title: fair
          ? `【税制大改革】${ctx.nation.name}、特権免税を廃し公正な累進課税を導入`
          : `【重税と徴税請負】${ctx.nation.name}で過度な課税が市場を冷え込ませる`,
        description: fair
          ? `大貴族や大修道院の免税特権を廃止し、所得と資産に応じた公正な税制を確立した${ctx.nation.name}。財政基盤が強固になり、減税された庶民の消費も活気づいた。`
          : `戦費と宮廷費を賄うため、${ctx.nation.name}は生活必需品へ重税を課す徴税請負制を拡大。商取引が委縮し、闇市場と密輸が横行する事態となった。`,
        importance: 2,
        tags: ['経済', '政治', '税制改革', fair ? '累進課税' : '重税'],
        dualNote: {
          leftLabel: fair ? '財務改革派の演説' : '大蔵省の苦渋',
          leftText: fair
            ? `「富める者が応分に負担し、働く民が報われる税制こそ永続する国富の礎だ！」`
            : `「国庫が空では軍も堤防も維持できぬ。どれほど不評でも今期は増税に踏み切るほかない。」`,
          rightLabel: fair ? '旧免税貴族の反発' : '市場商人のため息',
          rightText: fair
            ? `「古来の由緒ある免税特権を奪うとは何事か！ だが民衆の支持が厚く逆らえぬ……」`
            : `「塩にも布にも三重の税が掛かる。これでは店を畳んで逃げるしかない。」`,
        },
        effect: {
          color: fair ? '#2b6e58' : '#9e3a2e',
          label: fair ? '公正税制改革' : '重税・市場萎縮',
          kind: fair ? 'golden' : 'ripple',
          radius: 54,
        },
        apply: ({ nation }) => {
          if (fair) {
            nation.economyLevel = clampStat(nation.economyLevel + 16);
            nation.politicsLevel = clampStat(nation.politicsLevel + 16);
            nation.stability = clampStab(nation.stability + 10);
          } else {
            nation.economyLevel = clampStat(nation.economyLevel - 14);
            nation.politicsLevel = clampStat(nation.politicsLevel - 10);
            nation.stability = clampStab(nation.stability - 10);
          }
          return {};
        },
      };
    },
  },
  {
    id: 'econ_sovereign_debt_crisis',
    weight: (ctx) => (ctx.nation.eraStatus === '戦乱' || ctx.nation.eraStatus === '衰退' ? 1.45 : 0.75),
    build: (ctx) => {
      const austerity = ctx.rng() < 0.5;
      return {
        category: 'economy_politics',
        title: austerity
          ? `【国家債務危機】${ctx.nation.name}、緊縮財政と債権再編で破綻を辛くも回避`
          : `【国債デフォルト】${ctx.nation.name}が対外債務の支払いを停止、信用急落！`,
        description: austerity
          ? `膨れ上がった戦時国債の利払いが歳入を圧迫した${ctx.nation.name}は、官僚給与削減と歳出見直しを断行。痛みを伴いながらも信用崩壊を食い止めた。`
          : `無謀な借入れの末、${ctx.nation.name}がついに国債の利払い停止を宣言。国内外の銀行団が大損失を被り、資金調達が凍結されて軍事・インフラ計画が軒並み頓挫した。`,
        importance: 3,
        tags: ['経済', '財政危機', '国債', austerity ? '緊縮財政' : 'デフォルト'],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}大蔵卿の釈明`,
          leftText: austerity
            ? `「苦い薬だが、今ここで財政規律を取り戻さねば国の信用は百年失われる。」`
            : `「国庫の金貨が尽きた以上、一時的な支払い猶予はやむを得ない。再交渉に応じる。」`,
          rightLabel: `${rName(ctx)}の国際銀行団`,
          rightText: austerity
            ? `「${ctx.nation.name}は厳しい緊縮を呑んだか。ならば再建融資の道は残しておこう。」`
            : `「${ctx.nation.name}の国債は紙屑になった！ 二度と無担保では融資せぬ！」`,
        },
        effect: { color: austerity ? '#b06d27' : '#a63429', label: austerity ? '緊縮再建' : '債務不履行', kind: 'battle', radius: 58 },
        apply: ({ nation }) => {
          if (austerity) {
            nation.economyLevel = clampStat(nation.economyLevel - 8);
            nation.politicsLevel = clampStat(nation.politicsLevel + 8);
            nation.militaryPower = clampStat(nation.militaryPower - 6);
            nation.stability = clampStab(nation.stability - 6);
          } else {
            nation.economyLevel = clampStat(nation.economyLevel - 22);
            nation.politicsLevel = clampStat(nation.politicsLevel - 14);
            nation.militaryPower = clampStat(nation.militaryPower - 10);
            nation.stability = clampStab(nation.stability - 14);
            nation.eraStatus = '衰退';
          }
          return {};
        },
      };
    },
  },
  {
    id: 'econ_clearinghouse_credit_network',
    weight: () => 1.2,
    build: (ctx) => {
      const city = cityOrCap(ctx);
      return {
        category: 'economy_politics',
        title: `【信用経済の勃興】${ctx.nation.name}の${city}に手形交換所と農業・商工銀行網が誕生`,
        description: `重い金貨を運ばずとも遠隔地決済ができる為替手形と、農民・職人へ低利融資を行う信用銀行網が${city}を中心に整備された。資本循環の高速化が産業と科学投資を力強く押し上げた。`,
        importance: 2,
        tags: ['経済', '金融機関', '手形交換所', '信用創造'],
        dualNote: {
          leftLabel: '手形交換所頭取の語り',
          leftText: `「紙一枚の約束が山脈を越えて貨物を動かす。信用とは金塊より強い推進力なのだ！」`,
          rightLabel: `${rName(ctx)}の商務官`,
          rightText: `「${ctx.nation.name}の商人は資金回転の速さが桁違いだ。我が国も銀行網を整備せねば取り残される。」`,
        },
        effect: { color: '#2b6e58', label: '信用銀行網', kind: 'golden', radius: 54 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel + 20);
          nation.techLevel = clampStat(nation.techLevel + 10);
          nation.politicsLevel = clampStat(nation.politicsLevel + 6);
          nation.stability = clampStab(nation.stability + 6);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 2. REAL-WORLD INSPIRED POLITICS & GEOPOLITICS (政治・統治・地政学)
  // --------------------------------------------------------------------------
  {
    id: 'pol_constitutional_reform',
    build: (ctx) => {
      const charter = pick(['大憲章（マグナ・カルタ）', '権利章典と二院制議会', '三権分立・成文憲法', '普通選挙法と地方自治憲章'], ctx.rng);
      return {
        category: 'economy_politics',
        title: `【憲政改革】${ctx.nation.name}、「${charter}」を公布し法治国家へ`,
        description: `君主や寡頭層の専横を制限し市民の権利を明文化する「${charter}」が${ctx.capitalName}で成立。法の支配が定着したことで国内外からの信頼が大きく高まった。`,
        importance: 3,
        tags: ['政治', '憲法', '議会制', '法治', charter],
        involveRival: true,
        dualNote: {
          leftLabel: '憲法起草委員会の宣言',
          leftText: `「王といえども法の下にある。今日、${ctx.nation.name}の民は臣民から主権ある市民となった！」`,
          rightLabel: `${rName(ctx)}の専制宮廷`,
          rightText: `「愚かな譲歩だ！ あの危険な自由思想が我が国境を越えて流入せぬよう検閲を強化せよ。」`,
        },
        effect: { color: '#435e8a', label: '憲法制定', kind: 'golden', radius: 62 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 24);
          nation.economyLevel = clampStat(nation.economyLevel + 10);
          nation.stability = clampStab(nation.stability + 16);
          nation.cultureLevel = clampStat(nation.cultureLevel + 18);
          return {};
        },
      };
    },
  },
  {
    id: 'pol_senate_party_system',
    weight: () => 1.25,
    build: (ctx) => {
      const assembly = pick(['元老院と市民議会', '二大政党制と公開討論議会', '諸都市代表評議会'], ctx.rng);
      return {
        category: 'economy_politics',
        title: `【議会政治の成熟】${ctx.nation.name}で「${assembly}」による政策論争が定着`,
        description: `流血の政争ではなく言論と投票で政策を決める「${assembly}」が${ctx.capitalName}で確立。財政・外交・教育を巡る活発な討論が国家の合意形成力を大きく引き上げた。`,
        importance: 2,
        tags: ['政治', '議会', '元老院', '政党政治'],
        dualNote: {
          leftLabel: '議会議長の演説',
          leftText: `「剣を抜く代わりに演壇へ立て！ 異なる意見がぶつかり合う場こそ、国を誤りから救う防波堤だ。」`,
          rightLabel: `${rName(ctx)}の宮廷評論`,
          rightText: `「${ctx.nation.name}の議会は騒がしいが、一度決まった政策への国民の結束は恐ろしく固い。」`,
        },
        effect: { color: '#4a6b82', label: '議会政治成熟', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 20);
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          nation.economyLevel = clampStat(nation.economyLevel + 8);
          nation.stability = clampStab(nation.stability + 10);
          return {};
        },
      };
    },
  },
  {
    id: 'pol_diplomatic_summit',
    weight: (ctx) => (ctx.aliveNationCount >= 3 ? 1.35 : 0.4),
    build: (ctx) => {
      const partner = ctx.ally ?? ctx.neighbor ?? ctx.rival;
      const partnerName = partner ? partner.name : '周辺諸国';
      const city = cityOrCap(ctx);
      return {
        category: 'diplomacy',
        title: `【大陸外交サミット】${ctx.nation.name}の${city}で諸国首脳会議が開幕！`,
        description: `${ctx.nation.name}の呼びかけにより、${partnerName}をはじめ大陸諸国の全権大使が${city}へ集結。国際通商ルール・海賊対策・紛争調停手順を定めた「${city}協約」が採択された。`,
        importance: 3,
        tags: ['政治', '外交', 'サミット', '国際会議', '多国間協調'],
        involveNeighbor: Boolean(ctx.neighbor),
        involveAlly: Boolean(ctx.ally),
        dualNote: {
          leftLabel: `${ctx.nation.name}議長国の声明`,
          leftText: `「国境を越えた課題は、対話と法によってのみ解決できる。${city}協約は新たな国際秩序の第一歩だ！」`,
          rightLabel: `${partnerName}代表団の評`,
          rightText: `「${ctx.nation.name}の外交手腕には一目置かざるを得ない。通商と安全保障の両面で実利を得た。」`,
        },
        effect: { color: '#3f7688', label: '大陸外交サミット', kind: 'coalition', radius: 64 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 22);
          nation.economyLevel = clampStat(nation.economyLevel + 14);
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          nation.stability = clampStab(nation.stability + 10);
          if (partner && partner.alive) {
            partner.politicsLevel = clampStat(partner.politicsLevel + 10);
            partner.economyLevel = clampStat(partner.economyLevel + 8);
            if (nation.relations[partner.id] === 'rival') {
              return { relationShift: { targetId: partner.id, next: 'trade' } };
            }
          }
          return {};
        },
      };
    },
  },
  {
    id: 'pol_municipal_autonomy_league',
    weight: () => 1.15,
    build: (ctx) => {
      const city = cityOrCap(ctx);
      return {
        category: 'economy_politics',
        title: `【地方自治憲章】${ctx.nation.name}、${city}など主要都市へ大幅な自治権を付与`,
        description: `中央集権の限界を悟った${ctx.nation.name}は、地方都市へ独自の徴税・警察・商業条例の制定を認める自治憲章を公布。各都市が競い合うようにインフラと文化を磨き始めた。`,
        importance: 2,
        tags: ['政治', '地方自治', '自由都市', '分権改革'],
        dualNote: {
          leftLabel: `${city}市長の宣言`,
          leftText: `「自分たちの街の道路と学校を自分たちで決められる！ 市民の誇りと納税意欲が見違えるほど高まった！」`,
          rightLabel: '中央官僚の懸念',
          rightText: `「地方の裁量を広げ過ぎれば国家の一体性が薄れぬか……だが行政の滞りは劇的に減ったのも事実だ。」`,
        },
        effect: { color: '#2e6f4e', label: '地方自治憲章', kind: 'ripple', radius: 54 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 16);
          nation.economyLevel = clampStat(nation.economyLevel + 14);
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          nation.stability = clampStab(nation.stability + 8);
          return { popFactor: 1.04 };
        },
      };
    },
  },
  {
    id: 'pol_secret_police_centralization',
    weight: () => 1.0,
    build: (ctx) => {
      return {
        category: 'economy_politics',
        title: `【権力集中と諜報網】${ctx.nation.name}、秘密監察局を創設し反対派を一掃`,
        description: `国内の治安維持と外敵スパイ摘発を名目に、${ctx.nation.name}の中枢が強力な秘密監察局を設置。迅速な治安統制と軍事動員が可能となった反面、言論の萎縮と政界の硬直化を招いた。`,
        importance: 2,
        tags: ['政治', '諜報機関', '中央集権', '監視体制'],
        dualNote: {
          leftLabel: '保安長官の布告',
          leftText: `「敵国の間諜と国内の扇動者を根絶してこそ、揺るぎなき治安と国防が保たれるのだ。」`,
          rightLabel: '地下新聞の論評',
          rightText: `「誰もが隣人の耳を恐れる社会で、自由な発明も商売も育つはずがない。」`,
        },
        effect: { color: '#7a2255', label: '秘密監察局', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.militaryPower = clampStat(nation.militaryPower + 12);
          nation.politicsLevel = clampStat(nation.politicsLevel - 10);
          nation.cultureLevel = clampStat(nation.cultureLevel - 8);
          nation.economyLevel = clampStat(nation.economyLevel - 6);
          nation.stability = clampStab(nation.stability + 4);
          return {};
        },
      };
    },
  },
  {
    id: 'pol_succession_crisis',
    build: (ctx) => {
      const rival = rName(ctx);
      return {
        category: 'economy_politics',
        title: `【後継者危機】${ctx.nation.name}で指導者継承を巡る宮廷分裂が発生`,
        description: `先代指導者が明確な後継者を指名せぬまま急逝し、${ctx.capitalName}では正統血統派・軍部推戴派・元老院派の三派が激しく対立。${rival}も密かに干渉の手を伸ばしている。`,
        importance: 3,
        tags: ['政治', '後継者危機', '宮廷陰謀', '権力闘争'],
        involveRival: true,
        dualNote: {
          leftLabel: '摂政評議会の声明',
          leftText: `「国難の今こそ結束を！ 正統なる継承者が定まるまで、軍と官僚は動揺してはならぬ。」`,
          rightLabel: `${rival}の外務省密電`,
          rightText: `「${ctx.nation.name}の玉座が空いたぞ。我が国寄りの候補へ秘密資金を送り込め。」`,
        },
        effect: { color: '#a63429', label: '継承危機', kind: 'battle', radius: 60 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel - 18);
          nation.economyLevel = clampStat(nation.economyLevel - 8);
          nation.stability = clampStab(nation.stability - 16);
          return { triggerSchism: nation.territoryCount > 950 && ctx.rng() < 0.35 };
        },
      };
    },
  },
  {
    id: 'pol_bureaucracy_meritocracy',
    build: (ctx) => {
      const reform = ctx.rng() < 0.55;
      return {
        category: 'economy_politics',
        title: reform
          ? `【実力登用改革】${ctx.nation.name}、身分を問わぬ全国官吏登用試験を導入`
          : `【官僚制の硬直化】${ctx.nation.name}で前例主義と書類地獄が行政を麻痺`,
        description: reform
          ? `世襲貴族の無能を打破するため、${ctx.nation.name}は学識と実務能力のみで官僚を選ぶ公開試験制度を創設。農村や商家の俊英が次々と中央政界へ抜擢された。`
          : `肥大化した${ctx.nation.name}の官僚機構で、橋一本直すのに十七の印章が必要となる異常な形式主義が蔓延。行政効率の低下と汚職が国力を蝕み始めた。`,
        importance: 2,
        tags: ['政治', '官僚制', reform ? '科挙・実力主義' : '硬直化'],
        dualNote: {
          leftLabel: reform ? '新進官僚の抱負' : '行政監察官の嘆息',
          leftText: reform
            ? `「家柄ではなく知恵で国に仕えられる時代が来た！ 停滞した行政を一新してみせる！」`
            : `「規定の書式が一行違うだけで予算が半年止まる。もはや誰も責任を取ろうとしない。」`,
          rightLabel: reform ? '旧門閥貴族の反発' : `${rName(ctx)}の外交官`,
          rightText: reform
            ? `「試験の点数だけで統治ができるものか。古き良き家門の秩序が崩れてゆく……」`
            : `「かつて恐れた${ctx.nation.name}も、今では自らの書類の山に押し潰されているようだ。」`,
        },
        effect: {
          color: reform ? '#2b6e58' : '#8c5322',
          label: reform ? '官僚改革' : '行政硬直',
          kind: 'ripple',
          radius: 52,
        },
        apply: ({ nation }) => {
          if (reform) {
            nation.politicsLevel = clampStat(nation.politicsLevel + 22);
            nation.economyLevel = clampStat(nation.economyLevel + 10);
            nation.stability = clampStab(nation.stability + 11);
            nation.techLevel = clampStat(nation.techLevel + 10);
            nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          } else {
            nation.politicsLevel = clampStat(nation.politicsLevel - 16);
            nation.economyLevel = clampStat(nation.economyLevel - 10);
            nation.stability = clampStab(nation.stability - 10);
            if (nation.eraStatus === '安定期') nation.eraStatus = '停滞';
          }
          return {};
        },
      };
    },
  },
  {
    id: 'pol_corruption_scandal',
    build: (ctx) => {
      const scandal = pick(CORRUPTION_SCANDALS, ctx.rng);
      return {
        category: 'economy_politics',
        title: `【大汚職事件】${ctx.nation.name}で「${scandal}」が発覚！政界激震`,
        description: `内部告発者によって秘密帳簿が瓦版へ流出。「${scandal}」に高官十数名が関与していたことが明るみに出て、${ctx.capitalName}では抗議デモと大粛清が相次いだ。`,
        importance: 2,
        tags: ['政治', '汚職', 'スキャンダル', '内部告発'],
        dualNote: {
          leftLabel: '独立監察院の声明',
          leftText: `「どれほど高位にあろうと法の裁きは免れぬ。徹底捜査で綱紀を正す！」`,
          rightLabel: '巷の風刺歌',
          rightText: `「民の財布から消えた銀貨は、みな大臣の別荘の屋根瓦になったそうな。」`,
        },
        effect: { color: '#b06d27', label: '大汚職発覚', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel - 16);
          nation.economyLevel = clampStat(nation.economyLevel - 10);
          nation.stability = clampStab(nation.stability - 11);
          return {};
        },
      };
    },
  },
  {
    id: 'geo_chokepoint_blockade',
    weight: (ctx) => (ctx.rival ? 1.5 : 0.3),
    build: (ctx) => {
      const chokepoint = pick(['蒼海大海峡', '大河の関門狭窄部', '北嶺の鉄門峠', '群島運河の要衝'], ctx.rng);
      const rival = rName(ctx);
      return {
        category: 'diplomacy',
        title: `【地政学危機】${ctx.nation.name}、戦略要衝「${chokepoint}」の通行を封鎖！`,
        description: `大陸物流の喉元である「${chokepoint}」に${ctx.nation.name}が要塞と艦隊を配備し、${rival}向け商船の臨検・封鎖を断行。地政学的な緊張が一気に臨界点へ達した。`,
        importance: 3,
        tags: ['地政学', 'チョークポイント', '海上封鎖', '戦略要衝', chokepoint],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}戦略参謀本部`,
          leftText: `「${chokepoint}を制する者が大陸の動脈を制す。これは正当なる安全保障措置である。」`,
          rightLabel: `${rival}の抗議声明`,
          rightText: `「国際航路を人質に取る暴挙だ！ 直ちに封鎖を解かねば護衛艦隊で強行突破する！」`,
        },
        effect: { color: '#4a6b82', label: '要衝封鎖', kind: 'battle', radius: 64 },
        apply: ({ nation, rival: rv }) => {
          nation.militaryPower = clampStat(nation.militaryPower + 12);
          nation.politicsLevel = clampStat(nation.politicsLevel + 6);
          nation.economyLevel = clampStat(nation.economyLevel - 4);
          if (rv && rv.alive) {
            rv.economyLevel = clampStat(rv.economyLevel - 10);
            if (nation.relations[rv.id] !== 'war') {
              return { relationShift: { targetId: rv.id, next: 'rival' } };
            }
          }
          return {};
        },
      };
    },
  },
  {
    id: 'geo_buffer_state_treaty',
    weight: (ctx) => (ctx.rival ? 1.3 : 0.4),
    build: (ctx) => {
      const rival = rName(ctx);
      const zone = pick(['中央河川の非武装回廊', '国境高原の中立緩衝地帯', '自由港湾の国際共同管理区'], ctx.rng);
      return {
        category: 'diplomacy',
        title: `【地政学合意】${ctx.nation.name}と${rival}、「${zone}」条約を締結`,
        description: `直接衝突による共倒れを避けるため、${ctx.nation.name}と${rival}の外交団が密室協議の末「${zone}」の設置に合意。大陸の勢力均衡（バランス・オブ・パワー）が辛うじて維持された。`,
        importance: 2,
        tags: ['地政学', '緩衝地帯', '勢力均衡', '条約', '外交'],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}外務卿の解説`,
          leftText: `「緩衝地帯は平和の防波堤だ。互いに刃を突きつけ合うより、交易で実利を取る方が賢明である。」`,
          rightLabel: `${rival}の現実主義者`,
          rightText: `「永遠の平和など信じぬが、今は体制を整える時間が必要だ。緩衝条約は悪くない取引よ。」`,
        },
        effect: { color: '#2f7c78', label: '緩衝条約', kind: 'coalition', radius: 58 },
        apply: ({ nation, rival: rv }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 14);
          nation.economyLevel = clampStat(nation.economyLevel + 8);
          nation.stability = clampStab(nation.stability + 8);
          if (rv && rv.alive) {
            rv.politicsLevel = clampStat(rv.politicsLevel + 10);
            if (nation.relations[rv.id] === 'rival') {
              return { relationShift: { targetId: rv.id, next: 'trade' } };
            }
          }
          return {};
        },
      };
    },
  },
  {
    id: 'geo_resource_corridor_water',
    build: (ctx) => {
      const rival = rName(ctx);
      return {
        category: 'diplomacy',
        title: `【地政学紛争】大河の水利権と資源回廊を巡り${ctx.nation.name}と${rival}が対立`,
        description: `${ctx.nation.name}が上流域に巨大取水堰と鉱物輸送回廊を建設したことで、下流側の${rival}が「生命線を脅かす行為」と猛反発。水を巡る新たな地政学紛争が勃発した。`,
        importance: 2,
        tags: ['地政学', '水利権', '資源回廊', '大河紛争'],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}国土省`,
          leftText: `「自領内を流れる河の利水は主権の範囲内。灌漑と発電は民の生活に不可欠だ。」`,
          rightLabel: `${rival}の農民と外務省`,
          rightText: `「下流の田畑が干上がれば飢饉になる！ 水を兵器として使うことは断じて許さぬ！」`,
        },
        effect: { color: '#4a6b82', label: '水利紛争', kind: 'ripple', radius: 56 },
        apply: ({ nation, rival: rv }) => {
          nation.techLevel = clampStat(nation.techLevel + 8);
          nation.economyLevel = clampStat(nation.economyLevel + 12);
          nation.politicsLevel = clampStat(nation.politicsLevel - 4);
          if (rv && rv.alive) {
            rv.economyLevel = clampStat(rv.economyLevel - 6);
          }
          return { popFactor: 1.04 };
        },
      };
    },
  },
  {
    id: 'geo_maritime_hegemony_shift',
    build: (ctx) => {
      return {
        category: 'diplomacy',
        title: `【制海権転換】${ctx.nation.name}、大艦隊ドクトリンを採択し海洋覇権へ名乗り`,
        description: `「海を制する者が世界貿易を制す」との地政学理論に感化された${ctx.nation.name}が、陸軍予算を転用して遠洋大型艦隊と補給港ネットワークを一挙に整備した。`,
        importance: 2,
        tags: ['地政学', '海洋覇権', '制海権', '海軍'],
        involveRival: true,
        dualNote: {
          leftLabel: '海軍提督の訓示',
          leftText: `「陸の国境は山で止まるが、海の道は世界のすべての港へ繋がっている！」`,
          rightLabel: `${rName(ctx)}の海軍省`,
          rightText: `「${ctx.nation.name}の建艦ペースが異常だ。直ちに建艦競争と対抗同盟で応じねば制海権を奪われる。」`,
        },
        effect: { color: '#2c688a', label: '海洋覇権', kind: 'ripple', radius: 58 },
        apply: ({ nation }) => {
          nation.militaryPower = clampStat(nation.militaryPower + 16);
          nation.techLevel = clampStat(nation.techLevel + 8);
          nation.economyLevel = clampStat(nation.economyLevel + 12);
          nation.politicsLevel = clampStat(nation.politicsLevel + 8);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 3. REVOLUTION, UPRISING & NATIONAL DECLINE (革命・反乱・国家衰退)
  // --------------------------------------------------------------------------
  {
    id: 'rev_tax_peasant_uprising',
    build: (ctx) => {
      const spark = pick(REVOLUTION_SPARKS, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'revolution_decline',
        title: `【農民大蜂起】${ctx.nation.name}で${spark}を発端に全国一揆が勃発！`,
        description: `${spark}に耐えかねた農民と地方職人が、鍬と紅い旗を掲げて${city}へ進軍。各地の徴税所が焼き討ちされ、朝廷は大幅な減税か武力鎮圧かの瀬戸際に立たされた。`,
        importance: 3,
        tags: ['革命', '農民一揆', '重税反乱', '民衆蜂起'],
        dualNote: {
          leftLabel: '一揆指導者の檄文',
          leftText: `「種籾まで税に奪われては明日を生きられぬ！ 王侯貴族よ、民の飢えを見よ！」`,
          rightLabel: `${ctx.nation.name}宮廷の対応`,
          rightText: `「暴徒に屈すれば国法が崩れる。だが全土へ飛び火する前に妥協策を探らねば……」`,
        },
        effect: { color: '#9e3a2e', label: '農民大一揆', kind: 'battle', radius: 64 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel - 14);
          nation.politicsLevel = clampStat(nation.politicsLevel - 14);
          nation.stability = clampStab(nation.stability - 16);
          if (nation.stability < 36) nation.eraStatus = '衰退';
          return { triggerSchism: nation.territoryCount > 900 && ctx.rng() < 0.3 };
        },
      };
    },
  },
  {
    id: 'rev_bourgeois_revolution',
    build: (ctx) => {
      return {
        category: 'revolution_decline',
        title: `【市民革命】${ctx.nation.name}で「自由・平等・連帯」を掲げる革命が成就！`,
        description: `旧体制の腐敗に怒った市民・知識人・新興商人が${ctx.capitalName}の牢獄と議事堂を占拠。身分制度を廃し市民主権を謳う新政権が樹立され、大陸全土の王政に衝撃が走った。`,
        importance: 3,
        tags: ['革命', '市民革命', 'ブルジョワ革命', '共和政', '体制転換'],
        involveRival: true,
        dualNote: {
          leftLabel: '革命国民議会の宣言',
          leftText: `「人は生まれながらにして自由かつ平等である！ 古き鎖を断ち切り、新時代の暦を刻め！」`,
          rightLabel: `${rName(ctx)}の保守宮廷`,
          rightText: `「恐るべき革命の火種だ！ あの過激な思想が自国の民へ伝染する前に包囲網を敷かねば！」`,
        },
        effect: { color: '#b04136', label: '市民革命！', kind: 'star', radius: 70 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 22);
          nation.economyLevel = clampStat(nation.economyLevel + 8);
          nation.cultureLevel = clampStat(nation.cultureLevel + 24);
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.stability = clampStab(nation.stability - 6);
          nation.eraStatus = '興隆';
          return {};
        },
      };
    },
  },
  {
    id: 'rev_military_coup',
    build: (ctx) => {
      return {
        category: 'revolution_decline',
        title: `【クーデター】${ctx.nation.name}の若手将校団が首都を電撃制圧！`,
        description: `政界の混乱と弱腰外交に業を煮やした精鋭師団が未明に${ctx.capitalName}へ突入し、戒厳令を布告。軍事評議会が全権を掌握し、周辺諸国は警戒態勢に入った。`,
        importance: 3,
        tags: ['革命', 'クーデター', '軍部政権', '戒厳令'],
        involveRival: true,
        dualNote: {
          leftLabel: '救国軍事評議会の布告',
          leftText: `「腐敗した政治家どもに祖国は任せられぬ。鉄の規律と迅速な決断で国を再建する！」`,
          rightLabel: `${rName(ctx)}の諜報分析`,
          rightText: `「${ctx.nation.name}は軍事強硬路線へ舵を切った。国境警備を直ちに二倍へ引き上げよ。」`,
        },
        effect: { color: '#a63429', label: '軍事クーデター', kind: 'battle', radius: 66 },
        apply: ({ nation }) => {
          nation.militaryPower = clampStat(nation.militaryPower + 18);
          nation.politicsLevel = clampStat(nation.politicsLevel - 16);
          nation.economyLevel = clampStat(nation.economyLevel - 10);
          nation.stability = clampStab(nation.stability - 14);
          nation.cultureLevel = clampStat(nation.cultureLevel - 6);
          return {};
        },
      };
    },
  },
  {
    id: 'rev_industrial_general_strike',
    build: (ctx) => {
      const city = cityOrCap(ctx);
      return {
        category: 'revolution_decline',
        title: `【労働大運動】${ctx.nation.name}の${city}で工場・港湾の大ゼネストが発生`,
        description: `長時間労働と低賃金に抗議し、${city}の職人・工場労働者・港湾人夫が一斉に業務を停止。交渉の末、世界初となる労働時間制限と互助保険法が成立した。`,
        importance: 2,
        tags: ['革命', '労働運動', 'ゼネスト', '社会改革'],
        dualNote: {
          leftLabel: '労働組合の訴え',
          leftText: `「機械の歯車ではなく人間として扱え！ 八時間の労働と八時間の休息を勝ち取るのだ！」`,
          rightLabel: '工場主同盟の懸念',
          rightText: `「賃上げと時短を呑めば${rName(ctx)}との価格競争に負ける……だが生産停止はさらに痛い。」`,
        },
        effect: { color: '#b06d27', label: '大ゼネスト', kind: 'ripple', radius: 54 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 12);
          nation.economyLevel = clampStat(nation.economyLevel - 6);
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          nation.stability = clampStab(nation.stability + 4);
          return {};
        },
      };
    },
  },
  {
    id: 'dec_imperial_overstretch',
    weight: (ctx) => (ctx.nation.territoryCount > 450 ? 1.8 : 0.4),
    build: (ctx) => {
      return {
        category: 'revolution_decline',
        title: `【帝国の過剰拡大】${ctx.nation.name}、広大な国境維持費で財政が限界に`,
        description: `長年の拡張によってあまりに広大な版図を抱えた${ctx.nation.name}は、遠隔地の駐屯軍維持と街道整備の費用に耐えきれず深刻な財政赤字に陥った。`,
        importance: 3,
        tags: ['衰退', '帝国過剰拡大', '財政危機', '辺境離反'],
        involveRival: true,
        dualNote: {
          leftLabel: '財務院の警告書',
          leftText: `「辺境の税収より駐屯費の方が三倍も高い。これ以上の拡張は帝国を内側から押し潰す！」`,
          rightLabel: `${rName(ctx)}の戦略家`,
          rightText: `「巨大な${ctx.nation.name}の足元が軋み始めたな。今こそ辺境部族へ働きかける好機だ。」`,
        },
        effect: { color: '#9e3a2e', label: '帝国過剰拡大', kind: 'battle', radius: 64 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel - 16);
          nation.politicsLevel = clampStat(nation.politicsLevel - 12);
          nation.stability = clampStab(nation.stability - 16);
          nation.militaryPower = clampStat(nation.militaryPower - 10);
          nation.eraStatus = '衰退';
          return { triggerSchism: nation.territoryCount > 850 && ctx.rng() < 0.42 };
        },
      };
    },
  },
  {
    id: 'dec_demographic_collapse',
    build: (ctx) => {
      const reason = pick(['度重なる戦乱と徴兵', '深刻な少子高齢化と都市一極集中', '土壌疲弊と連続凶作'], ctx.rng);
      return {
        category: 'revolution_decline',
        title: `【人口危機】${ctx.nation.name}、${reason}により深刻な人口減少へ`,
        description: `${reason}が長期化した結果、${ctx.nation.name}の農村部で耕作放棄地が急増。労働力と兵員の不足が深刻化し、国勢は緩やかな衰退局面へと入った。`,
        importance: 2,
        tags: ['衰退', '人口減少', '少子高齢化', '労働力不足'],
        dualNote: {
          leftLabel: '国勢調査官の報告',
          leftText: `「若者の姿が村から消えた。このままでは二十年後に徴税も国防も立ち行かなくなる。」`,
          rightLabel: `${rName(ctx)}の人口学者`,
          rightText: `「どれほど武器が優れていても、それを扱う民が減れば大国とて静かに萎んでゆくものだ。」`,
        },
        effect: { color: '#8c5322', label: '人口急減', kind: 'ripple', radius: 56 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel - 14);
          nation.stability = clampStab(nation.stability - 10);
          nation.eraStatus = '衰退';
          return { popFactor: 0.86 };
        },
      };
    },
  },
  {
    id: 'dec_brain_drain',
    weight: (ctx) => (ctx.rival ? 1.5 : 0.4),
    build: (ctx) => {
      const rival = rName(ctx);
      return {
        category: 'revolution_decline',
        title: `【頭脳流出】${ctx.nation.name}の学者・名工らが${rival}へ大量亡命！`,
        description: `言論統制と研究予算削減に失望した${ctx.nation.name}のトップ科学者・魔導師・建築家たちが、破格の厚遇を掲げた${rival}の学院へ次々と移住する大流出が発生した。`,
        importance: 2,
        tags: ['衰退', '頭脳流出', 'ブレインドレイン', '亡命', '学術'],
        involveRival: true,
        dualNote: {
          leftLabel: '亡命学者の置き手紙',
          leftText: `「自由な探求を禁じ、知性を軽んじる国に未来はない。我らは真理を語れる空の下へ行く。」`,
          rightLabel: `${rival}王立学院の歓喜`,
          rightText: `「${ctx.nation.name}が自ら手放した宝をありがたく頂戴しよう！ 我が国の技術は一気に五十年進む！」`,
        },
        effect: { color: '#8a528a', label: '頭脳流出', kind: 'ripple', radius: 56 },
        apply: ({ nation, rival: rv }) => {
          nation.techLevel = clampStat(nation.techLevel - 10);
          nation.cultureLevel = clampStat(nation.cultureLevel - 10);
          nation.economyLevel = clampStat(nation.economyLevel - 8);
          nation.politicsLevel = clampStat(nation.politicsLevel - 8);
          nation.stability = clampStab(nation.stability - 8);
          if (rv && rv.alive) {
            rv.techLevel = clampStat(rv.techLevel + 14);
            rv.cultureLevel = clampStat(rv.cultureLevel + 12);
            rv.economyLevel = clampStat(rv.economyLevel + 8);
          }
          return {};
        },
      };
    },
  },
  {
    id: 'dec_little_ice_age_famine',
    build: (ctx) => {
      const climate = pick(['数十年続く小氷期（寒冷化）', '三年間雨が降らぬ大旱魃', '異常長雨と冷害'], ctx.rng);
      return {
        category: 'revolution_decline',
        title: `【気候異変】${climate}が${ctx.nation.name}を襲い体制が動揺`,
        description: `${climate}によって${ctx.biomeLabel}の収穫が激減。穀倉地帯の危機に流民が${ctx.capitalName}へ押し寄せ、救済策の遅れが政権への不信感を高めた。`,
        importance: 2,
        tags: ['衰退', '気候変動', '小氷期', '飢饉'],
        dualNote: {
          leftLabel: '気象記録官の日誌',
          leftText: `「夏至を過ぎても大河に氷が張り、麦の穂が実らぬ。太陽の力が弱まったかのようだ。」`,
          rightLabel: '周辺諸国の反応',
          rightText: `「気候の気まぐれは最強の帝国すら膝をつかせる。我が国も備蓄倉を総点検せねば。」`,
        },
        effect: { color: '#5b6c7a', label: '気候寒冷化', kind: 'ripple', radius: 60 },
        apply: ({ nation }) => {
          nation.economyLevel = clampStat(nation.economyLevel - 12);
          nation.politicsLevel = clampStat(nation.politicsLevel - 6);
          nation.stability = clampStab(nation.stability - 12);
          return { popFactor: 0.91 };
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 4. ARCHAEOLOGY (考古学)
  // --------------------------------------------------------------------------
  {
    id: 'arch_lost_city_excavation',
    build: (ctx) => {
      const site = pick(ARCHAEOLOGY_SITES, ctx.rng);
      const heroNote = ctx.livingHero ? `${ctx.livingHero.name}の後援を受けた発掘隊が` : `${ctx.nation.name}の王立考古学調査団が`;
      return {
        category: 'academia_culture',
        title: `【考古学大発見】${ctx.nation.name}で「${site}」を発掘！`,
        description: `${heroNote}${ctx.biomeLabel}の地下から「${site}」を掘り当てた。完璧な保存状態の壁画と都市計画遺構は、大陸の既知の歴史を千年も遡らせる大発見となった。`,
        importance: 3,
        tags: ['考古学', '遺跡発掘', '失われた都市', '歴史発見'],
        involveHero: Boolean(ctx.livingHero),
        dualNote: {
          leftLabel: '発掘隊長の手記',
          leftText: `「土砂を払った瞬間、数千年前の職人が描いた黄金の星図が朝日を浴びて輝いたのだ！」`,
          rightLabel: `${rName(ctx)}の歴史学会`,
          rightText: `「${ctx.nation.name}が古代文明の正統な後継者を名乗り始めたぞ。発掘品の真正性を精査せねば。」`,
        },
        effect: { color: '#b5862e', label: '古代都市発掘', kind: 'golden', radius: 62 },
        apply: ({ nation, livingHero }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 22);
          nation.techLevel = clampStat(nation.techLevel + 10);
          return livingHero
            ? {
                heroFameDelta: 10,
                heroChapter: {
                  title: `考古の章：${site}の扉`,
                  prose: `${livingHero.name}が資金と知恵を注いだ調査団は、ついに「${site}」を世に現した。封印されていた古代の叡智は${nation.name}の誇りとなった。`,
                  rivalFootnote: `${rName(ctx)}の評：「都合よく壮大な遺跡が見つかったものだ。だが歴史的価値だけは認めざるを得まい。」`,
                },
              }
            : {};
        },
      };
    },
  },
  {
    id: 'arch_rosetta_decipherment',
    build: (ctx) => {
      const script = pick(['楔形星辰文字', '螺旋象形文字', '深海線文字', '古代竜脈碑文'], ctx.rng);
      return {
        category: 'academia_culture',
        title: `【考古学・解読】${ctx.nation.name}、未解読の「${script}」を完全解読！`,
        description: `三種の言語が併記された玄武岩の大石碑を手掛かりに、${ctx.nation.name}の言語考古学者たちが数百年間謎だった「${script}」の解読に成功。古代王朝の外交文書と治水技術が甦った。`,
        importance: 2,
        tags: ['考古学', '古代文字解読', '石碑', script],
        dualNote: {
          leftLabel: '解読者の歓喜',
          leftText: `「ついに古代人の声が聞こえた！ 彼らは神話だけでなく、現代にも通じる見事な天文学を記していたのだ！」`,
          rightLabel: '保守的神話学派の動揺',
          rightText: `「解読内容が我が国の建国神話と食い違っている……本当に訳文は正しいのか？」`,
        },
        effect: { color: '#435e8a', label: '古代文字解読', kind: 'star', radius: 56 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 18);
          nation.techLevel = clampStat(nation.techLevel + 12);
          return {};
        },
      };
    },
  },
  {
    id: 'arch_ooparts_discovery',
    build: (ctx) => {
      const relic = pick(OOPARTS_RELICS, ctx.rng);
      return {
        category: 'academia_culture',
        title: `【オーパーツ出土】${ctx.nation.name}の古代地層から「${relic}」を発見！`,
        description: `${ctx.biomeLabel}の古墳から時代錯誤としか思えぬ「${relic}」が出土。超古代文明の遺産か、それとも時空漂流物かを巡り、大陸中の考古学者と物理学者が激論を交わしている。`,
        importance: 3,
        tags: ['考古学', 'オーパーツ', '超古代文明', '学術論争'],
        involveRival: true,
        dualNote: {
          leftLabel: '王立博物館の鑑定書',
          leftText: `「年代測定に誤りはない。我々より遥か昔に、驚くべき精密工学を持つ文明が存在した証拠だ！」`,
          rightLabel: `${rName(ctx)}の懐疑派学者`,
          rightText: `「精巧な後世の贋作か、${ctx.nation.name}の誇大宣伝に違いない。実物を国際査察へ出せ！」`,
        },
        effect: { color: '#2c688a', label: 'オーパーツ出土', kind: 'star', radius: 60 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 18);
          nation.magicLevel = clampStat(nation.magicLevel + 12);
          return {};
        },
      };
    },
  },
  {
    id: 'arch_tomb_curse_mystery',
    build: (ctx) => {
      return {
        category: 'folklore_occult',
        title: `【王墓の呪い騒動】${ctx.nation.name}、古代王陵の開封後に怪異が続発`,
        description: `黄金の副葬品が眠る古代王墓を開封した直後、発掘隊員に奇妙な発熱と悪夢が相次いだ。「王の呪い」と恐れる民衆と、「封印された古代真菌の仕業」と説く医学者で世論が二分された。`,
        importance: 2,
        tags: ['考古学', '王墓の呪い', '民俗学', '医学論争'],
        dualNote: {
          leftLabel: '民俗学・神官団の警告',
          leftText: `「碑文には『眠りを乱す者に災いあれ』と刻まれていた。副葬品は直ちに聖域へ戻すべきだ！」`,
          rightLabel: '理化学調査班の反論',
          rightText: `「呪いなどではない。密閉空間で変異した胞子を採取した。むしろ新薬開発の手掛かりになるぞ！」`,
        },
        effect: { color: '#6d437a', label: '王墓の呪い', kind: 'ripple', radius: 56 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          nation.techLevel = clampStat(nation.techLevel + 8);
          nation.stability = clampStab(nation.stability - 5);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 5. QUANTUM MECHANICS & PURE SCIENCE (量子力学・理学)
  // --------------------------------------------------------------------------
  {
    id: 'sci_quantum_entanglement',
    weight: (ctx) => (ctx.year > 1200 || ctx.nation.genre === 'scifi' ? 1.5 : 0.7),
    build: (ctx) => {
      const phen = pick(QUANTUM_PHENOMENA, ctx.rng);
      return {
        category: 'science_magic',
        title: `【量子力学の突破】${ctx.nation.name}、「${phen}」の制御に成功！`,
        description: `${ctx.capitalName}の先端理学研究所が「${phen}」の再現実験に成功。距離や古典物理の常識を超えた情報同期・精密計測が可能となり、科学界に激震が走った。`,
        importance: 3,
        tags: ['量子力学', '理学', '物理学', '先端科学'],
        involveRival: true,
        dualNote: {
          leftLabel: '主任物理学者の談話',
          leftText: `「世界は決定された歯車ではなく、確率の波が織りなす壮大な交響曲だったのだ！」`,
          rightLabel: `${rName(ctx)}の科学評議会`,
          rightText: `「${ctx.nation.name}が量子暗号と即時通信を実用化すれば、我が国の諜報網がすべて無力化される！」`,
        },
        effect: { color: '#2c688a', label: '量子力学突破', kind: 'star', radius: 64 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 26);
          nation.cultureLevel = clampStat(nation.cultureLevel + 8);
          return {};
        },
      };
    },
  },
  {
    id: 'sci_wavefunction_anomaly',
    build: (ctx) => {
      const city = cityOrCap(ctx);
      return {
        category: 'science_magic',
        title: `【量子観測異変】${ctx.nation.name}の${city}で「観測者依存の霧」が出現`,
        description: `${city}の実験場周辺で、誰も見ていない間だけ建築物の配置や影の向きが微細に変化し、観測した瞬間に固定されるという奇妙な巨視的量子現象が報告され、哲学者と物理学者が殺到した。`,
        importance: 2,
        tags: ['量子力学', '観測問題', '理学', '異変'],
        dualNote: {
          leftLabel: '観測チームの記録',
          leftText: `「目を離した隙に街灯の数が一つ増減している……まさに巨視的スケールの波動関数収縮だ！」`,
          rightLabel: '市民の戸惑い',
          rightText: `「学者の先生たちは大喜びしているが、毎朝パン屋の扉の位置が微妙にズレるのは勘弁してほしい。」`,
        },
        effect: { color: '#5b368a', label: '量子観測異変', kind: 'ripple', radius: 58 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.magicLevel = clampStat(nation.magicLevel + 12);
          return {};
        },
      };
    },
  },
  {
    id: 'sci_particle_accelerator',
    build: (ctx) => {
      const particle = pick(['新素粒子「アストロン」', '質量を司る共鳴ボソン', '負の屈折率を持つ光量子', '魔力と電磁気の媒介粒子'], ctx.rng);
      return {
        category: 'science_magic',
        title: `【理学革命】${ctx.nation.name}の環状衝突実験で「${particle}」を検出！`,
        description: `${ctx.nation.name}が地下に建造した超大型粒子加速リングにて、理論上のみ存在が予言されていた「${particle}」の痕跡がついに捕捉された。物質観の根底が書き換わろうとしている。`,
        importance: 3,
        tags: ['理学', '素粒子物理', '量子力学', '粒子加速器'],
        dualNote: {
          leftLabel: '理論物理学部の声明',
          leftText: `「宇宙を形作る最小の設計図に、ついに人類の指先が触れたのだ！」`,
          rightLabel: `${rName(ctx)}の懐疑論`,
          rightText: `「莫大な予算を投じて目にも見えぬ粒を探し当てたところで、パンが増えるのか？ ……いや、新兵器にならぬとも限らぬ。」`,
        },
        effect: { color: '#2c688a', label: '新素粒子発見', kind: 'star', radius: 64 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 24);
          nation.magicLevel = clampStat(nation.magicLevel + 8);
          return {};
        },
      };
    },
  },
  {
    id: 'sci_thermodynamics_paradox',
    build: (ctx) => {
      return {
        category: 'academia_culture',
        title: `【理学論争】${ctx.nation.name}で「熱力学の悪魔」と永久機関を巡る大討論会`,
        description: `「エントロピーを逆転させる永久機関を完成させた」と豪語する発明家に対し、${ctx.nation.name}の理学院が公開検証を実施。結果として熱効率の極限理論と冷凍・空調技術が劇的に進歩した。`,
        importance: 2,
        tags: ['理学', '熱力学', '永久機関論争', '科学'],
        dualNote: {
          leftLabel: '理学院の裁定',
          leftText: `「無からエネルギーは生まれぬ。だがこの検証から生まれた熱機関理論は国の産業を二倍に加速させる！」`,
          rightLabel: '野心家発明家の捨て台詞',
          rightText: `「今の物理学が狭すぎるだけだ！ 百年後には必ず私の設計図が再評価される！」`,
        },
        effect: { color: '#435e8a', label: '熱力学革命', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 16);
          nation.cultureLevel = clampStat(nation.cultureLevel + 6);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 6. MATHEMATICS (数学)
  // --------------------------------------------------------------------------
  {
    id: 'math_unsolved_conjecture',
    build: (ctx) => {
      const conj = pick(MATH_CONJECTURES, ctx.rng);
      const solver = ctx.livingHero ? `${ctx.livingHero.name}` : `無名の若き数学者`;
      return {
        category: 'academia_culture',
        title: `【数学の大偉業】${ctx.nation.name}の${solver}、難問「${conj}」を完全証明！`,
        description: `数世紀にわたり大陸中の碩学を退けてきた未解決問題「${conj}」が、${ctx.nation.name}の${solver}によるわずか十二頁の華麗な論文で完全証明された。学術界は国境を越えて喝采を送った。`,
        importance: 3,
        tags: ['数学', '未解決問題', '証明', conj],
        involveHero: Boolean(ctx.livingHero),
        dualNote: {
          leftLabel: '証明者の言葉',
          leftText: `「数式は嘘をつかず、王にも従わぬ。ただ美しき真理だけが紙の上に姿を現したのです。」`,
          rightLabel: `${rName(ctx)}の数学教授`,
          rightText: `「悔しいが鳥肌が立つほど完璧な証明だ。我が国の講座でも明日からこれを教科書に採用する。」`,
        },
        effect: { color: '#435e8a', label: '難問完全証明', kind: 'star', radius: 60 },
        apply: ({ nation, livingHero }) => {
          nation.techLevel = clampStat(nation.techLevel + 18);
          nation.cultureLevel = clampStat(nation.cultureLevel + 16);
          return livingHero
            ? {
                heroFameDelta: 12,
                heroChapter: {
                  title: `数理の章：「${conj}」の証明`,
                  prose: `夜通しチョークを走らせた${livingHero.name}は、ついに「${conj}」を解き明かした。その証明は「神の書物から書き写したようだ」と讃えられた。`,
                  rivalFootnote: `${rName(ctx)}の記録：「政治では対立していても、この一編の証明だけは敵味方なく称賛された。」`,
                },
              }
            : {};
        },
      };
    },
  },
  {
    id: 'math_cryptography_revolution',
    build: (ctx) => {
      const rival = rName(ctx);
      return {
        category: 'academia_culture',
        title: `【数学・暗号革命】${ctx.nation.name}、巨大素数に基づく解読不能暗号を開発`,
        description: `${ctx.nation.name}の数論学者が素因数分解の非対称性を応用した新暗号体系を発明。外交密電と遠隔銀行送金の安全性が飛躍的に高まり、${rival}の暗号解読班を絶望させた。`,
        importance: 2,
        tags: ['数学', '暗号理論', '素数', '情報戦'],
        involveRival: true,
        dualNote: {
          leftLabel: '数理暗号局の自信',
          leftText: `「大陸中の計算手を総動員しても、この鍵を破るには五千年かかる。我が国の秘密は鉄壁だ。」`,
          rightLabel: `${rival}の解読官`,
          rightText: `「従来の頻度分析が全く通じぬ！ 数学者を総動員して逆算アルゴリズムを探せ！」`,
        },
        effect: { color: '#2c688a', label: '暗号革命', kind: 'ripple', radius: 54 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 16);
          nation.militaryPower = clampStat(nation.militaryPower + 10);
          return {};
        },
      };
    },
  },
  {
    id: 'math_non_euclidean_geometry',
    build: (ctx) => {
      return {
        category: 'academia_culture',
        title: `【数学革新】${ctx.nation.name}で「非ユークリッド幾何学」が誕生！`,
        description: `「平行線は決して交わらない」という二千年来の常識を覆し、曲面空間における新たな幾何学が${ctx.capitalName}で発表された。球面航海術・地図投影法・重力理論への道が一挙に拓かれた。`,
        importance: 2,
        tags: ['数学', '非ユークリッド幾何学', '地図学', '空間理論'],
        dualNote: {
          leftLabel: '新幾何学派の宣言',
          leftText: `「平らな羊皮紙の上だけが世界ではない！ 曲がった空間の法則を知ってこそ星と海を正しく描ける！」`,
          rightLabel: '古典幾何学派の戸惑い',
          rightText: `「三角形の内角の和が百八十度でないだと？ まるで奇術師の言葉遊びではないか！」`,
        },
        effect: { color: '#435e8a', label: '新幾何学誕生', kind: 'golden', radius: 54 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 15);
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          return {};
        },
      };
    },
  },
  {
    id: 'math_precision_calendar_statistics',
    build: (ctx) => {
      const mode = ctx.rng() < 0.5;
      return {
        category: 'academia_culture',
        title: mode
          ? `【天体数学】${ctx.nation.name}、一秒の誤差もない「大精密星暦」を制定`
          : `【確率・統計学の誕生】${ctx.nation.name}、航海保険と国勢数理を体系化`,
        description: mode
          ? `微積分と観測記録を統合した${ctx.nation.name}の天文数学者たちが、百年先の日食と潮汐まで正確に予言する新暦を完成。農事と航海の効率が劇的に向上した。`
          : `サイコロ賭博の配当計算から端を発した確率論が、${ctx.nation.name}で海上保険・人口予測・財政統計へと発展。「偶然を数式で手懐ける学問」として重宝され始めた。`,
        importance: 2,
        tags: ['数学', mode ? '暦法' : '確率統計', mode ? '天文学' : '保険数理'],
        dualNote: {
          leftLabel: '王立数理院の誇り',
          leftText: mode
            ? `「日食の瞬間に宮廷の鐘が一秒違わず鳴り響いた。もはや天の運行すら数理の掌中にある！」`
            : `「嵐で沈む船の割合さえ統計で読めるなら、商人は破産を恐れず大海へ漕ぎ出せるのだ！」`,
          rightLabel: `${rName(ctx)}の観測`,
          rightText: mode
            ? `「正確な暦を握る国は国際標準を握る。我が国も${ctx.nation.name}暦を採用せざるを得ないか。」`
            : `「賭け事の数理で国家財政を設計するとは……侮れぬ発想力だ。」`,
        },
        effect: { color: '#2b6e58', label: mode ? '精密暦制定' : '確率統計学', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.stability = clampStab(nation.stability + 8);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 7. FOLKLORE & URBAN LEGENDS (民俗学・都市伝説)
  // --------------------------------------------------------------------------
  {
    id: 'folk_urban_legend_spread',
    build: (ctx) => {
      const legend = pick(URBAN_LEGENDS, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'folklore_occult',
        title: `【都市伝説】交易路を席巻する怪談「${legend.name}」`,
        description: `${ctx.nation.name}の${city}から始まった「${legend.name}」――${legend.detail}――が旅商人や瓦版を通じて瞬く間に大陸全土へ拡散。夜の往来が静まり返る一方、怪談文学が大流行した。`,
        importance: 2,
        tags: ['都市伝説', '民俗学', '怪談', '交易路の噂'],
        dualNote: {
          leftLabel: '街角の語り部',
          leftText: `「本当なんだって！ 隣の宿場の御者がこの目で見たって震えながら話してたよ！」`,
          rightLabel: '治安維持局の通達',
          rightText: `「根拠なき流言飛語に惑わされるな。……ただし、夜間の単独通行は念のため控えよ。」`,
        },
        effect: { color: '#6d437a', label: '都市伝説拡散', kind: 'ripple', radius: 54 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          nation.magicLevel = clampStat(nation.magicLevel + 5);
          return {};
        },
      };
    },
  },
  {
    id: 'folk_forgotten_harvest_ritual',
    build: (ctx) => {
      const ritual = pick(FOLKLORE_RITUALS, ctx.rng);
      return {
        category: 'folklore_occult',
        title: `【民俗学の復興】辺境に伝わる奇祭「${ritual}」が${ctx.nation.name}で大流行`,
        description: `${ctx.biomeLabel}の山村にひっそりと受け継がれていた「${ritual}」が民俗学者の記録を機に脚光を浴び、${ctx.capitalName}の大通りでも再現される国民的祝祭へと復活した。`,
        importance: 2,
        tags: ['民俗学', '奇祭', '豊穣祭', '伝統文化'],
        dualNote: {
          leftLabel: '民俗調査家の記録',
          leftText: `「忘れられた古俗の中には、先人が自然と共生してきた知恵と祈りが丸ごと保存されている。」`,
          rightLabel: `${rName(ctx)}の旅行記`,
          rightText: `「${ctx.nation.name}の都が奇妙な仮面と松明で埋め尽くされていた。異様だが妙に心を惹かれる光景だった。」`,
        },
        effect: { color: '#8a528a', label: '古祭復興', kind: 'golden', radius: 54 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 16);
          nation.stability = clampStab(nation.stability + 9);
          return {};
        },
      };
    },
  },
  {
    id: 'folk_vanishing_village_encyclopedia',
    build: (ctx) => {
      return {
        category: 'folklore_occult',
        title: `【民俗博物誌】${ctx.nation.name}、全国「妖怪・精霊・神隠し大全」を編纂`,
        description: `近代化で消えゆく口承伝承を残すため、${ctx.nation.name}の民俗学者たちが全土の村々を歩き回り、方言・民謡・神隠し譚・精霊の禁忌を網羅した大博物誌を刊行。芸術と文学に豊かな源泉を与えた。`,
        importance: 2,
        tags: ['民俗学', '妖怪博物誌', '神隠し', '口承伝承'],
        dualNote: {
          leftLabel: '編纂者の序文',
          leftText: `「正史に記されぬ名もなき民の恐れと笑いこそ、この国の本当の魂のかたちである。」`,
          rightLabel: '合理主義者の評',
          rightText: `「迷信の寄せ集めかと侮っていたが、過去の災害や疫病の記憶が妖怪譚に隠されていたとは驚いた。」`,
        },
        effect: { color: '#6d437a', label: '民俗大全編纂', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 18);
          return {};
        },
      };
    },
  },
  {
    id: 'folk_prophetic_nursery_rhyme',
    build: (ctx) => {
      return {
        category: 'folklore_occult',
        title: `【都市伝説・予言】${ctx.nation.name}で巷のわらべ歌が政変と気象を連続的中`,
        description: `誰が作ったとも知れぬ路地裏の童謡が、大臣の失脚から大嵐の到来まで次々と的中させ、${ctx.capitalName}では「歌の最終節が何を意味するか」を巡り当局まで秘密調査に乗り出した。`,
        importance: 2,
        tags: ['都市伝説', 'わらべ歌', '予言', '民俗学'],
        dualNote: {
          leftLabel: '街の噂',
          leftText: `「三番の歌詞は『金の鐘が二度鳴るとき』……まさか次の満月の夜に何か起きるのでは？」`,
          rightLabel: '秘密警察の報告書',
          rightText: `「予言などではない。何者かが政治風刺を童謡に仕込んで世論を煽っているに違いない！」`,
        },
        effect: { color: '#6d437a', label: '予言わらべ歌', kind: 'ripple', radius: 50 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 8);
          nation.stability = clampStab(nation.stability - 5);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 8. CULINARY ARTS & GASTRONOMY (料理・食文化)
  // --------------------------------------------------------------------------
  {
    id: 'cul_spice_gastronomy_boom',
    build: (ctx) => {
      const dish = pick(CULINARY_DISHES, ctx.rng);
      return {
        category: 'academia_culture',
        title: `【美食革命】${ctx.nation.name}で「${dish}」が大流行！宮廷料理の黄金期`,
        description: `香辛料交易の拡大を背景に、${ctx.capitalName}の料理人たちが考案した「${dish}」が大陸中の美食家を虜にした。料理書が飛ぶように売れ、食文化が国の新たな象徴となった。`,
        importance: 2,
        tags: ['料理', '美食', '香辛料', 'ガストロノミー'],
        dualNote: {
          leftLabel: '宮廷料理長の誇り',
          leftText: `「一皿の調和は一国の統治に等しい！ 香り・火入れ・器の美すべてが${ctx.nation.name}の粋だ！」`,
          rightLabel: `${rName(ctx)}の美食家`,
          rightText: `「政治的には憎き${ctx.nation.name}だが……あの『${dish}』の味だけは認めざるを得ないのが口惜しい！」`,
        },
        effect: { color: '#b5862e', label: '美食ブーム', kind: 'golden', radius: 54 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 16);
          nation.stability = clampStab(nation.stability + 7);
          return {};
        },
      };
    },
  },
  {
    id: 'cul_banquet_diplomacy',
    weight: (ctx) => (ctx.rival || ctx.ally ? 1.4 : 0.4),
    build: (ctx) => {
      const partner = ctx.rival ?? ctx.ally;
      const partnerName = partner?.name ?? '隣国';
      const dish = pick(CULINARY_DISHES, ctx.rng);
      return {
        category: 'academia_culture',
        title: `【饗宴外交】${ctx.nation.name}の伝説の晩餐会が${partnerName}との緊張を氷解！`,
        description: `一触即発だった${partnerName}との首脳会談にて、${ctx.nation.name}の天才料理長が両国の郷土食材を融合させた「${dish}」を披露。あまりの美味に双方の代表が笑い合い、奇跡の合意が生まれた。`,
        importance: 2,
        tags: ['料理', '饗宴外交', '外交', '和平'],
        involveRival: Boolean(ctx.rival),
        dualNote: {
          leftLabel: `${ctx.nation.name}外交団`,
          leftText: `「十万の兵より一皿の至高の料理が国境を和らげた。これぞガストロ・ディプロマシーだ！」`,
          rightLabel: `${partnerName}全権大使の日記`,
          rightText: `「強硬姿勢を貫くはずが、三品目のスープと芳醇な醸造酒でつい条約に署名してしまった……」`,
        },
        effect: { color: '#2e6f4e', label: '饗宴外交成功', kind: 'coalition', radius: 56 },
        apply: ({ nation, rival }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 14);
          if (rival && rival.alive && nation.relations[rival.id] === 'rival') {
            return { relationShift: { targetId: rival.id, next: 'trade' } };
          }
          return {};
        },
      };
    },
  },
  {
    id: 'cul_famine_saving_recipe',
    build: (ctx) => {
      const crop = pick(FAMINE_CROPS, ctx.rng);
      return {
        category: 'academia_culture',
        title: `【救荒料理革命】「${crop}」の調理法が${ctx.nation.name}の民を飢饉から救う`,
        description: `冷害に強い「${crop}」を美味しく栄養豊富に加工する発酵・保存レシピが${ctx.nation.name}で考案され、全国へ普及。飢饉の恐怖を退け、庶民の体格と人口を大きく押し上げた。`,
        importance: 2,
        tags: ['料理', '救荒作物', '発酵食品', '人口増加'],
        dualNote: {
          leftLabel: '農村の食卓の声',
          leftText: `「以前は家畜の餌と思われていた作物が、この煮込みと発酵ソースで毎日食べたいご馳走になった！」`,
          rightLabel: `${rName(ctx)}の農政官`,
          rightText: `「${ctx.nation.name}は凶作でも兵糧が尽きない。あの保存食の製法を直ちに取り入れよ！」`,
        },
        effect: { color: '#3e7a48', label: '救荒食普及', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.stability = clampStab(nation.stability + 12);
          return { popFactor: 1.12 };
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 9. ARCHITECTURE & URBAN ENGINEERING (建築・都市工学)
  // --------------------------------------------------------------------------
  {
    id: 'arch_impossible_megastructure',
    weight: (ctx) => (ctx.nation.techLevel >= 30 || ctx.nation.cultureLevel >= 35 ? 2.1 : 1.3),
    build: (ctx) => {
      const wonder = pick(ARCH_WONDERS, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'academia_culture',
        title: `【建築の奇跡】${ctx.nation.name}の${city}に「${wonder}」が竣工！`,
        description: `構造力学の極限に挑んだ世紀の大事業「${wonder}」がついに完成。${city}の景観を一変させたその威容を見ようと、大陸各地から旅人と建築家が巡礼のように訪れている。`,
        importance: 3,
        tags: ['建築', '巨大建造物', 'メガストラクチャー', '都市工学', '世界遺産'],
        involveRival: true,
        dualNote: {
          leftLabel: '棟梁・建築家の言葉',
          leftText: `「石と鉄と光の均衡を極めれば、重力すら我らの味方となる。千年後にもこの姿は残ろう！」`,
          rightLabel: `${rName(ctx)}の使節団`,
          rightText: `「あのような建築物を本当に建て切るとは……我が国も対抗する記念碑を計画せねば面目が立たぬ。」`,
        },
        effect: { color: '#b5862e', label: '巨大建造物竣工', kind: 'golden', radius: 66 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 24);
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.stability = clampStab(nation.stability + 10);
          return {
            popFactor: 1.06,
            buildMegastructure: {
              name: wonder,
              cityName: city,
              categoryLabel: '巨大建造物・世界遺産',
              architectNote: '石と鉄と光の均衡を極めれば、重力すら我らの味方となる。千年後にもこの姿は残ろう！',
            },
          };
        },
      };
    },
  },
  {
    id: 'arch_seismic_fireproof_urbanism',
    build: (ctx) => {
      return {
        category: 'academia_culture',
        title: `【防災都市建築】${ctx.nation.name}、耐震免震構造と防火緑地帯の理想都市を設計`,
        description: `過去の大火と地震の教訓から、${ctx.nation.name}の都市工学者たちが柔構造の免震基礎・放射状防火大通り・地下貯水槽を統合した新都市計画を${ctx.capitalName}で実現した。`,
        importance: 2,
        tags: ['建築', '耐震建築', '都市計画', '防災'],
        dualNote: {
          leftLabel: '都市設計局長',
          leftText: `「災害を防ぐことはできぬが、崩れぬ街と逃げられる道は人間の知恵で作れるのだ！」`,
          rightLabel: '周辺諸国の視察団',
          rightText: `「美観と防災を両立した見事な街並みだ。${ctx.nation.name}の建築規格を輸入したい。」`,
        },
        effect: { color: '#435e8a', label: '防災理想都市', kind: 'ripple', radius: 54 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.stability = clampStab(nation.stability + 11);
          return { popFactor: 1.07 };
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 10. SORCERY, OCCULTISM & IMAGINARY ACADEMIA (呪術・想像上の学術)
  // --------------------------------------------------------------------------
  {
    id: 'occ_imaginary_academy',
    build: (ctx) => {
      const disc = pick(OCCULT_DISCIPLINES, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'folklore_occult',
        title: `【想像学術の勃興】${ctx.nation.name}の${city}に「${disc.field}」学院が創設！`,
        description: `${disc.desc}――この異色の新分野「${disc.field}」を専門とする学院が${city}に設立された。正統派学界の嘲笑をよそに、驚くべき実用的成果と芸術的霊感を次々と生み出している。`,
        importance: 2,
        tags: ['想像上の学術', '呪術', disc.field, '異端学術'],
        dualNote: {
          leftLabel: `${disc.field}・初代学長`,
          leftText: `「既存の学問の隙間にこそ真の奇跡が潜んでいる。我らは世界の裏側の文法を読み解くのだ！」`,
          rightLabel: `${rName(ctx)}の正統大学`,
          rightText: `「${disc.field}など胡散臭い空想学だ……と言いたいところだが、妙に的中率が高いのが不気味だ。」`,
        },
        effect: { color: '#6d437a', label: disc.field, kind: 'star', radius: 58 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 18);
          nation.cultureLevel = clampStat(nation.cultureLevel + 14);
          return {};
        },
      };
    },
  },
  {
    id: 'occ_blood_ink_grimoire',
    build: (ctx) => {
      return {
        category: 'folklore_occult',
        title: `【呪術書騒動】${ctx.nation.name}、頁をめくる度に内容が変わる「血墨の魔導書」を発見`,
        description: `${ctx.capitalName}の古書庫から、読者の記憶と波長を合わせて文章が書き換わる異様な呪術書が発見された。禁書として封印すべきか、国家研究に供すべきかで大論争が巻き起こった。`,
        importance: 2,
        tags: ['呪術', '魔導書', 'グリモワール', 'オカルト', '禁書論争'],
        dualNote: {
          leftLabel: '秘術研究派の主張',
          leftText: `「これは書物のかたちをした自律知性だ！ 適切に解読すれば数百年分の叡智が得られる！」`,
          rightLabel: '封印派・宗教指導者',
          rightText: `「読んだ者の正気を奪う呪いの書だ。鉛の箱に封じて深海へ沈めるほかに道はない！」`,
        },
        effect: { color: '#7a2255', label: '血墨の魔導書', kind: 'ripple', radius: 56 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 20);
          nation.stability = clampStab(nation.stability - 6);
          return {};
        },
      };
    },
  },
  {
    id: 'occ_leyline_alchemy_breakthrough',
    build: (ctx) => {
      const isAlchemy = ctx.rng() < 0.5;
      return {
        category: 'folklore_occult',
        title: isAlchemy
          ? `【錬金術の奇跡】${ctx.nation.name}、元素変換実験から「万象霊薬」と新化学を拓く`
          : `【竜脈共鳴】${ctx.nation.name}、幾何学石碑網で大陸のレイライン調律に成功`,
        description: isAlchemy
          ? `鉛を黄金に変える「賢者の石」を追い求めた${ctx.nation.name}の錬金術師たちが、副産物として驚異的な治癒霊薬と精密試薬群を精製。神秘と化学の境界が華やかに溶け合った。`
          : `${ctx.biomeLabel}の要衝に巨石碑を幾何学配置した${ctx.nation.name}の呪術師たちが、大地の竜脈（レイライン）を共鳴させることに成功。農作物の豊穣と都市結界の強化がもたらされた。`,
        importance: 2,
        tags: ['呪術', isAlchemy ? '錬金術' : '竜脈共鳴', isAlchemy ? '化学' : 'レイライン'],
        dualNote: {
          leftLabel: isAlchemy ? '大錬金術師の覚書' : '竜脈調律師の宣言',
          leftText: isAlchemy
            ? `「金を作るより尊いものを手に入れた。物質を自在に組み替える万象の文法こそ真の黄金だ！」`
            : `「大地の脈動と都市の鼓動が一つに重なった。もう嵐も疫病もこの聖域を侵せぬ！」`,
          rightLabel: `${rName(ctx)}の警戒`,
          rightText: isAlchemy
            ? `「${ctx.nation.name}が本当に金を生み出したら国際通貨が崩壊する。監視員を潜り込ませろ！」`
            : `「あちらが竜脈を引き寄せたせいで、我が国側の井戸や魔力脈が枯れぬか心配だ。」`,
        },
        effect: { color: '#7d4b8a', label: isAlchemy ? '錬金術突破' : '竜脈共鳴', kind: 'golden', radius: 58 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 20);
          nation.techLevel = clampStat(nation.techLevel + 10);
          return { popFactor: 1.05 };
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 11. INVENTIONS: REAL-WORLD & IMAGINARY (発明イベント：実在 & 想像上)
  // --------------------------------------------------------------------------
  {
    id: 'inv_real_world_breakthrough',
    weight: () => 2.2,
    build: (ctx) => {
      const eligible = REAL_INVENTIONS.filter((inv) => ctx.year >= inv.minYear - 300 && ctx.year <= inv.maxYear + 800);
      const inv = pick(eligible.length > 0 ? eligible : REAL_INVENTIONS, ctx.rng);
      const inventor = ctx.livingHero ? `${ctx.livingHero.name}` : pick(INVENTOR_ARCHETYPES, ctx.rng);
      const spark = pick(INVENTOR_SPARKS, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'invention',
        title: `【大発明】${ctx.nation.name}で「${inv.name}」が誕生！`,
        description: `${city}の${inventor}が、${spark}ついに「${inv.name}」（${inv.domain}）を完成させた。${inv.desc}`,
        importance: 3,
        tags: [...inv.tags, inv.domain, city],
        involveRival: true,
        involveHero: Boolean(ctx.livingHero),
        dualNote: {
          leftLabel: `${ctx.nation.name}特許院の発表`,
          leftText: `「『${inv.name}』は歴史を前と後に分ける世紀の発明だ！ 直ちに量産と全国普及を支援せよ！」`,
          rightLabel: `${rName(ctx)}の技術情報官`,
          rightText: `「${ctx.nation.name}が『${inv.name}』を実用化しただと！？ 設計図を入手するか、独自開発を急がねば差がつく一方だ！」`,
        },
        effect: { color: '#1f7a7a', label: `発明：${inv.name.slice(0, 8)}`, kind: 'star', radius: 64 },
        apply: ({ nation, livingHero }) => {
          if (inv.effectStat === 'tech') nation.techLevel = clampStat(nation.techLevel + 24);
          else if (inv.effectStat === 'culture') nation.cultureLevel = clampStat(nation.cultureLevel + 24);
          else if (inv.effectStat === 'military') nation.militaryPower = clampStat(nation.militaryPower + 22);
          else nation.techLevel = clampStat(nation.techLevel + 16);

          const out: EventOutcomeDelta = inv.effectStat === 'pop' ? { popFactor: 1.12 } : {};
          if (livingHero) {
            out.heroFameDelta = 12;
            out.heroChapter = {
              title: `発明の章：「${inv.name}」の誕生`,
              prose: `${spark}、${livingHero.name}はついに「${inv.name}」を世に送り出した。${inv.desc}`,
              rivalFootnote: `${rName(ctx)}の記録：「${livingHero.name}の発明一つで、我が国の十年計画がすべて書き直しになった。」`,
            };
          }
          return out;
        },
      };
    },
  },
  {
    id: 'inv_imaginary_device',
    weight: (ctx) => (ctx.nation.genre === 'fantasy' || ctx.nation.genre === 'scifi' ? 2.4 : 1.7),
    build: (ctx) => {
      const inv = pick(IMAGINARY_INVENTIONS, ctx.rng);
      const inventor = ctx.livingHero ? `${ctx.livingHero.name}` : pick(INVENTOR_ARCHETYPES, ctx.rng);
      const spark = pick(INVENTOR_SPARKS, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'invention',
        title: `【幻想発明】${ctx.nation.name}、奇想機構「${inv.name}」を実用化！`,
        description: `${city}の${inventor}が、${spark}常識を超えた幻想機構「${inv.name}」（${inv.domain}）を完成させた。${inv.desc}`,
        importance: 3,
        tags: [...inv.tags, inv.domain, city],
        involveRival: true,
        involveHero: Boolean(ctx.livingHero),
        dualNote: {
          leftLabel: `発明者・${ctx.nation.name}の誇り`,
          leftText: `「夢想家と笑われた構想が、今ここに動いている！ 『${inv.name}』が文明の限界を塗り替えるのだ！」`,
          rightLabel: `${rName(ctx)}の驚愕と警戒`,
          rightText: `「お伽話のような装置を本当に作り上げるとは……${ctx.nation.name}の工房には一体何が隠されているのか！」`,
        },
        effect: { color: '#2f7c78', label: `奇想発明`, kind: 'star', radius: 66 },
        apply: ({ nation, livingHero }) => {
          if (inv.effectStat === 'magic') nation.magicLevel = clampStat(nation.magicLevel + 26);
          else if (inv.effectStat === 'tech') nation.techLevel = clampStat(nation.techLevel + 24);
          else if (inv.effectStat === 'military') nation.militaryPower = clampStat(nation.militaryPower + 22);
          else nation.cultureLevel = clampStat(nation.cultureLevel + 24);

          const out: EventOutcomeDelta = {};
          if (livingHero) {
            out.heroFameDelta = 14;
            out.heroChapter = {
              title: `奇想の章：「${inv.name}」の完成`,
              prose: `${livingHero.name}が世に問うた「${inv.name}」は、科学と幻想の境界を打ち破った。公開実演の日、${city}の空は歓声に揺れたという。`,
              rivalFootnote: `${rName(ctx)}の密偵報告：「実物を目撃したが、原理がまるで理解できぬ。恐ろしい天才だ。」`,
            };
          }
          return out;
        },
      };
    },
  },
  {
    id: 'inv_world_expo_patent_war',
    build: (ctx) => {
      const rival = rName(ctx);
      const isExpo = ctx.rng() < 0.55;
      return {
        category: 'invention',
        title: isExpo
          ? `【万国発明博覧会】${ctx.nation.name}の${ctx.capitalName}で世紀の大博覧会が開幕！`
          : `【特許・技術戦争】${ctx.nation.name}と${rival}が新発明の優先権を巡り激突！`,
        description: isExpo
          ? `大陸中から最新の機械・魔導具・建築模型・珍味が一堂に会する「万国発明博覧会」が${ctx.capitalName}で開催。百万人を超える来場者が未来の息吹に熱狂した。`
          : `ほぼ同時期に発表された画期的装置の特許権と発明者の名誉を巡り、${ctx.nation.name}と${rival}の学会が泥沼の論戦と技術者引き抜き合戦を繰り広げた。`,
        importance: 2,
        tags: ['発明', isExpo ? '万国博覧会' : '特許紛争', '技術革新'],
        involveRival: true,
        dualNote: {
          leftLabel: isExpo ? '博覧会事務局の挨拶' : `${ctx.nation.name}特許庁の主張`,
          leftText: isExpo
            ? `「戦場ではなく展示館で知恵を競おう！ すべての発明は人類共通の希望の灯だ！」`
            : `「我が国の試作機の方が三ヶ月早い！ ${rival}の発表は明らかな産業スパイによる模倣だ！」`,
          rightLabel: isExpo ? `${rival}パビリオンの対抗心` : `${rival}学会の反論`,
          rightText: isExpo
            ? `「素晴らしい祭典だ。だが最優秀金賞だけは絶対に我が国の展示品が持ち帰ってみせる！」`
            : `「独立同時発見の歴史を知らぬのか！ むしろ完成度では我が国の機構が遥かに上だ！」`,
        },
        effect: { color: '#1f7a7a', label: isExpo ? '万国博覧会' : '特許戦争', kind: isExpo ? 'golden' : 'ripple', radius: 60 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.cultureLevel = clampStat(nation.cultureLevel + 14);
          nation.economyLevel = clampStat(nation.economyLevel + (isExpo ? 14 : 6));
          if (isExpo) {
            nation.politicsLevel = clampStat(nation.politicsLevel + 8);
            nation.stability = clampStab(nation.stability + 8);
          }
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 12. INTERSTATE RESTRUCTURING: UNIFICATION, SCHISM, STRUGGLE & ALLIANCE
  //     (国家の統合・国家の分裂・国家間の闘争・国家間の同盟)
  // --------------------------------------------------------------------------
  {
    id: 'state_unification_federation',
    weight: (ctx) => {
      if (ctx.inCrisis || ctx.aliveNationCount < 4) return 0;
      const partner = ctx.ally ?? ctx.neighbor;
      if (!partner || !partner.alive || partner.id === ctx.nation.id) return 0;
      return ctx.ally ? 1.35 : 0.65;
    },
    build: (ctx) => {
      const partner = ctx.ally ?? ctx.neighbor!;
      const treaty = pick(UNIFICATION_TREATIES, ctx.rng);
      const thirdParty = otherRivalName(ctx, partner.id);
      return {
        category: 'diplomacy',
        title: `【国家の統合】${ctx.nation.name}と${partner.name}、「${treaty}」により歴史的合邦！`,
        description: `長年の経済交流と安全保障協力を経て、${ctx.nation.name}と${partner.name}の両議会が「${treaty}」を批准。両国は単一の連邦体制へ統合され、大陸の勢力図が一挙に塗り替わった。`,
        importance: 3,
        tags: ['国家統合', '合邦', '連邦', '外交', treaty, ctx.nation.name, partner.name],
        involveAlly: Boolean(ctx.ally),
        involveNeighbor: !ctx.ally,
        dualNote: {
          leftLabel: `${ctx.nation.name}統合議会の宣言`,
          leftText: `「分断の時代は終わった！ ${partner.name}の叡智と領土を迎え入れ、誰にも揺るがぬ大連邦を築く！」`,
          rightLabel: `${partner.name}旧都・${thirdParty}の反応`,
          rightText: `「自治権は本当に守られるのかと案じる声もある。一方${thirdParty}は『大陸の均衡が崩れた』と激しく警戒している。」`,
        },
        effect: { color: '#2e6f4e', label: '国家統合・合邦！', kind: 'golden', radius: 74 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 16);
          nation.economyLevel = clampStat(nation.economyLevel + 14);
          nation.stability = clampStab(nation.stability + 6);
          nation.cultureLevel = clampStat(nation.cultureLevel + 14);
          return { unifyWithNationId: partner.id };
        },
      };
    },
  },
  {
    id: 'state_unification_annexation',
    weight: (ctx) => {
      if (ctx.inCrisis || ctx.aliveNationCount < 4) return 0;
      const target = ctx.neighbor;
      if (!target || !target.alive || target.id === ctx.nation.id) return 0;
      return ctx.nation.territoryCount > target.territoryCount * 1.15 ? 0.95 : 0.35;
    },
    build: (ctx) => {
      const target = ctx.neighbor!;
      const thirdParty = otherRivalName(ctx, target.id);
      return {
        category: 'diplomacy',
        title: `【国家の統合】${ctx.nation.name}、保護条約により${target.name}を編入統合！`,
        description: `財政難と外患に揺れていた${target.name}が、強大な隣国${ctx.nation.name}の保護・統合案を受諾。無血のまま全領土と諸都市が${ctx.nation.name}の版図へ組み込まれた。`,
        importance: 3,
        tags: ['国家統合', '保護領編入', '覇権', '地政学', ctx.nation.name, target.name],
        involveNeighbor: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}宰相府の声明`,
          leftText: `「混乱する${target.name}の民へ平和と秩序をもたらす歴史的責務を果たした。新たな州として厚遇する。」`,
          rightLabel: `${target.name}市民・${thirdParty}の評`,
          rightText: `「事実上の併合ではないか！ ${thirdParty}の外交団は『次は我が国が狙われる』と危機感を露わにした。」`,
        },
        effect: { color: '#4a6b82', label: '国家編入統合', kind: 'coalition', radius: 70 },
        apply: ({ nation }) => {
          nation.militaryPower = clampStat(nation.militaryPower + 10);
          nation.politicsLevel = clampStat(nation.politicsLevel + 10);
          nation.economyLevel = clampStat(nation.economyLevel + 8);
          nation.stability = clampStab(nation.stability - 4);
          return { unifyWithNationId: target.id };
        },
      };
    },
  },
  {
    id: 'state_schism_independence',
    weight: (ctx) => {
      if (ctx.aliveNationCount >= 10 || ctx.nation.territoryCount < 260) return 0;
      const instabilityBoost = ctx.nation.stability < 52 ? 1.6 : 0.9;
      const polFactor = Math.max(0.55, 1.25 - (ctx.nation.politicsLevel / 600) * 0.7);
      const sizeBoost = ctx.nation.territoryCount > 700 ? 1.45 : 1.0;
      return instabilityBoost * polFactor * sizeBoost;
    },
    build: (ctx) => {
      const cause = pick(SCHISM_CAUSES, ctx.rng);
      const violent = ctx.rng() < 0.52;
      return {
        category: 'revolution_decline',
        title: violent
          ? `【国家の分裂】${ctx.nation.name}、${cause}から内戦・分離独立へ！`
          : `【国家の分裂】${ctx.nation.name}で連邦解体協議が成立し辺境地域が独立`,
        description: `${cause}がついに臨界点を超え、${ctx.nation.name}の広大な版図から辺境諸州が離脱を宣言。${violent ? '国境線では早くも武力衝突が始まり、' : '平和的ながら痛みを伴う領土分割が行われ、'}大陸に新たな主権国家が誕生した。`,
        importance: 3,
        tags: ['国家分裂', '分離独立', violent ? '独立戦争' : '連邦解体', '内政危機', ctx.nation.name],
        dualNote: {
          leftLabel: `${ctx.nation.name}中央政府の声明`,
          leftText: violent
            ? `「国土の統一を砕く反逆は断じて認めぬ！ 離反州は必ずや祖国の旗の下へ連れ戻す！」`
            : `「無理な中央集権より対等な分立を選ぶ苦渋の決断だ。願わくば良き隣人でありたい。」`,
          rightLabel: '独立派臨時政府の宣言',
          rightText: violent
            ? `「中央の搾取と傲慢は終わった！ 今日よりこの大地は我ら自身の法と誇りで治める！」`
            : `「長年の自治の悲願がついに叶った。独自の文化と交易路を自らの手で切り拓いてみせる！」`,
        },
        effect: { color: '#9e3a2e', label: '国家分裂・独立！', kind: violent ? 'battle' : 'ripple', radius: 72 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel - (violent ? 16 : 8));
          nation.economyLevel = clampStat(nation.economyLevel - (violent ? 12 : 6));
          nation.stability = clampStab(nation.stability - (violent ? 14 : 8));
          if (violent) nation.eraStatus = '戦乱';
          return {
            triggerSchism: true,
            suppressDefaultSchismEvent: true,
            schismWar: violent,
          };
        },
      };
    },
  },
  {
    id: 'state_interstate_struggle',
    weight: (ctx) => {
      if (ctx.inCrisis) return 0;
      const target = ctx.rival ?? ctx.neighbor;
      if (!target || !target.alive || target.id === ctx.nation.id) return 0;
      return 1.5;
    },
    build: (ctx) => {
      const target = ctx.rival ?? ctx.neighbor!;
      const flashpoint = pick(STRUGGLE_FLASHPOINTS, ctx.rng);
      const fullWar = ctx.rng() < 0.58;
      return {
        category: 'war',
        title: fullWar
          ? `【国家間の闘争】${ctx.nation.name}と${target.name}、「${flashpoint}」を巡り武力激突！`
          : `【国家間の闘争】${ctx.nation.name}・${target.name}間で国境覇権争いが激化`,
        description: `大陸の要衝である「${flashpoint}」の支配権を巡り、${ctx.nation.name}と${target.name}の対立が全面化。${fullWar ? '正規軍と艦隊が国境地帯で激しく交戦し、領土線が大きく動いた。' : '諜報戦・関税報復・国境小競り合いが相次ぎ、大陸全体に緊張が走っている。'}`,
        importance: 3,
        tags: ['国家間闘争', '覇権争い', fullWar ? '開戦' : '国境紛争', flashpoint, ctx.nation.name, target.name],
        involveRival: Boolean(ctx.rival),
        involveNeighbor: !ctx.rival,
        dualNote: {
          leftLabel: `${ctx.nation.name}軍令部の主張`,
          leftText: `「${flashpoint}は歴史的にも我が国の生命線だ。${target.name}の挑発を断固として撃退する！」`,
          rightLabel: `${target.name}政府の反論`,
          rightText: `「侵略の口実を捏造しているのは${ctx.nation.name}だ！ 領土の一寸たりとも譲り渡すものか！」`,
        },
        effect: { color: '#a63429', label: fullWar ? '国家間激突！' : '国境闘争', kind: 'battle', radius: 68 },
        apply: ({ nation }) => {
          nation.militaryPower = clampStat(nation.militaryPower + 8);
          nation.economyLevel = clampStat(nation.economyLevel - (fullWar ? 8 : 4));
          return {
            borderSkirmish: { targetId: target.id, cells: fullWar ? 18 : 10, setWar: fullWar },
          };
        },
      };
    },
  },
  {
    id: 'state_interstate_alliance',
    weight: (ctx) => {
      const target = ctx.neighbor ?? ctx.rival;
      if (!target || !target.alive || target.id === ctx.nation.id) return 0;
      const rel = ctx.nation.relations[target.id];
      return rel === 'ally' ? 0.45 : 1.55;
    },
    build: (ctx) => {
      const target = ctx.neighbor ?? ctx.rival!;
      const pact = pick(ALLIANCE_PACTS, ctx.rng);
      const thirdParty = otherRivalName(ctx, target.id);
      const wasEnemy = ctx.nation.relations[target.id] === 'war' || ctx.nation.relations[target.id] === 'rival';
      return {
        category: 'diplomacy',
        title: wasEnemy
          ? `【国家間の同盟】宿敵だった${ctx.nation.name}と${target.name}、「${pact.name}」で電撃和解！`
          : `【国家間の同盟】${ctx.nation.name}と${target.name}、「${pact.name}」を締結！`,
        description: `${wasEnemy ? '長年の対立を乗り越えた歴史的和解の場として、' : '相互の繁栄と安全を盤石にすべく、'}${ctx.nation.name}と${target.name}の首脳が「${pact.name}」に調印。軍事・学術・通商の多層的な連携が始動した。`,
        importance: 3,
        tags: ['国家間同盟', '同盟', '外交', pact.name, ctx.nation.name, target.name],
        involveNeighbor: Boolean(ctx.neighbor),
        involveRival: !ctx.neighbor,
        dualNote: {
          leftLabel: `${ctx.nation.name}・${target.name}共同声明`,
          leftText: `「二国の知恵と盾を重ねれば、いかなる嵐も乗り越えられる。今日より我らは揺るぎなき盟友だ！」`,
          rightLabel: `${thirdParty}外務省の警戒`,
          rightText: `「${ctx.nation.name}と${target.name}が手を結んだか……二正面の圧力に備え、我が国も新たな同盟相手を探さねば。」`,
        },
        effect: { color: '#2f7c78', label: '国家間同盟締結', kind: 'coalition', radius: 66 },
        apply: () => ({
          alliancePact: { targetId: target.id, statBoost: pact.stat },
        }),
      };
    },
  },

  // --------------------------------------------------------------------------
  // 13. GENETIC ENGINEERING (遺伝子工学)
  // --------------------------------------------------------------------------
  {
    id: 'bio_gene_crop_medicine',
    weight: (ctx) => (ctx.year > 1100 || ctx.nation.genre === 'scifi' ? 1.55 : 0.85),
    build: (ctx) => {
      const topic = pick(GENETIC_ENGINEERING_TOPICS, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'science_magic',
        title: `【遺伝子工学】${ctx.nation.name}、「${topic.name}」の実用化に成功！`,
        description: `${city}の生命工学研究所が精密ゲノム編集技術を確立し、「${topic.name}」（${topic.domain}）を発表。食糧危機や難病の克服へ向け、生命の設計図を書き換える新時代が開幕した。`,
        importance: 3,
        tags: ['遺伝子工学', '生命科学', 'ゲノム編集', topic.domain],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}生命科学研究院`,
          leftText: `「飢えと遺伝病を過去のものにする大跳躍だ！ 生命の文法を読み解いた今、未来は我らの手にある！」`,
          rightLabel: `${rName(ctx)}の倫理評議会`,
          rightText: `「自然の領域に踏み込み過ぎた技術だ……だが、このまま遅れを取れば食糧と医療で完全に従属させられる。」`,
        },
        effect: { color: '#2c688a', label: '遺伝子工学革新', kind: 'star', radius: 62 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 24);
          nation.stability = clampStab(nation.stability + 6);
          return { popFactor: 1.11 };
        },
      };
    },
  },
  {
    id: 'bio_gene_synthetic_life',
    weight: (ctx) => (ctx.nation.genre === 'scifi' ? 1.7 : 1.05),
    build: (ctx) => {
      const creation = pick(
        ['プラスチックと重金属を分解する人工微生物', '記憶を塩基配列へ保存する生体DNA図書館', '極寒地でも育つ人工光合成ドーム林', '古代の絶滅巨鳥を復元した生体生態園'],
        ctx.rng
      );
      return {
        category: 'evolution',
        title: `【遺伝子工学・合成生命】${ctx.nation.name}で「${creation}」が誕生！`,
        description: `既存生物の改良を超え、ゼロから遺伝子回路を設計する合成生物学が${ctx.capitalName}で開花。「${creation}」が稼働を始め、環境再生と情報保存の常識を覆した。`,
        importance: 2,
        tags: ['遺伝子工学', '合成生物学', '人工生命', 'バイオテクノロジー'],
        dualNote: {
          leftLabel: '主任遺伝子技師の談話',
          leftText: `「細胞は世界最古で最も精巧なナノマシンだ。我々はその設計言語をようやく使いこなせるようになった。」`,
          rightLabel: '生態学者・保守派の警告',
          rightText: `「人工設計された生命が野外へ逃げ出したらどう生態系が変わるか、誰にも完全には予測できぬのだぞ。」`,
        },
        effect: { color: '#3e7a48', label: '合成生命誕生', kind: 'golden', radius: 58 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 20);
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          return { popFactor: 1.06 };
        },
      };
    },
  },
  {
    id: 'bio_gene_ethics_crisis',
    build: (ctx) => {
      const issue = pick(['デザイナーベビーを巡る生命倫理大論争', 'クローン技術規制と人権憲章の制定', '改変作物の種子特許を巡る農民抗議'], ctx.rng);
      return {
        category: 'science_magic',
        title: `【遺伝子工学・倫理危機】${ctx.nation.name}で「${issue}」が勃発`,
        description: `急速に発展した遺伝子工学が社会秩序へ波及し、${ctx.capitalName}の議会と広場は「${issue}」を巡る激しい討論に包まれた。結果として世界初の国際生命倫理ガイドラインが起草された。`,
        importance: 2,
        tags: ['遺伝子工学', '生命倫理', 'バイオ法', '社会論争'],
        dualNote: {
          leftLabel: '推進派科学者の主張',
          leftText: `「恐怖から研究を止めれば、救えるはずの命を見殺しにすることになる。規制は進歩を殺さぬ範囲に留めよ！」`,
          rightLabel: '市民・宗教団体の訴え',
          rightText: `「人の命や作物の種を企業の設計図と特許で支配する社会など、断じて認めるわけにはいかない！」`,
        },
        effect: { color: '#6d437a', label: '生命倫理憲章', kind: 'ripple', radius: 54 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.cultureLevel = clampStat(nation.cultureLevel + 14);
          nation.stability = clampStab(nation.stability - 4);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 14. MAGICAL BIOLOGY (魔法生物学)
  // --------------------------------------------------------------------------
  {
    id: 'magbio_mana_ecosystem',
    weight: (ctx) => (ctx.nation.genre === 'fantasy' ? 1.85 : 1.05),
    build: (ctx) => {
      const creature = pick(MAGICAL_BIOLOGY_CREATURES, ctx.rng);
      return {
        category: 'evolution',
        title: `【魔法生物学】${ctx.nation.name}の${ctx.biomeLabel}で${creature.name}を育成確立！`,
        description: `魔力代謝と生態系を統合研究する魔法生物学者たちが、${creature.name}の共生育成法を確立。${creature.effect}。`,
        importance: 3,
        tags: ['魔法生物学', '魔導生態系', '共生生物', 'ファンタジー科学'],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}王立魔導博物院`,
          leftText: `「魔力と生命は別々のものではない。大地の竜脈と生き物の呼吸を繋ぐことこそ真の魔法生物学だ！」`,
          rightLabel: `${rName(ctx)}の自然哲学者`,
          rightText: `「${ctx.nation.name}の生態系全体が魔力を帯びて要塞化しつつある。密かに胞子と研究記録を入手せよ。」`,
        },
        effect: { color: '#7d4b8a', label: '魔法生物学突破', kind: 'golden', radius: 62 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 24);
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          return { popFactor: 1.08 };
        },
      };
    },
  },
  {
    id: 'magbio_chimera_homunculus',
    weight: (ctx) => (ctx.nation.genre === 'fantasy' || ctx.nation.genre === 'scifi' ? 1.5 : 0.9),
    build: (ctx) => {
      const specimen = pick(
        ['薬草と鉱石の性質を併せ持つ結晶錬金植物', '凍土の輸送を担う耐寒キメラ駄獣', '魔力回路を神経網に宿す精霊ホムンクルス', '深海の圧力をものともしない発光人魚型使い魔'],
        ctx.rng
      );
      return {
        category: 'science_magic',
        title: `【魔法生物学・生体錬成】${ctx.nation.name}、「${specimen}」の創生に成功`,
        description: `${ctx.capitalName}の魔導生命工房にて、錬金術と発生生物学を融合させた「${specimen}」が誕生。産業と防衛への応用が期待される一方、異端視する声も上がっている。`,
        importance: 2,
        tags: ['魔法生物学', 'ホムンクルス', 'キメラ', '生体錬成'],
        dualNote: {
          leftLabel: '魔導生命工房長の自負',
          leftText: `「神話の霊獣を待つ時代は終わった。我らの手で自然と調和する新たな伴侶種を育むのだ！」`,
          rightLabel: `${rName(ctx)}の異端審問評議会`,
          rightText: `「禁断の生体錬成に手を染めたか……万が一暴走すれば大陸全土の生態系が脅かされるぞ！」`,
        },
        effect: { color: '#6d437a', label: '魔導生体錬成', kind: 'star', radius: 58 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 22);
          nation.techLevel = clampStat(nation.techLevel + 10);
          nation.stability = clampStab(nation.stability - 4);
          return {};
        },
      };
    },
  },
  {
    id: 'magbio_arcane_symbiosis',
    build: (ctx) => {
      const medicine = pick(
        ['魔力抗体を用いた「呪詛・疫病同時ワクチン」', '精霊樹液による欠損組織の高速再生医療', '竜血の酵素構造を応用した極限環境適応薬'],
        ctx.rng
      );
      return {
        category: 'science_magic',
        title: `【魔法生物学・医療】${ctx.nation.name}、${medicine}を実用化！`,
        description: `魔法生物学と臨床医学の共同研究から、${medicine}が誕生した。不治の病や魔力枯渇症に苦しんでいた民衆の救命率が劇的に向上し、周辺国からも患者と留学生が殺到している。`,
        importance: 2,
        tags: ['魔法生物学', '魔導医療', '再生医療', '生命科学'],
        dualNote: {
          leftLabel: '施療院総長の言葉',
          leftText: `「科学のメスと精霊の癒やしが手を取り合ったとき、かつて奇跡と呼ばれた治癒が日常となった。」`,
          rightLabel: `${rName(ctx)}の医師団`,
          rightText: `「我が国にも共同診療所を招致すべきだ。病の前には国境も宗派も無意味である。」`,
        },
        effect: { color: '#3e7a48', label: '魔導医療革命', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 16);
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.stability = clampStab(nation.stability + 8);
          return { popFactor: 1.1 };
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 15. AEROSPACE & SPACE ENGINEERING (宇宙工学)
  // --------------------------------------------------------------------------
  {
    id: 'space_orbital_satellite_probe',
    weight: (ctx) => (ctx.year > 1600 || ctx.nation.genre === 'scifi' ? 1.7 : 0.75),
    build: (ctx) => {
      const proj = pick(AEROSPACE_PROJECTS, ctx.rng);
      const lead = ctx.livingHero ? `${ctx.livingHero.name}が指揮する` : `${ctx.nation.name}宇宙工学局の`;
      return {
        category: 'science_magic',
        title: `【宇宙工学の快挙】${ctx.nation.name}、「${proj.name}」を打ち上げ成功！`,
        description: `${lead}プロジェクトチームが重力圏の壁を突破し、「${proj.name}」の投入に成功。${proj.desc}`,
        importance: 3,
        tags: ['宇宙工学', '航空宇宙', 'ロケット', '軌道開発', proj.name],
        involveRival: true,
        involveHero: Boolean(ctx.livingHero),
        dualNote: {
          leftLabel: `${ctx.nation.name}宇宙管制室の歓声`,
          leftText: `「軌道投入を確認！ ついに我らの文明はゆりかごたる大地を離れ、星々の海へ一歩を踏み出した！」`,
          rightLabel: `${rName(ctx)}の衝撃`,
          rightText: `「夜空を横切る${ctx.nation.name}の人工の星を見上げながら、我が国の技師たちは直ちに宇宙開発競争への参戦を誓った。」`,
        },
        effect: { color: '#2c688a', label: '宇宙工学突破！', kind: 'star', radius: 68 },
        apply: ({ nation, livingHero }) => {
          nation.techLevel = clampStat(nation.techLevel + 28);
          nation.cultureLevel = clampStat(nation.cultureLevel + 16);
          return livingHero
            ? {
                heroFameDelta: 14,
                heroChapter: {
                  title: `星海の章：「${proj.name}」の飛翔`,
                  prose: `${livingHero.name}の執念と精密計算が結実し、「${proj.name}」は轟音とともに蒼穹を貫いた。${proj.desc}`,
                  rivalFootnote: `${rName(ctx)}の新聞：「${livingHero.name}の名は空の彼方まで刻まれた。我らも負けてはいられぬ。」`,
                },
              }
            : {};
        },
      };
    },
  },
  {
    id: 'space_elevator_colony',
    weight: (ctx) => (ctx.year > 2200 || ctx.nation.genre === 'scifi' ? 1.55 : 0.6),
    build: (ctx) => {
      const mega = pick(
        ['静止軌道宇宙ステーション「蒼穹の灯台」', '月面恒久研究基地「セレネ第一区」', '小惑星資源採掘ドック', '大陸間弾道旅客・成層圏シャトル網'],
        ctx.rng
      );
      return {
        category: 'invention',
        title: `【宇宙工学・大計画】${ctx.nation.name}、「${mega}」の運用を開始！`,
        description: `超耐熱合金と精密軌道制御工学の粋を集めた「${mega}」が稼働を開始。無重力環境での新素材製造と全地球規模の観測網が、${ctx.nation.name}を新時代の盟主へ押し上げた。`,
        importance: 3,
        tags: ['宇宙工学', '宇宙ステーション', '軌道産業', '超技術'],
        involveRival: true,
        dualNote: {
          leftLabel: '宇宙開発庁長官の演説',
          leftText: `「資源の限界は地上だけの話だ。宇宙の無限のエネルギーと空間が、すべての民の未来を拓く！」`,
          rightLabel: `${rName(ctx)}の安保会議`,
          rightText: `「宇宙拠点は平和利用の顔をした究極の高地（ハイグラウンド）だ。国際宇宙条約の締結を急がねば！」`,
        },
        effect: { color: '#1f7a7a', label: '軌道拠点稼働', kind: 'golden', radius: 66 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 26);
          nation.militaryPower = clampStat(nation.militaryPower + 12);
          nation.stability = clampStab(nation.stability + 8);
          return {};
        },
      };
    },
  },
  {
    id: 'space_arcane_celestial_ship',
    weight: (ctx) => (ctx.nation.genre === 'fantasy' || ctx.nation.genre === 'scifi' ? 1.5 : 0.8),
    build: (ctx) => {
      const vessel = pick(
        ['星図羅針盤を備えた成層圏エーテル帆船', '重力波共鳴による星間通信天文台', '高高度太陽熱飛行船と気象観測衛星網'],
        ctx.rng
      );
      return {
        category: 'science_magic',
        title: `【幻想宇宙工学】${ctx.nation.name}、「${vessel}」で天球の彼方を観測`,
        description: `天文学・推進工学・魔導結晶を融合させた「${vessel}」が${ctx.capitalName}の山頂基地から稼働。雲海の上から大陸と外宇宙の星雲を鮮明に捉え、宇宙工学と神秘学の架け橋となった。`,
        importance: 2,
        tags: ['宇宙工学', '天球航法', '星間観測', '航空宇宙'],
        dualNote: {
          leftLabel: '天球技師団の記録',
          leftText: `「青く丸い故郷の大地を空の果てから眺めた瞬間、戦いの小ささと世界の美しさに涙が溢れた。」`,
          rightLabel: '伝統天文学派の驚嘆',
          rightText: `「机上の星図ではなく、実際に天の海へ乗り出して測量する時代が来るとは！」`,
        },
        effect: { color: '#435e8a', label: '天球航法確立', kind: 'star', radius: 60 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 18);
          nation.magicLevel = clampStat(nation.magicLevel + 14);
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 16. WEAPONS ENGINEERING (兵器工学)
  // --------------------------------------------------------------------------
  {
    id: 'weap_tactical_innovation',
    weight: () => 1.45,
    build: (ctx) => {
      const tech = pick(WEAPONS_TECHS, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'invention',
        title: `【兵器工学】${ctx.nation.name}の${city}工廠、「${tech.name}」を開発！`,
        description: `${city}の国立兵器工廠が材料力学と精密加工の粋を結集し、「${tech.name}」を制式採用。${tech.desc}`,
        importance: 3,
        tags: ['兵器工学', '軍事技術', '防衛革新', tech.name],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}兵器開発局長`,
          leftText: `「圧倒的な抑止力こそ平和を守る最良の盾だ。『${tech.name}』の前にはいかなる侵略も砕け散る！」`,
          rightLabel: `${rName(ctx)}の軍備委員会`,
          rightText: `「${ctx.nation.name}の新兵器は脅威だ！ 直ちに装甲強化と対抗兵器の研究予算を三倍へ引き上げよ！」`,
        },
        effect: { color: '#a63429', label: '新兵器開発！', kind: 'battle', radius: 64 },
        apply: ({ nation }) => {
          nation.militaryPower = clampStat(nation.militaryPower + 26);
          nation.techLevel = clampStat(nation.techLevel + 16);
          return {};
        },
      };
    },
  },
  {
    id: 'weap_arcane_scifi_superweapon',
    weight: (ctx) => (ctx.nation.genre === 'fantasy' || ctx.nation.genre === 'scifi' ? 1.55 : 0.85),
    build: (ctx) => {
      const device =
        ctx.nation.genre === 'fantasy'
          ? pick(['大結界破砕用・共鳴竜脈攻城砲', '自律迎撃ルーン浮遊盾群', '霧を操る幻影艦隊投射機'], ctx.rng)
          : pick(['高出力光学レーザー防空塔', '自律協調ドローン偵察・迎撃艦隊', '電磁パルス無力化シールド'], ctx.rng);
      return {
        category: 'war',
        title: `【先端兵器工学】${ctx.nation.name}、次世代防衛機構「${device}」を配備`,
        description: `従来の火器や剣戟の概念を根底から覆す「${device}」が${ctx.nation.name}の国境要塞へ配備された。軍事ドクトリンの大転換に伴い、周辺諸国との間で熾烈な技術競争が始まった。`,
        importance: 2,
        tags: ['兵器工学', '先端兵器', '軍拡競争', '抑止力'],
        involveRival: true,
        dualNote: {
          leftLabel: '防衛技術院の報告',
          leftText: `「兵士の犠牲を最小限に抑えつつ国境を鉄壁にする――これこそ現代兵器工学の到達点である。」`,
          rightLabel: `${rName(ctx)}の戦略分析官`,
          rightText: `「非対称な兵器格差は危険な誤算を招く。対抗手段が整うまで正面衝突は避けるべきだ。」`,
        },
        effect: { color: '#8a2b5a', label: '先端兵器配備', kind: 'star', radius: 60 },
        apply: ({ nation }) => {
          nation.militaryPower = clampStat(nation.militaryPower + 22);
          if (nation.genre === 'fantasy') nation.magicLevel = clampStat(nation.magicLevel + 14);
          else nation.techLevel = clampStat(nation.techLevel + 16);
          return {};
        },
      };
    },
  },
  {
    id: 'weap_arms_control_treaty',
    weight: (ctx) => (ctx.rival ? 1.3 : 0.6),
    build: (ctx) => {
      const rival = rName(ctx);
      const success = ctx.rng() < 0.6;
      return {
        category: 'diplomacy',
        title: success
          ? `【兵器工学・軍縮】${ctx.nation.name}と${rival}、非人道兵器制限条約を締結！`
          : `【兵器工学・軍拡】${ctx.nation.name}と${rival}の間で建艦・新型兵器開発競争が過熱`,
        description: success
          ? `破壊力が極限に達した兵器工学への危機感から、${ctx.nation.name}と${rival}が国際軍縮会議を開催。民間人保護と特定大量破壊兵器の禁止を謳う歴史的条約が成立した。`
          : `互いに相手の新型兵器を恐れた${ctx.nation.name}と${rival}が、国家予算の過半を兵器工学へ注ぎ込む「安全保障のジレンマ」へ突入。国庫を圧迫しつつも関連技術が急伸した。`,
        importance: 2,
        tags: ['兵器工学', success ? '軍縮条約' : '軍拡競争', '国際法', '安全保障'],
        involveRival: true,
        dualNote: {
          leftLabel: success ? `${ctx.nation.name}和平代表団` : `${ctx.nation.name}軍務省`,
          leftText: success
            ? `「技術が破滅を生む前に、理性の手綱を握るのだ。この条約は未来の子どもたちへの約束である。」`
            : `「${rival}が開発を止めぬ限り、我々も歩みを止めるわけにはいかぬ。優位こそ最大の安全だ。」`,
          rightLabel: success ? `${rival}代表の応答` : `${rival}の財務官`,
          rightText: success
            ? `「完全な信頼は遠くとも、共倒れを防ぐ規則だけは守らねばならぬ。相互査察を受け入れよう。」`
            : `「大砲と装甲艦を増やすたびに民のパンが薄くなる……この終わらぬ競争を誰が止められるのか。」`,
        },
        effect: {
          color: success ? '#2f7c78' : '#a63429',
          label: success ? '軍縮条約成立' : '兵器開発競争',
          kind: success ? 'coalition' : 'battle',
          radius: 58,
        },
        apply: ({ nation, rival: rv }) => {
          if (success) {
            nation.stability = clampStab(nation.stability + 10);
            nation.cultureLevel = clampStat(nation.cultureLevel + 12);
            if (rv && rv.alive && nation.relations[rv.id] === 'rival') {
              return { relationShift: { targetId: rv.id, next: 'trade' } };
            }
          } else {
            nation.militaryPower = clampStat(nation.militaryPower + 18);
            nation.techLevel = clampStat(nation.techLevel + 14);
            nation.stability = clampStab(nation.stability - 8);
          }
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 17. LITERATURE (文学)
  // --------------------------------------------------------------------------
  {
    id: 'lit_epic_masterpiece',
    weight: () => 1.45,
    build: (ctx) => {
      const work = pick(LITERATURE_WORKS, ctx.rng);
      const author = ctx.livingHero ? `${ctx.livingHero.name}` : `市井の無名作家`;
      return {
        category: 'academia_culture',
        title: `【文学の不朽作】${ctx.nation.name}で${work.title}が刊行され大陸を席巻！`,
        description: `${ctx.capitalName}の${author}が世に送り出した${work.title}（${work.style}）が、瞬く間に万人の心を捉えた。${work.desc}`,
        importance: 3,
        tags: ['文学', '文芸', work.style, '名作'],
        involveHero: Boolean(ctx.livingHero),
        dualNote: {
          leftLabel: '文芸評論家の激賞',
          leftText: `「言葉がこれほど深く魂を震わせるとは！ 『${work.title}』は千年の後まで読み継がれる国の宝だ。」`,
          rightLabel: `${rName(ctx)}の書店街`,
          rightText: `「敵国の作品だというのに海賊版まで飛ぶように売れている……言葉の力は国境を越えてしまうものだ。」`,
        },
        effect: { color: '#8a528a', label: '不朽の名作誕生', kind: 'golden', radius: 60 },
        apply: ({ nation, livingHero }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 24);
          nation.stability = clampStab(nation.stability + 8);
          return livingHero
            ? {
                heroFameDelta: 12,
                heroChapter: {
                  title: `文芸の章：${work.title}`,
                  prose: `${livingHero.name}が書き上げた${work.title}は、${nation.name}のみならず隣国の民の心までも揺さぶった。${work.desc}`,
                  rivalFootnote: `${rName(ctx)}の書評：「政治的には相容れぬ相手だが、この一冊の美しさだけは認めざるを得ない。」`,
                },
              }
            : {};
        },
      };
    },
  },
  {
    id: 'lit_print_salon_movement',
    build: (ctx) => {
      const movement = pick(
        ['大衆新聞の連載小説ブーム', 'ロマン主義・自然讃歌の詩壇運動', '異国語古典の大翻訳ルネサンス', '女性作家と市民サロン文学の開花'],
        ctx.rng
      );
      const city = cityOrCap(ctx);
      return {
        category: 'religion_art',
        title: `【文学運動】${ctx.nation.name}の${city}で「${movement}」が花開く`,
        description: `珈琲館と貸本屋が軒を連ねる${city}から「${movement}」が全国へ波及。識字率と出版文化が飛躍的に高まり、言葉と物語が市民の連帯を育んだ。`,
        importance: 2,
        tags: ['文学', '出版文化', '文芸サロン', movement],
        dualNote: {
          leftLabel: `${city}文芸サロンの熱気`,
          leftText: `「毎週の連載の続きを待つため、港の労働者も貴婦人も同じ新聞を囲んで語り合っている！」`,
          rightLabel: '厳格な古典学者のぼやき',
          rightText: `「近頃の通俗小説とやらは感傷的過ぎる……とはいえ、若者が本を読むようになったのは悪くない。」`,
        },
        effect: { color: '#b5862e', label: '文学ルネサンス', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 20);
          nation.stability = clampStab(nation.stability + 6);
          return {};
        },
      };
    },
  },
  {
    id: 'lit_banned_satire_underground',
    build: (ctx) => {
      const book = pick(['『仮面王朝の滑稽譚』', '『禁じられた星図の詩集』', '『地下印刷所の告発小説』'], ctx.rng);
      return {
        category: 'academia_culture',
        title: `【文学・禁書騒動】${ctx.nation.name}で風刺文学${book}が発禁処分――逆に空前の大流行！`,
        description: `権力の奢りと戦乱の愚かさを鋭く描いた${book}を宮廷が発禁にしたところ、かえって市民の好奇心に火がつき、手写本と地下印刷版が${ctx.capitalName}中で密かに回し読みされる現象が起きた。`,
        importance: 2,
        tags: ['文学', '風刺文学', '禁書', '言論の自由'],
        involveRival: true,
        dualNote: {
          leftLabel: '匿名作家の序文',
          leftText: `「書物を焼くことはできても、人々が覚えた物語と笑い声まで焼き消すことはできない。」`,
          rightLabel: `${ctx.nation.name}検閲局の苦悩`,
          rightText: `「押収すればするほど値打ちが上がり、挙げ句に${rName(ctx)}の印刷所まで増刷して逆輸入してくる始末だ！」`,
        },
        effect: { color: '#b06d27', label: '禁書ベストセラー', kind: 'ripple', radius: 54 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 18);
          nation.stability = clampStab(nation.stability - 5);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 18. HISTORIOGRAPHY & HISTORY (歴史学)
  // --------------------------------------------------------------------------
  {
    id: 'hist_grand_chronicle_compilation',
    weight: () => 1.4,
    build: (ctx) => {
      const theme = pick(HISTORIOGRAPHY_THEMES, ctx.rng);
      return {
        category: 'academia_culture',
        title: `【歴史学の金字塔】${ctx.nation.name}で${theme.title}が完成！`,
        description: `${ctx.capitalName}の国立史料編纂所が半世紀の歳月をかけて${theme.title}（${theme.focus}）を刊行。${theme.desc}`,
        importance: 3,
        tags: ['歴史学', '史料批判', '年代記編纂', theme.focus],
        dualNote: {
          leftLabel: '編纂主任歴史家の序言',
          leftText: `「過去を美化するだけの記録は鏡にならない。過ちも栄光も一次史料のまま残してこそ、未来の指針となる。」`,
          rightLabel: `${rName(ctx)}の宮廷史官`,
          rightText: `「${ctx.nation.name}の新しい歴史記述は驚くほど緻密だ。我が国の正史も古文書から見直さねば信用を失う。」`,
        },
        effect: { color: '#435e8a', label: '大史書完成', kind: 'golden', radius: 60 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 22);
          nation.stability = clampStab(nation.stability + 10);
          return {};
        },
      };
    },
  },
  {
    id: 'hist_revisionist_debate',
    weight: (ctx) => (ctx.rival ? 1.4 : 0.7),
    build: (ctx) => {
      const rival = rName(ctx);
      const joint = ctx.rng() < 0.55;
      return {
        category: 'academia_culture',
        title: joint
          ? `【歴史学・共同研究】${ctx.nation.name}と${rival}、古代戦史の「国際共同歴史教科書」を編纂！`
          : `【歴史学論争】建国神話と古戦場の解釈を巡り${ctx.nation.name}と${rival}の学会が大激論`,
        description: joint
          ? `数百年前の戦役を巡り対立してきた${ctx.nation.name}と${rival}の歴史学者たちが、双方の古文書を持ち寄って共同検証を実施。異なる視点を併記する画期的な共通史書を発表した。`
          : `新たに発見された古代外交書簡の解釈を巡り、${ctx.nation.name}と${rival}の歴史学会が新聞紙上で激しい論戦を展開。歴史認識が現代外交を揺さぶる一大テーマとなった。`,
        importance: 2,
        tags: ['歴史学', joint ? '共同史書' : '歴史論争', '二面史観', '古文書'],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}歴史学会`,
          leftText: joint
            ? `「勝者の物語と敗者の物語を並べて読むことで、初めて歴史の立体的な姿が浮かび上がるのだ。」`
            : `「出土した書簡の印章は本物であり、我が国の領有権の歴史的正当性が裏付けられた！」`,
          rightLabel: `${rival}歴史学会`,
          rightText: joint
            ? `「痛みのある過去を直視した共同作業だった。だが互いの視点を知ったことで、無益な憎悪は確実に薄らいだ。」`
            : `「都合のよい断片だけを切り取った恣意的な解釈だ！ 我が国の古文書館の記録を突きつけて反論する！」`,
        },
        effect: {
          color: joint ? '#2f7c78' : '#8c5322',
          label: joint ? '共同歴史編纂' : '歴史解釈論争',
          kind: joint ? 'coalition' : 'ripple',
          radius: 56,
        },
        apply: ({ nation, rival: rv }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 16);
          if (joint) {
            nation.politicsLevel = clampStat(nation.politicsLevel + 10);
            nation.stability = clampStab(nation.stability + 7);
            if (rv && rv.alive && nation.relations[rv.id] === 'rival') {
              return { relationShift: { targetId: rv.id, next: 'trade' } };
            }
          }
          return {};
        },
      };
    },
  },
  {
    id: 'hist_oral_microhistory_museum',
    build: (ctx) => {
      const city = cityOrCap(ctx);
      return {
        category: 'academia_culture',
        title: `【歴史学・アーカイブ】${ctx.nation.name}の${city}に「万民歴史公文書館」が開館`,
        description: `王朝の公式記録だけでなく、商家の出納帳・旅人の日記・庶民の口述記録まで網羅的に保存する公開公文書館が${city}に誕生。誰もが歴史を検証できる開かれた知の殿堂となった。`,
        importance: 2,
        tags: ['歴史学', '公文書館', 'アーカイブ', '社会史'],
        dualNote: {
          leftLabel: '初代館長の理念',
          leftText: `「歴史を権力者だけの独占物にしない。すべての市民が一次史料に触れられる社会こそ成熟した文明だ。」`,
          rightLabel: '古文書収集家の喜び',
          rightText: `「蔵の奥で朽ちかけていた曽祖父の航海日誌が、今や大陸の気候変動を解き明かす一級史料になった！」`,
        },
        effect: { color: '#435e8a', label: '公文書館開館', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 16);
          nation.techLevel = clampStat(nation.techLevel + 8);
          nation.politicsLevel = clampStat(nation.politicsLevel + 8);
          nation.stability = clampStab(nation.stability + 6);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 19. POLITICAL SCIENCE (政治学)
  // --------------------------------------------------------------------------
  {
    id: 'polsci_treatise_statecraft',
    weight: () => 1.45,
    build: (ctx) => {
      const theory = pick(POLITICAL_SCIENCE_THEORIES, ctx.rng);
      const scholar = ctx.livingHero ? `${ctx.livingHero.name}` : `政治思想家`;
      return {
        category: 'economy_politics',
        title: `【政治学の名著】${ctx.nation.name}の${scholar}、${theory.title}を発表！`,
        description: `${ctx.capitalName}の学院から発表された${theory.title}（${theory.school}）が大陸の政治思想を一新した。${theory.desc}`,
        importance: 3,
        tags: ['政治学', '政治思想', theory.school, '統治論'],
        involveHero: Boolean(ctx.livingHero),
        dualNote: {
          leftLabel: `${ctx.nation.name}政治学院の評`,
          leftText: `「経験と勘に頼っていた統治を、再現可能な制度設計と法理の科学へと高めた画期的業績だ！」`,
          rightLabel: `${rName(ctx)}の宮廷顧問`,
          rightText: `「${theory.title}は危険なほど説得力がある。自国の統治機構にも密かに取り入れておかねば。」`,
        },
        effect: { color: '#2b6e58', label: '政治学革新', kind: 'golden', radius: 60 },
        apply: ({ nation, livingHero }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 24);
          nation.cultureLevel = clampStat(nation.cultureLevel + 20);
          nation.stability = clampStab(nation.stability + 12);
          return livingHero
            ? {
                heroFameDelta: 12,
                heroChapter: {
                  title: `経世の章：${theory.title}`,
                  prose: `${livingHero.name}が著した${theory.title}は、各国の議会と宮廷で激しい議論を巻き起こした。${theory.desc}`,
                  rivalFootnote: `${rName(ctx)}の記録：「一本のペンが十万の兵より深く国の形を変えてしまった。」`,
                },
              }
            : {};
        },
      };
    },
  },
  {
    id: 'polsci_geopolitics_diplomacy_school',
    build: (ctx) => {
      const academy = pick(
        ['王立国際関係・外交官学院', '比較憲法・制度設計研究所', '大陸平和紛争仲裁センター'],
        ctx.rng
      );
      return {
        category: 'economy_politics',
        title: `【政治学・制度設計】${ctx.nation.name}、「${academy}」を創設`,
        description: `戦争回避・同盟維持・経済制裁の効果を体系的に研究する「${academy}」が${ctx.capitalName}に設立された。若き外交官と政策研究者が集い、多国間協調の新たなルールを模索している。`,
        importance: 2,
        tags: ['政治学', '国際関係論', '外交学', '制度設計'],
        involveRival: true,
        dualNote: {
          leftLabel: `${academy}学長の挨拶`,
          leftText: `「誤解と猜疑が戦争を生むならば、透明な交渉技術と制度こそが最も確かな平和装置となる。」`,
          rightLabel: `${rName(ctx)}の外交官`,
          rightText: `「${ctx.nation.name}が国際会議のルール作りを主導しようとしている。我が国も留学生と研究員を派遣せねば。」`,
        },
        effect: { color: '#4a6b82', label: '政治外交学院', kind: 'coalition', radius: 56 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 20);
          nation.economyLevel = clampStat(nation.economyLevel + 8);
          nation.cultureLevel = clampStat(nation.cultureLevel + 16);
          nation.stability = clampStab(nation.stability + 9);
          return {};
        },
      };
    },
  },
  {
    id: 'polsci_ideological_manifesto',
    build: (ctx) => {
      const debate = pick(
        ['中央集権か地方分権連邦制か', '技術官僚（テクノクラート）統治か市民抽選議会か', '自由放任市場か福祉国家再分配か'],
        ctx.rng
      );
      return {
        category: 'economy_politics',
        title: `【政治学大論争】${ctx.nation.name}で「${debate}」を巡る国民的討論会`,
        description: `時代の転換期を迎えた${ctx.nation.name}で、「${debate}」を主題とする公開政治討論が全国の広場と議会で展開。新たな政党制と市民参加の仕組みが鍛え上げられた。`,
        importance: 2,
        tags: ['政治学', '公共政策', '民主主義', '統治モデル'],
        dualNote: {
          leftLabel: '改革派政治学者の主張',
          leftText: `「古い制度に新しい時代は収まらない。実験的な自治と公開討論こそ社会をアップデートする力だ！」`,
          rightLabel: '漸進主義派の反論',
          rightText: `「急進的な理想論は往々にして混乱を招く。数百年機能してきた制度の知恵を軽んじてはならぬ。」`,
        },
        effect: { color: '#2b6e58', label: '政治制度論争', kind: 'ripple', radius: 54 },
        apply: ({ nation }) => {
          nation.politicsLevel = clampStat(nation.politicsLevel + 18);
          nation.economyLevel = clampStat(nation.economyLevel + 6);
          nation.cultureLevel = clampStat(nation.cultureLevel + 14);
          nation.stability = clampStab(nation.stability + 6);
          nation.techLevel = clampStat(nation.techLevel + 6);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // 20. ASIAN, MESOAMERICAN/ANDEAN & UNDERSEA/ABYSSAL CIVILIZATION EVENTS (Post-800)
  // --------------------------------------------------------------------------
  {
    id: 'civ_asian_imperial_exam_porcelain',
    weight: (ctx) =>
      ctx.nation.archetypeId === 'celestial_dynasty' || ctx.nation.archetypeId === 'monsoon_thalassocracy' ? 2.2 : 1.15,
    build: (ctx) => {
      const feat = pick(
        [
          {
            title: '科挙登用制度と律令・大運河の整備',
            desc: '血統ではなく経書・詩文・算術の試験で官僚を選ぶ登用制度と大河運河網が完成し、文治と商業の繁栄が数世紀の礎となった。',
            cat: 'economy_politics' as const,
            tag: '律令・科挙',
          },
          {
            title: '青磁・白磁の秘窯と茶・絹の宝船大艦隊',
            desc: '玉のように透き通る青磁器・最高級茶葉・絹織物を満載した多層帆の宝船艦隊が季節風に乗って出航し、万国の港市を熱狂させた。',
            cat: 'industry_secondary' as const,
            tag: '青磁・宝船交易',
          },
          {
            title: '水運渾天儀と太陰太陽暦の大改暦',
            desc: '水力で自動回転する精密な青銅渾天儀が都の天文台に据えられ、日食予測と農事暦の精度が大陸最高峰へ達した。',
            cat: 'academia_culture' as const,
            tag: '渾天儀・天文学',
          },
          {
            title: '陰陽調和哲学と木造五重楼閣の建築黄金期',
            desc: '釘を一本も使わぬ精緻な木組技術で地震に耐える重層楼閣が建ち並び、自然と調和する東方美学が大陸中へ広がった。',
            cat: 'religion_art' as const,
            tag: '東方建築・哲学',
          },
        ],
        ctx.rng
      );
      return {
        category: feat.cat,
        title: `【東方文明の精華】${ctx.nation.name}、「${feat.title}」を成し遂げる！`,
        description: `${ctx.capitalName}を中心に${feat.desc}`,
        importance: 3,
        tags: ['東方文明', feat.tag, '学術・産業', ctx.nation.name],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}翰林院の記録`,
          leftText: '「礼楽と技芸、そして季節風を味方につけた交易こそ、永世の繁栄をもたらす道である。」',
          rightLabel: `${rName(ctx)}の使節報告`,
          rightText: `「${ctx.nation.name}の青磁と絹、そして整然たる官僚制度には舌を巻いた。我が国も学ばねばなるまい。」`,
        },
        effect: { color: '#2f7c78', label: feat.tag, kind: 'golden', radius: 60 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 18);
          nation.techLevel = clampStat(nation.techLevel + 14);
          if (feat.cat === 'economy_politics') {
            nation.politicsLevel = clampStat(nation.politicsLevel + 16);
            nation.economyLevel = clampStat(nation.economyLevel + 12);
          } else if (feat.cat === 'industry_secondary') {
            nation.economyLevel = clampStat(nation.economyLevel + 16);
          }
          nation.stability = clampStab(nation.stability + 8);
          return { popFactor: 1.05 };
        },
      };
    },
  },
  {
    id: 'civ_mesoamerican_pyramid_quipu_terrace',
    weight: (ctx) =>
      ctx.nation.archetypeId === 'jade_pyramid_league' || ctx.nation.archetypeId === 'condor_terrace_empire' ? 2.2 : 1.15,
    build: (ctx) => {
      const feat = pick(
        [
          {
            title: '密林の大階段ピラミッド天文台と長期暦の完成',
            desc: '春分・冬至の太陽光が神殿の階段を正確に貫く巨石ピラミッドと、数千年先の金星周期まで計算する精密暦体系が完成した。',
            cat: 'academia_culture' as const,
            tag: '階段ピラミッド・長期暦',
          },
          {
            title: '雲上石積み棚田網と「結縄（キープ）」帝国統計制度',
            desc: '標高差ごとに異なる作物を育てる壮大な段々畑と、色紐の結び目で全土の人口・備蓄・税を管理する結縄通信網が山岳帝国を一つに結んだ。',
            cat: 'industry_primary' as const,
            tag: '棚田農業・結縄統計',
          },
          {
            title: '黒曜石・翡翠・黄金の王都工芸ギルドと球戯大祭',
            desc: '緻密な翡翠モザイクと黄金細工が都を飾り、神殿広場では諸都市の威信を懸けた神聖球戯大会が盛大に催された。',
            cat: 'religion_art' as const,
            tag: '翡翠・黒曜石・黄金工芸',
          },
          {
            title: '水上浮島農園（チナンパ）と山岳吊り橋駅伝路',
            desc: '湖上に築いた肥沃な人工浮島農園と、断崖絶壁を結ぶ繊維大吊り橋の飛脚網が、驚異的な食糧生産と情報伝達を実現した。',
            cat: 'industry_tertiary' as const,
            tag: '浮島農園・山岳駅伝',
          },
        ],
        ctx.rng
      );
      return {
        category: feat.cat,
        title: `【太陽と密林の偉業】${ctx.nation.name}、「${feat.title}」を実現！`,
        description: `${ctx.capitalName}の民と技師たちの手で、${feat.desc}`,
        importance: 3,
        tags: ['中南米・アンデス風', feat.tag, '天文・建築', ctx.nation.name],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}太陽神殿の星官`,
          leftText: '「石を積み、結縄を編み、星と太陽の周期に寄り添うことこそ、大地と調和する文明の極みだ。」',
          rightLabel: `${rName(ctx)}の驚嘆`,
          rightText: `「険しい密林と高山の只中に、これほど精密な暦と食糧網を築き上げるとは信じがたい！」`,
        },
        effect: { color: '#b58428', label: feat.tag, kind: 'golden', radius: 60 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 18);
          nation.techLevel = clampStat(nation.techLevel + 14);
          if (feat.cat === 'industry_primary' || feat.cat === 'industry_tertiary') {
            nation.economyLevel = clampStat(nation.economyLevel + 14);
            nation.politicsLevel = clampStat(nation.politicsLevel + 10);
          }
          nation.stability = clampStab(nation.stability + 7);
          return { popFactor: 1.06 };
        },
      };
    },
  },
  {
    id: 'civ_abyssal_coral_citadel_biolum',
    weight: (ctx) =>
      ctx.nation.archetypeId === 'coral_abyssal_dominion' || ctx.nation.archetypeId === 'luminescent_trench_conclave'
        ? 2.3
        : 1.1,
    build: (ctx) => {
      const feat = pick(
        [
          {
            title: '生きた発光珊瑚城塞と深海熱水エネルギー網',
            desc: '沿岸の海溝へ伸びる生体発光珊瑚の巨大城塞が完成。深海熱水噴出孔の熱と生体発光エネルギーが昼夜を問わず都を蒼白く照らし始めた。',
            cat: 'science_magic' as const,
            tag: '珊瑚城塞・生体発光',
          },
          {
            title: '大洋海流ハイウェイと真珠・螺鈿貝殻工芸の隆盛',
            desc: '深層海流の速度を活かした潜水交易船と、虹色に輝く真珠・貝殻工芸のギルドが発展し、大陸沿岸の富を瞬く間に結びつけた。',
            cat: 'industry_tertiary' as const,
            tag: '海流交易・真珠工芸',
          },
          {
            title: '海溝巨獣（リヴァイアサン）との共生盟約と音波通信網',
            desc: '水中に響く低周波の聖歌と共鳴装置によって深海の巨獣群と意思を通わせ、外洋航路の護衛と広域音波通信網が確立された。',
            cat: 'evolution' as const,
            tag: '深海巨獣共生・音波網',
          },
          {
            title: '両棲民との海陸条約と潮汐発電水門都市',
            desc: '陸の民と水棲の民が干満差を活かした潮汐水門都市で協働する歴史的条約を締結。海と陸の知識が融合する新文化が開花した。',
            cat: 'diplomacy' as const,
            tag: '海陸共生・潮汐都市',
          },
        ],
        ctx.rng
      );
      return {
        category: feat.cat,
        title: `【蒼海・深淵の躍進】${ctx.nation.name}、「${feat.title}」を確立！`,
        description: `${cityOrCap(ctx)}の沿岸と深海を繋ぐ壮大な試みとして、${feat.desc}`,
        importance: 3,
        tags: ['海底・深海文明', feat.tag, '潮汐・海溝', ctx.nation.name],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}潮汐評議会`,
          leftText: '「陸地だけが世界のすべてではない。海溝の底にこそ無限の光と潮流の力が眠っているのだ！」',
          rightLabel: `${rName(ctx)}の海事学者`,
          rightText: `「波の下から響く${ctx.nation.name}の蒼い光と音波には畏敬を覚える。海の時代は我らの想像を超えている。」`,
        },
        effect: { color: '#2f6c8a', label: feat.tag, kind: 'golden', radius: 60 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 16);
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          if (feat.cat === 'industry_tertiary') {
            nation.economyLevel = clampStat(nation.economyLevel + 16);
          } else if (feat.cat === 'diplomacy') {
            nation.politicsLevel = clampStat(nation.politicsLevel + 14);
            nation.economyLevel = clampStat(nation.economyLevel + 10);
          }
          return { popFactor: 1.05 };
        },
      };
    },
  },
  // --- Russian-inspired (白夜・タイガ・ツァーリ・ボヤール・クレムリン風城塞・バレエ・冬将軍) ---
  {
    id: 'russian_taiga_chronicle',
    weight: (ctx) =>
      ctx.nation.archetypeId === 'taiga_tsardom'
        ? 2.4
        : ctx.biome === 'forest' || ctx.biome === 'snow_peak' || ctx.biome === 'plains'
          ? 1.1
          : 0.55,
    build: (ctx) => {
      const feat = pick(
        [
          {
            title: '白夜祭とクレムリン風円蓋城塞の落成',
            desc: '陽の沈まぬ白夜の空のもと、極彩色の玉ねぎ型円蓋を戴くクレムリン風大城塞が落成。鐘楼の響きと民衆の祝祭が北方全土を包み込んだ。',
            cat: 'academia_culture' as const,
            tag: 'クレムリン風城塞・白夜',
          },
          {
            title: '宮廷バレエと白鳥交響楽団の創設',
            desc: 'ツァーリ宮廷の庇護のもと、優美な舞踊「宮廷バレエ」と重厚な交響楽団が誕生。雪国の冬を忘れるほどの芸術の熱狂が大陸諸国へ広まった。',
            cat: 'academia_culture' as const,
            tag: '宮廷バレエ・芸術',
          },
          {
            title: '冬将軍の厳冬防衛線とボヤール会議の結束',
            desc: '凍てつく寒波「冬将軍」を逆手に取った縦深防衛戦略をボヤール会議が採択。厳冬のタイガと雪原を味方につけた鉄壁の守りが隣国を畏怖させた。',
            cat: 'war' as const,
            tag: '冬将軍・ボヤール結束',
          },
          {
            title: '広大なタイガ開拓と毛皮・琥珀の大交易路',
            desc: '果てしない針葉樹林タイガの奥地へ丸太の砦と河川航路を切り拓き、極上の毛皮と琥珀を運ぶ北方交易網が国庫を大きく潤した。',
            cat: 'industry_tertiary' as const,
            tag: 'タイガ開拓・北方交易',
          },
        ],
        ctx.rng
      );
      return {
        category: feat.cat,
        title: `【北方・白夜の躍進】${ctx.nation.name}、「${feat.title}」を達成！`,
        description: `${cityOrCap(ctx)}を中心に広がる北方文化の粋として、${feat.desc}`,
        importance: 3,
        tags: ['北方・白夜文明', 'ロシア風文化', feat.tag, ctx.nation.name],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}ツァーリ宮廷`,
          leftText: '「厳冬とタイガを恐れる者に北方の覇権はない。白夜の鐘と芸術こそ我らの誇りである！」',
          rightLabel: `${rName(ctx)}の駐在武官`,
          rightText: `「${ctx.nation.name}の冬将軍を味方にする防衛網と荘厳なバレエ文化、その底力には脱帽するほかない。」`,
        },
        effect: { color: '#4c5c96', label: feat.tag, kind: 'golden', radius: 60 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 16);
          nation.militaryPower = clampStat(nation.militaryPower + 14);
          nation.politicsLevel = clampStat(nation.politicsLevel + 10);
          if (feat.cat === 'industry_tertiary') {
            nation.economyLevel = clampStat(nation.economyLevel + 18);
          } else if (feat.cat === 'war') {
            nation.militaryPower = clampStat(nation.militaryPower + 12);
          }
          return { popFactor: 1.04 };
        },
      };
    },
  },
  // --- Middle Eastern-inspired (スルタン・キャラバンサライ・星辰天文学・バザール・オアシス・幾何学装飾) ---
  {
    id: 'middle_east_oasis_chronicle',
    weight: (ctx) =>
      ctx.nation.archetypeId === 'oasis_sultanate' || ctx.nation.archetypeId === 'sun_dynasty'
        ? 2.4
        : ctx.biome === 'desert' || ctx.biome === 'fertile_basin'
          ? 1.15
          : 0.6,
    build: (ctx) => {
      const feat = pick(
        [
          {
            title: '大キャラバンサライと万国大バザールの開業',
            desc: '砂漠のオアシス街道沿いに壮麗な隊商宿「キャラバンサライ」と屋根付き大バザールを整備。絨毯・香油・書物を携えた万国の商隊が昼夜を問わず賑わった。',
            cat: 'industry_tertiary' as const,
            tag: 'キャラバンサライ・バザール',
          },
          {
            title: '星辰天文学と精密アストロラーベの完成',
            desc: 'スルタンの庇護する大天文台にて、星々の運行を寸分違わず測る星辰天文学と真鍮製アストロラーベが完成。航海術と暦学が一挙に飛躍した。',
            cat: 'science_magic' as const,
            tag: '星辰天文学・精密観測',
          },
          {
            title: '砂漠のオアシス地下水道網の開通',
            desc: '遠方の山麓から蒸発を防いで清流を導く地下水道網が開通し、灼熱の砂漠の只中に果実と薔薇が咲き誇る緑豊かなオアシス庭園都市が誕生した。',
            cat: 'growth' as const,
            tag: 'オアシス地下水道',
          },
          {
            title: '幾何学装飾の大回廊と知恵の館の写本翻訳',
            desc: '無限の対称美を描く幾何学モザイク装飾で彩られた大書庫にて、世界中の学術書を集めて翻訳・注釈する大事業が実を結び、知の黄金時代が訪れた。',
            cat: 'academia_culture' as const,
            tag: '幾何学装飾・写本翻訳',
          },
        ],
        ctx.rng
      );
      return {
        category: feat.cat,
        title: `【星砂・隊商の繁栄】${ctx.nation.name}、「${feat.title}」を実現！`,
        description: `${cityOrCap(ctx)}のオアシスと星夜が育んだ叡智として、${feat.desc}`,
        importance: 3,
        tags: ['砂漠・オアシス文明', '中東風文化', feat.tag, ctx.nation.name],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}スルタン評議会`,
          leftText: '「砂の海を渡る隊商に安息の宿と星図を。知恵と交易が集う都こそ真の楽園である！」',
          rightLabel: `${rName(ctx)}の隊商長`,
          rightText: `「${ctx.nation.name}のバザールには世界中から稀覯本と香油が集まり、夜空の観測技術まで一流だ。」`,
        },
        effect: { color: '#b58428', label: feat.tag, kind: 'golden', radius: 60 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 16);
          nation.economyLevel = clampStat(nation.economyLevel + 16);
          nation.cultureLevel = clampStat(nation.cultureLevel + 14);
          if (feat.cat === 'science_magic') {
            nation.magicLevel = clampStat(nation.magicLevel + 10);
          }
          return { popFactor: 1.05 };
        },
      };
    },
  },
  // --- Indian & Pakistani-inspired (マハラジャ・ラージャ・チャトラ・香辛料交易・叙事詩・ゼロの概念・モンスーン灌漑) ---
  {
    id: 'indopak_monsoon_chronicle',
    weight: (ctx) =>
      ctx.nation.archetypeId === 'monsoon_maharaja'
        ? 2.4
        : ctx.biome === 'fertile_basin' || ctx.biome === 'forest' || ctx.biome === 'coast'
          ? 1.1
          : 0.55,
    build: (ctx) => {
      const feat = pick(
        [
          {
            title: '「零の概念」と十進法数学の体系化',
            desc: '王立学堂の数学者たちが「零（ゼロ）の概念」と位取り記数法を体系化。天文計算から香辛料交易の会計まであらゆる計算に革命をもたらした。',
            cat: 'science_magic' as const,
            tag: 'ゼロの概念・数学革新',
          },
          {
            title: 'モンスーン大灌漑と幾何学階段井戸の完成',
            desc: '季節風がもたらす豪雨を一滴も逃さず蓄えるモンスーン大灌漑網と壮麗な階段井戸が完成。乾季の農村まで潤し、空前の大豊作を実現した。',
            cat: 'growth' as const,
            tag: 'モンスーン灌漑・階段井戸',
          },
          {
            title: 'マハラジャの香辛料大船団とラージャ交易市',
            desc: 'マハラジャと地方ラージャ諸侯が協調し、胡椒・カルダモン・更紗を積んだ香辛料大交易船団を派遣。黄金のチャトラが翻る港市に莫大な富が流れ込んだ。',
            cat: 'industry_tertiary' as const,
            tag: '香辛料交易・チャトラ',
          },
          {
            title: '万行の大叙事詩編纂と宮廷古典舞踊の開花',
            desc: '英雄と神々の物語を謳う壮大な叙事詩が宮廷で編纂され、繊細な指先と打楽器が響く古典舞踊とともに民衆の心を深く結びつけた。',
            cat: 'academia_culture' as const,
            tag: '大叙事詩・宮廷文化',
          },
        ],
        ctx.rng
      );
      return {
        category: feat.cat,
        title: `【大河・季節風の開花】${ctx.nation.name}、「${feat.title}」を成し遂げる！`,
        description: `${cityOrCap(ctx)}の豊かな大河と季節風のもと、${feat.desc}`,
        importance: 3,
        tags: ['大河・季節風文明', 'インド・パキスタン風文化', feat.tag, ctx.nation.name],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}マハラジャ宮廷`,
          leftText: '「零から無限を生み出す知恵と、季節風が運ぶ香辛料の恵み。黄金のチャトラのもと万民よ栄えよ！」',
          rightLabel: `${rName(ctx)}の交易使節`,
          rightText: `「${ctx.nation.name}の数学と階段井戸の美しさ、そして香り立つ香辛料の品揃えはまさに世界の宝庫だ。」`,
        },
        effect: { color: '#b85f30', label: feat.tag, kind: 'golden', radius: 60 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 16);
          nation.economyLevel = clampStat(nation.economyLevel + 16);
          nation.techLevel = clampStat(nation.techLevel + 14);
          if (feat.cat === 'growth') {
            nation.stability = clampStab(nation.stability + 8);
          }
          return { popFactor: 1.05 };
        },
      };
    },
  },
];

// ============================================================================
// Public Combinatorial Selector (with anti-repetition memory)
// ============================================================================

const ALL_EVENT_BLUEPRINTS: EventBlueprint[] = [
  ...EVENT_BLUEPRINTS,
  ...INDUSTRY_EVENT_BLUEPRINTS,
];

export function generateExpandedEvent(
  ctx: EventGenContext,
  recentTemplateIds: string[]
): GeneratedProceduralEvent {
  // During the Mythic Age & Dawn of Humanity (Year 0 to randomized 500-800), suppress advanced/modern events
  // and draw exclusively from the rudimentary discovery, superstition, and mythic legend pool.
  const dawnEndYear = ctx.mythicDawnEndYear ?? MYTHIC_DAWN_END_YEAR;
  if (ctx.year < dawnEndYear) {
    return generateMythicDawnEvent(ctx, recentTemplateIds);
  }

  // Compute context-sensitive weights and exclude zero-weight (ineligible) blueprints
  const eligible = ALL_EVENT_BLUEPRINTS.map((bp) => ({
    bp,
    weight: bp.weight ? bp.weight(ctx) : 1.0,
  })).filter((entry) => entry.weight > 0);

  const fresh = eligible.filter((entry) => !recentTemplateIds.includes(entry.bp.id));
  const pool = fresh.length > 0 ? fresh : eligible.length > 0 ? eligible : [{ bp: ALL_EVENT_BLUEPRINTS[0], weight: 1 }];

  let totalWeight = 0;
  for (const entry of pool) {
    totalWeight += entry.weight;
  }

  let r = ctx.rng() * totalWeight;
  let chosen = pool[pool.length - 1].bp;
  for (const entry of pool) {
    r -= entry.weight;
    if (r <= 0) {
      chosen = entry.bp;
      break;
    }
  }

  const built = chosen.build(ctx);
  return {
    templateId: chosen.id,
    ...built,
  };
}

export function generateIndustryEvent(
  ctx: EventGenContext,
  sector?: IndustrySector,
  recentTemplateIds: string[] = []
): GeneratedProceduralEvent {
  const chosen = pickIndustryBlueprintBySector(ctx, sector, recentTemplateIds);
  const built = chosen.build(ctx);
  return {
    templateId: chosen.id,
    ...built,
  };
}
