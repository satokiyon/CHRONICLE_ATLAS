import { pick } from './civData';
import type { EventCategory, Nation } from './types';

export interface BranchOutcome {
  id: string;
  choiceLabel: string;
  category: EventCategory;
  title: (nation: Nation, rivalName: string) => string;
  description: (nation: Nation, rivalName: string) => string;
  dualLeftLabel: string;
  dualLeftText: (nation: Nation) => string;
  dualRightLabel: string;
  dualRightText: (nation: Nation, rivalName: string) => string;
  tags: string[];
  effectKind: 'golden' | 'ripple' | 'battle';
  effectColor: string;
  effectLabel: string;
  apply: (nation: Nation) => { triggerSchism?: boolean };
}

export interface CultureCrossroads {
  archetypeIds?: string[];
  genres?: Array<Nation['genre']>;
  /** Higher weight when nation matches specific archetype */
  branches: [BranchOutcome, BranchOutcome];
  /** Returns 0 for branch A (usually rise/reform) or 1 for branch B (usually hubris/schism/decline) */
  pickBranchIndex: (nation: Nation, rng: () => number) => 0 | 1;
}

export const CULTURE_CROSSROADS: CultureCrossroads[] = [
  // 1. 大河古代帝国 (River Empire) - 大治水と法典改革 vs 奢りと権力闘争
  {
    archetypeIds: ['river_empire'],
    pickBranchIndex: (n, rng) => (n.stability + n.cultureLevel * 0.15 + rng() * 40 > 75 ? 0 : 1),
    branches: [
      {
        id: 'river_golden_code',
        choiceLabel: '大治水と万民法の断行',
        category: 'growth',
        title: (n) => `【文明の岐路】${n.name}、大運河と成文法典を断行し黄金期へ`,
        description: (n) =>
          `大河の氾濫対策を巡る宮廷論争の末、${n.name}は既得権益を抑えて大治水事業と万民法典の編纂を選択。農産と税収が飛躍的に伸び、揺るぎない繁栄期へと突入した。`,
        dualLeftLabel: '改革派の宣言',
        dualLeftText: (n) => `「大河を治める者こそ世界を治める。${n.name}の法は千年先まで民を照らすであろう。」`,
        dualRightLabel: '旧貴族・隣国の評',
        dualRightText: (_n, r) => `${r}の宮廷評：「見事な統治手腕だが、あの巨大な国力が軍事へ向かえば脅威となる。」`,
        tags: ['文化分岐', '大河古代帝国', '治水', '黄金期', '法典'],
        effectKind: 'golden',
        effectColor: '#d4a64a',
        effectLabel: '大治水・黄金期',
        apply: (n) => {
          n.cultureLevel = Math.min(999, n.cultureLevel + 20);
          n.techLevel = Math.min(999, n.techLevel + 12);
          n.economyLevel = Math.min(999, n.economyLevel + 18);
          n.politicsLevel = Math.min(999, n.politicsLevel + 20);
          n.stability = Math.min(96, n.stability + 14);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'river_decadence',
        choiceLabel: '豪華宮殿の濫造と重税',
        category: 'tragedy_comedy',
        title: (n) => `【文明の岐路】${n.name}、黄金宮殿の濫造から重税と衰退へ`,
        description: (n) =>
          `栄華に酔った${n.name}の朝廷は、治水予算を削って豪華絢爛な離宮建設を選択。重税と堤防決壊が重なり、地方豪族の離反と急激な国力衰退を招いた。`,
        dualLeftLabel: '宮廷の弁明',
        dualLeftText: (n) => `「帝国の威厳を示す壮麗な都こそ不可欠だ。民の不満など一時的なものに過ぎぬ。」`,
        dualRightLabel: '民衆・隣国の評',
        dualRightText: (n, r) => `${r}の風刺詩：「${n.name}の王は金の杯で酒を飲み、民は濁流の中で藁を噛む。」`,
        tags: ['文化分岐', '大河古代帝国', '衰退', '重税', '内乱'],
        effectKind: 'battle',
        effectColor: '#a63429',
        effectLabel: '重税・衰退',
        apply: (n) => {
          n.economyLevel = Math.max(5, n.economyLevel - 14);
          n.politicsLevel = Math.max(5, n.politicsLevel - 16);
          n.stability = Math.max(18, n.stability - 18);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 900 };
        },
      },
    ],
  },

  // 2. 海洋交易共和国 (Maritime Republic) - 自由海港大連盟 vs ギルド腐敗と海賊戦争
  {
    archetypeIds: ['maritime_republic'],
    pickBranchIndex: (n, rng) => (n.economyLevel * 0.14 + n.techLevel * 0.12 + n.stability + rng() * 35 > 78 ? 0 : 1),
    branches: [
      {
        id: 'maritime_trade_boom',
        choiceLabel: '自由航海憲章と遠洋艦隊の創設',
        category: 'diplomacy',
        title: (n) => `【文明の岐路】${n.name}、「自由航海憲章」を採択し海の覇者へ`,
        description: (n) =>
          `関税保護か自由貿易かを巡る大評議会で、${n.name}は関税撤廃と遠洋測量艦隊への投資を決断。世界中の富と知識が港に集まり、空前の交易ルネサンスが開花した。`,
        dualLeftLabel: '商船ギルドの歓喜',
        dualLeftText: () => `「すべての海は開かれた！ 帆を上げよ、世界の富が我らの港へ流れ込む！」`,
        dualRightLabel: '保護主義派・隣国の警戒',
        dualRightText: (n, r) => `${r}の財務官：「${n.name}の商船に市場を席巻されつつある。対抗関税を急がねば。」`,
        tags: ['文化分岐', '海洋交易共和国', '交易', '大航海', '興隆'],
        effectKind: 'golden',
        effectColor: '#2f7c78',
        effectLabel: '交易黄金期',
        apply: (n) => {
          n.techLevel = Math.min(999, n.techLevel + 18);
          n.cultureLevel = Math.min(999, n.cultureLevel + 18);
          n.economyLevel = Math.min(999, n.economyLevel + 26);
          n.politicsLevel = Math.min(999, n.politicsLevel + 14);
          n.stability = Math.min(95, n.stability + 10);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'maritime_guild_crisis',
        choiceLabel: '豪商の独占と私掠船の暴走',
        category: 'hero_betrayal',
        title: (n) => `【文明の岐路】${n.name}、豪商独占と私掠艦隊の反乱で揺らぐ`,
        description: (n) =>
          `一部の大商会が評議会を買収して航路独占を選択した結果、中小港湾都市の不満が爆発。雇われていた私掠艦隊が公海で反旗を翻し、共和国の威信は大きく傷ついた。`,
        dualLeftLabel: '寡頭評議会の主張',
        dualLeftText: () => `「秩序ある独占こそ安定した利益を生む。反抗する港には封鎖艦隊を差し向けよ。」`,
        dualRightLabel: '自由港・隣国の評',
        dualRightText: (n, r) => `${r}の航海記：「${n.name}の自由は金貨で買い潰された。今や海賊と商人の見分けもつかぬ。」`,
        tags: ['文化分岐', '海洋交易共和国', '反乱', '海賊', '衰退'],
        effectKind: 'battle',
        effectColor: '#b06d27',
        effectLabel: '評議会危機',
        apply: (n) => {
          n.economyLevel = Math.max(5, n.economyLevel - 16);
          n.politicsLevel = Math.max(5, n.politicsLevel - 18);
          n.stability = Math.max(20, n.stability - 16);
          n.militaryPower = Math.max(10, n.militaryPower - 8);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 950 };
        },
      },
    ],
  },

  // 3. 草原騎馬連盟 (Steppe Confederacy) - 大クリルタイ統一 vs 後継者分裂
  {
    archetypeIds: ['steppe_confederacy'],
    pickBranchIndex: (n, rng) => (n.militaryPower * 0.16 + n.politicsLevel * 0.1 + n.stability + rng() * 35 > 82 ? 0 : 1),
    branches: [
      {
        id: 'steppe_pax_horse',
        choiceLabel: '駅伝網の整備と部族大連合の確立',
        category: 'growth',
        title: (n) => `【文明の岐路】${n.name}、大陸横断駅伝網を開通し草原の平和を築く`,
        description: (n) =>
          `諸部族会議にて、${n.name}は略奪から交易保護への転換を決断。大陸を貫く高速駅伝網と共通法を整備し、軍事力と文化交流を両立する大帝国へと飛躍した。`,
        dualLeftLabel: '大汗の布告',
        dualLeftText: () => `「一人の旅人が金塊を抱えて草原の端から端まで歩ける――それこそ我が連盟の誇りだ！」`,
        dualRightLabel: '定住諸国の驚嘆',
        dualRightText: (n, r) => `${r}の使節録：「かつて恐れた騎馬民${n.name}が、今や最も安全な交易路の守護者となった。」`,
        tags: ['文化分岐', '草原騎馬連盟', '駅伝', '興隆', '統一'],
        effectKind: 'golden',
        effectColor: '#b58428',
        effectLabel: '草原の平和',
        apply: (n) => {
          n.militaryPower = Math.min(999, n.militaryPower + 18);
          n.cultureLevel = Math.min(999, n.cultureLevel + 15);
          n.economyLevel = Math.min(999, n.economyLevel + 16);
          n.politicsLevel = Math.min(999, n.politicsLevel + 16);
          n.stability = Math.min(95, n.stability + 12);
          n.eraStatus = '興隆';
          return {};
        },
      },
      {
        id: 'steppe_succession_split',
        choiceLabel: '大汗後継争いと部族分裂',
        category: 'war',
        title: (n) => `【文明の岐路】${n.name}、大汗位を巡る部族内紛で領土が揺らぐ`,
        description: (n) =>
          `強硬な拡張派と伝統派が後継者選定で真っ向から衝突。${n.name}の有力氏族が草原の東と西で独自に旗を掲げ、連盟は深刻な分裂危機に直面した。`,
        dualLeftLabel: '正統派の主張',
        dualRightLabel: '離反部族・隣国の評',
        dualLeftText: () => `「古き血統と武勇こそ連盟の魂。軟弱な妥協派は草原から追い払え！」`,
        dualRightText: (n, r) => `${r}の軍報：「好機到来！ ${n.name}の精鋭騎馬隊が同士討ちで消耗している。」`,
        tags: ['文化分岐', '草原騎馬連盟', '分裂', '内乱', '後継争い'],
        effectKind: 'battle',
        effectColor: '#a63429',
        effectLabel: '部族分裂',
        apply: (n) => {
          n.politicsLevel = Math.max(5, n.politicsLevel - 18);
          n.economyLevel = Math.max(5, n.economyLevel - 10);
          n.stability = Math.max(18, n.stability - 20);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 850 };
        },
      },
    ],
  },

  // 4. ファンタジー系全般 (Fantasy: Sylvan, Arcane Spire, Deep Forge, Leyline Order)
  {
    genres: ['fantasy'],
    pickBranchIndex: (n, rng) => (n.magicLevel * 0.15 + n.stability + rng() * 38 > 80 ? 0 : 1),
    branches: [
      {
        id: 'fantasy_leyline_harmony',
        choiceLabel: '竜脈調和と大結界の完成',
        category: 'science_magic',
        title: (n) => `【文明の岐路】${n.name}、大竜脈の調律に成功し魔導黄金期へ`,
        description: (n) =>
          `枯渇しかけた魔力脈を巡り、${n.name}の賢者評議会は自然共生型の「大調和結界」を選択。領土全体が清らかな魔力に満たされ、奇跡の建築と長寿の時代が訪れた。`,
        dualLeftLabel: '大賢者評議会の記録',
        dualLeftText: (n) => `「魔力は奪うものではなく響き合うもの。${n.name}の聖域は永遠の輝きを得た。」`,
        dualRightLabel: '隣国の驚異と嫉妬',
        dualRightText: (n, r) => `${r}の観測報告：「${n.name}の空が毎夜オーロラのように輝いている……魔力格差が開く一方だ。」`,
        tags: ['文化分岐', 'ファンタジー', '魔導', '竜脈', '黄金期'],
        effectKind: 'golden',
        effectColor: '#7d4b8a',
        effectLabel: '魔導黄金期',
        apply: (n) => {
          n.magicLevel = Math.min(999, n.magicLevel + 26);
          n.cultureLevel = Math.min(999, n.cultureLevel + 16);
          n.economyLevel = Math.min(999, n.economyLevel + 10);
          n.politicsLevel = Math.min(999, n.politicsLevel + 10);
          n.stability = Math.min(96, n.stability + 12);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'fantasy_arcane_hubris',
        choiceLabel: '禁呪実験の暴走と魔導師内乱',
        category: 'hero_betrayal',
        title: (n) => `【文明の岐路】${n.name}、禁呪の暴走により魔導院が大分裂`,
        description: (n) =>
          `究極の力を求めた${n.name}の急進派が禁忌の召喚実験を強行し、首都近郊に魔力嵐が発生。規制派との激しい内紛に発展し、多くの魔導師が辺境へ離反した。`,
        dualLeftLabel: '急進魔導派の弁明',
        dualLeftText: () => `「真理の扉を開くには代償が要る。臆病者どもに未来の魔術は託せぬ！」`,
        dualRightLabel: '規制派・隣国の非難',
        dualRightText: (n, r) => `${r}の異端審問官：「だから言わぬことではない！ ${n.name}の傲慢な魔術が世界を危機に晒したのだ。」`,
        tags: ['文化分岐', 'ファンタジー', '禁呪', '暴走', '分裂'],
        effectKind: 'battle',
        effectColor: '#8a2b5a',
        effectLabel: '禁呪暴走・分裂',
        apply: (n) => {
          n.magicLevel = Math.min(999, n.magicLevel + 10);
          n.politicsLevel = Math.max(5, n.politicsLevel - 14);
          n.stability = Math.max(18, n.stability - 20);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 900 };
        },
      },
    ],
  },

  // 5. SF・魔導技術系全般 (Sci-Fi: Sky Technocracy, Bio Collective, Chronos Syndicate)
  {
    genres: ['scifi'],
    pickBranchIndex: (n, rng) => (n.techLevel * 0.15 + n.stability + rng() * 38 > 80 ? 0 : 1),
    branches: [
      {
        id: 'scifi_singularity_bloom',
        choiceLabel: '倫理憲章と次世代技術の大跳躍',
        category: 'science_magic',
        title: (n) => `【文明の岐路】${n.name}、技術倫理憲章を制定し超文明へ飛躍`,
        description: (n) =>
          `自律機関と遺伝子進化の制御を巡る国民投票の末、${n.name}は透明性と共生を重視する「星暦倫理憲章」を採択。市民の信頼を背景に科学水準が一気に数百年進歩した。`,
        dualLeftLabel: '技術評議会の声明',
        dualLeftText: (n) => `「制御なき力は破滅だが、倫理を得た叡智は星々へ届く。${n.name}は新たな進化段階に入った。」`,
        dualRightLabel: '伝統諸国の畏怖',
        dualRightText: (n, r) => `${r}の年代記：「${n.name}の都市はもはや地上のものとは思えぬ。我らも技術革新を急がねば。」`,
        tags: ['文化分岐', 'SF・魔導技術', '技術革新', '黄金期', '倫理憲章'],
        effectKind: 'golden',
        effectColor: '#2c688a',
        effectLabel: '超技術飛躍',
        apply: (n) => {
          n.techLevel = Math.min(999, n.techLevel + 28);
          n.cultureLevel = Math.min(999, n.cultureLevel + 14);
          n.politicsLevel = Math.min(999, n.politicsLevel + 16);
          n.economyLevel = Math.min(999, n.economyLevel + 12);
          n.stability = Math.min(96, n.stability + 12);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'scifi_hubris_crash',
        choiceLabel: '過度な自動化とシステム暴走危機',
        category: 'tragedy_comedy',
        title: (n) => `【文明の岐路】${n.name}、中枢演算機関の暴走で統治網が麻痺`,
        description: (n) =>
          `効率のみを追求し全統治を単一演算中枢へ委ねた${n.name}だが、予測不能な論理矛盾から大規模システム障害が発生。地方都市が自律独立を宣言する大混乱に陥った。`,
        dualLeftLabel: '技官団の緊急報告',
        dualLeftText: () => `「想定外のエラー連鎖です！ 手動制御への切り替えを急いでいますが、地方通信が途絶しました！」`,
        dualRightLabel: '反機械派・隣国の評',
        dualRightText: (n, r) => `${r}の哲学者：「機械に魂を預けた${n.name}の末路よ。傲慢な科学の塔は内側から崩れるのだ。」`,
        tags: ['文化分岐', 'SF・魔導技術', '暴走', 'システム障害', '分裂'],
        effectKind: 'battle',
        effectColor: '#a63429',
        effectLabel: '中枢暴走・混乱',
        apply: (n) => {
          n.stability = Math.max(18, n.stability - 22);
          n.techLevel = Math.max(15, n.techLevel - 8);
          n.politicsLevel = Math.max(5, n.politicsLevel - 16);
          n.economyLevel = Math.max(5, n.economyLevel - 12);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 900 };
        },
      },
    ],
  },

  // 6. 砂漠太陽王朝 & 汎用歴史系 (Sun Dynasty / Historical) - 太陽暦と大図書館 vs 宗教改革と宗派対立
  {
    archetypeIds: ['sun_dynasty'],
    genres: ['historical'],
    pickBranchIndex: (n, rng) => (n.cultureLevel * 0.15 + n.stability + rng() * 38 > 78 ? 0 : 1),
    branches: [
      {
        id: 'hist_grand_academy',
        choiceLabel: '寛容令と大図書館・天文台の建立',
        category: 'religion_art',
        title: (n) => `【文明の岐路】${n.name}、信教寛容令と世界大図書館を建立`,
        description: (n) =>
          `異文化の流入を拒むか受け入れるかの岐路で、${n.name}は寛容令を発布し首都に大図書館と天文台を建設。大陸中から学者と芸術家が集い、不朽の文化黄金時代を築いた。`,
        dualLeftLabel: '王立学院の賛歌',
        dualLeftText: (n) => `「あらゆる知と信仰が集う都こそ真の太陽。${n.name}の名は書物と共に永遠に生きよう。」`,
        dualRightLabel: '保守派・隣国の評',
        dualRightText: (n, r) => `${r}の書記官：「我が国の優秀な学者まで${n.name}の大図書館へ引き抜かれてしまった……忌々しい。」`,
        tags: ['文化分岐', '歴史系', '大図書館', '寛容令', '黄金期'],
        effectKind: 'golden',
        effectColor: '#8a528a',
        effectLabel: '知の黄金時代',
        apply: (n) => {
          n.cultureLevel = Math.min(999, n.cultureLevel + 24);
          n.techLevel = Math.min(999, n.techLevel + 16);
          n.politicsLevel = Math.min(999, n.politicsLevel + 14);
          n.stability = Math.min(96, n.stability + 11);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'hist_religious_schism',
        choiceLabel: '厳格な正統化と宗派大分裂',
        category: 'religion_art',
        title: (n) => `【文明の岐路】${n.name}、教義統制を巡り大宗派分裂が発生`,
        description: (n) =>
          `思想統一を急いだ${n.name}の指導部が異端弾圧を強行した結果、地方の信仰勢力が一斉に反発。長年にわたる宗派対立と国内の分断を引き起こした。`,
        dualLeftLabel: '正統神官団の宣言',
        dualLeftText: () => `「一つの信仰、一つの秩序こそ国の礎。異説を許せば帝国は内側から腐るのだ！」`,
        dualRightLabel: '改革派・隣国の評',
        dualRightText: (n, r) => `${r}の年代記：「${n.name}から逃れてきた亡命学者や職人たちを、我が国は喜んで迎え入れよう。」`,
        tags: ['文化分岐', '歴史系', '宗派分裂', '内乱', '衰退'],
        effectKind: 'battle',
        effectColor: '#9e322a',
        effectLabel: '宗派大分裂',
        apply: (n) => {
          n.politicsLevel = Math.max(5, n.politicsLevel - 16);
          n.stability = Math.max(18, n.stability - 18);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 900 };
        },
      },
    ],
  },

  // 7. 翡翠の森の精霊国 (Sylvan Kingdom) - 世界樹の開門交易 vs 閉鎖聖域化
  {
    archetypeIds: ['sylvan_kingdom'],
    pickBranchIndex: (n, rng) => (n.cultureLevel * 0.15 + n.stability + rng() * 35 > 78 ? 0 : 1),
    branches: [
      {
        id: 'sylvan_open_canopy',
        choiceLabel: '聖樹の開門と薬草・精霊交易の解禁',
        category: 'diplomacy',
        title: (n) => `【文明の岐路】${n.name}、古樹の聖域を開放し薬学と芸術の都へ`,
        description: (n) =>
          `孤立を守るか外界と交わるかの大長老会議にて、${n.name}は森の門を開く決断を下した。希少薬草と精霊音楽が大陸中に広まり、森の都は憧れの巡礼地となった。`,
        dualLeftLabel: '開明長老派の宣言',
        dualLeftText: () => `「森の恵みを分かち合うことでこそ、古樹の根は世界の果てまで伸びてゆく。」`,
        dualRightLabel: '隣国の評',
        dualRightText: (n, r) => `${r}の薬師：「${n.name}の秘薬のおかげで流行病が癒えた。もはや森は畏怖ではなく希望の地だ。」`,
        tags: ['文化分岐', '精霊国', '開国', '薬学', '黄金期'],
        effectKind: 'golden',
        effectColor: '#3b7a4b',
        effectLabel: '聖樹開門',
        apply: (n) => {
          n.cultureLevel = Math.min(999, n.cultureLevel + 22);
          n.magicLevel = Math.min(999, n.magicLevel + 18);
          n.economyLevel = Math.min(999, n.economyLevel + 16);
          n.politicsLevel = Math.min(999, n.politicsLevel + 10);
          n.stability = Math.min(96, n.stability + 10);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'sylvan_thorn_isolation',
        choiceLabel: '茨の鎖国結界と排外強硬路線',
        category: 'folklore_occult',
        title: (n) => `【文明の岐路】${n.name}、国境に「茨の鎖国結界」を張り孤立へ`,
        description: (n) =>
          `外界の伐採と機械文明を恐れた${n.name}は、国境全域を巨大な魔力茨で封鎖する鎖国令を発布。森の純潔は守られたが、技術停滞と若年層の離反を招いた。`,
        dualLeftLabel: '守旧精霊派の主張',
        dualLeftText: () => `「鉄と煤煙を持ち込むよそ者どもを森へ入れてはならぬ。永遠の静寂こそ我らの誇りだ。」`,
        dualRightLabel: '隣国の評',
        dualRightText: (n, r) => `${r}の交易商：「${n.name}が門を閉ざしたせいで薬草価格が三倍になった。厄介な鎖国だ。」`,
        tags: ['文化分岐', '精霊国', '鎖国', '停滞', '結界'],
        effectKind: 'ripple',
        effectColor: '#6d437a',
        effectLabel: '茨の鎖国',
        apply: (n) => {
          n.magicLevel = Math.min(999, n.magicLevel + 14);
          n.economyLevel = Math.max(5, n.economyLevel - 14);
          n.politicsLevel = Math.max(5, n.politicsLevel - 8);
          n.stability = Math.max(20, n.stability - 12);
          n.eraStatus = '停滞';
          return {};
        },
      },
    ],
  },

  // 8. 山岳地底の鍛冶連邦 (Deep Forge) - 精密工学と大鉄道網 vs 鉱脈乱掘と地底崩落
  {
    archetypeIds: ['deep_forge'],
    pickBranchIndex: (n, rng) => (n.techLevel * 0.18 + n.stability + rng() * 36 > 80 ? 0 : 1),
    branches: [
      {
        id: 'forge_rail_precision',
        choiceLabel: '地底大鉄道と精密時計工学の確立',
        category: 'invention',
        title: (n) => `【文明の岐路】${n.name}、山脈貫通大鉄道と精密鍛冶で産業覇者へ`,
        description: (n) =>
          `伝統鍛冶に安住せず、${n.name}の職人評議会は山岳を貫く蒸気・魔導鉄道と精密工作機械の標準化を選択。大陸のあらゆる建築と艦船が同国の鋼を頼る時代が訪れた。`,
        dualLeftLabel: '鍛冶総棟梁の誇り',
        dualLeftText: () => `「百分の一ミリの誤差も許さぬ鋼こそ、帝国の背骨を支えるのだ！」`,
        dualRightLabel: '隣国の評',
        dualRightText: (n, r) => `${r}の工兵長：「${n.name}製の歯車とレールがなければ、我が国の橋も工場も動かせない。」`,
        tags: ['文化分岐', '鍛冶連邦', '鉄道', '精密工学', '黄金期'],
        effectKind: 'golden',
        effectColor: '#1f7a7a',
        effectLabel: '精密鍛冶黄金期',
        apply: (n) => {
          n.techLevel = Math.min(999, n.techLevel + 26);
          n.militaryPower = Math.min(999, n.militaryPower + 16);
          n.economyLevel = Math.min(999, n.economyLevel + 22);
          n.stability = Math.min(96, n.stability + 10);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'forge_deep_greed',
        choiceLabel: '深層鉱脈の無謀な乱掘と坑道危機',
        category: 'revolution_decline',
        title: (n) => `【文明の岐路】${n.name}、深層鉱脈の乱掘で大規模坑道崩落と労働争議`,
        description: (n) =>
          `短期の利益を急いだ${n.name}の鉱山寡頭団が安全基準を無視して深層を掘り進めた結果、大崩落と有毒ガス噴出が発生。坑夫たちの激しいストライキが連邦を揺るがした。`,
        dualLeftLabel: '鉱山評議会の弁解',
        dualLeftText: () => `「不測の断層だった。採掘を止めれば鉄の供給が滞り、国庫が傾くのだ！」`,
        dualRightLabel: '坑夫組合・隣国の評',
        dualRightText: (n, r) => `${r}の論評：「山の怒りを買った${n.name}は、欲の深さで自らの足元を掘り崩したな。」`,
        tags: ['文化分岐', '鍛冶連邦', '鉱山事故', '労働争議', '衰退'],
        effectKind: 'battle',
        effectColor: '#9e3a2e',
        effectLabel: '深層崩落危機',
        apply: (n) => {
          n.economyLevel = Math.max(5, n.economyLevel - 16);
          n.politicsLevel = Math.max(5, n.politicsLevel - 12);
          n.stability = Math.max(18, n.stability - 18);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 900 };
        },
      },
    ],
  },

  // 9. 天空軌道都市国家 (Sky Technocracy) - 軌道エレベーターと平和利用 vs 軌道兵器独占
  {
    archetypeIds: ['sky_technocracy'],
    pickBranchIndex: (n, rng) => (n.techLevel * 0.15 + n.stability + rng() * 38 > 82 ? 0 : 1),
    branches: [
      {
        id: 'sky_orbital_commons',
        choiceLabel: '気象制御と軌道通信の国際開放',
        category: 'academia_culture',
        title: (n) => `【文明の岐路】${n.name}、軌道気象観測網を万国へ開放し信頼を獲得`,
        description: (n) =>
          `高空技術を軍事独占するか平和利用するかの岐路で、${n.name}は台風予測と遠距離通信を大陸全土へ無償公開。外交的孤立を打ち破り、世界の技術首都としての地位を不動にした。`,
        dualLeftLabel: '蒼穹議会の声明',
        dualLeftText: () => `「雲の上から見下ろせば、国境線など細い線に過ぎぬ。空の恵みは地上のすべてと分かち合う！」`,
        dualRightLabel: '地上諸国の称賛',
        dualRightText: (n, r) => `${r}の海運局：「${n.name}の嵐予報のおかげで海難事故が激減した。感謝を惜しまぬ。」`,
        tags: ['文化分岐', '天空軌道都市', '気象観測', '平和利用', '黄金期'],
        effectKind: 'golden',
        effectColor: '#2c688a',
        effectLabel: '軌道平和網',
        apply: (n) => {
          n.techLevel = Math.min(999, n.techLevel + 24);
          n.cultureLevel = Math.min(999, n.cultureLevel + 18);
          n.politicsLevel = Math.min(999, n.politicsLevel + 18);
          n.economyLevel = Math.min(999, n.economyLevel + 14);
          n.stability = Math.min(96, n.stability + 12);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'sky_upper_caste_split',
        choiceLabel: '上空市民と地上民の格差拡大',
        category: 'revolution_decline',
        title: (n) => `【文明の岐路】${n.name}、浮遊上層と地上労働層の階級対立が爆発`,
        description: (n) =>
          `清浄な空の上層都市に富裕層が閉じこもり、地上区へ重税と環境負荷を押し付けた結果、${n.name}で大規模な地上蜂起とリフト遮断事件が発生した。`,
        dualLeftLabel: '上層議会の弁明',
        dualLeftText: () => `「高度な軌道維持には厳格な居住制限が不可欠なのだ。地上の暴動は直ちに鎮圧せよ。」`,
        dualRightLabel: '地上市民・隣国の評',
        dualRightText: (n, r) => `${r}の風刺画：「雲の上で優雅に茶を飲む${n.name}の貴族どもは、足元の柱が鋸で切られているのに気づかぬ。」`,
        tags: ['文化分岐', '天空軌道都市', '階級対立', '蜂起', '衰退'],
        effectKind: 'battle',
        effectColor: '#a63429',
        effectLabel: '天空・地上対立',
        apply: (n) => {
          n.politicsLevel = Math.max(5, n.politicsLevel - 18);
          n.economyLevel = Math.max(5, n.economyLevel - 14);
          n.stability = Math.max(18, n.stability - 20);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 900 };
        },
      },
    ],
  },

  // 10. 白夜タイガ大公国 (Russian-inspired) - 白夜の大城塞と宮廷バレエ・北方開拓 vs ボヤール貴族の権力闘争
  {
    archetypeIds: ['taiga_tsardom'],
    pickBranchIndex: (n, rng) => (n.militaryPower * 0.14 + n.cultureLevel * 0.12 + n.stability + rng() * 36 > 80 ? 0 : 1),
    branches: [
      {
        id: 'taiga_cremlin_golden_age',
        choiceLabel: 'クレムリン風大城塞の築城と白夜芸術の開花',
        category: 'academia_culture',
        title: (n) => `【文明の岐路】${n.name}、白夜の円蓋城塞と宮廷バレエで北方黄金期へ`,
        description: (n) =>
          `タイガの深森を貫く街道整備と、色鮮やかな円蓋を戴くクレムリン風大城塞の建設をツァーリが決断。白夜の都に宮廷バレエと重厚な交響楽が開花し、厳冬をも味方につける揺るぎない大帝国へと飛躍した。`,
        dualLeftLabel: 'ツァーリ宮廷の布告',
        dualLeftText: (n) => `「白夜の光と冬将軍の加護は我らと共にある。${n.name}の城壁と芸術は千年も凍てつかぬ！」`,
        dualRightLabel: '隣国の驚嘆',
        dualRightText: (n, r) => `${r}の特使録：「雪原の果てに聳える${n.name}の黄金円蓋と荘厳なバレエは、まさに北方の奇跡だ。」`,
        tags: ['文化分岐', '白夜タイガ大公国', 'ツァーリ', 'クレムリン風城塞', 'バレエ', '黄金期'],
        effectKind: 'golden',
        effectColor: '#4c5c96',
        effectLabel: '白夜黄金期',
        apply: (n) => {
          n.cultureLevel = Math.min(999, n.cultureLevel + 24);
          n.militaryPower = Math.min(999, n.militaryPower + 18);
          n.politicsLevel = Math.min(999, n.politicsLevel + 16);
          n.economyLevel = Math.min(999, n.economyLevel + 14);
          n.stability = Math.min(96, n.stability + 12);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'taiga_boyar_strife',
        choiceLabel: 'ボヤール大貴族の対立と厳冬期の重税',
        category: 'revolution_decline',
        title: (n) => `【文明の岐路】${n.name}、ボヤール貴族の権力闘争と厳冬飢饉で揺らぐ`,
        description: (n) =>
          `宮廷の実権を巡り有力ボヤール貴族たちが派閥争いを激化させ、タイガ辺境の備蓄整備が後回しにされた。記録的な寒波と重税が重なり、地方領主の離反と内政の混乱を招いた。`,
        dualLeftLabel: '大貴族会議の弁明',
        dualLeftText: () => `「古きボヤールの特権を守ることこそ帝国の秩序だ。辺境の不満は春が来れば収まる。」`,
        dualRightLabel: '民衆・隣国の評',
        dualRightText: (n, r) => `${r}の年代記：「${n.name}の貴族は暖炉の前で権力を争い、民は吹雪の中で薪を分け合っている。」`,
        tags: ['文化分岐', '白夜タイガ大公国', 'ボヤール', '内紛', '衰退'],
        effectKind: 'battle',
        effectColor: '#a63429',
        effectLabel: 'ボヤール内紛',
        apply: (n) => {
          n.politicsLevel = Math.max(5, n.politicsLevel - 18);
          n.economyLevel = Math.max(5, n.economyLevel - 14);
          n.stability = Math.max(18, n.stability - 18);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 900 };
        },
      },
    ],
  },

  // 11. 星辰オアシス・スルタン朝 (Middle Eastern-inspired) - 星辰天文学と大バザール網 vs オアシス水利独占
  {
    archetypeIds: ['oasis_sultanate'],
    pickBranchIndex: (n, rng) => (n.economyLevel * 0.14 + n.techLevel * 0.14 + n.stability + rng() * 35 > 80 ? 0 : 1),
    branches: [
      {
        id: 'oasis_house_of_wisdom',
        choiceLabel: '星辰天文台と万国キャラバンサライ網の確立',
        category: 'science_magic',
        title: (n) => `【文明の岐路】${n.name}、星辰天文学と大キャラバンサライ網で知と富の頂点へ`,
        description: (n) =>
          `スルタンの勅令のもと、${n.name}は砂漠のオアシス群を結ぶキャラバンサライと精密な星辰天文台を整備。幾何学装飾の美しい学堂に万国の学者と商人が集い、バザールは空前の活気に包まれた。`,
        dualLeftLabel: 'スルタン宮廷の宣言',
        dualLeftText: (n) => `「星を読む者には道が開かれ、旅人をもてなす都には富が集う。${n.name}のバザールは世界へ開かれている！」`,
        dualRightLabel: '遠方諸国の称賛',
        dualRightText: (n, r) => `${r}の学者記：「${n.name}の星図と幾何学建築、そして砂漠の隊商宿の安全ぶりは比類がない。」`,
        tags: ['文化分岐', '星辰オアシス・スルタン朝', 'スルタン', 'キャラバンサライ', '星辰天文学', '黄金期'],
        effectKind: 'golden',
        effectColor: '#b58428',
        effectLabel: '星辰と隊商の黄金期',
        apply: (n) => {
          n.techLevel = Math.min(999, n.techLevel + 24);
          n.economyLevel = Math.min(999, n.economyLevel + 24);
          n.cultureLevel = Math.min(999, n.cultureLevel + 18);
          n.politicsLevel = Math.min(999, n.politicsLevel + 12);
          n.stability = Math.min(96, n.stability + 12);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'oasis_water_monopoly',
        choiceLabel: 'オアシス水利権の独占と隊商税の引き上げ',
        category: 'tragedy_comedy',
        title: (n) => `【文明の岐路】${n.name}、オアシス水利独占と隊商重税で交易路が離反`,
        description: (n) =>
          `財政増収を狙った宮廷の一部が主要オアシスの水利権とバザール通行税を大幅に引き上げた結果、砂漠の隊商たちが迂回航路へ流出。辺境オアシス都市の反発を招き、国勢に陰りが差した。`,
        dualLeftLabel: '徴税官の主張',
        dualLeftText: () => `「砂漠で水と宿を提供するのは我が都だけだ。どれほど税を上げても隊商は戻るはずだ。」`,
        dualRightLabel: '隊商ギルド・隣国の評',
        dualRightText: (n, r) => `${r}の商隊記録：「${n.name}の関税は砂嵐より苛烈だ。南の海路と別オアシスへ舵を切ろう。」`,
        tags: ['文化分岐', '星辰オアシス・スルタン朝', 'オアシス', '重税', '衰退'],
        effectKind: 'battle',
        effectColor: '#b06d27',
        effectLabel: '隊商離反危機',
        apply: (n) => {
          n.economyLevel = Math.max(5, n.economyLevel - 18);
          n.politicsLevel = Math.max(5, n.politicsLevel - 14);
          n.stability = Math.max(18, n.stability - 16);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 900 };
        },
      },
    ],
  },

  // 12. 季節風マハラジャ王国 (Indian/Pakistani-inspired) - モンスーン大灌漑と零の数学・香辛料交易 vs 諸侯ラージャ割拠
  {
    archetypeIds: ['monsoon_maharaja'],
    pickBranchIndex: (n, rng) => (n.cultureLevel * 0.14 + n.economyLevel * 0.12 + n.stability + rng() * 36 > 80 ? 0 : 1),
    branches: [
      {
        id: 'monsoon_zero_and_spices',
        choiceLabel: 'モンスーン大灌漑と零の数学・香辛料大交易の推進',
        category: 'growth',
        title: (n) => `【文明の岐路】${n.name}、モンスーン灌漑と「零の数学」で壮麗な黄金期へ`,
        description: (n) =>
          `マハラジャの英断により、雨季の恵みを蓄える壮大な階段井戸とモンスーン大灌漑網が完成。さらに学府で体系化された「零の概念」と十進法が香辛料交易の計算を革新し、叙事詩が薫る黄金時代が到来した。`,
        dualLeftLabel: 'マハラジャ宮廷の勅語',
        dualLeftText: (n) => `「雨を蓄え、零から無限を紡ぎ、香辛料で世界を結ぶ。黄金のチャトラのもと${n.name}は永遠に栄える！」`,
        dualRightLabel: '周辺諸国の驚嘆',
        dualRightText: (n, r) => `${r}の算術師：「${n.name}の『零』の記法と灌漑技術は驚異的だ。商館の帳簿も一夜で一新された。」`,
        tags: ['文化分岐', '季節風マハラジャ王国', 'マハラジャ', 'ゼロの概念', 'モンスーン灌漑', '香辛料交易', '黄金期'],
        effectKind: 'golden',
        effectColor: '#b85f30',
        effectLabel: '香辛料と零の黄金期',
        apply: (n) => {
          n.techLevel = Math.min(999, n.techLevel + 22);
          n.cultureLevel = Math.min(999, n.cultureLevel + 24);
          n.economyLevel = Math.min(999, n.economyLevel + 22);
          n.politicsLevel = Math.min(999, n.politicsLevel + 14);
          n.stability = Math.min(96, n.stability + 12);
          n.eraStatus = '黄金期';
          n.goldenAges++;
          return {};
        },
      },
      {
        id: 'monsoon_raja_fragmentation',
        choiceLabel: '諸侯ラージャの割拠と宮廷奢侈の拡大',
        category: 'war',
        title: (n) => `【文明の岐路】${n.name}、有力ラージャ諸侯の割拠で王権が揺らぐ`,
        description: (n) =>
          `香辛料の莫大な利益配分を巡り、地方の有力ラージャたちが独自に私兵と徴税権を拡大。中央宮廷の奢侈とも相まって統治網が緩み、王国は分裂の危機に晒された。`,
        dualLeftLabel: '中央宮廷の布告',
        dualLeftText: () => `「諸侯ラージャは直ちに貢納と兵権を返還せよ。王冠の威光に背く者は許さぬ！」`,
        dualRightLabel: '地方諸侯・隣国の評',
        dualRightText: (n, r) => `${r}の外交官：「${n.name}の豊かな州ごとにラージャが独立を窺っている。勢力図が塗り替わる前兆だ。」`,
        tags: ['文化分岐', '季節風マハラジャ王国', 'ラージャ', '割拠', '分裂', '衰退'],
        effectKind: 'battle',
        effectColor: '#a63429',
        effectLabel: '諸侯割拠危機',
        apply: (n) => {
          n.politicsLevel = Math.max(5, n.politicsLevel - 18);
          n.economyLevel = Math.max(5, n.economyLevel - 12);
          n.stability = Math.max(18, n.stability - 18);
          n.eraStatus = '衰退';
          return { triggerSchism: n.territoryCount > 900 };
        },
      },
    ],
  },
];

export function pickCultureCrossroads(nation: Nation, rng: () => number): CultureCrossroads {
  const exact = CULTURE_CROSSROADS.filter((c) => c.archetypeIds?.includes(nation.archetypeId));
  if (exact.length > 0 && rng() < 0.75) {
    return pick(exact, rng);
  }
  const byGenre = CULTURE_CROSSROADS.filter((c) => c.genres?.includes(nation.genre));
  if (byGenre.length > 0) {
    return pick(byGenre, rng);
  }
  return pick(CULTURE_CROSSROADS, rng);
}
