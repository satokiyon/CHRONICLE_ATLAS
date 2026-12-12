import { GREAT_PERSON_CLASS_LABELS, type CivArchetype, type HeroRoleCategory } from './types';

export const CIV_ARCHETYPES: CivArchetype[] = [
  // Historical-inspired (original fictional)
  {
    id: 'river_empire',
    label: '大河古代帝国',
    genre: 'historical',
    iconKind: 'capital',
    preferredBiomes: ['fertile_basin', 'plains'],
    expansionBias: 1.2,
    techBias: 1.0,
    magicBias: 0.4,
    cultureBias: 1.3,
    militaryBias: 1.1,
    economyBias: 1.25,
    politicsBias: 1.35,
    nameSuffixes: ['帝国', '王朝', '大公国', '統治領'],
    mottoList: ['大河の恵みは永遠に', '黄金の稲穂と法のもとに', '万民を照らす太陽の都'],
  },
  {
    id: 'maritime_republic',
    label: '海洋交易共和国',
    genre: 'historical',
    iconKind: 'capital',
    preferredBiomes: ['coast', 'fertile_basin'],
    expansionBias: 1.05,
    techBias: 1.25,
    magicBias: 0.45,
    cultureBias: 1.35,
    militaryBias: 0.9,
    economyBias: 1.5,
    politicsBias: 1.3,
    nameSuffixes: ['共和国', '商都同盟', '自由海港', '評議領'],
    mottoList: ['風と帆が富を運ぶ', '海図の果てまで交易を', '自由なる港、開かれし知'],
  },
  {
    id: 'steppe_confederacy',
    label: '草原騎馬連盟',
    genre: 'historical',
    iconKind: 'capital',
    preferredBiomes: ['plains', 'hills'],
    expansionBias: 1.35,
    techBias: 0.85,
    magicBias: 0.5,
    cultureBias: 0.95,
    militaryBias: 1.4,
    economyBias: 0.9,
    politicsBias: 0.95,
    nameSuffixes: ['騎馬連盟', '大汗国', '草原部族連合', '蒼天領'],
    mottoList: ['蒼き空と地平を駆ける', '蹄の響きが国境を描く', '風のように速く、山のように揺るがず'],
  },
  {
    id: 'sun_dynasty',
    label: '砂漠太陽王朝',
    genre: 'historical',
    iconKind: 'capital',
    preferredBiomes: ['desert', 'fertile_basin'],
    expansionBias: 1.0,
    techBias: 1.1,
    magicBias: 0.75,
    cultureBias: 1.3,
    militaryBias: 1.0,
    economyBias: 1.2,
    politicsBias: 1.15,
    nameSuffixes: ['太陽王朝', '砂塵王国', 'オアシス首長国', '金砂帝国'],
    mottoList: ['砂の海を統べる不滅の陽', '星を読み、水を尊ぶ', '黄金の塔は天を衝く'],
  },
  // Fantasy (original fictional)
  {
    id: 'sylvan_kingdom',
    label: '翡翠の森の精霊国',
    genre: 'fantasy',
    iconKind: 'fantasy',
    preferredBiomes: ['forest', 'fertile_basin'],
    expansionBias: 0.9,
    techBias: 0.75,
    magicBias: 1.45,
    cultureBias: 1.4,
    militaryBias: 0.95,
    economyBias: 0.95,
    politicsBias: 1.1,
    nameSuffixes: ['精霊王国', '翠樹領', '森の聖域', '月影王領'],
    mottoList: ['古樹のささやきと共に', '星露と魔法が森を護る', '万年の緑は朽ちず'],
  },
  {
    id: 'arcane_spire',
    label: '秘術尖塔の賢者領',
    genre: 'fantasy',
    iconKind: 'fantasy',
    preferredBiomes: ['fertile_basin', 'hills', 'plains'],
    expansionBias: 0.95,
    techBias: 1.15,
    magicBias: 1.55,
    cultureBias: 1.25,
    militaryBias: 1.05,
    economyBias: 1.05,
    politicsBias: 1.15,
    nameSuffixes: ['魔導院領', '秘術連邦', '星詠み公国', '尖塔評議会'],
    mottoList: ['真理は魔力の彼方に', '星辰の理を解き明かす', '知恵こそ至高の杖'],
  },
  {
    id: 'deep_forge',
    label: '山岳地底の鍛冶連邦',
    genre: 'fantasy',
    iconKind: 'capital',
    preferredBiomes: ['hills', 'mountain', 'fertile_basin'],
    expansionBias: 0.9,
    techBias: 1.35,
    magicBias: 1.0,
    cultureBias: 1.05,
    militaryBias: 1.3,
    economyBias: 1.35,
    politicsBias: 1.1,
    nameSuffixes: ['鍛冶連邦', '岩窟王国', '鉄床公国', '鉱脈同盟'],
    mottoList: ['不滅の炉火、揺るがぬ誓い', '山脈の心臓を打ち鳴らせ', '鋼とルーンに栄光あれ'],
  },
  {
    id: 'leyline_order',
    label: '竜脈の聖騎士王国',
    genre: 'fantasy',
    iconKind: 'fantasy',
    preferredBiomes: ['plains', 'fertile_basin', 'hills'],
    expansionBias: 1.15,
    techBias: 0.9,
    magicBias: 1.2,
    cultureBias: 1.15,
    militaryBias: 1.35,
    economyBias: 1.0,
    politicsBias: 1.25,
    nameSuffixes: ['聖騎士王国', '竜脈帝国', '白銀王領', '誓約連邦'],
    mottoList: ['大地の脈動を剣に宿す', '誉れ高き盾は民を護る', '光と竜脈の加護あれ'],
  },
  // Asian-inspired (East / South / Southeast Asian original fictional)
  {
    id: 'celestial_dynasty',
    label: '大河律令王朝',
    genre: 'historical',
    iconKind: 'capital',
    preferredBiomes: ['fertile_basin', 'plains', 'forest'],
    expansionBias: 1.15,
    techBias: 1.2,
    magicBias: 0.65,
    cultureBias: 1.45,
    militaryBias: 1.05,
    economyBias: 1.3,
    politicsBias: 1.45,
    nameSuffixes: ['王朝', '皇国', '都護府', '中興朝'],
    mottoList: ['天命と礼楽は大河の如く', '絹と茶と星暦が万民を潤す', '文治と調和の永世王朝'],
  },
  {
    id: 'monsoon_thalassocracy',
    label: '季節風島嶼王国',
    genre: 'historical',
    iconKind: 'capital',
    preferredBiomes: ['coast', 'forest', 'fertile_basin'],
    expansionBias: 1.05,
    techBias: 1.15,
    magicBias: 0.75,
    cultureBias: 1.35,
    militaryBias: 1.0,
    economyBias: 1.45,
    politicsBias: 1.15,
    nameSuffixes: ['島嶼王国', '海商朝', '南洋連邦', '宝船領'],
    mottoList: ['季節風に乗せて万国を結ぶ', '香辛料と青磁が海を渡る', '潮と星を読む南洋の宝船'],
  },
  // Mesoamerican & South American-inspired (original fictional)
  {
    id: 'jade_pyramid_league',
    label: '密林階段神殿連盟',
    genre: 'historical',
    iconKind: 'fantasy',
    preferredBiomes: ['forest', 'fertile_basin', 'coast'],
    expansionBias: 1.0,
    techBias: 1.15,
    magicBias: 1.1,
    cultureBias: 1.4,
    militaryBias: 1.15,
    economyBias: 1.1,
    politicsBias: 1.2,
    nameSuffixes: ['神殿連盟', '翡翠都市連合', '星暦王国', '太陽都'],
    mottoList: ['黒曜石の刃と翡翠の星暦', '階段神殿の頂から天を測る', '密林に輝く不滅の太陽'],
  },
  {
    id: 'condor_terrace_empire',
    label: '雲上棚田帝国',
    genre: 'historical',
    iconKind: 'capital',
    preferredBiomes: ['hills', 'mountain', 'fertile_basin'],
    expansionBias: 1.15,
    techBias: 1.1,
    magicBias: 0.8,
    cultureBias: 1.25,
    militaryBias: 1.2,
    economyBias: 1.2,
    politicsBias: 1.3,
    nameSuffixes: ['棚田帝国', '雲上王朝', '結縄領', '太陽山脈国'],
    mottoList: ['雲海を貫く石段と結縄の知', '黄金の陽と山脈の恵みを万民へ', 'コンドルの翼が四方を結ぶ'],
  },
  // Undersea / Abyssal-inspired (original fictional)
  {
    id: 'coral_abyssal_dominion',
    label: '珊瑚海溝深海王国',
    genre: 'fantasy',
    iconKind: 'fantasy',
    preferredBiomes: ['coast', 'fertile_basin', 'plains'],
    expansionBias: 1.0,
    techBias: 0.95,
    magicBias: 1.45,
    cultureBias: 1.3,
    militaryBias: 1.15,
    economyBias: 1.1,
    politicsBias: 1.15,
    nameSuffixes: ['深海王国', '珊瑚城塞領', '海溝連邦', '潮汐王朝'],
    mottoList: ['深淵の蒼光と珊瑚の誓い', '海流を制する者が世界を巡る', '真珠と海獣の加護は永遠に'],
  },
  {
    id: 'luminescent_trench_conclave',
    label: '発光海溝機関領',
    genre: 'scifi',
    iconKind: 'scifi',
    preferredBiomes: ['coast', 'fertile_basin', 'wasteland'],
    expansionBias: 1.05,
    techBias: 1.5,
    magicBias: 1.1,
    cultureBias: 1.15,
    militaryBias: 1.15,
    economyBias: 1.25,
    politicsBias: 1.2,
    nameSuffixes: ['海溝機関', '蒼海評議領', '深淵都市国家', '潮流連邦'],
    mottoList: ['熱水と生体光が深海を照らす', '水圧すら糧とする深淵の叡智', '音波と海流で世界を繋ぐ'],
  },
  // Russian, Middle Eastern, and Indian/Pakistani-inspired (original fictional)
  {
    id: 'taiga_tsardom',
    label: '白夜タイガ大公国',
    genre: 'historical',
    iconKind: 'capital',
    preferredBiomes: ['forest', 'plains', 'hills'],
    expansionBias: 1.25,
    techBias: 1.05,
    magicBias: 0.65,
    cultureBias: 1.4,
    militaryBias: 1.35,
    economyBias: 1.05,
    politicsBias: 1.25,
    nameSuffixes: ['ツァーリ帝国', '白夜大公国', 'タイガ皇国', '氷雪公国'],
    mottoList: [
      '白夜の星とタイガの森に不滅の栄光を',
      '厳冬を耐え抜く鉄の城塞と民の誇り',
      '雪原に響く鐘の音、大公の誓いは揺るがず',
    ],
  },
  {
    id: 'oasis_sultanate',
    label: '星辰オアシス・スルタン朝',
    genre: 'historical',
    iconKind: 'capital',
    preferredBiomes: ['desert', 'fertile_basin', 'coast'],
    expansionBias: 1.1,
    techBias: 1.35,
    magicBias: 0.85,
    cultureBias: 1.4,
    militaryBias: 1.1,
    economyBias: 1.45,
    politicsBias: 1.25,
    nameSuffixes: ['スルタン朝', '星辰カリフ領', 'オアシス首長国', '隊商帝国'],
    mottoList: [
      '星辰の幾何学とオアシスの水が世界を結ぶ',
      'キャラバンサライの灯火、知恵と香辛料の都',
      '砂海に輝く知の殿堂、万国の旅人を迎えよ',
    ],
  },
  {
    id: 'monsoon_maharaja',
    label: '季節風マハラジャ王国',
    genre: 'historical',
    iconKind: 'capital',
    preferredBiomes: ['fertile_basin', 'forest', 'coast'],
    expansionBias: 1.15,
    techBias: 1.3,
    magicBias: 0.9,
    cultureBias: 1.5,
    militaryBias: 1.1,
    economyBias: 1.4,
    politicsBias: 1.25,
    nameSuffixes: ['マハラジャ王国', 'ラージャ王朝', '大河聖典帝国', '香辛料連邦'],
    mottoList: [
      '大河とモンスーンの恵み、零と無限を数える知',
      '黄金のチャトラのもと、叙事詩と香辛料が薫る',
      '多様なる民と叡智が織りなす永遠の調和',
    ],
  },
  // Sci-Fi / Magitech (original fictional)
  {
    id: 'sky_technocracy',
    label: '天空軌道都市国家',
    genre: 'scifi',
    iconKind: 'scifi',
    preferredBiomes: ['fertile_basin', 'plains', 'hills'],
    expansionBias: 1.1,
    techBias: 1.6,
    magicBias: 0.9,
    cultureBias: 1.15,
    militaryBias: 1.25,
    economyBias: 1.35,
    politicsBias: 1.25,
    nameSuffixes: ['軌道都市国家', '蒼穹技術領', '天球連邦', '成層評議国'],
    mottoList: ['重力すら超える叡智', '雲海の上から未来を拓く', '光速の思考、無限の設計'],
  },
  {
    id: 'bio_collective',
    label: '生体進化集合体',
    genre: 'scifi',
    iconKind: 'scifi',
    preferredBiomes: ['fertile_basin', 'forest', 'coast'],
    expansionBias: 1.2,
    techBias: 1.35,
    magicBias: 1.1,
    cultureBias: 1.0,
    militaryBias: 1.15,
    economyBias: 1.05,
    politicsBias: 1.15,
    nameSuffixes: ['共生圏', '進化連合', '有機群落領', '螺旋生態国'],
    mottoList: ['適応こそ生命の詩', '万象の遺伝子は一つに響く', '絶え間なき変容の果てへ'],
  },
  {
    id: 'chronos_syndicate',
    label: '星暦機関連邦',
    genre: 'scifi',
    iconKind: 'scifi',
    preferredBiomes: ['desert', 'wasteland', 'fertile_basin'],
    expansionBias: 1.0,
    techBias: 1.55,
    magicBias: 1.15,
    cultureBias: 1.2,
    militaryBias: 1.15,
    economyBias: 1.3,
    politicsBias: 1.35,
    nameSuffixes: ['星暦機構', '時空観測領', '天体機関国', '量子評議連邦'],
    mottoList: ['星々の軌道を記録せよ', '時の歯車を調律する者', '観測が未来を確定する'],
  },
];

