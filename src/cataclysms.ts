import { pick } from './civData';
import type {
  ChronicleEvent,
  EventCategory,
  Nation,
  SingularitySite,
  TerrainCataclysmKind,
} from './types';
import type { TerrainCataclysmVisual } from './worldGen';

export interface CataclysmNationDelta {
  economy?: number;
  magic?: number;
  military?: number;
  tech?: number;
  culture?: number;
  politics?: number;
  stability?: number;
  popFactor?: number; // e.g. 0.72 means -28% pop
}

export interface CataclysmBuildResult {
  visual: TerrainCataclysmVisual;
  category: EventCategory;
  title: string;
  description: string;
  effectLabel: string;
  effectColor: string;
  radiusCells: number;
  tags: string[];
  highlightReason: string;
  dualNote: NonNullable<ChronicleEvent['dualNote']>;
  nationDelta: CataclysmNationDelta;
  paramImpactSummary: string;
  terrainChangeSummary: string;
  singularity: Omit<
    SingularitySite,
    'id' | 'originYear' | 'originEventId' | 'gx' | 'gy' | 'x' | 'y' | 'radiusCells' | 'affectedNationNames'
  >;
}

const SINGULARITY_PREFIXES: Record<TerrainCataclysmKind, string[]> = {
  meteor: ['星墜の', '天隕の', '星鉄の', '蒼穹穿ちの'],
  nuke: ['灰燼の', '白光の', '焦土の', '禁忌炉心の'],
  grand_magic: ['創世の', '星脈の', '禁呪の', '虚空共鳴の'],
  flood: ['水没の', '大洪水の', '沈める', '蒼潮の'],
  volcano: ['紅蓮の', '溶岩の', '灰冠の', '火龍の'],
  earthquake: ['大裂谷の', '地殻の', '断層脈の', '震源の'],
  great_freeze: ['永久凍土の', '白銀氷河の', '極寒の', '霧氷の'],
  mega_drought: ['灼熱の', '干上がった', '塩原の', '白骨砂丘の'],
  magnetic_storm: ['極光磁気の', '羅針狂いの', '蒼雷の', '磁極反転の'],
  mana_maelstrom: ['魔素渦巻く', '結晶暴走の', '虹彩魔嵐の', 'エーテルの'],
  miasma_eruption: ['深淵瘴気の', '黒霧噴く', '地底裂孔の', '毒煙の'],
};

const SINGULARITY_SUFFIXES: Record<TerrainCataclysmKind, string[]> = {
  meteor: ['大クレーター湖', '星鉄盆地', '天落の特異点'],
  nuke: ['ガラス化荒野', '沈黙の爆心地', '禁断の焦土'],
  grand_magic: ['大魔導特異点', '竜脈聖域', '理外の地'],
  flood: ['沈没内海', '大湿地特異点', '水鏡の入江'],
  volcano: ['カルデラ霊峰', '灼熱火口原', '火山灰の大地'],
  earthquake: ['大断層峡谷', '隆起山嶺', '地脈の亀裂'],
  great_freeze: ['氷結特異点', '万年氷原', '凍てつく白谷'],
  mega_drought: ['大旱魃砂漠', '干涸びた盆地', '陽炎の塩原'],
  magnetic_storm: ['オーロラ特異点', '磁場異常帯', '静電の荒野'],
  mana_maelstrom: ['魔素暴走特異点', '魔晶大渓谷', '共鳴魔嵐域'],
  miasma_eruption: ['瘴気大噴出孔', '深淵の裂け目', '黒霧の谷'],
};

