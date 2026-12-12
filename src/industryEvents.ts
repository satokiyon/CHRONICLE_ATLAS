import { pick } from './civData';
import type { EventBlueprint, EventGenContext } from './eventCatalog';
import type { IndustrySector } from './types';

function rName(ctx: EventGenContext): string {
  return ctx.rival?.name ?? '周辺諸国';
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
// Combinatorial Vocabulary Banks for Industrial Sectors (第1〜第4次産業)
// ============================================================================

const EARLY_AGRI_INNOVATIONS = [
  {
    name: '大河灌漑運河網と三圃制輪作',
    detail: '河川からの重力灌漑と休耕地を組み合わせた三圃制が普及し、地力を損なわず穀物収量が大幅に向上した。',
    tag: '灌漑・三圃制',
  },
  {
    name: '山腹の石積み棚田と鉄製深耕犂',
    detail: '急峻な斜面に築かれた壮大な棚田と重量鉄犂の導入により、これまで未開墾だった丘陵が豊かな穀倉地帯へ生まれ変わった。',
    tag: '棚田開墾',
  },
  {
    name: '二期作稲作と水車揚水機構',
    detail: '早生品種と足踏み・水力揚水車の組み合わせで年二回の収穫が可能となり、大河流域の人口扶養力が劇的に高まった。',
    tag: '二期作・水車',
  },
];

const MID_AGRI_INNOVATIONS = [
  {
    name: '異大陸原産の高収量作物（紫塊茎芋・黄金玉蜀黍）の導入',
    detail: '痩せた土地や冷涼な気候でも育つ新大陸原産の主食作物が全国へ広まり、歴史的な飢饉の連鎖を断ち切る人口爆発をもたらした。',
    tag: '新大陸作物',
  },
  {
    name: 'クローバー・カブ四輪作農法（ノーフォーク式改良）',
    detail: '休耕地をなくし飼料作物と穀物を循環させる四輪作が確立。冬期の家畜飼育と堆肥循環が同時に進み、農業革命の礎となった。',
    tag: '四輪作農法',
  },
  {
    name: '干拓堤防と排水風車による低湿地農地化',
    detail: '海抜以下の湿地帯に堤防と排水風車群を築き、広大な肥沃農地と園芸温室帯を新たに生み出した。',
    tag: '干拓農地',
  },
];

const LATE_AGRI_INNOVATIONS = [
  {
    name: '気象制御ガラス温室群と精密点滴灌漑',
    detail: '温度・湿度・養液を自動制御する巨大温室農園が郊外に並び、真冬でも新鮮な果菜が市民の食卓へ届く時代となった。',
    tag: '精密温室農業',
  },
  {
    name: '高層水耕・垂直農園タワー（アグリ・スパイア）',
    detail: '都市中心部に築かれた多層式LED・光合成農園タワーが、わずかな土地と水で数十万人分の食料を安定供給し始めた。',
    tag: '垂直農園',
  },
  {
    name: '土壌微生物共生農法と自動収穫農機群',
    detail: '土壌マイクロバイオーム解析と自律走行コンバインの連携により、化学肥料を抑えながら過去最高の反収を記録した。',
    tag: 'スマート農業',
  },
];

const FISHING_VENTURES = [
  {
    name: '外洋遠洋漁業船団と塩漬け加工母船',
    detail: '大型帆走・動力漁船団が遠方の寒流・暖流合流点へ進出し、船上で即座に塩蔵加工を行うことで莫大な漁獲を本土へ持ち帰った。',
    tag: '遠洋漁業',
  },
  {
    name: '沿岸の真珠・牡蠣・海藻養殖場ネットワーク',
    detail: '穏やかな入江に木枠と浮き筏を張り巡らせた計画養殖が軌道に乗り、宝石級の養殖真珠と豊富な海産物が国の主要輸出品となった。',
    tag: '沿岸養殖・真珠',
  },
  {
    name: '極海捕鯨船団と灯油・鯨油産業の隆盛',
    detail: '荒海を越えて出漁する捕鯨船団がもたらす高純度の鯨油が、都市の街灯と工場の潤滑油を一手に支える基幹資源となった。',
    tag: '捕鯨・鯨油',
  },
  {
    name: '潮汐定置網と漁業協同組合の資源管理憲章',
    detail: '乱獲を防ぐ禁漁期と網目規制を漁師たち自らが定めた「海を守る憲章」が機能し、百年先まで尽きぬ豊かな漁場が維持された。',
    tag: '持続的漁業',
  },
];

const FORESTRY_VENTURES = [
  {
    name: '王室造船材ギルド（大杉・樫の計画林業）',
    detail: '艦船の竜骨や大建築の梁に適した真っ直ぐな大木を百年単位で育てる専門林業ギルドが発足し、良質木材の供給拠点となった。',
    tag: '造船材ギルド',
  },
  {
    name: '百年輪伐法と「一伐三植」の持続的植林令',
    detail: '森林枯渇と洪水への危機感から、伐採区画を厳格に輪番管理し三倍の苗木を植える植林令が施行。緑の山河と林産収入を両立した。',
    tag: '持続的植林',
  },
  {
    name: '大河筏流し（いかだながし）木材輸送と木炭・松脂産業',
    detail: '奥山で伐り出した巨木を大河の急流に乗せて下流へ運ぶ筏師集団が活躍。副産物の良質木炭・松脂・漆が製鉄と造船を支えた。',
    tag: '筏流し・木炭',
  },
];

const LIVESTOCK_VENTURES = [
  {
    name: '草原の駿馬・軍馬血統登録と大牧場連盟',
    detail: '持久力と脚力に優れた名馬の血統を厳格に記録・交配する牧場網が整備され、騎兵の機動力と陸路駅伝の速度が飛躍的に高まった。',
    tag: '名馬育成',
  },
  {
    name: '羊毛黄金ブームと高地移牧（トランスヒューマンス）制度',
    detail: '夏は涼しい高山、冬は温暖な低地へ数万頭の羊群を移動させる大牧畜道が整備され、上質な羊毛が大陸中の織物工房から奪い合いとなった。',
    tag: '羊毛・移牧',
  },
  {
    name: '酪農チーズ・発酵乳の熟成洞窟と畜産協同組合',
    detail: '乳牛と山羊の品種改良に加え、天然の石灰洞窟を熟成庫とする酪農組合が誕生。保存性の高い黄金チーズが重要な交易品となった。',
    tag: '酪農・チーズ',
  },
];

const MANA_GENERATION_METHODS = [
  {
    name: '深層竜脈タップ（魔脈掘削塔）と魔素採掘井',
    detail: '大地の奥深くを流れる竜脈へ魔導穿孔塔を打ち込み、高濃度の粗魔素を安全に汲み上げる基幹採取プラントが稼働した。',
    tag: '竜脈タップ',
  },
  {
    name: '水晶温室による高純度マナ結晶の計画栽培',
    detail: '月光と微弱な詠唱共鳴を当てて種結晶を育てる「魔素農園」が実用化。天然鉱脈に頼らぬ持続可能な魔素生産が幕を開けた。',
    tag: '魔素結晶栽培',
  },
  {
    name: '精霊泉ボトリングと夜空の星露（アストラル・デュー）収集網',
    detail: '聖域の湧水と高山の夜霧から微細なエーテル粒子を捕集する収集塔群が建設され、錬金工房や魔導都市への供給網が整った。',
    tag: '星露・精霊泉採取',
  },
];

const QUANTUM_FUSION_METHODS = [
  {
    name: '静止軌道太陽光・核融合エネルギー採取アレイ',
    detail: '大気圏外に展開された巨大集光鏡とヘリウム核融合炉から地上へマイクロ波送電する宇宙エネルギー採取業が本格稼働した。',
    tag: '軌道核融合',
  },
  {
    name: '衛星レゴリス・ヘリウム3採掘船団とプラズマ採掘炉',
    detail: '無人の採掘艦隊が衛星表土と小惑星帯から核融合燃料および高密度プラズマ資源を大量回収し、地上文明のエネルギー制約を吹き飛ばした。',
    tag: 'プラズマ・月面採掘',
  },
  {
    name: '零点真空エネルギー抽出井戸（ゼロポイント・ハーベスター）',
    detail: '量子真空のゆらぎから微小なエネルギーを連続抽出する画期的な「量子融合井戸」が実用化され、究極の第一次エネルギー産業が誕生した。',
    tag: '零点エネルギー',
  },
];

const METALLURGY_METHODS = [
  {
    name: '水車ふいご高炉と転炉鋼（ベッセマー式）大量製鉄',
    detail: '採掘された鉄鉱石と林業の木炭・石炭を結びつけた大型高炉群が稼働。強靭な鋼材が従来の十分の一の費用で量産され始めた。',
    tag: '高炉・製鋼',
  },
  {
    name: '秘銀（ミスリル）・魔導鋼の共鳴鍛造コンビナート',
    detail: '粗魔素と希少鉱石を炉内で同調させる共鳴精錬法が完成。軽くて折れぬ魔導合金が建築・造船・武具の常識を塗り替えた。',
    tag: '魔導合金精錬',
  },
  {
    name: '真空アーク溶解チタン・超耐熱合金プラント',
    detail: '超高純度の金属を無酸素炉で精錬する近代冶金工場が稼働し、航空機・タービン・軌道ロケットの骨格を支える基幹産業となった。',
    tag: '超合金冶金',
  },
];

const TEXTILE_METHODS = [
  {
    name: '水力・蒸気連動の自動紡績機と大織物工場群',
    detail: '畜産業の羊毛と農業の綿花を大量に受け入れる大規模紡績工場が河岸に林立。安価で丈夫な布地が大陸中の市場を席巻した。',
    tag: '紡績・自動織機',
  },
  {
    name: '官営模範製糸場と貝紫・藍染の高級織物ブランド',
    detail: '養蚕農家の繭から均一な極細生糸を繰り出す製糸工場と、伝統の染色ギルドが融合。王侯貴族が競って求める高級絹織物が外貨を稼ぎ出した。',
    tag: '製糸・染色工業',
  },
  {
    name: '魔素織り耐火・防寒布と機能性スマート繊維プラント',
    detail: '精製魔素や極細合成繊維を織り込んだ次世代テキスタイル工場が稼働。極地探検服から防火外装まで幅広い産業需要を満たした。',
    tag: '機能性繊維',
  },
];

const FOOD_PROCESSING_METHODS = [
  {
    name: '塩蔵・燻製加工場と大醸造ギルド（麦酒・葡萄酒・醤油）',
    detail: '農業の穀物と漁業の海産物を長期保存できる加工・醸造工房が発展。冬期の食卓と長距離キャラバンの携行食が劇的に豊かになった。',
    tag: '醸造・塩蔵加工',
  },
  {
    name: '加熱殺菌缶詰工場と瓶詰保存食の量産革命',
    detail: '密閉容器で食材を数年間腐らせず保存する缶詰・瓶詰工場が港町に誕生。遠洋航海での壊血病と遠征軍の兵糧不足を一挙に解消した。',
    tag: '缶詰・食品加工',
  },
  {
    name: '冷凍コールドチェーンと乳製品・水産自動加工廠',
    detail: 'アンモニア冷凍機と保冷貨車の普及により、遠隔地の牧場と漁港から鮮度を保ったまま都市へ届ける近代食品工業が確立された。',
    tag: '冷凍加工・保冷網',
  },
  {
    name: '精密発酵・培養食および完全栄養合成プラント',
    detail: '微生物発酵と細胞培養により、広大な牧地を使わず上質な乳製品や熟成肉を再現する次世代フードプラントが都市の食料自給率を押し上げた。',
    tag: '培養食・精密発酵',
  },
];

// ============================================================================
// Industrial Sector Blueprint Registry (28 rich combinatorial blueprints)
// ============================================================================

export const INDUSTRY_EVENT_BLUEPRINTS: EventBlueprint[] = [
  // ==========================================================================
  // 1. PRIMARY SECTOR (第一次産業: 農業・漁業・林業・畜産業・採鉱・魔素生成・量子融合)
  // ==========================================================================
  {
    id: 'ind1_agriculture_revolution',
    weight: (ctx) => {
      const biomeBoost = ctx.biome === 'fertile_basin' || ctx.biome === 'plains' ? 1.55 : 1.0;
      const eraBoost = ctx.year < 2600 ? 1.25 : 0.9;
      return biomeBoost * eraBoost;
    },
    build: (ctx) => {
      const pool =
        ctx.year < 1000
          ? EARLY_AGRI_INNOVATIONS
          : ctx.year < 2800
            ? MID_AGRI_INNOVATIONS
            : LATE_AGRI_INNOVATIONS;
      const innov = pick(pool, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'industry_primary',
        title: `【第一次産業・農業】${ctx.nation.name}、「${innov.name}」で空前の大豊作`,
        description: `${city}周辺の${ctx.biomeLabel}を中心に「${innov.name}」が導入された。${innov.detail}余剰農産物は都市の手工業と商業へと流れ込み、国の基盤を盤石にしている。`,
        importance: 2,
        tags: ['産業', '第一次産業', '農業', innov.tag, ctx.nation.name],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}農務長官の報告`,
          leftText: `「穀倉が溢れんばかりだ！ 飢えの恐怖から解放された民は、今や学問とものづくりに力を注げる！」`,
          rightLabel: `${rName(ctx)}の農政視察団`,
          rightText: `「${ctx.nation.name}の人口増加の秘密はあの農法にあるのか。早急に種苗と技術を持ち帰らねば。」`,
        },
        effect: { color: '#4d7c3f', label: '農業革新', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.stability = clampStab(nation.stability + 8);
          nation.techLevel = clampStat(nation.techLevel + 6);
          nation.economyLevel = clampStat(nation.economyLevel + 12);
          if (nation.eraStatus === '停滞') nation.eraStatus = '安定期';
          return { popFactor: 1.09 };
        },
      };
    },
  },
  {
    id: 'ind1_fishing_maritime',
    weight: (ctx) => {
      const coastBoost =
        ctx.biome === 'coast' || ctx.biome === 'fertile_basin' || ctx.nation.archetypeId === 'maritime_republic'
          ? 1.6
          : 0.95;
      return coastBoost;
    },
    build: (ctx) => {
      const venture = pick(FISHING_VENTURES, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'industry_primary',
        title: `【第一次産業・漁業】${ctx.nation.name}、「${venture.name}」が海産ブームを牽引`,
        description: `${city}の漁港を拠点とする「${venture.name}」が大成功を収めた。${venture.detail}港町には造船・網元・加工商人が集まり、活気あふれる海洋経済圏が形成された。`,
        importance: 2,
        tags: ['産業', '第一次産業', '漁業', '海産', venture.tag, ctx.nation.name],
        involveRival: true,
        dualNote: {
          leftLabel: `${city}漁業組合長`,
          leftText: `「潮目を読み、海の恵みを無駄なく活かす――この港の魚と真珠が国の台所と金庫を支えているんだ！」`,
          rightLabel: `${rName(ctx)}の海事評議会`,
          rightText: `「${ctx.nation.name}の漁船団が公海の好漁場を席巻している。漁業協定と入漁権の交渉を急ぐべきだ。」`,
        },
        effect: { color: '#2d7873', label: '漁業振興', kind: 'ripple', radius: 54 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 7);
          nation.cultureLevel = clampStat(nation.cultureLevel + 6);
          nation.economyLevel = clampStat(nation.economyLevel + 12);
          nation.stability = clampStab(nation.stability + 6);
          return { popFactor: 1.06 };
        },
      };
    },
  },
  {
    id: 'ind1_forestry_timber',
    weight: (ctx) => {
      if (ctx.biome === 'forest' || ctx.nation.archetypeId === 'sylvan_kingdom') return 1.65;
      if (ctx.biome === 'hills' || ctx.biome === 'mountain') return 1.25;
      if (ctx.biome === 'desert') return 0.35;
      return 0.95;
    },
    build: (ctx) => {
      const venture = pick(FORESTRY_VENTURES, ctx.rng);
      return {
        category: 'industry_primary',
        title: `【第一次産業・林業】${ctx.nation.name}、「${venture.name}」を確立`,
        description: `${ctx.biomeLabel}の豊かな森林資源を背景に、${ctx.nation.name}で「${venture.name}」が軌道に乗った。${venture.detail}良質な木材と木炭の安定供給は、のちの造船と製鉄業の命綱となっている。`,
        importance: 2,
        tags: ['産業', '第一次産業', '林業', '植林', '木材', venture.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '山林管理長老の言葉',
          leftText: `「木を伐る者は百年後の孫のために苗を植える。森が栄えてこそ船も炉も街も生き続けるのだ。」`,
          rightLabel: `${rName(ctx)}の造船技師`,
          rightText: `「${ctx.nation.name}産の乾燥杉と樫材は節が少なく最高級だ。高値を払ってでも輸入枠を確保せねば。」`,
        },
        effect: { color: '#3b7a4b', label: '林業・植林振興', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 7);
          nation.militaryPower = clampStat(nation.militaryPower + 6);
          nation.economyLevel = clampStat(nation.economyLevel + 10);
          nation.stability = clampStab(nation.stability + 7);
          nation.cultureLevel = clampStat(nation.cultureLevel + 5);
          return {};
        },
      };
    },
  },
  {
    id: 'ind1_livestock_pastoral',
    weight: (ctx) => {
      if (ctx.biome === 'plains' || ctx.nation.archetypeId === 'steppe_confederacy') return 1.6;
      if (ctx.biome === 'hills' || ctx.biome === 'desert') return 1.2;
      return 0.9;
    },
    build: (ctx) => {
      const venture = pick(LIVESTOCK_VENTURES, ctx.rng);
      return {
        category: 'industry_primary',
        title: `【第一次産業・畜産業】${ctx.nation.name}、「${venture.name}」で牧畜黄金期へ`,
        description: `${ctx.biomeLabel}の広大な牧草地を活かし、${ctx.nation.name}で「${venture.name}」が大きく花開いた。${venture.detail}羊毛・乳製品・皮革・軍馬の供給増が、国内の紡績や交易を力強く後押ししている。`,
        importance: 2,
        tags: ['産業', '第一次産業', '畜産業', '牧畜', venture.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '牧場連盟の代表',
          leftText: `「風と草と家畜の息吹こそ我らの富だ！ 上質な羊毛と駿馬があれば、どんな冬も戦も怖くない！」`,
          rightLabel: `${rName(ctx)}の織物・騎兵評`,
          rightText: `「${ctx.nation.name}の羊毛価格が下がれば我が国の毛織物業が潤うが、あの駿馬軍団は戦場で厄介だな。」`,
        },
        effect: { color: '#7a8a3b', label: '畜産ブーム', kind: 'golden', radius: 54 },
        apply: ({ nation }) => {
          nation.militaryPower = clampStat(nation.militaryPower + 8);
          nation.cultureLevel = clampStat(nation.cultureLevel + 7);
          nation.economyLevel = clampStat(nation.economyLevel + 11);
          nation.stability = clampStab(nation.stability + 5);
          return { popFactor: 1.05 };
        },
      };
    },
  },
  {
    id: 'ind1_mining_salt_quarry',
    weight: (ctx) => {
      if (ctx.biome === 'hills' || ctx.biome === 'mountain' || ctx.nation.archetypeId === 'deep_forge') return 1.5;
      return 0.85;
    },
    build: (ctx) => {
      const kind = pick(
        [
          {
            name: '大塩田と「塩の道」専売網',
            detail: '沿岸と岩塩坑から純度の高い白塩を量産する仕組みが整い、食品保存と国庫収入を支える「白い黄金」となった。',
            tag: '製塩業',
          },
          {
            name: '排水揚水機構による深部石炭・鉄鉱脈の開削',
            detail: '湧水を汲み上げる排水装置の実用化により、地下深層の豊富な石炭と良質鉄鉱石が本格的に採掘され始めた。',
            tag: '採炭・採鉱業',
          },
          {
            name: '白亜大理石と花崗岩の石切り場組合',
            detail: '滑車と軌道台車を備えた巨大石切り場が稼働し、大聖堂・運河閘門・城壁の建設速度を一挙に引き上げた。',
            tag: '採石業',
          },
        ],
        ctx.rng
      );
      return {
        category: 'industry_primary',
        title: `【第一次産業・採鉱製塩】${ctx.nation.name}、「${kind.name}」が国力を底上げ`,
        description: `${ctx.nation.name}の${ctx.biomeLabel}にて「${kind.name}」が本格稼働した。${kind.detail}`,
        importance: 2,
        tags: ['産業', '第一次産業', '鉱業', '資源採取', kind.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '鉱山・塩田監督官',
          leftText: `「大地が抱える資源を掘り起こしてこそ、都市の炉に火が灯り、国の血管に富が巡るのだ。」`,
          rightLabel: `${rName(ctx)}の通商報告`,
          rightText: `「${ctx.nation.name}が基礎資源の自給率を高めた。禁輸による揺さぶりが効きにくくなるぞ。」`,
        },
        effect: { color: '#6b6554', label: '資源採掘拡大', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 8);
          nation.militaryPower = clampStat(nation.militaryPower + 6);
          nation.economyLevel = clampStat(nation.economyLevel + 14);
          nation.stability = clampStab(nation.stability + 5);
          return {};
        },
      };
    },
  },
  {
    id: 'ind1_mana_generation',
    weight: (ctx) => {
      if (ctx.nation.genre === 'fantasy') return 1.85;
      if (ctx.nation.magicLevel >= 45) return 1.3;
      if (ctx.eraName.includes('魔法') || ctx.eraName.includes('錬金') || ctx.eraName.includes('魔導')) return 1.25;
      return ctx.year >= 400 ? 0.45 : 0.2;
    },
    build: (ctx) => {
      const method = pick(MANA_GENERATION_METHODS, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'industry_primary',
        title: `【第一次産業・魔素生成業】${ctx.nation.name}、「${method.name}」で魔素供給網を構築`,
        description: `${city}近郊の魔力結節点にて「${method.name}」が商業稼働を開始した。${method.detail}採取された粗魔素は錬金精製や魔導具製造の原料として高値で取引されている。`,
        importance: 2,
        tags: ['産業', '第一次産業', '魔素生成業', 'エーテル採取', '竜脈', method.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '魔素採取ギルド長',
          leftText: `「石炭や石油と同じく、これからの時代を動かす根源は純粋な魔素だ。竜脈の脈動を余さず収穫してみせる！」`,
          rightLabel: `${rName(ctx)}の魔導監査官`,
          rightText: `「${ctx.nation.name}が魔素の大量採取に成功したとは……。過剰汲み上げで竜脈枯渇を招かねばよいがな。」`,
        },
        effect: { color: '#7d4b8a', label: '魔素生成業', kind: 'golden', radius: 58 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 15);
          nation.techLevel = clampStat(nation.techLevel + 6);
          nation.economyLevel = clampStat(nation.economyLevel + 12);
          nation.stability = clampStab(nation.stability + 6);
          return {};
        },
      };
    },
  },
  {
    id: 'ind1_quantum_fusion_extraction',
    weight: (ctx) => {
      if (ctx.nation.genre === 'scifi') return 1.85;
      if (ctx.year >= 2200 || ctx.nation.techLevel >= 100) return 1.35;
      if (ctx.year >= 1400 && ctx.nation.techLevel >= 65) return 0.7;
      return 0;
    },
    build: (ctx) => {
      const method = pick(QUANTUM_FUSION_METHODS, ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'industry_primary',
        title: `【第一次産業・量子融合業】${ctx.nation.name}、「${method.name}」を実用化！`,
        description: `${city}のエネルギー庁は「${method.name}」の商業運用に踏み切った。${method.detail}無尽蔵に近いクリーンエネルギーと希少プラズマの獲得により、産業全体の出力が次元を超えた。`,
        importance: 3,
        tags: ['産業', '第一次産業', '量子融合業', '核融合', '零点エネルギー', method.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '量子エネルギー庁長官',
          leftText: `「化石燃料の奪い合いは過去の歴史となった。星々と真空から直接エネルギーを汲み上げる時代の幕開けだ！」`,
          rightLabel: `${rName(ctx)}の戦略局`,
          rightText: `「${ctx.nation.name}はエネルギー自給の壁を完全に突破した。このままでは産業競争で決定的な差がつく！」`,
        },
        effect: { color: '#1f7a7a', label: '量子融合採取', kind: 'star', radius: 64 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 18);
          nation.militaryPower = clampStat(nation.militaryPower + 8);
          nation.economyLevel = clampStat(nation.economyLevel + 16);
          nation.stability = clampStab(nation.stability + 7);
          return { popFactor: 1.05 };
        },
      };
    },
  },
  {
    id: 'ind1_primary_ecological_shift',
    weight: () => 0.85,
    build: (ctx) => {
      const scenario = pick(
        [
          {
            title: '回遊魚ルートの大変動と新漁法への転換',
            desc: `海流の周期変化により${ctx.nation.name}沿岸のニシン・イワシ漁場が一時激減。漁師たちは深海延縄と沿岸養殖へ舵を切り、苦難の末に新たな海産産業を築き上げた。`,
            left: '「海は気まぐれだが、漁師の知恵はもっとしぶとい。獲る漁業から育てる漁業へ変わる好機だ！」',
            right: '「漁港の危機を数年で克服するとは。やはり海に生きる民の適応力は侮れぬ。」',
            tag: '漁場変動・適応',
          },
          {
            title: '牧草地「囲い込み運動」を巡る農村再編',
            desc: `羊毛と穀物の商業生産を高めるため、${ctx.nation.name}各地で共有地を区画する「囲い込み」が進行。農業生産性は跳ね上がった一方、職を求めた農民たちが都市の工場へと流入し始めた。`,
            left: '「計画的な大農場経営こそ、増え続ける都市人口と織物工場を養う唯一の道なのだ。」',
            right: '「古来の入会地を失った小農の嘆きは深い。都市の受け入れ策がなければ社会不安を招くぞ。」',
            tag: '囲い込み運動',
          },
          {
            title: '森林・土壌保全憲章と循環型第一次産業の誕生',
            desc: `長年の乱伐と連作障害に直面した${ctx.nation.name}は、林業・農業・畜産業の三者が堆肥と水源を循環させる「大地保全憲章」を制定。荒れ地が十年で緑豊かな生産地へと蘇った。`,
            left: '「山を守れば川が清まり、川が清まれば田畑と海が豊かになる。すべての第一次産業は一つなのだ。」',
            right: '「短期の伐採利益を抑えて百年先を選んだか。見事な長期的視野と言うほかない。」',
            tag: '循環型産業',
          },
        ],
        ctx.rng
      );
      return {
        category: 'industry_primary',
        title: `【第一次産業の転換】${ctx.nation.name}、${scenario.title}`,
        description: scenario.desc,
        importance: 2,
        tags: ['産業', '第一次産業', '資源管理', scenario.tag],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}産業評議会`,
          leftText: scenario.left,
          rightLabel: `${rName(ctx)}の経済観測`,
          rightText: scenario.right,
        },
        effect: { color: '#5c8a47', label: '第一次産業再編', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 8);
          nation.cultureLevel = clampStat(nation.cultureLevel + 6);
          nation.economyLevel = clampStat(nation.economyLevel + 10);
          nation.politicsLevel = clampStat(nation.politicsLevel + 6);
          nation.stability = clampStab(nation.stability + 4);
          return {};
        },
      };
    },
  },

  // ==========================================================================
  // 2. SECONDARY SECTOR (第二次産業: 製鉄・紡績・造船・錬金精製・自動人形/ゴーレム・軌道造船・食品加工)
  // ==========================================================================
  {
    id: 'ind2_metallurgy_blast_furnace',
    weight: (ctx) => (ctx.year >= 120 || ctx.nation.techLevel >= 16 ? 1.25 : 0.3),
    build: (ctx) => {
      const method =
        ctx.nation.genre === 'fantasy' && ctx.rng() < 0.55
          ? METALLURGY_METHODS[1]
          : ctx.year >= 2200 && ctx.rng() < 0.55
            ? METALLURGY_METHODS[2]
            : METALLURGY_METHODS[0];
      const city = cityOrCap(ctx);
      return {
        category: 'industry_secondary',
        title: `【第二次産業・冶金製鉄】${ctx.nation.name}の${city}で「${method.name}」が稼働`,
        description: `国内の鉱業と林業が生み出す資源を加工すべく、${city}に「${method.name}」が建設された。${method.detail}鉄と鋼の轟音が国の工業力を一段階押し上げている。`,
        importance: 2,
        tags: ['産業', '第二次産業', '製造業', '製鉄・冶金', method.tag],
        involveRival: true,
        dualNote: {
          leftLabel: `${city}製鉄所長`,
          leftText: `「真っ赤に溶けた鋼が型へ流れ込む瞬間こそ、国の背骨が鍛えられる瞬間だ！」`,
          rightLabel: `${rName(ctx)}の軍務・工業評`,
          rightText: `「${ctx.nation.name}の鋼材生産量が倍増した。鉄道も橋も大砲も、あれだけの炉があれば自在に造れるぞ。」`,
        },
        effect: { color: '#8c552b', label: '高炉・製鉄革命', kind: 'golden', radius: 58 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 13);
          nation.militaryPower = clampStat(nation.militaryPower + 12);
          nation.economyLevel = clampStat(nation.economyLevel + 14);
          nation.stability = clampStab(nation.stability + 4);
          return {};
        },
      };
    },
  },
  {
    id: 'ind2_textile_mills',
    weight: (ctx) => (ctx.year >= 250 || ctx.nation.techLevel >= 20 ? 1.2 : 0.4),
    build: (ctx) => {
      const method =
        ctx.nation.genre === 'fantasy' || ctx.year >= 2600
          ? pick(TEXTILE_METHODS, ctx.rng)
          : pick(TEXTILE_METHODS.slice(0, 2), ctx.rng);
      const city = cityOrCap(ctx);
      return {
        category: 'industry_secondary',
        title: `【第二次産業・繊維紡績】${ctx.nation.name}、「${method.name}」で輸出大国へ`,
        description: `畜産の羊毛や農業の綿花・生糸を高度加工する「${method.name}」が${city}で急成長した。${method.detail}街角には多様な色彩の衣装が溢れ、都市の生活文化も華やいだ。`,
        importance: 2,
        tags: ['産業', '第二次産業', '製造業', '繊維・紡績', method.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '織物工業組合の宣言',
          leftText: `「かつて王侯だけの贅沢だった上質な布が、今や世界中の市民のワードローブを彩っている！」`,
          rightLabel: `${rName(ctx)}の手工業ギルド`,
          rightText: `「${ctx.nation.name}の工場製織物が安すぎて太刀打ちできぬ。我が国も機械化か保護関税を急がねば。」`,
        },
        effect: { color: '#a36438', label: '紡績工業ブーム', kind: 'golden', radius: 54 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 11);
          nation.techLevel = clampStat(nation.techLevel + 10);
          nation.economyLevel = clampStat(nation.economyLevel + 15);
          nation.stability = clampStab(nation.stability + 4);
          return { popFactor: 1.05 };
        },
      };
    },
  },
  {
    id: 'ind2_shipbuilding_heavy_machinery',
    weight: (ctx) => (ctx.year >= 250 || ctx.nation.techLevel >= 22 ? 1.2 : 0.35),
    build: (ctx) => {
      const project = pick(
        [
          {
            name: '大型乾ドックと遠洋帆船・鋼鉄艦の連続造船廠',
            detail: '林業の良質木材と高炉鋼材を統合する大型造船所が完成。規格化された船体設計により、商船と護衛艦の建造期間が半分に短縮された。',
            tag: '造船業',
          },
          {
            name: '互換性部品と精密工作機械の標準マザー工場',
            detail: '旋盤・フライス盤による精密加工で部品の完全互換性を実現。農機・蒸気機関・時計・火器まであらゆる機械の量産と修理が容易になった。',
            tag: '工作機械・重工業',
          },
          {
            name: '大型飛空艇ドックと重機タービン製作所',
            detail: '軽量合金の骨組みと高出力機関を組み立てる巨大格納庫工場が稼働し、空と陸の重機インフラを一手に生産し始めた。',
            tag: '重機・飛空艇建造',
          },
        ],
        ctx.rng
      );
      const city = cityOrCap(ctx);
      return {
        category: 'industry_secondary',
        title: `【第二次産業・造船重機】${ctx.nation.name}の${city}に「${project.name}」が完成`,
        description: `${city}の臨海・河川工業区に「${project.name}」が落成した。${project.detail}`,
        importance: 2,
        tags: ['産業', '第二次産業', '製造業', '造船・重機', project.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '造船・機械総技師',
          leftText: `「機械を作る機械、船を連続で送り出すドック――これこそ近代工業国家の心臓部だ！」`,
          rightLabel: `${rName(ctx)}の海軍・商務評`,
          rightText: `「${ctx.nation.name}の進水ペースが尋常ではない。海の覇権と物流シェアを奪われる前に増強を急げ！」`,
        },
        effect: { color: '#7a4f2d', label: '造船・重機工廠', kind: 'golden', radius: 58 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 12);
          nation.militaryPower = clampStat(nation.militaryPower + 11);
          nation.economyLevel = clampStat(nation.economyLevel + 14);
          nation.stability = clampStab(nation.stability + 5);
          return {};
        },
      };
    },
  },
  {
    id: 'ind2_alchemy_mana_refining',
    weight: (ctx) => {
      if (ctx.nation.genre === 'fantasy') return 1.8;
      if (ctx.nation.magicLevel >= 35) return 1.2;
      if (ctx.eraName.includes('魔法') || ctx.eraName.includes('錬金')) return 1.2;
      return 0.25;
    },
    build: (ctx) => {
      const plant = pick(
        [
          {
            name: '高純度魔素分留精製プラント',
            detail: '魔素生成業から届く粗魔素を多段蒸留し、不純物ゼロの結晶燃料へと精製する巨大錬金工場が稼働した。',
            tag: '魔素精製',
          },
          {
            name: '治癒霊薬・規格ポーション量産ボトリング工房',
            detail: '薬草農業と精霊泉の恵みを厳格な配合で自動調合・瓶詰する工場が誕生。戦傷と流行病から無数の市民の命を救っている。',
            tag: '錬金製薬',
          },
          {
            name: 'ルーン魔導回路・魔導灯の標準組立工場',
            detail: '熟練魔導師の一品物だった魔導具を精密刻印板で量産化。街灯・冷暖房・家庭用魔導炉が一般庶民の家々へ普及した。',
            tag: '魔導具製造',
          },
        ],
        ctx.rng
      );
      const city = cityOrCap(ctx);
      return {
        category: 'industry_secondary',
        title: `【第二次産業・錬金精製】${ctx.nation.name}、「${plant.name}」で魔導工業化`,
        description: `${city}の錬金工業区に「${plant.name}」が設立された。${plant.detail}`,
        importance: 2,
        tags: ['産業', '第二次産業', '錬金精製', '魔導具製造', plant.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '王立錬金工業院長',
          leftText: `「秘術を市民の暮らしへ届けるのが真の錬金工業だ。均一な品質と安全な魔導具が世界を豊かにする！」`,
          rightLabel: `${rName(ctx)}の伝統魔導師団`,
          rightText: `「工場で量産されたポーションや魔導具が市場を席巻している……だが価格と性能は認めざるを得ぬ。」`,
        },
        effect: { color: '#8a4c78', label: '錬金精製工場', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 14);
          nation.techLevel = clampStat(nation.techLevel + 9);
          nation.cultureLevel = clampStat(nation.cultureLevel + 7);
          nation.economyLevel = clampStat(nation.economyLevel + 13);
          return { popFactor: 1.04 };
        },
      };
    },
  },
  {
    id: 'ind2_automata_golem_foundry',
    weight: (ctx) => {
      if (ctx.nation.genre === 'scifi' || ctx.nation.genre === 'fantasy') return 1.35;
      if (ctx.year >= 1100 || ctx.nation.techLevel >= 60 || ctx.nation.magicLevel >= 60) return 1.15;
      return 0;
    },
    build: (ctx) => {
      const foundry =
        ctx.nation.genre === 'fantasy'
          ? {
              name: 'ルーン刻印・自律ゴーレム重工業廠',
              detail: '精錬鋼と魔素核を組み合わせた作業用・建設用ゴーレムの組立ラインが完成。危険な鉱山採掘や大堤防工事を昼夜問わず担い始めた。',
              tag: 'ゴーレム製造',
            }
          : ctx.nation.genre === 'scifi' || ctx.year >= 2400
            ? {
                name: '自律アンドロイド・産業ロボット無人スマート工場',
                detail: '精密センサーとAI制御を備えた人型・多関節ロボットが自ら次世代機を組み立てる完全自動化ファクトリーが稼働した。',
                tag: 'アンドロイド・ロボット製造',
              }
            : {
                name: '歯車式自動人形（オートマタ）と連続ベルト組立工場',
                detail: '精密時計技術と分業コンベアを融合させた画期的な自動機械工廠が誕生し、製造業の生産効率を数倍へ跳ね上げた。',
                tag: '自動人形・分業生産',
              };
      const city = cityOrCap(ctx);
      return {
        category: 'industry_secondary',
        title: `【第二次産業・自動製造】${ctx.nation.name}の${city}で「${foundry.name}」が始動！`,
        description: `${city}に建設された「${foundry.name}」が本格量産に入った。${foundry.detail}`,
        importance: 3,
        tags: ['産業', '第二次産業', '自動化工場', foundry.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '自動化推進派の技師長',
          leftText: `「危険で過酷な重労働は機械とゴーレムに任せ、人はより創造的な仕事へ羽ばたくべきだ！」`,
          rightLabel: '職人組合・労働派の懸念',
          rightText: `「生産量は驚異的だが、職を失う工員たちの生活と再教育をどう保障するつもりなのか！」`,
        },
        effect: { color: '#6e528c', label: '自動製造工廠', kind: 'star', radius: 60 },
        apply: ({ nation }) => {
          if (nation.genre === 'fantasy') {
            nation.magicLevel = clampStat(nation.magicLevel + 14);
          } else {
            nation.techLevel = clampStat(nation.techLevel + 16);
          }
          nation.militaryPower = clampStat(nation.militaryPower + 10);
          nation.economyLevel = clampStat(nation.economyLevel + 16);
          nation.stability = clampStab(nation.stability - 2);
          return {};
        },
      };
    },
  },
  {
    id: 'ind2_orbital_shipyard_zerog',
    weight: (ctx) => {
      if (ctx.nation.genre === 'scifi' && ctx.year >= 1200) return 1.8;
      if (ctx.year >= 2200 || ctx.nation.techLevel >= 115) return 1.3;
      return 0;
    },
    build: (ctx) => {
      const yard = pick(
        [
          {
            name: '静止軌道造船ドックと大型星間輸送艦の建造',
            detail: '重力の制約がない軌道空間で超大型船体を組み上げる宇宙造船所が稼働。小惑星資源と核融合炉を直接組み込んだ新世代艦が進宙した。',
            tag: '軌道造船所',
          },
          {
            name: '無重力単結晶半導体・超純度光学ガラス製造プラント',
            detail: '対流のない微小重力環境でのみ結晶化できる完璧な半導体ウェハーと超高純度レンズが量産され、大陸中の計算機性能を一挙に塗り替えた。',
            tag: '無重力製造業',
          },
        ],
        ctx.rng
      );
      return {
        category: 'industry_secondary',
        title: `【第二次産業・軌道製造】${ctx.nation.name}、「${yard.name}」を本格稼働！`,
        description: `量子融合業と軌道輸送網の成熟を受け、${ctx.nation.name}は宇宙空間での「${yard.name}」を実現した。${yard.detail}`,
        importance: 3,
        tags: ['産業', '第二次産業', '軌道造船', '宇宙工業', yard.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '軌道製造局司令',
          leftText: `「重力という太古の鎖を外した瞬間、人類のものづくりは新たな次元へ到達したのだ！」`,
          rightLabel: `${rName(ctx)}の宇宙評議会`,
          rightText: `「${ctx.nation.name}の軌道工場が放つ光が地上からも肉眼で見える……。早急に共同宇宙工業計画を立ち上げねば。」`,
        },
        effect: { color: '#2c688a', label: '軌道造船・製造', kind: 'star', radius: 64 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 18);
          nation.militaryPower = clampStat(nation.militaryPower + 14);
          nation.economyLevel = clampStat(nation.economyLevel + 16);
          nation.cultureLevel = clampStat(nation.cultureLevel + 6);
          return {};
        },
      };
    },
  },
  {
    id: 'ind2_food_preservation_brewing',
    weight: () => 1.15,
    build: (ctx) => {
      const method =
        ctx.year < 900
          ? FOOD_PROCESSING_METHODS[0]
          : ctx.year < 2000
            ? FOOD_PROCESSING_METHODS[1]
            : ctx.year < 3200
              ? FOOD_PROCESSING_METHODS[2]
              : FOOD_PROCESSING_METHODS[3];
      const city = cityOrCap(ctx);
      return {
        category: 'industry_secondary',
        title: `【第二次産業・食品加工】${ctx.nation.name}、「${method.name}」で食の革命`,
        description: `国内の農業・漁業・畜産業の恵みを余さず活かす「${method.name}」が${city}を中心に普及した。${method.detail}食料廃棄が激減し、都市生活と遠洋航海の安全性が大きく向上した。`,
        importance: 2,
        tags: ['産業', '第二次産業', '食品加工', '保存食', method.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '食品加工ギルドの誇り',
          leftText: `「旬の恵みを封じ込め、冬も嵐の海も越えて届ける――これこそ暮らしを支える静かな革命だ！」`,
          rightLabel: `${rName(ctx)}の商館メモ`,
          rightText: `「${ctx.nation.name}の保存食と醸造品は遠征艦隊でも大人気だ。食のブランド力で先を越されたな。」`,
        },
        effect: { color: '#a87032', label: '食品加工・保存革命', kind: 'golden', radius: 52 },
        apply: ({ nation }) => {
          nation.stability = clampStab(nation.stability + 9);
          nation.cultureLevel = clampStat(nation.cultureLevel + 7);
          nation.techLevel = clampStat(nation.techLevel + 6);
          nation.economyLevel = clampStat(nation.economyLevel + 12);
          return { popFactor: 1.08 };
        },
      };
    },
  },

  // ==========================================================================
  // 3. TERTIARY SECTOR (第三次産業: 海運物流・金融保険・通信郵便・飛空艇/ワープ輸送・観光外食・小売)
  // ==========================================================================
  {
    id: 'ind3_maritime_caravan_guilds',
    weight: () => 1.25,
    build: (ctx) => {
      const guild = pick(
        [
          {
            name: '自由都市海運ギルド連盟（ハンザ型共同船団）',
            detail: '港湾都市同士が共同護衛・統一灯台・荷役規約を結ぶ海運連盟が発足。穀物・木材・織物・鋼材が安全かつ低コストで大陸沿岸を循環し始めた。',
            tag: '海運ギルド',
          },
          {
            name: '大陸横断キャラバン宿場網と保税倉庫ネットワーク',
            detail: '砂漠と峠道に一定間隔で要塞宿場（キャラバンサライ）と保税倉庫を整備。内陸諸国を結ぶ陸上物流の大動脈が完成した。',
            tag: '隊商物流網',
          },
          {
            name: '国際規格コンテナ輸送と自動化ハブ港湾',
            detail: '船・鉄道・荷馬車をそのまま載せ替えられる規格コンテナが導入され、港の荷役時間が十分の一へ短縮される物流革命が起きた。',
            tag: 'コンテナ物流',
          },
        ],
        ctx.rng
      );
      const partner = ctx.ally ?? ctx.neighbor;
      return {
        category: 'industry_tertiary',
        title: `【第三次産業・物流海運】${ctx.nation.name}、「${guild.name}」を開設`,
        description: `第一次・第二次産業の増産に応えるべく、${ctx.nation.name}は「${guild.name}」を主導した。${guild.detail}`,
        importance: 2,
        tags: ['産業', '第三次産業', '物流', '海運・交易', guild.tag],
        involveAlly: Boolean(ctx.ally),
        involveNeighbor: !ctx.ally && Boolean(ctx.neighbor),
        involveRival: true,
        dualNote: {
          leftLabel: '物流連盟の書記長',
          leftText: `「品物は運ばれて初めて価値を生む。海と陸の動脈を繋ぐことで、あらゆる国の特産が万人の手に届く！」`,
          rightLabel: `${rName(ctx)}の関税庁`,
          rightText: `「${ctx.nation.name}主導の物流規格が大陸標準になりつつある。我らも港湾近代化で対抗せねば。」`,
        },
        effect: { color: '#2d7873', label: '国際物流網', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 11);
          nation.techLevel = clampStat(nation.techLevel + 9);
          nation.economyLevel = clampStat(nation.economyLevel + 16);
          nation.politicsLevel = clampStat(nation.politicsLevel + 6);
          nation.stability = clampStab(nation.stability + 7);
          if (partner && partner.alive && nation.relations[partner.id] === 'neutral') {
            return { popFactor: 1.04, relationShift: { targetId: partner.id, next: 'trade' } };
          }
          return { popFactor: 1.04 };
        },
      };
    },
  },
  {
    id: 'ind3_banking_credit_insurance',
    weight: (ctx) => (ctx.year >= 280 || ctx.nation.techLevel >= 22 ? 1.25 : 0.3),
    build: (ctx) => {
      const fin = pick(
        [
          {
            name: '為替手形・信用状と大陸銀行ネットワーク',
            detail: '重い金貨を運ばずとも遠隔地の支店で決済できる為替手形と信用状が普及。商人の盗難リスクが激減し、大型設備投資の融資が一気に進んだ。',
            tag: '銀行・信用状',
          },
          {
            name: '海上保険組合と共同海損・火災保険制度',
            detail: '嵐や海賊による積荷喪失リスクを大数法則で分担する保険引受市場が誕生。中小商人でも大胆に外洋航海や工場建設へ挑戦できるようになった。',
            tag: '保険業',
          },
          {
            name: '総合証券取引所と商品先物・債券市場',
            detail: '穀物・鋼材・魔素の先物価格を透明に決定し、鉄道や造船の資金を広く市民から募る証券取引所が開設。資本主義経済の司令塔となった。',
            tag: '証券取引所',
          },
        ],
        ctx.rng
      );
      const city = cityOrCap(ctx);
      return {
        category: 'industry_tertiary',
        title: `【第三次産業・金融保険】${ctx.nation.name}の${city}に「${fin.name}」が誕生`,
        description: `交易と工業の拡大を受け、${city}の金融街で「${fin.name}」が整備された。${fin.detail}`,
        importance: 2,
        tags: ['産業', '第三次産業', '金融', 'サービス業', fin.tag],
        involveRival: true,
        dualNote: {
          leftLabel: `${city}銀行家協会`,
          leftText: `「信用と保険は目に見えぬが、大艦隊や高炉よりも強固に国の繁栄を支える土台なのだ。」`,
          rightLabel: `${rName(ctx)}の財務評議会`,
          rightText: `「大陸中の資金が${ctx.nation.name}の金融街へ吸い寄せられている。金利と信用力で遅れを取るな！」`,
        },
        effect: { color: '#2b6e58', label: '金融・保険網', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 10);
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          nation.economyLevel = clampStat(nation.economyLevel + 20);
          nation.politicsLevel = clampStat(nation.politicsLevel + 6);
          nation.stability = clampStab(nation.stability + 8);
          return {};
        },
      };
    },
  },
  {
    id: 'ind3_postal_telegraph_telecom',
    weight: () => 1.15,
    build: (ctx) => {
      const net =
        ctx.year < 1200
          ? {
              name: '全国均一料金の駅伝郵便・伝書鳩通信網',
              detail: '切手制度と継ぎ馬の駅伝リレーにより、庶民の手紙も商人の注文書も数日で国境の果てまで届く公営郵便サービスが始まった。',
              tag: '郵便・駅伝網',
            }
          : ctx.year < 2600
            ? {
                name: '有線電信・海底ケーブルと公衆電話交換局',
                detail: '大陸と離島を結ぶ電信線・電話交換網が開通。相場の急変・災害警報・外交電文が瞬時に共有される情報社会の扉が開かれた。',
                tag: '電信・電話網',
              }
            : {
                name: '光量子衛星通信網と魔導共鳴リレー局',
                detail: '遅延ほぼゼロで音声・映像・設計データを大陸全域へ結ぶ超広帯域通信サービスが普及し、遠隔医療や多国間会議が日常となった。',
                tag: '超広帯域通信',
              };
      return {
        category: 'industry_tertiary',
        title: `【第三次産業・通信郵便】${ctx.nation.name}、「${net.name}」を開通`,
        description: `${ctx.nation.name}全土を隈なく結ぶ「${net.name}」が営業を開始した。${net.detail}`,
        importance: 2,
        tags: ['産業', '第三次産業', '通信', '郵便・電信', net.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '通信総局長の祝辞',
          leftText: `「距離という壁を越えて言葉と想いが瞬時に届く――これこそ文明が一つに繋がる証だ！」`,
          rightLabel: `${rName(ctx)}の諜報・商務部`,
          rightText: `「${ctx.nation.name}の商館は我が国より半日早く相場情報を掴んでいる。通信インフラの差は致命的だ。」`,
        },
        effect: { color: '#347d8c', label: '通信・郵便網', kind: 'ripple', radius: 56 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 11);
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          nation.economyLevel = clampStat(nation.economyLevel + 12);
          nation.politicsLevel = clampStat(nation.politicsLevel + 8);
          nation.stability = clampStab(nation.stability + 9);
          return {};
        },
      };
    },
  },
  {
    id: 'ind3_skyferry_rail_warpgate',
    weight: (ctx) => {
      if (ctx.nation.genre === 'fantasy' || ctx.nation.genre === 'scifi') return 1.3;
      if (ctx.year >= 750 || ctx.nation.techLevel >= 42) return 1.2;
      return 0.2;
    },
    build: (ctx) => {
      const transit =
        ctx.nation.genre === 'fantasy'
          ? {
              name: '定期飛空艇（スカイフェリー）と転移門税関ハブ',
              detail: '雲海を往く定期飛空艇便と主要都市を結ぶ魔導転移門（ワープゲート）の通関サービスが開業。山脈を越える数週間の旅が数時間へ短縮された。',
              tag: '飛空艇・転移門物流',
            }
          : ctx.nation.genre === 'scifi' || ctx.year >= 2500
            ? {
                name: '超空間ワープゲート物流と磁気浮上リニア高速回廊',
                detail: '大陸間を秒単位で結ぶ量子ワープゲート税関と真空チューブ高速鉄道が連動し、人と貨物の移動概念を根底から覆した。',
                tag: 'ワープゲート・リニア',
              }
            : {
                name: '大陸横断急行鉄道と標準時刻表サービス',
                detail: '主要都市を分単位の正確さで結ぶ急行列車と貨物鉄道網が開業。統一標準時の採用とともに、通勤・出張・観光の時代が幕を開けた。',
                tag: '急行鉄道・時刻表',
              };
      const city = cityOrCap(ctx);
      return {
        category: 'industry_tertiary',
        title: `【第三次産業・高速輸送】${ctx.nation.name}、「${transit.name}」を就航！`,
        description: `${city}の中央ターミナルを起点に「${transit.name}」の定期運行が始まった。${transit.detail}`,
        importance: 3,
        tags: ['産業', '第三次産業', '輸送・交通', transit.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '中央ターミナル駅長',
          leftText: `「時刻通りに発着する高速輸送網こそ、国内のすべての都市を一つの大経済圏へ溶け合わせる鍵だ！」`,
          rightLabel: `${rName(ctx)}の旅人・商人`,
          rightText: `「${ctx.nation.name}の定期便に乗れば、朝に港で揚がった魚を昼には山間の都で味わえるとは信じ難い！」`,
        },
        effect: { color: '#2d7873', label: '高速輸送網開業', kind: 'golden', radius: 60 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 12);
          nation.cultureLevel = clampStat(nation.cultureLevel + 11);
          nation.economyLevel = clampStat(nation.economyLevel + 16);
          nation.politicsLevel = clampStat(nation.politicsLevel + 6);
          nation.stability = clampStab(nation.stability + 8);
          return { popFactor: 1.04 };
        },
      };
    },
  },
  {
    id: 'ind3_culinary_tourism_hospitality',
    weight: (ctx) => (ctx.year >= 300 ? 1.15 : 0.4),
    build: (ctx) => {
      const boom = pick(
        [
          {
            name: '星付き美食ガイドと地方名物レストラン巡りブーム',
            detail: '豊かな農水産物と発酵文化を味わう「美食旅案内書」が大ヒット。各地の宿場や料理店に国内外から旅行客が押し寄せ、外食・宿泊業が急成長した。',
            tag: '美食観光・外食',
          },
          {
            name: '温泉保養リゾートと大巡礼グランドホテル産業',
            detail: '風光明媚な秘湯や歴史遺産のほとりに豪華な保養宿と案内業が整備され、市民の休暇文化と外貨収入の新たな柱となった。',
            tag: '観光・ホテル業',
          },
          {
            name: '万国博覧会と大劇場・音楽堂の興行チェーン',
            detail: '世界各国の技術と芸術を一堂に集めた博覧会と常設劇場網が大盛況を博し、エンターテインメントと観光サービス業が空前の活況を呈した。',
            tag: '万博・娯楽興行',
          },
        ],
        ctx.rng
      );
      const city = cityOrCap(ctx);
      return {
        category: 'industry_tertiary',
        title: `【第三次産業・観光外食】${ctx.nation.name}の${city}で「${boom.name}」が大盛況`,
        description: `平和と交通網の整備を背景に、${city}を中心に「${boom.name}」が花開いた。${boom.detail}`,
        importance: 2,
        tags: ['産業', '第三次産業', '観光', '外食・娯楽', boom.tag],
        involveRival: true,
        dualNote: {
          leftLabel: `${city}観光協会長`,
          leftText: `「笑顔ともてなし、そして忘れられぬ一皿と景色こそ、どんな武器よりも深く異国の心を掴むのだ！」`,
          rightLabel: `${rName(ctx)}の旅行記`,
          rightText: `「${ctx.nation.name}へ旅した市民が皆あちらの料理と宿の虜になって帰ってくる。我が国も観光資源を磨かねば。」`,
        },
        effect: { color: '#c4833b', label: '観光・美食ブーム', kind: 'golden', radius: 54 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 15);
          nation.economyLevel = clampStat(nation.economyLevel + 14);
          nation.stability = clampStab(nation.stability + 10);
          return { popFactor: 1.03 };
        },
      };
    },
  },
  {
    id: 'ind3_retail_department_commerce',
    weight: (ctx) => (ctx.year >= 650 || ctx.nation.techLevel >= 38 ? 1.0 : 0.25),
    build: (ctx) => {
      const retail = pick(
        [
          {
            name: '正札販売の巨大百貨店とアーケード商業街',
            detail: '値切り交渉なしの明朗価格と華麗なショーウィンドウを掲げた大百貨店が開業。中産階級の消費文化と都市サービス業を一気に押し上げた。',
            tag: '百貨店・小売革命',
          },
          {
            name: '全国カタログ通販と宅配・決済代行ネットワーク',
            detail: '郵便・鉄道網と連動した図入り商品目録により、辺境の村からでも首都の最新日用品や書物を取り寄せられる流通サービスが定着した。',
            tag: '通信販売・宅配',
          },
        ],
        ctx.rng
      );
      const city = cityOrCap(ctx);
      return {
        category: 'industry_tertiary',
        title: `【第三次産業・商業流通】${ctx.nation.name}の${city}で「${retail.name}」が開業`,
        description: `製造業が生み出す多彩な商品を市民へ届けるため、${city}に「${retail.name}」が登場した。${retail.detail}`,
        importance: 2,
        tags: ['産業', '第三次産業', '商業・小売', retail.tag],
        dualNote: {
          leftLabel: '商業街の買い物客',
          leftText: `「値札がはっきりしていて見て歩くだけで楽しい！ 辺境の親戚にもカタログで贈り物を届けられるわ。」`,
          rightLabel: '旧来の行商・問屋組合',
          rightText: `「大資本の小売網に客を奪われつつある。我らも専門性と地域密着の接客で勝負するしかないな。」`,
        },
        effect: { color: '#3c8578', label: '商業流通革新', kind: 'ripple', radius: 50 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          nation.techLevel = clampStat(nation.techLevel + 8);
          nation.economyLevel = clampStat(nation.economyLevel + 15);
          nation.stability = clampStab(nation.stability + 8);
          return {};
        },
      };
    },
  },

  // ==========================================================================
  // 4. QUATERNARY SECTOR (第四次産業: 大図書館出版・特許・魔導/量子計算網・軌道データ・AI/精霊統治・予測気象R&D)
  // ==========================================================================
  {
    id: 'ind4_grand_library_publishing',
    weight: (ctx) => (ctx.year >= 300 || ctx.nation.cultureLevel >= 28 ? 1.25 : 0.35),
    build: (ctx) => {
      const pub = pick(
        [
          {
            name: '王立大図書館ネットワークと大百科全書出版シンジケート',
            detail: '活版印刷と専門編集者の協業により、農学・冶金・医学・歴史を網羅した大百科全書が刊行。知識が特権階級の秘伝から万人の財産へと解き放たれた。',
            tag: '大図書館・出版業',
          },
          {
            name: '特許庁と知的財産ライセンス市場の創設',
            detail: '発明家や著述家の権利を法的に保護し技術使用料を流通させる特許制度が確立。個人の閃きが企業投資と結びつき、技術革新の速度が跳ね上がった。',
            tag: '特許・知財産業',
          },
          {
            name: '多言語翻訳局と国際学術査読ジャーナル出版',
            detail: '異国の古典・魔導書・科学論文を迅速に翻訳・検証して定期刊行する知識編集産業が成立し、大陸全体の研究水準を底上げした。',
            tag: '学術出版・翻訳業',
          },
        ],
        ctx.rng
      );
      const city = cityOrCap(ctx);
      const hero = ctx.livingHero;
      return {
        category: 'industry_quaternary',
        title: `【第四次産業・知識出版】${ctx.nation.name}、「${pub.name}」を創設`,
        description: `${city}を知識の集積地とする「${pub.name}」が始動した。${pub.detail}`,
        importance: 2,
        tags: ['産業', '第四次産業', '知識産業', '出版・図書館', pub.tag],
        involveRival: true,
        involveHero: Boolean(hero),
        dualNote: {
          leftLabel: '大図書館長・編集総裁',
          leftText: `「鉄や金は使えば減るが、書物と知恵は分かち合うほどに増え続ける。知識こそ究極の国富だ！」`,
          rightLabel: `${rName(ctx)}の学界評`,
          rightText: `「${ctx.nation.name}の学術誌と特許制度に世界中から優秀な頭脳が集まっている。知の覇権を許してはならぬ。」`,
        },
        effect: { color: '#3f5894', label: '知識・出版革命', kind: 'golden', radius: 58 },
        apply: ({ nation, livingHero }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 16);
          nation.techLevel = clampStat(nation.techLevel + 13);
          nation.economyLevel = clampStat(nation.economyLevel + 12);
          nation.politicsLevel = clampStat(nation.politicsLevel + 8);
          nation.stability = clampStab(nation.stability + 6);
          return livingHero
            ? {
                heroFameDelta: 10,
                heroChapter: {
                  title: `知識産業の章：${pub.tag}`,
                  prose: `${livingHero.name}は${city}で興った「${pub.name}」の理念に深く関わり、次世代の学者・技師たちへ揺るぎない知的基盤を遺した。`,
                  rivalFootnote: `${rName(ctx)}の記録：「書物と特許の網を張り巡らせた${livingHero.name}の慧眼は、百の砦より厄介だった。」`,
                },
              }
            : {};
        },
      };
    },
  },
  {
    id: 'ind4_arcane_quantum_computing',
    weight: (ctx) => {
      const dawnEnd = ctx.mythicDawnEndYear ?? 800;
      if (ctx.nation.genre === 'scifi' || ctx.nation.genre === 'fantasy') {
        return ctx.year >= dawnEnd || ctx.nation.techLevel >= 55 || ctx.nation.magicLevel >= 55 ? 1.55 : 0.6;
      }
      if (ctx.year >= 1600 || ctx.nation.techLevel >= 80) return 1.25;
      return 0;
    },
    build: (ctx) => {
      const net =
        ctx.nation.genre === 'fantasy'
          ? {
              name: '竜脈並列「魔導演算格子（アーケイン・グリッド）」サービス',
              detail: '結晶演算珠を竜脈で並列接続した大規模魔導計算網が商業開放され、複雑な建築応力計算や金融リスク解析を瞬時に請け負う新産業が勃興した。',
              tag: '魔導演算網',
            }
          : {
              name: '量子クラウド計算ネットワークと耐量子暗号取引基盤',
              detail: '超伝導・光量子プロセッサを遠隔貸与する計算サービス業が成立。新薬分子設計・物流最適化・金融暗号認証が飛躍的に高速化した。',
              tag: '量子計算ネットワーク',
            };
      const city = cityOrCap(ctx);
      return {
        category: 'industry_quaternary',
        title: `【第四次産業・高度演算】${ctx.nation.name}、「${net.name}」を商業稼働！`,
        description: `${city}の情報中枢を核とする「${net.name}」が大陸中の企業と研究機関へ開放された。${net.detail}`,
        importance: 3,
        tags: ['産業', '第四次産業', '情報産業', '演算ネットワーク', net.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '演算ネットワーク事業団',
          leftText: `「かつて十年かかった分子設計も経済予測も数秒で解ける。知性の計算力そのものを社会インフラとするのだ！」`,
          rightLabel: `${rName(ctx)}の安全保障局`,
          rightText: `「${ctx.nation.name}の計算網が我が国の暗号すら破りかねぬ水準に達した。独自の演算基盤構築が急務だ！」`,
        },
        effect: { color: '#394f9e', label: '魔導・量子計算網', kind: 'star', radius: 62 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 17);
          if (nation.genre === 'fantasy') {
            nation.magicLevel = clampStat(nation.magicLevel + 14);
          } else {
            nation.magicLevel = clampStat(nation.magicLevel + 6);
          }
          nation.economyLevel = clampStat(nation.economyLevel + 14);
          nation.cultureLevel = clampStat(nation.cultureLevel + 8);
          return {};
        },
      };
    },
  },
  {
    id: 'ind4_orbital_data_archives',
    weight: (ctx) => {
      if (ctx.nation.genre === 'scifi' && ctx.year >= 1200) return 1.75;
      if (ctx.year >= 2100 || ctx.nation.techLevel >= 110) return 1.3;
      return 0;
    },
    build: (ctx) => {
      const arch = pick(
        [
          {
            name: '静止軌道「永続データアーカイブ衛星群」と文明記録保管業',
            detail: '戦乱や天変地異でも失われない石英記憶結晶を宇宙軌道上に配置し、全文明の書物・音楽・遺伝子・設計図を永続保存する情報保全業が誕生した。',
            tag: '軌道データアーカイブ',
          },
          {
            name: '衛星リモートセンシングによる惑星資源・収穫・防災解析業',
            detail: '多波長観測衛星が大陸全土の森林成長・魚群移動・土壌水分・火山兆候を常時解析し、第一次〜第三次産業へ高精度データを提供する産業が定着した。',
            tag: '衛星観測解析業',
          },
        ],
        ctx.rng
      );
      return {
        category: 'industry_quaternary',
        title: `【第四次産業・軌道情報】${ctx.nation.name}、「${arch.name}」を運用開始！`,
        description: `宇宙技術と情報科学を融合させた「${arch.name}」が${ctx.nation.name}で本格始動した。${arch.detail}`,
        importance: 3,
        tags: ['産業', '第四次産業', '軌道アーカイブ', '衛星データ解析', arch.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '軌道情報局長',
          leftText: `「星々の高みから大地を見守り、五千年の記憶を一文字も失わず未来へ手渡す――それが我らの使命だ。」`,
          rightLabel: `${rName(ctx)}の外交顧問`,
          rightText: `「${ctx.nation.name}の衛星解析は我が国の作柄や艦隊配置まで見通している。情報主権の条約を結ばねば。」`,
        },
        effect: { color: '#2c5c8a', label: '軌道データ網', kind: 'star', radius: 64 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 19);
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          nation.economyLevel = clampStat(nation.economyLevel + 12);
          nation.politicsLevel = clampStat(nation.politicsLevel + 8);
          nation.stability = clampStab(nation.stability + 7);
          return {};
        },
      };
    },
  },
  {
    id: 'ind4_ai_spirit_governance',
    weight: (ctx) => {
      if (ctx.year >= 1600 || ctx.nation.techLevel >= 90 || ctx.nation.magicLevel >= 90) return 1.35;
      if (ctx.nation.genre === 'scifi' || ctx.nation.genre === 'fantasy') return 0.75;
      return 0;
    },
    build: (ctx) => {
      const gov =
        ctx.nation.genre === 'fantasy'
          ? {
              name: '精霊ネットワーク（スピリット・ラティス）調停・統治補佐院',
              detail: '古樹と竜脈に宿る無数の精霊知性を結んだ対話網が行政・治水・環境配分を助言。人と自然の利害を調和させる独自の知識統治モデルが注目された。',
              tag: '精霊網統治',
            }
          : {
              name: '自律AI行政補佐網と政策シンクタンク・アルゴリズム監査院',
              detail: '膨大な統計から税制・医療・交通渋滞の最適解を提示するAI統治支援サービスと、その公正さを市民が検証する独立監査院が同時に発足した。',
              tag: 'AI統治・シンクタンク',
            };
      const city = cityOrCap(ctx);
      return {
        category: 'industry_quaternary',
        title: `【第四次産業・知的統治】${ctx.nation.name}、「${gov.name}」を導入`,
        description: `${city}の議会と研究機関の連携により「${gov.name}」が実運用に入った。${gov.detail}`,
        importance: 3,
        tags: ['産業', '第四次産業', '統治コンサルティング', 'AI・精霊網', gov.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '知的統治評議会',
          leftText: `「官僚の縦割りも汚職も統計と透明な知性が照らし出す。決断するのは人間、羅針盤となるのが知能網だ。」`,
          rightLabel: `${rName(ctx)}の政治哲学者`,
          rightText: `「驚異的な行政効率だが、市民が考えることをやめ『助言網の言いなり』にならぬよう警戒が必要だ。」`,
        },
        effect: { color: '#4d5c9e', label: '知的統治網', kind: 'golden', radius: 60 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 14);
          if (nation.genre === 'fantasy') nation.magicLevel = clampStat(nation.magicLevel + 12);
          nation.cultureLevel = clampStat(nation.cultureLevel + 11);
          nation.politicsLevel = clampStat(nation.politicsLevel + 20);
          nation.economyLevel = clampStat(nation.economyLevel + 10);
          nation.stability = clampStab(nation.stability + 11);
          return {};
        },
      };
    },
  },
  {
    id: 'ind4_predictive_meteorology_econ_rd',
    weight: (ctx) => (ctx.year >= 950 || ctx.nation.techLevel >= 52 ? 1.25 : 0.2),
    build: (ctx) => {
      const rd = pick(
        [
          {
            name: '数値予測気象局と防災・海運・農業予報サービス',
            detail: '各地の気圧・風速データをリアルタイム統合して台風・干ばつ・冷害を数日〜数週間前に予測。海難事故と凶作被害が劇的に減少した。',
            tag: '予測気象学',
          },
          {
            name: '計量経済モデリング研究所と恐慌早期警報システム',
            detail: '物価・雇用・交易収支の膨大な帳簿を数理モデルで解析する経済研究産業が確立。バブルの過熱や金融連鎖破綻を未然に緩和する政策立案に貢献した。',
            tag: '計量経済モデリング',
          },
          {
            name: '産学官共同「先端R&Dコンソーシアム」（医療・新素材・融合炉）',
            detail: '大学・民間企業・国家研究機関が特許と実験設備を共有する開放型研究開発拠点が誕生。基礎科学から商業製品までの実用化期間が半減した。',
            tag: '先端R&D産業',
          },
        ],
        ctx.rng
      );
      const city = cityOrCap(ctx);
      return {
        category: 'industry_quaternary',
        title: `【第四次産業・予測R&D】${ctx.nation.name}、「${rd.name}」を確立`,
        description: `${city}に設置された「${rd.name}」が社会全体の意思決定を劇的に高度化した。${rd.detail}`,
        importance: 2,
        tags: ['産業', '第四次産業', '研究開発', '予測科学', rd.tag],
        involveRival: true,
        dualNote: {
          leftLabel: '主任研究官の談話',
          leftText: `「嵐も恐慌も起きてから嘆く時代は終わった。データと数理の眼があれば、未来の波を先読みして備えられる！」`,
          rightLabel: `${rName(ctx)}の商船・財務局`,
          rightText: `「${ctx.nation.name}の予報サービスを購読したい商船が後を絶たぬ。情報の正確さ自体が強力な輸出商品だ。」`,
        },
        effect: { color: '#3f5894', label: '予測科学・R&D', kind: 'golden', radius: 58 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 15);
          nation.cultureLevel = clampStat(nation.cultureLevel + 9);
          nation.economyLevel = clampStat(nation.economyLevel + 14);
          nation.politicsLevel = clampStat(nation.politicsLevel + 8);
          nation.stability = clampStab(nation.stability + 10);
          return { popFactor: 1.04 };
        },
      };
    },
  },

  // ==========================================================================
  // 5. CROSS-SECTOR SYNERGY & STRUCTURAL TRANSFORMATION (産業連関・構造転換)
  // ==========================================================================
  {
    id: 'ind_value_chain_synergy',
    weight: (ctx) => (ctx.year >= 600 && ctx.nation.stability >= 52 ? 1.0 : 0.25),
    build: (ctx) => {
      const chain =
        ctx.nation.genre === 'fantasy'
          ? {
              category: 'industry_quaternary' as const,
              name: '「竜脈採取→錬金精製→飛空艇物流→魔導演算網」四次産業一貫連関',
              detail: '魔素生成業（第一次）・錬金魔導具製造（第二次）・飛空艇交易網（第三次）・魔導演算格子（第四次）が一つの巨大な経済環として連動し、空前の産業黄金期が到来した。',
              tag: '魔導産業連関',
            }
          : ctx.nation.genre === 'scifi' || ctx.year >= 2400
            ? {
                category: 'industry_quaternary' as const,
                name: '「量子融合採取→軌道製造→ワープ物流→軌道データ解析」超産業連関',
                detail: '量子融合業（第一次）・無重力軌道工場（第二次）・超空間物流金融（第三次）・軌道データ＆AI統治（第四次）が完全統合され、文明の生産性が新たな段階へ跳躍した。',
                tag: '量子産業連関',
              }
            : {
                category: 'industry_tertiary' as const,
                name: '「農林漁畜→製鉄紡績→海運金融→出版特許」産業垂直統合ブーム',
                detail: '豊かな一次産品（第一次）を近代工場（第二次）で高付加価値化し、海運と保険銀行（第三次）で世界へ売り、特許と予測科学（第四次）で改良を続ける好循環が完成した。',
                tag: '近代産業連関',
              };
      return {
        category: chain.category,
        title: `【産業大躍進】${ctx.nation.name}、${chain.name}を達成！`,
        description: `${ctx.nation.name}で第一次から第四次産業までが有機的に結びつく「${chain.name}」が結実した。${chain.detail}`,
        importance: 3,
        tags: ['産業', '第一次産業', '第二次産業', '第三次産業', '第四次産業', '産業連関', chain.tag],
        involveRival: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}産業大臣の演説`,
          leftText: `「畑と海から工場へ、工場から港と銀行へ、そして知の研究所へ――すべての産業が手を結ぶ時、国は真の黄金期を迎える！」`,
          rightLabel: `${rName(ctx)}の経済白書`,
          rightText: `「単一の資源や工場ではなく、四つの産業層すべてを噛み合わせた${ctx.nation.name}の底力は驚異的だ。」`,
        },
        effect: { color: '#d4a64a', label: '四次産業連関', kind: 'golden', radius: 66 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 14);
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          nation.economyLevel = clampStat(nation.economyLevel + 22);
          nation.politicsLevel = clampStat(nation.politicsLevel + 10);
          if (nation.genre === 'fantasy') nation.magicLevel = clampStat(nation.magicLevel + 10);
          nation.stability = clampStab(nation.stability + 10);
          if (nation.stability >= 70 && nation.eraStatus !== '戦乱' && nation.eraStatus !== '共闘') {
            nation.eraStatus = '黄金期';
            nation.goldenAges++;
          }
          return { popFactor: 1.07 };
        },
      };
    },
  },
  {
    id: 'ind_structural_labor_transition',
    weight: (ctx) => (ctx.year >= (ctx.mythicDawnEndYear ?? 800) ? 0.9 : 0.2),
    build: (ctx) => {
      const shift =
        ctx.year < 2400
          ? {
              category: 'industry_secondary' as const,
              name: '農村から工業都市への大移動と「職業訓練・工場法」制定',
              detail: '農業の効率化で余剰となった労働力が都市の工場と商業へ大量移動。長時間労働への抗議を経て、安全な労働基準と公営技術学校が整備された。',
              tag: '産業構造転換・工場法',
            }
          : {
              category: 'industry_quaternary' as const,
              name: '自動化・AI時代の「国民リスキリング学院と週休三日制」改革',
              detail: '製造と単純事務の自動化が進むなか、${ctx.nation.name}は市民が創造・介護・研究・観光サービスへ移行できる大規模な再教育制度と労働時間短縮を断行した。'.replace(
                '${ctx.nation.name}',
                ctx.nation.name
              ),
              tag: 'リスキリング・労働改革',
            };
      return {
        category: shift.category,
        title: `【産業構造転換】${ctx.nation.name}、${shift.name}`,
        description: shift.detail,
        importance: 2,
        tags: ['産業', '産業構造転換', '労働改革', shift.tag],
        dualNote: {
          leftLabel: '改革派・労働組合代表',
          leftText: `「産業が変われば働き方も変わる。誰もが学び直し、人間らしい暮らしを保てる制度こそ持続する繁栄の条件だ。」`,
          rightLabel: '慎重派の経営者評',
          rightText: `「短期的な人件費と教育負担は重いが、熟練した知識労働者が増えれば長期的な競争力は確実に高まるだろう。」`,
        },
        effect: { color: '#5b6c7a', label: '産業構造転換', kind: 'ripple', radius: 54 },
        apply: ({ nation }) => {
          nation.stability = clampStab(nation.stability + 9);
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          nation.techLevel = clampStat(nation.techLevel + 8);
          nation.economyLevel = clampStat(nation.economyLevel + 10);
          nation.politicsLevel = clampStat(nation.politicsLevel + 14);
          return {};
        },
      };
    },
  },
];

export const SECTOR_TO_CATEGORY: Record<IndustrySector, EventBlueprint['id'] extends string ? string : never> = {
  primary: 'industry_primary',
  secondary: 'industry_secondary',
  tertiary: 'industry_tertiary',
  quaternary: 'industry_quaternary',
};

export function pickIndustryBlueprintBySector(
  ctx: EventGenContext,
  sector?: IndustrySector,
  recentTemplateIds: string[] = []
): EventBlueprint {
  const prefix =
    sector === 'primary'
      ? 'ind1_'
      : sector === 'secondary'
        ? 'ind2_'
        : sector === 'tertiary'
          ? 'ind3_'
          : sector === 'quaternary'
            ? 'ind4_'
            : 'ind';

  const candidates = INDUSTRY_EVENT_BLUEPRINTS.filter((bp) => bp.id.startsWith(prefix));
  const eligible = candidates
    .map((bp) => ({ bp, weight: Math.max(0, bp.weight ? bp.weight(ctx) : 1.0) }))
    .filter((e) => e.weight > 0);

  // If era/tech gating filtered everything out during an explicit trigger, fall back to all blueprints in that sector
  const activePool =
    eligible.length > 0 ? eligible : candidates.map((bp) => ({ bp, weight: 1.0 }));
  const fresh = activePool.filter((e) => !recentTemplateIds.includes(e.bp.id));
  const pool = fresh.length > 0 ? fresh : activePool;

  let total = 0;
  for (const e of pool) total += e.weight;
  let r = ctx.rng() * total;
  for (const e of pool) {
    r -= e.weight;
    if (r <= 0) return e.bp;
  }
  return pool[pool.length - 1].bp;
}