export const NATION_PALETTES: Array<{ color: string; fillRgba: string; borderColor: string }> = [
  { color: '#b04136', fillRgba: 'rgba(196, 82, 68, 0.27)', borderColor: '#7a251c' },
  { color: '#2f6c8a', fillRgba: 'rgba(58, 126, 160, 0.27)', borderColor: '#1d4961' },
  { color: '#3b7a4b', fillRgba: 'rgba(72, 146, 92, 0.26)', borderColor: '#235430' },
  { color: '#b58428', fillRgba: 'rgba(206, 154, 52, 0.28)', borderColor: '#7d5916' },
  { color: '#7d4b8a', fillRgba: 'rgba(146, 92, 160, 0.27)', borderColor: '#522c5c' },
  { color: '#b85f30', fillRgba: 'rgba(206, 114, 62, 0.27)', borderColor: '#7d3a18' },
  { color: '#2f7c78', fillRgba: 'rgba(56, 148, 142, 0.26)', borderColor: '#1b5450' },
  { color: '#9c3e5e', fillRgba: 'rgba(176, 78, 112, 0.27)', borderColor: '#69233b' },
  { color: '#617a34', fillRgba: 'rgba(116, 144, 64, 0.26)', borderColor: '#3f521e' },
  { color: '#4c5c96', fillRgba: 'rgba(92, 110, 174, 0.27)', borderColor: '#2f3a66' },
  { color: '#a36b43', fillRgba: 'rgba(178, 122, 80, 0.27)', borderColor: '#6e4425' },
  { color: '#5b6c7a', fillRgba: 'rgba(104, 124, 140, 0.27)', borderColor: '#384550' },
];