export function buildCataclysmSpec(
  kind: TerrainCataclysmKind,
  areaLabel: string,
  affectedNation: Nation | null,
  usedSingularityNames: Set<string>,
  rng: () => number
): CataclysmBuildResult {
  const genSingName = (): string => {
    for (let i = 0; i < 12; i++) {
      const candidate = `${pick(SINGULARITY_PREFIXES[kind], rng)}${pick(SINGULARITY_SUFFIXES[kind], rng)}`;
      if (!usedSingularityNames.has(candidate)) {
        usedSingularityNames.add(candidate);
        return candidate;
      }
    }
    const fallback = `${pick(SINGULARITY_PREFIXES[kind], rng)}${pick(SINGULARITY_SUFFIXES[kind], rng)}・改`;
    usedSingularityNames.add(fallback);
    return fallback;
  };

  const singName = genSingName();

  switch (kind) {
    case 'earthquake':
      return {
        visual: 'earthquake',
        category: 'evolution',
        title: `【天変地異・大地震】${areaLabel}で超巨大地殻変動！大断層と特異点「${singName}」が出現`,
        description: `大陸プレートの激突が${areaLabel}を襲い、都市の城壁と交易街道が寸断された。大地には巨大な断層と隆起山脈が刻まれ、地脈が露出する特異点「${singName}」が誕生した。（経済・軍事・人口に大打撃、防災工学と政治再編が加速）`,
        effectLabel: '⚡ 大地震・地殻変動',
        effectColor: '#8c5322',
        radiusCells: 8,
        tags: ['天変地異', '大地震', '地殻変動', '断層', '地形変動', '特異点', singName],
        highlightReason: '天変地異・大地震と特異点出現',
        dualNote: {
          leftLabel: affectedNation ? `${affectedNation.name}の復興布告` : '被災地の誓い',
          leftText: `「揺るがぬ大地などないと知った。耐震石造建築と新たな統治機構で、この断層の上に都を再建してみせる！」`,
          rightLabel: '周辺諸国の観測',
          rightText: `「大地震で国境の地形そのものが書き換わった。露出した地脈の特異点『${singName}』を巡り新たな駆け引きが始まる。」`,
        },
        nationDelta: {
          economy: -24,
          military: -18,
          tech: 12,
          politics: -10,
          stability: -16,
          popFactor: 0.78,
        },
        paramImpactSummary: '経済 -24 / 軍事 -18 / 政治 -10 / 安定 -16 / 人口 -22% / 科学(耐震工学) +12',
        terrainChangeSummary: '大断層の亀裂と新たな隆起山脈・丘陵が形成された',
        singularity: {
          name: singName,
          kind,
          categoryLabel: '地殻・断層特異点',
          color: '#9c5a24',
          icon: '⚡',
          lore: `超巨大地震によって露出した深部地層と鉱脈の断層帯。耐震建築学と地質採掘の聖地となり、周辺国家の技術と経済に長期的な影響を与え続けている。`,
          ongoingEffectLabel: '地質鉱脈と耐震の知恵',
          ongoingEffectSummary: '周辺国家の科学・経済が徐々に伸長し、地殻の緊張が軍事演習を促す',
          paramImpactSummary: '経済 -24 / 軍事 -18 / 政治 -10 / 科学 +12 / 人口 -22%',
          terrainChangeSummary: '大断層と隆起山脈の形成',
          auraBonus: { tech: 0.22, economy: 0.14, military: 0.08 },
        },
      };

    case 'great_freeze':
      return {
        visual: 'great_freeze',
        category: 'evolution',
        title: `【天変地異・異常気象】${areaLabel}を「大寒波・氷河襲来」が直撃！特異点「${singName}」形成`,
        description: `突如として極地気団が南下し、${areaLabel}の肥沃な平野と森林が一夜にして万年雪と凍土へ変貌した。深刻な凶作と飢饉が周辺諸国を襲い、凍てつく特異点「${singName}」が地図に刻まれた。`,
        effectLabel: '❄ 異常気象・大寒波',
        effectColor: '#3b7ea1',
        radiusCells: 9,
        tags: ['天変地異', '異常気象', '大寒波', '氷河', '地形変動', '特異点', singName],
        highlightReason: '天変地異・大寒波と氷結特異点',
        dualNote: {
          leftLabel: affectedNation ? `${affectedNation.name}の冬越え記録` : '被災地の記録',
          leftText: `「夏になっても大河の氷が解けぬ……。だが暖房工学と耐寒魔術を極め、この白銀の試練を乗り越える！」`,
          rightLabel: '周辺諸国の年代記',
          rightText: `「${areaLabel}を呑み込んだ異常寒波は穀物相場を暴騰させた。凍土の特異点『${singName}』からは冷気が絶えず吹き降ろしている。」`,
        },
        nationDelta: {
          economy: -26,
          politics: -12,
          military: -10,
          tech: 10,
          magic: 10,
          culture: 8,
          stability: -14,
          popFactor: 0.76,
        },
        paramImpactSummary: '経済 -26 / 政治 -12 / 軍事 -10 / 安定 -14 / 人口 -24% / 科学 +10 / 魔導 +10 / 文化 +8',
        terrainChangeSummary: '平原や森林が万年雪の高峰・氷結荒野へと寒冷化した',
        singularity: {
          name: singName,
          kind,
          categoryLabel: '極寒・氷結特異点',
          color: '#3b7ea1',
          icon: '❄',
          lore: `大寒波の余波で一年中氷霧と白銀の結晶に包まれた極寒特異点。低温物理学と氷結魔術の研究者を惹きつける一方、農業生産に厳しい制約をもたらす。`,
          ongoingEffectLabel: '白銀の試練と低温の叡智',
          ongoingEffectSummary: '周辺国家の科学・魔導・文化を刺激する一方、経済成長をわずかに抑える',
          paramImpactSummary: '経済 -26 / 政治 -12 / 軍事 -10 / 人口 -24% / 科学・魔導 +10',
          terrainChangeSummary: '広域の氷河化・雪原化',
          auraBonus: { tech: 0.18, magic: 0.18, culture: 0.12, economy: -0.08 },
        },
      };

    case 'mega_drought':
      return {
        visual: 'mega_drought',
        category: 'evolution',
        title: `【天変地異・異常気象】${areaLabel}で「百年大旱魃・砂漠化」発生！特異点「${singName}」出現`,
        description: `幾年も雨雲が途絶えた${areaLabel}で、かつての肥沃な流域と草原が灼熱の砂漠と塩原へ変貌した。水利権を巡る政治危機と経済失速が広がり、陽炎揺らめく特異点「${singName}」が残された。`,
        effectLabel: '☀ 異常気象・大旱魃',
        effectColor: '#c47b27',
        radiusCells: 9,
        tags: ['天変地異', '異常気象', '大旱魃', '砂漠化', '地形変動', '特異点', singName],
        highlightReason: '天変地異・大旱魃と砂漠化',
        dualNote: {
          leftLabel: affectedNation ? `${affectedNation.name}治水局の悲鳴` : '被災地の声',
          leftText: `「井戸は枯れ、麦畑は白くひび割れた。大運河と地下水脈の開削に国の命運を懸けるほかない！」`,
          rightLabel: '周辺諸国の観測',
          rightText: `「緑の穀倉が一変して大砂漠となった。隊商路は書き換わり、水を制する者が大陸を制する時代が来たのだ。」`,
        },
        nationDelta: {
          economy: -28,
          politics: -16,
          culture: -8,
          tech: 14,
          military: 8,
          stability: -18,
          popFactor: 0.74,
        },
        paramImpactSummary: '経済 -28 / 政治 -16 / 文化 -8 / 安定 -18 / 人口 -26% / 科学(治水) +14 / 軍事 +8',
        terrainChangeSummary: '肥沃地・平原・森林が灼熱の砂漠および荒野へ乾燥化した',
        singularity: {
          name: singName,
          kind,
          categoryLabel: '灼熱・旱魃特異点',
          color: '#c47b27',
          icon: '☀',
          lore: `大旱魃によって地表が塩原と砂丘へ化した熱波の特異点。過酷な環境が灌漑工学と砂漠隊商の知恵を鍛え上げている。`,
          ongoingEffectLabel: '灼熱の隊商路と治水工学',
          ongoingEffectSummary: '周辺国家の科学・軍事の適応力を高め、安定度に乾いた緊張をもたらす',
          paramImpactSummary: '経済 -28 / 政治 -16 / 文化 -8 / 人口 -26% / 科学 +14 / 軍事 +8',
          terrainChangeSummary: '広域の砂漠化・荒野化',
          auraBonus: { tech: 0.2, military: 0.12, stability: -0.06 },
        },
      };

    case 'magnetic_storm':
      return {
        visual: 'magnetic_storm',
        category: 'evolution',
        title: `【天変地異・磁気嵐】${areaLabel}で「地磁気逆転・超磁気嵐」発生！特異点「${singName}」誕生`,
        description: `夜空を焦がす極彩色のオーロラとともに強烈な磁気嵐が${areaLabel}を直撃。羅針盤・電信・精密機械がことごとく狂い、科学と経済が激震に見舞われる一方、特異点「${singName}」周辺では未知の魔導・文化現象が芽吹いた。`,
        effectLabel: '🧲 地磁気逆転・超磁気嵐',
        effectColor: '#2d7fa3',
        radiusCells: 8,
        tags: ['天変地異', '磁気嵐', '地磁気逆転', 'オーロラ', '地形変動', '特異点', singName],
        highlightReason: '天変地異・超磁気嵐と地磁気特異点',
        dualNote: {
          leftLabel: affectedNation ? `${affectedNation.name}科学アカデミーの衝撃` : '学界の記録',
          leftText: `「針が北を指さず、あらゆる計器が火花を散らして沈黙した！ だがこの磁場異常を解き明かせば新物理学の扉が開く！」`,
          rightLabel: '周辺諸国の驚嘆',
          rightText: `「空が翠と紫に燃え上がり、鉄の鎧が宙に浮いたという。『${singName}』は自然法則の書き換わった禁域だ。」`,
        },
        nationDelta: {
          tech: -26,
          economy: -18,
          military: -12,
          magic: 24,
          culture: 16,
          stability: -10,
          popFactor: 0.92,
        },
        paramImpactSummary: '科学 -26 / 経済 -18 / 軍事 -12 / 安定 -10 / 魔導 +24 / 文化 +16',
        terrainChangeSummary: '帯磁した荒野と結晶丘陵が出現し、方位磁針が狂う異常帯が形成された',
        singularity: {
          name: singName,
          kind,
          categoryLabel: '地磁気・極光特異点',
          color: '#2d7fa3',
          icon: '🧲',
          lore: `地磁気逆転の痕跡が固定された強磁場特異点。毎夜のように淡いオーロラが揺らめき、魔導共鳴と新たな電磁気学・幻想芸術の源泉となっている。`,
          ongoingEffectLabel: '極光共鳴と電磁気の謎',
          ongoingEffectSummary: '周辺国家の魔導・文化を大きく育み、新世代の科学探究を促す',
          paramImpactSummary: '科学 -26 / 経済 -18 / 軍事 -12 / 魔導 +24 / 文化 +16',
          terrainChangeSummary: '強磁場荒野・帯磁丘陵の形成',
          auraBonus: { magic: 0.26, culture: 0.2, tech: 0.12 },
        },
      };

    case 'mana_maelstrom':
      return {
        visual: 'mana_maelstrom',
        category: 'science_magic',
        title: `【天変地異・魔素暴走】${areaLabel}で「魔素暴走嵐」が発生！特異点「${singName}」が顕現`,
        description: `大地の竜脈が臨界点を突破し、虹色の魔素嵐が${areaLabel}を席巻した。地形は魔晶に覆われた幻想林と結晶丘へ変質し、魔導文明が爆発的に跳躍する一方、既存科学と社会秩序は大きく揺らいだ。`,
        effectLabel: '🌀 魔素暴走嵐',
        effectColor: '#8142a8',
        radiusCells: 8,
        tags: ['天変地異', '魔素暴走嵐', '魔導異変', '地形変動', '特異点', singName],
        highlightReason: '天変地異・魔素暴走嵐と特異点',
        dualNote: {
          leftLabel: affectedNation ? `${affectedNation.name}魔導院の興奮` : '魔導師たちの証言',
          leftText: `「大気そのものが魔力結晶のように輝いている！ 危険は大きいが、百年分の魔導研究が一夜で進んだ！」`,
          rightLabel: '周辺諸国の警戒',
          rightText: `「${areaLabel}の空が紫色に渦巻いている。暴走した魔素が国境を越えぬよう、魔術規制を論じる声が強まっている。」`,
        },
        nationDelta: {
          magic: 34,
          culture: 14,
          tech: -18,
          economy: -14,
          politics: -12,
          stability: -14,
          popFactor: 0.88,
        },
        paramImpactSummary: '魔導 +34 / 文化 +14 / 科学 -18 / 経済 -14 / 政治 -12 / 安定 -14 / 人口 -12%',
        terrainChangeSummary: '魔素結晶を宿す幻想森林と変質荒野へ地形が書き換わった',
        singularity: {
          name: singName,
          kind,
          categoryLabel: '魔素暴走特異点',
          color: '#8142a8',
          icon: '🌀',
          lore: `竜脈の暴走が定着した高濃度エーテル特異点。希少な魔導結晶が絶えず析出し、周辺国家の魔導力を飛躍させるが、ときに秩序を揺るがす。`,
          ongoingEffectLabel: '高濃度エーテル竜脈',
          ongoingEffectSummary: '周辺国家の魔導・文化を大きく押し上げるが、安定度が揺らぎやすい',
          paramImpactSummary: '魔導 +34 / 文化 +14 / 科学 -18 / 経済 -14 / 政治 -12',
          terrainChangeSummary: '魔晶幻想林・エーテル異常帯の形成',
          auraBonus: { magic: 0.34, culture: 0.14, stability: -0.05 },
        },
      };

    case 'miasma_eruption':
      return {
        visual: 'miasma_eruption',
        category: 'evolution',
        title: `【天変地異・瘴気噴出】${areaLabel}の地底から黒瘴気が噴出！特異点「${singName}」形成`,
        description: `大地の底から立ち昇った濃密な黒瘴気が${areaLabel}を覆い尽くし、草木は枯れ土壌は荒廃した。人口と経済・文化が深刻な打撃を受ける中、各国は浄化医療と封鎖軍備の強化を迫られ、忌まわしき特異点「${singName}」が刻まれた。`,
        effectLabel: '☠ 地底瘴気噴出',
        effectColor: '#4c6e3b',
        radiusCells: 8,
        tags: ['天変地異', '瘴気噴出', '地底異変', '地形変動', '特異点', singName],
        highlightReason: '天変地異・地底瘴気噴出と特異点',
        dualNote: {
          leftLabel: affectedNation ? `${affectedNation.name}防疫総監の布告` : '被災地の記録',
          leftText: `「裂け目から溢れる黒霧はあらゆる命を蝕む。封鎖線と浄化術・薬学の総力を挙げて都を守り抜け！」`,
          rightLabel: '周辺諸国の戦慄',
          rightText: `「大地が毒を吐くとは……。『${singName}』の風下に位置する諸都市でも、すでに警戒態勢が敷かれた。」`,
        },
        nationDelta: {
          economy: -24,
          culture: -18,
          politics: -14,
          military: 14,
          magic: 12,
          tech: 10,
          stability: -20,
          popFactor: 0.72,
        },
        paramImpactSummary: '人口 -28% / 経済 -24 / 文化 -18 / 政治 -14 / 安定 -20 / 軍事 +14 / 魔導 +12 / 科学 +10',
        terrainChangeSummary: '地底裂孔とともに広域の土壌が荒野・瘴気帯へ変質した',
        singularity: {
          name: singName,
          kind,
          categoryLabel: '深淵瘴気特異点',
          color: '#4c6e3b',
          icon: '☠',
          lore: `地底から微弱な瘴気が漂い続ける裂谷の特異点。危険な禁域である一方、特異な薬草・錬金素材・浄化医療と防衛軍備の発達を促している。`,
          ongoingEffectLabel: '瘴気封鎖と浄化錬金学',
          ongoingEffectSummary: '周辺国家の軍事・魔導・医療科学を鍛えるが、安定度に影を落とす',
          paramImpactSummary: '人口 -28% / 経済 -24 / 文化 -18 / 軍事 +14 / 魔導 +12 / 科学 +10',
          terrainChangeSummary: '地底裂孔と荒野・瘴気帯の形成',
          auraBonus: { military: 0.16, magic: 0.16, tech: 0.14, stability: -0.08 },
        },
      };

    case 'meteor':
      return {
        visual: 'meteor',
        category: 'evolution',
        title: `【天変地異・隕石衝突】巨大隕石が${areaLabel}へ直撃！クレーター湖と特異点「${singName}」誕生`,
        description: `閃光とともに空を引き裂いた巨大隕石が${areaLabel}へ直撃。大地は大きく穿たれて新たなクレーター湖と荒野へと変貌し、星鉄鉱脈を秘めた特異点「${singName}」が世界地図に刻まれた。`,
        effectLabel: '☄ 隕石衝突！',
        effectColor: '#b84824',
        radiusCells: 8,
        tags: ['天変地異', '隕石', 'クレーター', '地形変動', '特異点', singName],
        highlightReason: '天変地異・巨大隕石衝突',
        dualNote: {
          leftLabel: affectedNation ? `${affectedNation.name}の記録` : '被災地の記録',
          leftText: `「天が落ちてきたかのような轟音だった。だがクレーターから採掘される星鉄は、軍事と科学を飛躍させる希望ともなり得る。」`,
          rightLabel: '周辺諸国の観測',
          rightText: `「星々の裁きか、それとも天の贈り物か。一夜にして地図に新しいクレーター湖『${singName}』が刻まれた。」`,
        },
        nationDelta: {
          economy: -22,
          politics: -10,
          tech: 18,
          military: 14,
          magic: 12,
          stability: -16,
          popFactor: 0.74,
        },
        paramImpactSummary: '人口 -26% / 経済 -22 / 政治 -10 / 安定 -16 / 科学 +18 / 軍事 +14 / 魔導 +12',
        terrainChangeSummary: '大クレーター湖と周囲の荒野・丘陵が形成された',
        singularity: {
          name: singName,
          kind,
          categoryLabel: '星鉄クレーター特異点',
          color: '#b84824',
          icon: '☄',
          lore: `天外から落下した巨大隕石が穿ったクレーター湖。湖底と外輪山から希少な星鉄と宇宙鉱物が産出し、冶金・軍事・天文学の聖地となっている。`,
          ongoingEffectLabel: '星鉄鉱脈と天外金属',
          ongoingEffectSummary: '周辺国家の科学・軍事・魔導を継続的に引き上げる',
          paramImpactSummary: '人口 -26% / 経済 -22 / 科学 +18 / 軍事 +14 / 魔導 +12',
          terrainChangeSummary: '大クレーター湖と外輪丘陵の形成',
          auraBonus: { tech: 0.22, military: 0.18, magic: 0.12 },
        },
      };

    case 'nuke':
      return {
        visual: 'nuke',
        category: 'evolution',
        title: `【天変地異・核暴走】${areaLabel}で核爆発が発生！焦土の特異点「${singName}」が刻まれる`,
        description: `究極兵器の実験暴走か、禁断の実戦投入か――${areaLabel}で眩い閃光とキノコ雲が立ち昇り、豊かな大地は荒涼たる焦土へ変じた。科学と軍事の常識を覆す禁忌の特異点「${singName}」が残された。`,
        effectLabel: '☢ 核爆発・焦土化',
        effectColor: '#a63429',
        radiusCells: 7,
        tags: ['天変地異', '核爆発', '荒廃', '地形変動', '科学・兵器', '特異点', singName],
        highlightReason: '天変地異・核爆発と禁忌特異点',
        dualNote: {
          leftLabel: affectedNation ? `${affectedNation.name}の公式発表` : '当事者の声明',
          leftText: `「制御不能となった高出力炉の暴走事故である。直ちに封鎖と復興に全力を挙げる。」`,
          rightLabel: '世界諸国の非難',
          rightText: `「太陽の火を地上に降ろす愚行だ！ 特異点『${singName}』は文明の傲慢を永遠に戒める傷跡となるだろう。」`,
        },
        nationDelta: {
          economy: -30,
          culture: -18,
          politics: -18,
          tech: 20,
          military: 16,
          stability: -22,
          popFactor: 0.66,
        },
        paramImpactSummary: '人口 -34% / 経済 -30 / 文化 -18 / 政治 -18 / 安定 -22 / 科学 +20 / 軍事 +16',
        terrainChangeSummary: '広域が焦土・砂漠・荒野へと変貌した',
        singularity: {
          name: singName,
          kind,
          categoryLabel: '禁忌炉心・焦土特異点',
          color: '#a63429',
          icon: '☢',
          lore: `太陽の火が大地を焼いたガラス化クレーター。立ち入りが厳しく制限される一方、極限物理学と抑止思想の象徴として歴史に刻まれている。`,
          ongoingEffectLabel: '禁忌の残光と抑止の戒め',
          ongoingEffectSummary: '周辺国家の科学・軍事研究を刺激する一方、安定度をじわじわと圧迫する',
          paramImpactSummary: '人口 -34% / 経済 -30 / 文化 -18 / 政治 -18 / 科学 +20 / 軍事 +16',
          terrainChangeSummary: '広域の焦土化・砂漠化',
          auraBonus: { tech: 0.24, military: 0.16, stability: -0.1 },
        },
      };

    case 'grand_magic': {
      const sub = pick(['grand_magic_forest', 'grand_magic_lake', 'grand_magic_mountain'] as const, rng);
      const isForest = sub === 'grand_magic_forest';
      const isLake = sub === 'grand_magic_lake';
      return {
        visual: sub,
        category: 'science_magic',
        title: isForest
          ? `【天変地異・大魔法】${areaLabel}で創世禁呪が発動！聖樹林と特異点「${singName}」が出現`
          : isLake
            ? `【天変地異・大魔法】${areaLabel}で禁呪「蒼海召喚」発動！新内海と特異点「${singName}」誕生`
            : `【天変地異・大魔法】${areaLabel}で禁呪「巨峰創造」発動！新山脈と特異点「${singName}」隆起`,
        description: isForest
          ? `大魔導師たちが詠唱した禁忌の創世魔法により、${areaLabel}の地形が一夜で魔力に満ちた深い聖樹林へ変容。大地の理を書き換えた特異点「${singName}」が誕生した。`
          : isLake
            ? `膨大な魔力を解放した禁呪によって大地が沈降し、${areaLabel}に透き通る新内海と魔導特異点「${singName}」が出現した。`
            : `地脈を書き換える大魔法の余波で大地が天へ突き上がり、${areaLabel}に険しい新山脈と特異点「${singName}」がそびえ立った。`,
        effectLabel: isForest ? '✦ 大魔法・聖樹林生成' : isLake ? '✦ 禁呪・蒼海召喚' : '✦ 大魔法・山脈隆起',
        effectColor: '#7d4b8a',
        radiusCells: 7,
        tags: ['天変地異', '大魔法', '禁呪', '地形変動', '魔法', '特異点', singName],
        highlightReason: '天変地異・大魔法による地形改変',
        dualNote: {
          leftLabel: '魔導院の賛美',
          leftText: `「神の領域とされた地形すら、人の叡智と魔力で書き換えられることを証明したのだ！」`,
          rightLabel: '隣国の戦慄',
          rightText: `「地図そのものを変える禁呪など恐ろし過ぎる。特異点『${singName}』の魔力波は隣国にまで届いている……」`,
        },
        nationDelta: isForest
          ? { magic: 28, culture: 18, economy: 10, stability: 6, popFactor: 1.1 }
          : { magic: 26, culture: 12, economy: -14, politics: -8, stability: -10, popFactor: 0.88 },
        paramImpactSummary: isForest
          ? '魔導 +28 / 文化 +18 / 経済 +10 / 安定 +6 / 人口 +10%'
          : '魔導 +26 / 文化 +12 / 経済 -14 / 政治 -8 / 安定 -10 / 人口 -12%',
        terrainChangeSummary: isForest
          ? '広域が幻想聖樹林・肥沃盆地へ再生した'
          : isLake
            ? '大地が沈降し新たな内海と肥沃な湖岸が生まれた'
            : '新たな巨峰山脈が隆起した',
        singularity: {
          name: singName,
          kind,
          categoryLabel: '禁呪・大魔導特異点',
          color: '#7d4b8a',
          icon: '✦',
          lore: `古の大魔導師が地形そのものを書き換えた禁呪の残滓が息づく聖域。魔導・芸術・神秘思想の巡礼地となっている。`,
          ongoingEffectLabel: '創世魔力の余韻',
          ongoingEffectSummary: '周辺国家の魔導と文化を豊かに育み続ける',
          paramImpactSummary: isForest ? '魔導 +28 / 文化 +18 / 経済 +10' : '魔導 +26 / 文化 +12 / 経済 -14',
          terrainChangeSummary: isForest ? '聖樹林生成' : isLake ? '新内海出現' : '巨峰山脈隆起',
          auraBonus: { magic: 0.3, culture: 0.18, economy: isForest ? 0.1 : 0 },
        },
      };
    }

    case 'flood':
      return {
        visual: 'flood',
        category: 'evolution',
        title: `【天変地異・大洪水】${areaLabel}を未曾有の大洪水が襲う！新内海と特異点「${singName}」誕生`,
        description: `百日間の豪雨と氷河融解が重なり、${areaLabel}の低地が広範囲に水没。かつての平原は穏やかな新内海と肥沃な湿地帯へ姿を変え、水上交易の要衝となる特異点「${singName}」が生まれた。`,
        effectLabel: '🌊 大洪水・水没',
        effectColor: '#2c688a',
        radiusCells: 9,
        tags: ['天変地異', '大洪水', '自然災害', '水没', '地形変動', '特異点', singName],
        highlightReason: '天変地異・未曾有の大洪水',
        dualNote: {
          leftLabel: affectedNation ? `${affectedNation.name}の民` : '被災地の声',
          leftText: `「故郷は水底へ沈んだが、肥沃な沖積土と新たな内海港を築いて生き抜いてみせる。」`,
          rightLabel: '隣国の年代記',
          rightText: `「大洪水は諸国の地図を塗り替えた。新内海『${singName}』を巡る水上交易がすでに始まりつつある。」`,
        },
        nationDelta: {
          economy: -20,
          politics: -10,
          culture: 10,
          tech: 10,
          stability: -12,
          popFactor: 0.82,
        },
        paramImpactSummary: '人口 -18% / 経済 -20 / 政治 -10 / 安定 -12 / 科学(治水) +10 / 文化 +10',
        terrainChangeSummary: '低地が水没し新内海と肥沃な沖積盆地が形成された',
        singularity: {
          name: singName,
          kind,
          categoryLabel: '水没内海・治水特異点',
          color: '#2c688a',
          icon: '🌊',
          lore: `百日豪雨の大洪水によって生まれた内海と肥沃な湿地帯。沈んだ旧都の伝承とともに、豊かな水産資源と水上交易をもたらす。`,
          ongoingEffectLabel: '沖積の恵みと内海交易',
          ongoingEffectSummary: '周辺国家の経済・文化・治水技術を穏やかに押し上げる',
          paramImpactSummary: '人口 -18% / 経済 -20 / 科学 +10 / 文化 +10',
          terrainChangeSummary: '低地水没・新内海と肥沃流域の形成',
          auraBonus: { economy: 0.22, culture: 0.14, tech: 0.1 },
        },
      };

    case 'volcano':
    default:
      return {
        visual: 'volcano',
        category: 'evolution',
        title: `【天変地異・大噴火】${areaLabel}で超巨大火山が噴火！カルデラ峰と特異点「${singName}」出現`,
        description: `地鳴りとともに大地が裂け、噴き上がった溶岩と火山灰が${areaLabel}を覆い尽くした。気候寒冷化と経済打撃をもたらす一方、新たな火山峰と地熱を秘めた特異点「${singName}」が誕生した。`,
        effectLabel: '🌋 大火山噴火！',
        effectColor: '#a83c1e',
        radiusCells: 8,
        tags: ['天変地異', '火山噴火', '自然災害', '新山脈', '地形変動', '特異点', singName],
        highlightReason: '天変地異・超巨大火山噴火',
        dualNote: {
          leftLabel: '地質学者の記録',
          leftText: `「今は灰色の荒野だが、地熱と火山灰は百年後に豊かな土壌と鍛冶の恵みへと変わるであろう。」`,
          rightLabel: '周辺諸国の記録',
          rightText: `「空を覆う火山灰で三日間も太陽が赤く見えた。大地の怒りの前には帝国も無力だ。」`,
        },
        nationDelta: {
          economy: -24,
          culture: -8,
          military: 10,
          tech: 12,
          magic: 12,
          stability: -16,
          popFactor: 0.76,
        },
        paramImpactSummary: '人口 -24% / 経済 -24 / 文化 -8 / 安定 -16 / 科学 +12 / 魔導 +12 / 軍事 +10',
        terrainChangeSummary: '新たな火山カルデラ峰と広大な火山灰荒野が形成された',
        singularity: {
          name: singName,
          kind: 'volcano',
          categoryLabel: '火山カルデラ特異点',
          color: '#a83c1e',
          icon: '🌋',
          lore: `超巨大噴火によって生まれた灼熱のカルデラ峰。豊富な地熱・硫黄・黒曜石をもたらし、鍛冶冶金と火炎魔導の聖地となっている。`,
          ongoingEffectLabel: '地熱炉と黒曜石の恵み',
          ongoingEffectSummary: '周辺国家の科学・軍事・魔導の鍛冶技術を高める',
          paramImpactSummary: '人口 -24% / 経済 -24 / 科学 +12 / 魔導 +12 / 軍事 +10',
          terrainChangeSummary: '新火山峰と火山灰荒野の形成',
          auraBonus: { tech: 0.18, military: 0.16, magic: 0.16 },
        },
      };
  }
}