const NATION_PREFIXES = [
  'アウレ', 'ヴァル', 'セレナ', 'カルド', 'ミスト', 'ソル', 'ルミア', 'オリオン',
  'エルダ', 'ノヴァ', 'ゼフィ', 'クロノ', 'アルカ', 'フェリ', 'ヴェス', 'レムリ',
  // Asian-inspired fictional prefixes
  '瑞龍', '翠嵐', '朱雀', '玄武', '蓬莱', '天翔', '青蓮', '白鳳', '蒼穹', '琉球', '雲南', '飛鳥',
  '福知山', 'フクチ',
  // Mesoamerican & Andean-inspired fictional prefixes
  'ケツァ', 'テオ', 'クスコ', 'チチェ', 'インティ', 'パチャ', 'マヤカ', 'オシディ', 'トナティ', 'ワスカ',
  // Undersea / Abyssal-inspired fictional prefixes
  'ネレイ', 'コラル', 'アビサ', 'トリト', 'ペラギ', 'シレン', '潮音', '蒼溝', '真珠', '海淵',
  // Russian-inspired fictional prefixes
  'ノヴゴロ', 'ヴェリキ', 'スヴェト', 'ヴォルガ', 'カレリ', 'タイガ', '白夜', '極光',
  // Middle Eastern-inspired fictional prefixes
  'アル・ザハ', 'サマル', 'バグダ', 'クァマル', 'イスファ', 'シラズ', '隊商', '星砂',
  // Indian & Pakistani-inspired fictional prefixes
  'インドラ', 'ヴァラナ', 'ラホール', 'ガンジ', 'マウリ', 'シンド', '黄金蓮', '紅玉',
];

const NATION_ROOTS = [
  'リア', 'ディア', 'ニア', 'ティア', 'モス', 'ヴェン', 'ドール', 'シア',
  'グラン', 'フィア', 'ノス', 'ラン', 'メア', 'ルナ', 'ポリス', 'ヴェラ',
  // Asian / Mesoamerican / Abyssal roots
  '洲', '京', '嶺', '海', '華', 'テペク', 'パン', 'コトラン', 'ワシ', 'マリス', 'アビス', 'リーフ',
  // Russian / Middle Eastern / Indian & Pakistani roots
  'グラード', 'スラヴ', 'アバード', 'スタン', 'プール', 'ナーガル',
];

const CITY_PREFIXES = [
  '白河', '金砂', '星見', '蒼港', '翡翠', '暁', '月影', '鉄床',
  '風見', '霧峰', '陽炎', '珊瑚', '琥珀', '銀橋', '天蓋', '深緑',
  // Asian / Mesoamerican / Abyssal city prefixes
  '青磁', '朱門', '竹林', '蓮池', '茶山', '龍門', '黒曜', '太陽段', '雲段', '結縄', '海溝', '発光貝', '真珠環', '潮門',
  'アウル', 'セレス', 'リヴェラ', 'テオカル', 'クスカ', 'アビサル',
  // Russian / Middle Eastern / Indian & Pakistani city prefixes
  '白夜', 'クレムリ', '針葉', '隊商宿', '幾何星', '薔薇水', '紅玉宮', '階段井戸', '香辛料',
];

const CITY_SUFFIXES = [
  'の都', '港', '城塞', '市', '尖塔', '関', '郷', 'テラス', 'ドーム', '府',
  '京', '津', '神殿都', '段丘市', '珊瑚宮', '海溝城',
  '城塞都', 'バザール', '宮殿市', 'オアシス',
];

const PERSON_FIRST = [
  'アルト', 'セレーナ', 'レオニス', 'ミレイユ', 'カイン', 'フィオナ', 'ゼノン', 'リリア',
  'オリヴィエ', 'イリス', 'ヴァレン', 'ソフィア', 'テオドル', 'アリア', 'リュカ', 'エレナ',
  // Asian-inspired fictional names
  '明蘭', '玄宗', '翠蓮', '蒼真', '李白雲', '天海', '花蓮', '龍馬', '静香', '慧明',
  'ドッコイセ', '光秀',
  // Mesoamerican & South American-inspired fictional names
  'イツァム', 'シトラリ', 'パカル', 'クアウテ', 'ワスカル', 'コヤ', 'トゥパク', 'ソチトル',
  // Undersea / Abyssal-inspired fictional names
  'ネレウス', 'コラリア', 'カイリュウ', 'ウミヒコ', 'アビサリア', 'ペルラ', 'シレナ', 'タイダル',
  // Russian, Middle Eastern, and Indian & Pakistani-inspired fictional names
  'アレクセイ', 'ナターシャ', 'ボリスラフ', 'エカテリーナ',
  'タリク', 'ライラ', 'アル・ハキム', 'ヤスミン',
  'アルジュン', 'プリヤ', 'ヴィクラム', 'シャクンタ',
];

// Distinct, original name patterns categorized across 英雄 (hero), 奇才 (maverick), and 天才 (genius)
// spanning historical, fantasy, sci-fi, Asian, Mesoamerican/Andean, deep-sea/abyssal, Russian, Middle Eastern, and Indian/Pakistani cultures.
export const GREAT_PERSON_NAME_POOLS: Record<HeroRoleCategory, readonly string[]> = {
  // 英雄 (Hero / Martial / Statesman)
  hero: [
    // Historical & Classical-inspired
    'ガレオン', 'バルドリック', 'アウレリア', 'ロデリック', 'カッシアン', 'マルセラ', 'ダリオン', 'ヘレニア',
    // Fantasy & Mythic
    'シグルーン', 'ヴァルキオン', 'ファルコン', 'エルドリック', 'セラフィナ', 'グラディオ', 'アルテミア', 'ドラゴス',
    // Sci-Fi & Magitech
    'ゼファー', 'ノヴァリス', 'クォーツ', 'アストライア', 'ヴェクター', 'ソルヴェイ', 'カリオン',
    // Asian-inspired
    '烈火丸', '虎徹', '朱音', '蒼穹丸', '白銀衛', '迅雷', '楓牙', '天翔丸', '黒鉄',
    'ドッコイセ', '光秀',
    // Mesoamerican & Andean-inspired
    'テスカトル', 'アヤワル', 'オセロトル', 'インティマル', 'チャスカ', 'ククルカ',
    // Deep-sea / Abyssal-inspired
    'トリトナス', 'アビサルド', 'マリスティア', 'オケアノ',
    // Russian, Middle Eastern, and Indian/Pakistani-inspired
    'ドミトリー', 'ウラジーミル', 'サラーフ', 'ハーリド', 'ラージヴ', 'バハードゥル',
  ],
  // 奇才 (Maverick / Prophet / Artist / Mystic)
  maverick: [
    // Historical & Classical-inspired
    'ロレンツァ', 'カミーユ', 'クラリス', 'ファビアン', 'ベアトリーチェ', 'シルヴィオ', 'マチルダ', 'ジュリアン',
    // Fantasy & Mythic
    'ルナリア', 'オフェリア', 'ノクトリア', 'エリュシア', 'ミスティア', 'アルカナ', 'リリエル', 'セレスティア',
    // Sci-Fi & Magitech
    'エコー', 'プリズマ', 'ミラージュ', 'リュミエール', 'シンフォニア', 'アウロラ', 'ネビュラ',
    // Asian-inspired
    '月詠', '紫苑', '紅蓮華', '白露', '夕凪', '玉響', '胡蝶', '星詠', '風花',
    // Mesoamerican & Andean-inspired
    'ケツァリア', 'ショチピリ', 'キジャ', 'ヤクママ', 'ツァコル', 'マヤウェル',
    // Deep-sea / Abyssal-inspired
    'シレーネ', 'ナウティラ', 'ペルリーナ', 'コルマリーナ',
    // Russian, Middle Eastern, and Indian/Pakistani-inspired
    'スヴェトラーナ', 'アンナ', 'ザイナブ', 'ファリダ', 'ミーラ', 'カビール',
  ],
  // 天才 (Genius / Scientist / Archmage / Alchemist / Philosopher)
  genius: [
    // Historical & Classical-inspired
    'アルキオン', 'コンラート', 'ヘルメス', 'ユークリス', 'ガスパール', 'エリザベータ', 'ニコラス', 'ソフラテア',
    // Fantasy & Mythic
    'メルクリウス', 'ゾディアック', 'アストロノ', 'ルーンベルト', 'エーテリオ', 'クロノヴァ', 'アルケミア', 'マギウス',
    // Sci-Fi & Magitech
    'クオンタム', 'サイファ', 'アクシオム', 'エレクシア', 'パラドクス', 'オリジン', 'シンクロ',
    // Asian-inspired
    '算聖', '渾天斎', '玄理', '白澤', '翠墨軒', '星暦堂', '青藍', '知水', '天球斎',
    // Mesoamerican & Andean-inspired
    'キプカマヨ', 'トナティウ', 'チチェニア', 'パチャマル', 'オシディアン', 'イツァル',
    // Deep-sea / Abyssal-inspired
    'バチス', 'ペラギウス', 'ルミナリア', 'ハダル',
    // Russian, Middle Eastern, and Indian/Pakistani-inspired
    'ミハイル', 'ソフィヤ', 'イブン・ザイド', 'アル・ナジム', 'アーリヤ', 'ブラフマ',
  ],
};

const PERSON_EPITHETS: Record<string, string[]> = {
  英雄: ['大河の獅子', '不敗の白翼', '暁の解放者', '盾の聖傑', '蒼穹の覇者', '黒曜の戦神', '深海を裂く槍', '星辰の守護者'],
  剣聖: ['一閃の白銀', '無刃の極み', '星を断つ剣客', '風斬りの孤高', '万象を両断する刃', '静水の一太刀'],
  天才科学者: ['万象の設計者', '歯車の魔術師', '星暦の父', '光速の思索者', '渾天儀の匠', '海溝機関の祖', '天球の測量師'],
  錬金術師: ['賢者の石の探求者', '黄金律の調合師', '万物を変成する手', '紅蓮の炉の主', '不老の秘薬師', '蒼炎の蒸留師'],
  大魔導師: ['星辰を編む者', '翡翠の大賢者', '深淵の詠唱者', '竜脈の調律師', '月光の秘術師', '潮汐の導師', '星海の織手'],
  量子魔導師: ['確率を紡ぐ観測者', '虚空演算の魔術師', '位相の織り手', '時空結晶の賢者', '量子星図の継承者'],
  予言者: ['千年を見通す瞳', '静寂の預言者', '星図の語り部', '黎明の導き手', '長期暦の読み手', '霧の向こう視る者'],
  芸術の巨匠: ['黄金比の建築家', '魂を紡ぐ楽聖', '色彩の革命児', '不朽の詩聖', '青磁の名工', '珊瑚宮の彫師', '光を彫る鬼才'],
  稀代の軍師: ['無血の智将', '盤上の鬼才', '逆転の策士', '影の参謀', '兵法の達人', '千里眼の軍略家'],
  革命家: ['黎明の火付け役', '鎖を断つ旗手', '新秩序の起草者', '民衆の声', '旧時代を焼く松明'],
  反逆者: ['王冠を砕く者', '偽りの忠臣', '紅蓮の革命家', '裏切りの刃'],
  進化の先駆者: ['螺旋の開拓者', '新人類の母', '共生の調停者', '翠翼の変異体', '両棲の橋渡し'],
  哲学者: ['理性の灯火', '虚無と希望の哲人', '万民法の起草者', '美と真理の探求者', '陰陽調和の賢者', '静寂の思索者'],
};

export const PERSON_ROLES = Object.keys(PERSON_EPITHETS);

export function getHeroRoleCategory(role: string): HeroRoleCategory {
  if (
    role === '英雄' ||
    role === '剣聖' ||
    role === '稀代の軍師' ||
    role === '革命家' ||
    role === '反逆者' ||
    role === '始祖英雄' ||
    role === '救世の英雄' ||
    role === '解放の英雄' ||
    role === '防衛総司令' ||
    role.includes('英雄') ||
    role.includes('軍師') ||
    role.includes('司令') ||
    role.includes('革命') ||
    role.includes('反逆')
  ) {
    return 'hero';
  }
  if (
    role === '予言者' ||
    role === '芸術の巨匠' ||
    role === '星詠みの巫女' ||
    role === '語り部' ||
    role.includes('芸術') ||
    role.includes('予言') ||
    role.includes('預言') ||
    role.includes('巫女') ||
    role.includes('語り部') ||
    role.includes('宗教') ||
    role.includes('詩聖') ||
    role.includes('楽聖')
  ) {
    return 'maverick';
  }
  return 'genius';
}

export function getGreatPersonClassLabel(role: string): '英雄' | '奇才' | '天才' {
  return GREAT_PERSON_CLASS_LABELS[getHeroRoleCategory(role)];
}

const RELIGIONS = [
  '大河母神信仰', '星辰調和教', '太陽輪廻の教え', '古樹精霊道',
  '理性と光輝の哲学', '蒼穹観測教団', '竜脈共鳴派', '静寂の瞑想宗',
  '黄金律の聖典派', '生命螺旋信仰', '双月神話体系', '不滅の炉火教',
  // Asian / Mesoamerican / Abyssal religions
  '陰陽五行・天命調和道', '蓮華静寂・輪廻禅宗', '羽蛇と太陽暦の神殿教', '大地の母と雲上太陽信仰',
  '深海巨獣・潮汐聖歌教', '蒼光珊瑚・海溝精霊道',
  // Russian / Middle Eastern / Indian & Pakistani religions
  '白夜星鐘・北方正典教', '砂海星辰・真理啓示道', '大河輪廻・叙事詩聖典道',
];

const ART_STYLES = [
  '金箔モザイク様式', '流麗な大河水墨画', '星図幾何学建築', '翡翠ガラス彫刻',
  '細密羊皮紙装飾画', '天空浮遊庭園様式', '光影の演劇文化', '生体発光彫刻芸術',
  '白亜の列柱神殿様式', '叙事詩と壁画の黄金律', '彩釉陶芸と回廊美術', '星辰天文時計工芸',
  // Asian / Mesoamerican / Abyssal art styles
  '青磁白磁・木造重層楼閣様式', '枯山水庭園と絹本極彩色画', '階段ピラミッドと翡翠・黒曜石細工',
  '石積み雲上回廊と黄金織物工芸', '発光珊瑚城塞と真珠螺鈿細工', '深海潮流ガラス・貝殻音響建築',
  // Russian / Middle Eastern / Indian & Pakistani art styles
  '極彩色円蓋城塞・イコン金彩画様式', '星辰幾何学モザイク・アラベスク建築', '砂岩彫刻宮殿と階段井戸・細密画様式',
];

const MUSIC_STYLES = [
  '大河の竪琴と多声聖歌', '草原の馬頭琴と喉歌', '響銅の宮廷交響楽', '砂漠のリュートと手拍子舞曲',
  '精霊の森の木管幻想曲', '魔導水晶の共鳴鐘楽', '鍛冶場の重低音打楽器律', '星暦電子音律アンビエント',
  '港町の叙事詩バラッド', '静寂の笛と瞑想独奏', '双月祭の弦楽四重奏', '生体共鳴の合唱音波',
  // Asian / Mesoamerican / Abyssal music styles
  '古箏・尺八と雅楽五音階', '青銅ガムランと季節風打楽器律', '黒曜石笛と階段神殿の太陽太鼓',
  'アンデス風葦笛（サンポーニャ）と山岳讃歌', '海溝反響・法螺貝と鯨歌の深海合唱', '発光真珠琴と潮汐アンビエント',
  // Russian / Middle Eastern / Indian & Pakistani music styles
  'バラライカと重厚な宮廷バレエ交響楽', 'ウードと星夜の旋法即興楽', 'シタールとタブラの季節風古典旋法',
];

export function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

export const EARLY_SETTLEMENT_SUFFIXES = ['集落', '村', '都市', '文明'] as const;

// シンプルで覚えやすい国名（約75%）を作るための語幹・短い政体サフィックス
const SIMPLE_NATION_STEMS = [
  'インドラ', 'マヤ', 'アウレ', 'ヴァル', 'セレナ', 'カルド', 'ミスト', 'ソル', 'ルミア', 'オリオン',
  'エルダ', 'ノヴァ', 'ゼフィ', 'クロノ', 'アルカ', 'フェリ', 'ヴェス', 'レムリ',
  '瑞龍', '翠嵐', '朱雀', '玄武', '蓬莱', '天翔', '青蓮', '白鳳', '蒼穹', '飛鳥', '福知山',
  'クスコ', 'インティ', 'パチャ', 'ネレイ', 'トリト', 'シレン', '潮音', '海淵',
  'ヴォルガ', 'タイガ', '白夜', '極光', 'サマル', 'バグダ', 'シラズ', '星砂', 'ラホール', 'ガンジ', 'シンド', '星辰',
] as const;

const SIMPLE_NATION_SUFFIXES = ['国', '領', '朝', '王国', '帝国', '公国', '連邦', '共和国'] as const;

const STANDALONE_SIMPLE_NATIONS: ReadonlyArray<{ stem: string; fullName: string }> = [
  { stem: 'スルタン', fullName: 'スルタン朝' },
  { stem: 'カリフ', fullName: 'カリフ領' },
  { stem: 'マハラジャ', fullName: 'マハラジャ国' },
  { stem: 'ツァーリ', fullName: 'ツァーリ国' },
  { stem: '大汗', fullName: '大汗国' },
  { stem: 'オアシス', fullName: 'オアシス領' },
  { stem: '星辰', fullName: '星辰朝' },
  { stem: '白夜', fullName: '白夜朝' },
  { stem: '飛鳥', fullName: '飛鳥朝' },
  { stem: '瑞龍', fullName: '瑞龍朝' },
  { stem: '蓬莱', fullName: '蓬莱朝' },
  { stem: 'インドラ', fullName: 'インドラ国' },
  { stem: 'マヤ', fullName: 'マヤ領' },
];

export interface GeneratedNationIdentity {
  stem: string;
  name: string;
  plannedNationName: string;
}

export function generateNationIdentity(
  archetype: CivArchetype,
  usedNames: Set<string>,
  rng: () => number,
  isEarlySettlement: boolean
): GeneratedNationIdentity {
  // 約75%の確率でシンプルな国名（インドラ国・スルタン朝・マヤ領等）を生成し、残り25%で重厚な複合国名を生成
  const preferSimple = rng() < 0.75;

  for (let i = 0; i < 60; i++) {
    let stem: string;
    let fullName: string;

    if (preferSimple && i < 40) {
      if (rng() < 0.14) {
        const picked = pick(STANDALONE_SIMPLE_NATIONS, rng);
        stem = picked.stem;
        fullName = picked.fullName;
      } else {
        stem = pick(SIMPLE_NATION_STEMS, rng);
        const simpleSuffix = pick(SIMPLE_NATION_SUFFIXES, rng);
        fullName = `${stem}${simpleSuffix}`;
      }
    } else {
      stem = pick(NATION_PREFIXES, rng) + pick(NATION_ROOTS, rng);
      const fullSuffix = pick(archetype.nameSuffixes, rng);
      fullName = `${stem}${fullSuffix}`;
    }

    if (isEarlySettlement) {
      const earlyPool = stem.endsWith('ポリス')
        ? (['集落', '村', '文明'] as const)
        : EARLY_SETTLEMENT_SUFFIXES;
      const earlySuffix = pick(earlyPool, rng);
      const earlyName = `${stem}${earlySuffix}`;
      if (!usedNames.has(earlyName) && !usedNames.has(fullName)) {
        usedNames.add(earlyName);
        usedNames.add(fullName);
        return { stem, name: earlyName, plannedNationName: fullName };
      }
    } else if (!usedNames.has(fullName)) {
      usedNames.add(fullName);
      return { stem, name: fullName, plannedNationName: fullName };
    }
  }
  const stem = `新${pick(SIMPLE_NATION_STEMS, rng)}`;
  const fullName = `${stem}${pick(SIMPLE_NATION_SUFFIXES, rng)}`;
  usedNames.add(fullName);
  if (isEarlySettlement) {
    const earlyName = `${stem}${pick(EARLY_SETTLEMENT_SUFFIXES, rng)}`;
    usedNames.add(earlyName);
    return { stem, name: earlyName, plannedNationName: fullName };
  }
  return { stem, name: fullName, plannedNationName: fullName };
}

export function generateNationName(
  archetype: CivArchetype,
  usedNames: Set<string>,
  rng: () => number
): string {
  return generateNationIdentity(archetype, usedNames, rng, false).name;
}

export function generateCityName(usedNames: Set<string>, rng: () => number): string {
  for (let i = 0; i < 30; i++) {
    const name = `${pick(CITY_PREFIXES, rng)}${pick(CITY_SUFFIXES, rng)}`;
    if (!usedNames.has(name)) {
      usedNames.add(name);
      return name;
    }
  }
  return `第${usedNames.size + 1}都市`;
}

const MYTHIC_PERSON_EPITHETS: Record<string, string[]> = {
  始祖英雄: ['大河の始祖', '巨獣を退けし者', '暁の狩人', '部族を導きし盾'],
  火の賢者: ['種火を守りし者', '黒曜石の匠', '最初の土器焼き', '丸木舟の開拓者'],
  星詠みの巫女: ['月影の祈祷師', '雨を呼ぶ声', '予知夢の守り手', '精霊と語らう者'],
  語り部: ['焚き火の歌い手', '創世譚の紡ぎ手', '星図を歌う長老', '千年の記憶を継ぐ者'],
  薬草の賢者: ['森の癒やし手', '野草を見抜く瞳', '命を繋ぐ老賢者', '湧き水の守り人'],
};

export const MYTHIC_PERSON_ROLES = Object.keys(MYTHIC_PERSON_EPITHETS);

export function generatePersonIdentity(
  role: string,
  rng: () => number,
  usedNames?: ReadonlySet<string>
): { name: string; title: string } {
  const epithets = PERSON_EPITHETS[role] ?? MYTHIC_PERSON_EPITHETS[role] ?? PERSON_EPITHETS['英雄'];
  const category = getHeroRoleCategory(role);
  const categoryPool = GREAT_PERSON_NAME_POOLS[category];
  // 80% chance to draw from the category-specialized pool (英雄 / 奇才 / 天才), 20% from shared pool
  const primaryPool = rng() < 0.8 ? categoryPool : PERSON_FIRST;
  let name = pick(primaryPool, rng);
  if (usedNames && usedNames.has(name)) {
    const combined = [...categoryPool, ...PERSON_FIRST];
    const unused = combined.filter((n) => !usedNames.has(n));
    if (unused.length > 0) {
      name = pick(unused, rng);
    }
  }
  return {
    name,
    title: pick(epithets, rng),
  };
}

export function generateReligion(rng: () => number): string {
  return pick(RELIGIONS, rng);
}

export function generateArtStyle(rng: () => number): string {
  return pick(ART_STYLES, rng);
}

export function generateMusicStyle(rng: () => number): string {
  return pick(MUSIC_STYLES, rng);
}

export function getWorldEraName(
  year: number,
  boundaries?: {
    phase1Start: number;
    phase2Start: number;
    phase3Start: number;
    phase4Start: number;
    phase5Start: number;
  }
): string {
  const p1 = boundaries?.phase1Start ?? 800;
  const p2 = boundaries?.phase2Start ?? 1400;
  const p3 = boundaries?.phase3Start ?? 2100;
  const p4 = boundaries?.phase4Start ?? 3000;
  const p5 = boundaries?.phase5Start ?? 3900;
  const finale = Math.min(4750, p5 + 550);
  if (year < p1) return '神話時代・人類の黎明期';
  if (year < p2) return '諸国勃興と青銅の時代';
  if (year < p3) return '古典と大航海の時代';
  if (year < p4) return '魔導と産業の時代';
  if (year < p5) return '啓蒙と変革の時代';
  if (year < finale) return '星暦と共生の時代';
  return '五千年の終章';
}
