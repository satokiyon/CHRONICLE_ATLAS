import { pick } from './civData';
import type { BiomeType, Nation, RuinSiteKind, SealedRuinThreat } from './types';

export interface LegendBuildContext {
  nation: Nation;
  rivalName: string;
  cityName: string;
  biomeLabel: string;
  year: number;
  eraName: string;
  rng: () => number;
}

export interface GeneratedLegendEvent {
  templateId: string;
  siteKind: Extract<RuinSiteKind, 'legend_monument' | 'legend_ruin'>;
  siteName: string;
  categoryLabel: string;
  legendTag: string;
  color: string;
  title: string;
  description: string;
  siteOriginStory: string;
  siteQuote: string;
  importance: 2 | 3;
  highlighted?: boolean;
  tags: string[];
  dualNote: {
    leftLabel: string;
    leftText: string;
    rightLabel: string;
    rightText: string;
  };
  effect: {
    color: string;
    label: string;
    kind: 'star' | 'golden' | 'ripple';
    radius: number;
  };
  statBoost: {
    culture?: number;
    magic?: number;
    tech?: number;
    stability?: number;
    military?: number;
    economy?: number;
    politics?: number;
  };
  /** 封印系伝承遺跡の場合、発掘時に復活する封印対象 */
  sealedThreat?: Omit<SealedRuinThreat, 'sealedYear'>;
}

export interface LegendEventTemplate {
  id: string;
  siteKind: Extract<RuinSiteKind, 'legend_monument' | 'legend_ruin'>;
  preferredBiomes: BiomeType[];
  minYear?: number;
  maxYear?: number;
  build: (ctx: LegendBuildContext) => Omit<GeneratedLegendEvent, 'templateId' | 'siteKind'>;
}

export const LEGEND_EVENT_TEMPLATES: LegendEventTemplate[] = [
  // 1. Vanished Sky Ship
  {
    id: 'legend_vanished_skyship',
    siteKind: 'legend_ruin',
    preferredBiomes: ['mountain', 'hills', 'snow_peak', 'plains'],
    minYear: 700,
    build: (ctx) => {
      const shipName = pick(['白銀翼号', '蒼穹の旅人号', '星帆のアルカ号', '雲海渡り号'], ctx.rng);
      const siteName = `「${shipName}」墜落の伝承遺跡`;
      const story = `紀元${ctx.year}年、${ctx.nation.name}の雲海を航行していた大型飛空艇「${shipName}」が、七色のオーロラに包まれたまま突如姿を消した。数十年後、${ctx.biomeLabel}の尾根に錨と銀の竜骨だけが突き刺さった遺跡が発見され、船員たちは星々の海へ渡ったのだと語り継がれている。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '消えた飛空艇',
        color: '#4e6f94',
        title: `【伝説・伝承】雲海へ消えた飛空艇「${shipName}」の謎――${ctx.nation.name}に遺跡現る`,
        description: story,
        siteOriginStory: story,
        siteQuote: `風の強い夜には、折れた竜骨の隙間から今も遠い空の汽笛が響くという。`,
        importance: 3,
        highlighted: true,
        tags: ['伝説・神話・伝承', '飛空艇', '伝承遺跡', shipName],
        dualNote: {
          leftLabel: `${ctx.cityName}の古老の語り`,
          leftText: `「あの夜、空の船は確かに光の扉へ吸い込まれたのだ。遺された錨は、戻らぬ旅人たちの道標さ。」`,
          rightLabel: `${ctx.rivalName}の博物学者`,
          rightText: `「単なる乱気流による遭難だろう。だが、あの遺跡の金属だけはどの国の炉でも再現できぬのが不気味だ。」`,
        },
        effect: { color: '#4e6f94', label: '消えた飛空艇遺跡', kind: 'star', radius: 66 },
        statBoost: { culture: 10, tech: 8 },
      };
    },
  },
  // 2. Sunken Bell
  {
    id: 'legend_sunken_bell',
    siteKind: 'legend_ruin',
    preferredBiomes: ['coast', 'fertile_basin'],
    build: (ctx) => {
      const bellName = pick(['蒼潮の大梵鐘', '鎮魂の白銅鐘', '星海鳴りの古鐘', '竜宮の響鐘'], ctx.rng);
      const siteName = `${bellName}の沈鐘岬遺跡`;
      const story = `嵐の夜、${ctx.nation.name}の沖合へ沈んだとされる「${bellName}」の伝承が大陸中へ広まった。満潮の静かな夕暮れになると海底から澄んだ鐘の音が響き渡り、船乗りたちは嵐の予兆を知るという。岬の岩場には沈鐘を祀る古い石碑群が築かれた。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '海底の沈鐘',
        color: '#2d7873',
        title: `【怪談・伝承】海底から響く「${bellName}」――${ctx.nation.name}沿岸に沈鐘遺跡`,
        description: story,
        siteOriginStory: story,
        siteQuote: `潮の底で三度鐘が鳴る夜は、決して錨を上げてはならぬ。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '沈める鐘', '怪談', '沿岸遺跡'],
        dualNote: {
          leftLabel: `${ctx.nation.name}の老船長`,
          leftText: `「わしも若い頃に聴いたぞ。波の下から腹の底へ響くあの音は、海の主の警告に違いない。」`,
          rightLabel: `${ctx.rivalName}の音響学者`,
          rightText: `「海食洞の共鳴現象だと説明しても、港町の民は誰ひとり信じようとせぬのだ。」`,
        },
        effect: { color: '#2d7873', label: '沈鐘の伝承', kind: 'ripple', radius: 60 },
        statBoost: { culture: 11, magic: 6 },
      };
    },
  },
  // 3. Wandering Mist Spirit
  {
    id: 'legend_wandering_spirit',
    siteKind: 'legend_monument',
    preferredBiomes: ['forest', 'fertile_basin', 'hills'],
    build: (ctx) => {
      const spiritName = pick(['白霧の灯火姫', '道迷いの青影', '露草の徘徊霊', '銀鈴の精霊'], ctx.rng);
      const siteName = `${spiritName}の道標祠`;
      const story = `${ctx.nation.name}の${ctx.biomeLabel}に、迷った旅人へ淡い灯を差し出す「${spiritName}」の伝承が生まれた。感謝した民が霧の辻に石造りのモニュメント「${siteName}」を建立したところ、以来この街道では遭難者が絶えたと語られている。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '彷徨う精霊',
        color: '#6d437a',
        title: `【伝承・精霊譚】${ctx.nation.name}に「${spiritName}」現る――街道に道標祠を建立`,
        description: story,
        siteOriginStory: story,
        siteQuote: `霧の中で青い灯を見たら、振り返らずに小さな礼を述べよ。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '精霊', 'モニュメント', spiritName],
        dualNote: {
          leftLabel: `救われた旅商人`,
          leftText: `「凍え死ぬ寸前、鈴の音に導かれて街道へ戻れたのだ。あれは確かに人の姿ではなかった。」`,
          rightLabel: `${ctx.cityName}の郷土史家`,
          rightText: `「古い精霊信仰が旅人の記憶と結びつき、新たな聖地モニュメントを生み出した好例だろう。」`,
        },
        effect: { color: '#6d437a', label: '精霊の道標祠', kind: 'star', radius: 58 },
        statBoost: { culture: 9, magic: 8, stability: 4 },
      };
    },
  },
  // 4. Sacred Beast
  {
    id: 'legend_sacred_beast',
    siteKind: 'legend_monument',
    preferredBiomes: ['forest', 'mountain', 'plains', 'fertile_basin'],
    build: (ctx) => {
      const beastName = pick(['白銀九角の聖鹿', '金羽の蒼穹鳳', '翠玉の守護狼', '月光尾の白狐'], ctx.rng);
      const siteName = `${beastName}降臨の聖碑`;
      const story = `朝霧が黄金に染まった日、${ctx.nation.name}の${ctx.biomeLabel}に神々しい「${beastName}」が姿を現し、枯れかけていた泉をひと吠えで蘇らせたという神話が広まった。民はその足跡の傍らに荘厳な「${siteName}」を築き、代々の守護の証とした。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '聖獣降臨',
        color: '#b5862e',
        title: `【神話・聖獣】${ctx.nation.name}に「${beastName}」降臨――「${siteName}」が築かれる`,
        description: story,
        siteOriginStory: story,
        siteQuote: `聖獣が歩んだ草むらには、百年のあいだ霜が降りぬという。`,
        importance: 3,
        highlighted: true,
        tags: ['伝説・神話・伝承', '聖獣', 'モニュメント', beastName],
        dualNote: {
          leftLabel: `${ctx.nation.name}の祭司`,
          leftText: `「${beastName}がこの大地を祝福されたのだ！ 聖碑の前で誓われた平和は決して揺るがぬ。」`,
          rightLabel: `${ctx.rivalName}の斥候`,
          rightText: `「真偽は知らぬが、あの聖碑が建ってから${ctx.nation.name}の民の結束が異様に強まったのは事実だ。」`,
        },
        effect: { color: '#d4a64a', label: '聖獣の聖碑', kind: 'golden', radius: 66 },
        statBoost: { culture: 12, magic: 10, stability: 6 },
      };
    },
  },
  // 5. Cursed Blade
  {
    id: 'legend_cursed_blade',
    siteKind: 'legend_ruin',
    preferredBiomes: ['wasteland', 'desert', 'hills', 'mountain'],
    build: (ctx) => {
      const bladeName = pick(['血月を呑む妖刀', '黒曜の呪剣・嘆きの刃', '王殺しの白骨剣', '雷喰いの魔剣'], ctx.rng);
      const siteName = `「${bladeName}」封印の石塚`;
      const story = `手にした者に無双の武勇と破滅をもたらすという「${bladeName}」の伝説が${ctx.nation.name}を震撼させた。幾多の英雄と暴君の手を渡り歩いた末、魔剣は${ctx.biomeLabel}の深い石室へ幾重もの鎖で封じられ、近づく者を拒む「${siteName}」となった。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '呪われし魔剣',
        color: '#9e3a2e',
        title: `【禁断の伝説】呪われし魔剣「${bladeName}」封印――${ctx.nation.name}領内に石塚遺跡`,
        description: story,
        siteOriginStory: story,
        siteQuote: `石塚の封印を解く者は、千の勝利と引き換えに己の名を失う。`,
        importance: 3,
        highlighted: true,
        tags: ['伝説・神話・伝承', '呪われし魔剣', '封印遺跡', bladeName],
        dualNote: {
          leftLabel: `封印を執り行った老鍛冶師`,
          leftText: `「あの刃は鉄ではない、戦場の怨念そのものだ。二度と陽の下へ出してはならぬ。」`,
          rightLabel: `野心家の若き剣士`,
          rightText: `「どれほど呪われていようと、一振りで城壁を割る力があるなら一度はこの目で見てみたいものだ。」`,
        },
        effect: { color: '#9e3a2e', label: '魔剣封印の石塚', kind: 'star', radius: 64 },
        statBoost: { military: 10, magic: 8, culture: 6 },
        sealedThreat: {
          kind: 'cursed_blade',
          threatName: bladeName,
          originSummary: `かつて${ctx.nation.name}の老鍛冶師と賢者たちが破滅を恐れて石塚へ封じた呪われし魔剣`,
          canReigniteGlobalCrisis: false,
        },
      };
    },
  },
  // 6. Star-Fallen Stone
  {
    id: 'legend_star_fallen_stone',
    siteKind: 'legend_monument',
    preferredBiomes: ['desert', 'plains', 'wasteland', 'hills'],
    build: (ctx) => {
      const stoneName = pick(['蒼星落下の巨石', '天穹隕鉄の環状碑', '星屑を宿す黒星石', '暁星墜落の磐座'], ctx.rng);
      const siteName = `${stoneName}モニュメント`;
      const story = `夜空を昼のように照らした大流星が${ctx.nation.name}の${ctx.biomeLabel}へ落下し、触れれば微かに温かく脈動する「${stoneName}」が残された。天からの啓示と見た民は巨石の周囲を回廊で囲み、巡礼と星見のモニュメントとして祀り始めた。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '星落ちの巨石',
        color: '#3f5894',
        title: `【天星伝説】星落ちの巨石「${stoneName}」出現――${ctx.nation.name}に聖地モニュメント`,
        description: story,
        siteOriginStory: story,
        siteQuote: `星のかけらに耳を当てれば、遠い銀河の潮騒が聞こえるという。`,
        importance: 3,
        highlighted: true,
        tags: ['伝説・神話・伝承', '星落ちの巨石', 'モニュメント', '天体'],
        dualNote: {
          leftLabel: `${ctx.cityName}の星見官`,
          leftText: `「この星石は磁石を狂わせ、夜露を受けると青白く光る。天界の鉱石に違いない！」`,
          rightLabel: `${ctx.rivalName}の旅人`,
          rightText: `「一目見ようと国境を越えて参拝者が殺到している。まさに生きた神話の誕生だな。」`,
        },
        effect: { color: '#3f5894', label: '星落ちの巨石', kind: 'star', radius: 66 },
        statBoost: { tech: 10, magic: 10, culture: 8 },
      };
    },
  },
  // 7. Forgotten Deity Shrine
  {
    id: 'legend_forgotten_deity',
    siteKind: 'legend_ruin',
    preferredBiomes: ['forest', 'hills', 'mountain', 'desert'],
    build: (ctx) => {
      const deityName = pick(['名もなき霧の古神', '双面の収穫神', '眠れる星海の古神', '千手の紡ぎ神'], ctx.rng);
      const siteName = `${deityName}の忘却廃祠`;
      const story = `${ctx.nation.name}の辺境で崩れた崖の奥から、現在のどの宗教にも記録がない「${deityName}」を象った巨大な石像と廃祠が姿を現した。苔むした祭壇には未知の文字で祈祷文が刻まれており、忘れられた神話時代の痕跡として人々の想像力を掻き立てている。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '忘れられた古神',
        color: '#7a593c',
        title: `【神話発見】「${deityName}」の忘却廃祠が${ctx.nation.name}で発見される`,
        description: story,
        siteOriginStory: story,
        siteQuote: `名を呼ぶ者が一人もいなくなっても、古神は苔の下で夢を見続ける。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '古神', '廃祠遺跡', deityName],
        dualNote: {
          leftLabel: `発掘に立ち会った神話学者`,
          leftText: `「像の微笑みは穏やかだが、どの古文書にもこの神の名が見当たらない。歴史の前に別の時代があったのか？」`,
          rightLabel: `地元の村人`,
          rightText: `「昔からあそこへ供え物をすると雨が降るって祖母が言っていたよ。」`,
        },
        effect: { color: '#7a593c', label: '古神の忘却廃祠', kind: 'ripple', radius: 58 },
        statBoost: { culture: 12, magic: 9 },
      };
    },
  },
  // 8. Whispering Obsidian Monolith
  {
    id: 'legend_whispering_monolith',
    siteKind: 'legend_monument',
    preferredBiomes: ['desert', 'wasteland', 'hills'],
    build: (ctx) => {
      const siteName = `囁きの黒曜石巨碑`;
      const story = `${ctx.nation.name}の${ctx.biomeLabel}に、風が吹き抜けるたびに人の声のような和音を奏でる「${siteName}」の伝説が定着した。古の王が未来の民へ遺言を刻んだとも言われ、悩みを持つ指導者や詩人たちが答えを求めて訪れる名所となった。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '囁く巨碑',
        color: '#524364',
        title: `【奇譚・モニュメント】風に語る「${siteName}」――${ctx.nation.name}の伝承名所に`,
        description: story,
        siteOriginStory: story,
        siteQuote: `石碑が囁く言葉は、聴く者の心の奥底にある真実だけを映す。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '黒曜石巨碑', 'モニュメント'],
        dualNote: {
          leftLabel: `巨碑を訪れた詩人`,
          leftText: `「夕風が石の溝を鳴らした瞬間、まるで遠い先祖が背中を押してくれたように感じたのだ。」`,
          rightLabel: `${ctx.rivalName}の使節`,
          rightText: `「ただの風鳴り岩だというのに、あそこまで荘厳に祀られると妙な威厳があるな。」`,
        },
        effect: { color: '#524364', label: '囁きの巨碑', kind: 'star', radius: 56 },
        statBoost: { culture: 11, stability: 4 },
      };
    },
  },
  // 9. Mirror Lake Gate
  {
    id: 'legend_mirror_lake_gate',
    siteKind: 'legend_ruin',
    preferredBiomes: ['fertile_basin', 'forest', 'mountain'],
    build: (ctx) => {
      const siteName = `鏡面湖の異界石門遺跡`;
      const story = `無風の夜だけ星空を完璧に映し出す${ctx.nation.name}の湖畔に、水面から半ば顔を出す「${siteName}」の伝承が生まれた。満月の刻に石門をくぐると「もう一つの歴史を歩む鏡の世界」へ迷い込むという噂が旅人たちの間で囁かれている。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '異界の石門',
        color: '#2c688a',
        title: `【幻想伝承】星を映す「${siteName}」――${ctx.nation.name}に異界門の噂`,
        description: story,
        siteOriginStory: story,
        siteQuote: `水面に映る石門の向こう側では、別の太陽が昇っているという。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '異界の門', '伝承遺跡'],
        dualNote: {
          leftLabel: `湖畔の番人`,
          leftText: `「満月の夜、門の向こうから見知らぬ国の鐘の音が聞こえたことがある。あれは夢じゃない。」`,
          rightLabel: `${ctx.cityName}の天文学者`,
          rightText: `「静水面の光学反射が生む錯覚だが……あの石門の幾何学構造だけは実に精妙だ。」`,
        },
        effect: { color: '#2c688a', label: '異界石門遺跡', kind: 'star', radius: 58 },
        statBoost: { magic: 10, culture: 9 },
      };
    },
  },
  // 10. Phantom Lighthouse
  {
    id: 'legend_phantom_lighthouse',
    siteKind: 'legend_monument',
    preferredBiomes: ['coast'],
    build: (ctx) => {
      const siteName = `霧海の白灯台モニュメント`;
      const story = `濃霧に包まれた${ctx.nation.name}の岬で、誰も火を灯していないはずの古い塔が遭難船を導いたという「幻の灯台守り」の伝承が広まった。生還した船員たちが寄進を重ね、岬の頂きに白亜の「${siteName}」が永遠の記念碑として建てられた。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '霧海の幻灯台',
        color: '#4a6b82',
        title: `【海洋伝承】嵐の船を救う「幻の灯台守り」――${ctx.nation.name}に${siteName}`,
        description: story,
        siteOriginStory: story,
        siteQuote: `嵐で羅針盤が狂った夜は、霧の彼方に灯る白い光を信じよ。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '幻灯台', '海洋伝説', 'モニュメント'],
        dualNote: {
          leftLabel: `生還した航海士`,
          leftText: `「暗礁の直前で白い灯火が三度瞬いたんだ！ おかげで船も仲間も全員助かった。」`,
          rightLabel: `${ctx.rivalName}の海運ギルド`,
          rightText: `「奇妙な伝説だが、あの白灯台が目印になって以来、この海峡の海難事故が激減したのは確かだ。」`,
        },
        effect: { color: '#4a6b82', label: '霧海の白灯台', kind: 'golden', radius: 58 },
        statBoost: { culture: 9, tech: 6, stability: 5 },
      };
    },
  },
  // 11. Eternal Blue Lantern
  {
    id: 'legend_eternal_lantern',
    siteKind: 'legend_monument',
    preferredBiomes: ['fertile_basin', 'plains', 'forest'],
    build: (ctx) => {
      const siteName = `不滅青火の大灯籠`;
      const story = `${ctx.nation.name}の古戦場跡で、油を注がずとも豪雨の中でさえ消えない青い炎が発見された。亡き兵士たちの鎮魂の灯と信じた人々は、青銅と石で「${siteName}」を築き、戦乱の記憶と平和への祈りを託すモニュメントとした。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '消えぬ青火',
        color: '#1f7a7a',
        title: `【伝承・鎮魂碑】雨にも消えぬ「${siteName}」――${ctx.nation.name}の祈りの象徴に`,
        description: story,
        siteOriginStory: story,
        siteQuote: `青き炎が揺らぐ限り、かつてこの地で交わされた誓いは忘れられぬ。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '消えぬ炎', '鎮魂モニュメント'],
        dualNote: {
          leftLabel: `灯籠守りの老僧`,
          leftText: `「敵も味方もない。この青い灯の下では、すべての魂が静かに休らぐのだ。」`,
          rightLabel: `${ctx.cityName}の錬金術師`,
          rightText: `「地下の天然ガスと鉱物炎色反応の奇跡的な結合だが、あえて無粋な解説は控えよう。」`,
        },
        effect: { color: '#1f7a7a', label: '不滅青火の灯籠', kind: 'golden', radius: 56 },
        statBoost: { culture: 10, stability: 7 },
      };
    },
  },
  // 12. Singing Coral Arch
  {
    id: 'legend_singing_coral_arch',
    siteKind: 'legend_monument',
    preferredBiomes: ['coast'],
    build: (ctx) => {
      const siteName = `潮歌う発光珊瑚の海門`;
      const story = `${ctx.nation.name}の浅瀬で、干潮のたびに蒼く発光して多声の和音を奏でる巨大な珊瑚のアーチが発見された。「深海の歌姫が海と陸の和解を祝って築いた門」という神話が生まれ、楽師や旅人が集う「${siteName}」として名高くなった。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '歌う珊瑚門',
        color: '#2e8a84',
        title: `【深海神話】蒼く響く「${siteName}」――${ctx.nation.name}沿岸に神秘の海門`,
        description: story,
        siteOriginStory: story,
        siteQuote: `引き潮の夜、珊瑚の門をくぐる波は太古の鯨の歌を運んでくる。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '深海神話', '珊瑚モニュメント'],
        dualNote: {
          leftLabel: `${ctx.nation.name}の宮廷楽師`,
          leftText: `「あの珊瑚門の倍音を聴いて新曲の着想を得た！ 自然と神話が奏でる至高の楽器だ。」`,
          rightLabel: `${ctx.rivalName}の海洋学者`,
          rightText: `「発光微生物と空洞珊瑚の潮汐共鳴……世の中には科学以上に美しい現象があるものだ。」`,
        },
        effect: { color: '#2e8a84', label: '歌う珊瑚の海門', kind: 'star', radius: 60 },
        statBoost: { culture: 12, magic: 8 },
      };
    },
  },
  // 13. Petrified World-Tree Roots
  {
    id: 'legend_petrified_world_tree',
    siteKind: 'legend_ruin',
    preferredBiomes: ['forest', 'hills', 'fertile_basin'],
    build: (ctx) => {
      const siteName = `化石世界樹の巨根遺跡`;
      const story = `${ctx.nation.name}の深い森の奥で、かつて天を支えていたと伝わる世界樹の「化石化した巨根」が地殻変動により露出した。瑪瑙のように輝く木目の回廊は「${siteName}」と呼ばれ、太古の神話が実在した証として巡礼者が絶えない。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '世界樹の化石',
        color: '#3e7a48',
        title: `【太古神話】「${siteName}」が${ctx.nation.name}の深林で姿を現す！`,
        description: story,
        siteOriginStory: story,
        siteQuote: `石と化してもなお、その年輪には天地創造の日の四季が刻まれている。`,
        importance: 3,
        highlighted: true,
        tags: ['伝説・神話・伝承', '世界樹', '太古遺跡'],
        dualNote: {
          leftLabel: `森の語り部`,
          leftText: `「見よ、古の歌に詠われた天を支える大樹は本当にここに根を張っていたのだ！」`,
          rightLabel: `${ctx.rivalName}の地質学者`,
          rightText: `「珪化木にしては規格外の巨体だ……太古の生態系には我々の知らぬ巨木時代があったに違いない。」`,
        },
        effect: { color: '#3e7a48', label: '世界樹の巨根遺跡', kind: 'golden', radius: 66 },
        statBoost: { magic: 12, culture: 10 },
      };
    },
  },
  // 14. Inverted Hourglass Tower
  {
    id: 'legend_inverted_hourglass',
    siteKind: 'legend_ruin',
    preferredBiomes: ['desert', 'wasteland', 'plains'],
    minYear: 600,
    build: (ctx) => {
      const siteName = `逆行砂時計の廃塔遺跡`;
      const story = `${ctx.nation.name}の${ctx.biomeLabel}に佇む古い石塔の内部で、金色の砂が下から上へと昇り続ける不思議な砂時計の伝承が語られるようになった。「失った一日を取り戻そうとした賢者の塔」と呼ばれ、「${siteName}」には時を惜しむ旅人たちが訪れる。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '逆行する砂時計',
        color: '#b06d27',
        title: `【時空奇譚】砂が天へ昇る「${siteName}」――${ctx.nation.name}に奇妙な伝承遺跡`,
        description: story,
        siteOriginStory: story,
        siteQuote: `過ぎ去った刻を悔いる者ほど、この塔の砂は速く上へ流れるという。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '時空奇譚', '廃塔遺跡'],
        dualNote: {
          leftLabel: `${ctx.cityName}の時計職人`,
          leftText: `「静電気か魔力か知らぬが、あの塔の砂粒だけは重力の掟を鼻で笑っているようだ。」`,
          rightLabel: `旅の哲学者`,
          rightText: `「人は誰しも戻らぬ昨日を夢見るもの。だからこそこの遺跡は千年も語り継がれるのだろう。」`,
        },
        effect: { color: '#b06d27', label: '逆行砂時計の廃塔', kind: 'star', radius: 58 },
        statBoost: { magic: 9, tech: 7, culture: 8 },
      };
    },
  },
  // 15. Thousand Paper-Bird Mound (Asian-inspired)
  {
    id: 'legend_thousand_paper_birds',
    siteKind: 'legend_monument',
    preferredBiomes: ['fertile_basin', 'forest', 'plains'],
    build: (ctx) => {
      const siteName = `千翼の紙鳥祈願塚`;
      const story = `疫病と長雨に苦しんだ${ctx.nation.name}の村で、子どもたちが和紙と木の葉で千羽の鳥を折って空へ放ったところ、翌朝には雲が割れて虹が架かったという心温まる伝承が生まれた。その丘には優美な石碑「${siteName}」が建立され、無病息災の聖地となった。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '千翼の祈り',
        color: '#b04136',
        title: `【民間伝承】虹を呼んだ千羽の鳥――${ctx.nation.name}に「${siteName}」が誕生`,
        description: story,
        siteOriginStory: story,
        siteQuote: `小さな祈りも千の翼となれば、厚い嵐雲を押し開く。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '民間伝承', '祈願モニュメント'],
        dualNote: {
          leftLabel: `${ctx.cityName}の民衆`,
          leftText: `「季節の変わり目には必ず家族で紙鳥を奉納するんだ。ここへ来ると心が穏やかになるよ。」`,
          rightLabel: `${ctx.rivalName}の紀行作家`,
          rightText: `「王の凱旋門より、名もなき民が築いたこの小さな祈願塚の方がずっと胸を打つものがある。」`,
        },
        effect: { color: '#b04136', label: '千翼の祈願塚', kind: 'golden', radius: 56 },
        statBoost: { culture: 11, stability: 7 },
      };
    },
  },
  // 16. Feathered Serpent Sundial (Mesoamerican-inspired)
  {
    id: 'legend_feathered_serpent_sundial',
    siteKind: 'legend_monument',
    preferredBiomes: ['forest', 'fertile_basin', 'hills'],
    build: (ctx) => {
      const siteName = `羽蛇の翡翠階段日時計`;
      const story = `春分と秋分の夕暮れになると、階段の影がうねる羽蛇の姿となって石段を降りてくるという「${siteName}」が${ctx.nation.name}の密林に築かれた。暦と農耕を授けた太陽神の伝承と結びつき、収穫祭のたびに盛大な太鼓が鳴り響く。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '羽蛇の日時計',
        color: '#2e6f4e',
        title: `【太陽暦神話】影の羽蛇が降りる「${siteName}」――${ctx.nation.name}の聖なる暦碑`,
        description: story,
        siteOriginStory: story,
        siteQuote: `石段を滑る光の蛇が地に触れるとき、新しい豊穣の季節が始まる。`,
        importance: 3,
        highlighted: true,
        tags: ['伝説・神話・伝承', '羽蛇神話', '日時計モニュメント'],
        dualNote: {
          leftLabel: `${ctx.nation.name}の暦司祭`,
          leftText: `「一分の狂いもなく春分の影が翡翠の頭へ届く――これぞ天と大地の約束の証だ！」`,
          rightLabel: `${ctx.rivalName}の建築家`,
          rightText: `「神話の演出と精密天文学の完璧な融合だ。あの階段の勾配計算には脱帽するほかない。」`,
        },
        effect: { color: '#2e6f4e', label: '羽蛇の日時計', kind: 'golden', radius: 64 },
        statBoost: { culture: 11, tech: 9 },
      };
    },
  },
  // 17. Cloud-Terrace Thunder Pillar (Andean-inspired)
  {
    id: 'legend_thunder_pillar',
    siteKind: 'legend_monument',
    preferredBiomes: ['mountain', 'hills', 'snow_peak'],
    build: (ctx) => {
      const siteName = `雲上雷神の双石柱`;
      const story = `雷鳴が轟く${ctx.nation.name}の高峰に、稲妻を幾度受けても砕けぬ二本の巨大な石柱「${siteName}」の伝説が生まれた。山岳の民は「嵐の神が大地へ降りる梯子」と呼び、結縄と黄金の飾りを捧げて旅の無事を祈るモニュメントとした。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '雷神の双石柱',
        color: '#8f6224',
        title: `【山岳神話】稲妻を宿す「${siteName}」――${ctx.nation.name}の高峰に伝承碑`,
        description: story,
        siteOriginStory: story,
        siteQuote: `雲海の上に立つ双柱が光る夜、山の民は嵐の去り際を知る。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '山岳神話', 'モニュメント'],
        dualNote: {
          leftLabel: `高地の案内人`,
          leftText: `「あの石柱のそばにいれば不思議と落雷を避けられるんだ。先祖が残した山の守り神さ。」`,
          rightLabel: `${ctx.cityName}の自然哲学者`,
          rightText: `「天然の避雷針として機能しているのだな。神話の知恵はしばしば科学の先を行く。」`,
        },
        effect: { color: '#8f6224', label: '雲上雷神の双柱', kind: 'star', radius: 58 },
        statBoost: { culture: 9, tech: 6, stability: 4 },
      };
    },
  },
  // 18. Automaton Oracle Stele (Sci-Fi / Magitech folklore)
  {
    id: 'legend_automaton_oracle',
    siteKind: 'legend_ruin',
    preferredBiomes: ['wasteland', 'desert', 'hills', 'plains'],
    minYear: 900,
    build: (ctx) => {
      const siteName = `歯車神託の自動人形遺跡`;
      const story = `${ctx.nation.name}の旧街道沿いで、銀貨を一枚入れると古語で三行の詩を刻み出す謎の真鍮装置が眠る「${siteName}」が話題となった。誰がいつ造ったのか記録は一切なく、「未来から送られた記録官の遺構」という都市伝説が絶えない。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '歯車神託の遺跡',
        color: '#4f6678',
        title: `【機械伝承】未来を詠む「${siteName}」――${ctx.nation.name}に謎の自動人形遺跡`,
        description: story,
        siteOriginStory: story,
        siteQuote: `錆びた歯車がひと回りするたび、誰かの運命が一文字だけ書き換わる。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '自動人形', 'オーパーツ遺跡'],
        dualNote: {
          leftLabel: `神託を引いた商人`,
          leftText: `「『東の港に嵐あり』と出たので出航を一日遅らせたら、本当に大嵐だったんだ！ 鳥肌が立ったよ。」`,
          rightLabel: `${ctx.rivalName}の機械技師`,
          rightText: `「内部の差動歯車はどうやって百年以上も油切れせずに動いているのだ……？ 解明せねば気が済まぬ。」`,
        },
        effect: { color: '#4f6678', label: '歯車神託の遺跡', kind: 'star', radius: 60 },
        statBoost: { tech: 11, culture: 8 },
      };
    },
  },
  // 19. Shadow Mirror Well
  {
    id: 'legend_shadow_well',
    siteKind: 'legend_ruin',
    preferredBiomes: ['plains', 'forest', 'fertile_basin'],
    build: (ctx) => {
      const siteName = `影映しの銀井戸遺跡`;
      const story = `${ctx.nation.name}の古い廃村跡に残る「${siteName}」では、水面を覗き込むと自分の顔ではなく「十年後の己の姿」が映るという伝承が広まった。恐れながらも未来を覗こうとする旅人が絶えず、井戸の周囲には願いの石が積まれている。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '影映しの井戸',
        color: '#5b6c7a',
        title: `【怪異伝承】十年後を映す「${siteName}」――${ctx.nation.name}の廃村に伝承遺跡`,
        description: story,
        siteOriginStory: story,
        siteQuote: `井戸の底に笑う己が見えたなら、迷わず今の道を進め。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '怪異譚', '井戸遺跡'],
        dualNote: {
          leftLabel: `井戸を覗いた若者`,
          leftText: `「白髪交じりで穏やかに笑う自分が映った気がした。おかげで明日の旅へ踏み出す勇気が出たよ。」`,
          rightLabel: `${ctx.cityName}の語り部`,
          rightText: `「本当の魔力は水ではない。己の未来を真剣に見つめる人間の心の方にあるのさ。」`,
        },
        effect: { color: '#5b6c7a', label: '影映しの銀井戸', kind: 'ripple', radius: 54 },
        statBoost: { culture: 9, magic: 7 },
      };
    },
  },
  // 20. Dragonbone Bridge
  {
    id: 'legend_dragonbone_bridge',
    siteKind: 'legend_monument',
    preferredBiomes: ['mountain', 'hills', 'fertile_basin'],
    build: (ctx) => {
      const siteName = `太古竜骨の石橋モニュメント`;
      const story = `${ctx.nation.name}の深い渓谷に架かる天然の白石アーチは、「太古の巨竜が民を洪水から渡すため自ら橋となって眠った姿」と語り継がれている。欄干と記念碑が整えられた「${siteName}」は、大陸有数の名勝として旅人たちを魅了している。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '巨竜の石橋',
        color: '#8c552b',
        title: `【巨竜伝説】民を救った竜の背――${ctx.nation.name}に「${siteName}」`,
        description: story,
        siteOriginStory: story,
        siteQuote: `白いアーチを渡るとき、足裏に微かな鼓動を感じた者は大成するという。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '巨竜伝説', 'モニュメント'],
        dualNote: {
          leftLabel: `橋を渡る隊商長`,
          leftText: `「この石橋がなければ渓谷越えに三日はかかる。本当に竜の加護に感謝しているよ。」`,
          rightLabel: `${ctx.rivalName}の画家`,
          rightText: `「朝靄に浮かぶ白い弧はまるで本当に竜の背骨のようだ。何度描いても描き飽きぬ。」`,
        },
        effect: { color: '#8c552b', label: '太古竜骨の石橋', kind: 'golden', radius: 60 },
        statBoost: { culture: 10, stability: 5 },
      };
    },
  },
  // 21. Moonlit Jade Pavilion
  {
    id: 'legend_moonlit_pavilion',
    siteKind: 'legend_monument',
    preferredBiomes: ['forest', 'fertile_basin', 'coast'],
    build: (ctx) => {
      const siteName = `月影翡翠の古茶亭`;
      const story = `仲秋の名月の夜だけ、見知らぬ老翁が絶品の玉露と古い詩を振る舞うという「${siteName}」の風流な伝承が${ctx.nation.name}に広まった。詩人や文人たちが集う風雅なモニュメントとして整備され、幾多の名詩がこの亭から生まれた。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '月影の茶亭',
        color: '#3f7363',
        title: `【風雅伝承】名月の夜に開く「${siteName}」――${ctx.nation.name}の文芸聖地に`,
        description: story,
        siteOriginStory: story,
        siteQuote: `月を茶碗に映して飲み干せば、千年の昔人と語らうことができる。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '風雅', 'モニュメント'],
        dualNote: {
          leftLabel: `${ctx.nation.name}の詩人`,
          leftText: `「あの亭で月を見上げながら詠んだ一句が、生涯最高の出来栄えになったのだ。」`,
          rightLabel: `${ctx.rivalName}の外交官`,
          rightText: `「戦の交渉もあの茶亭で行えば、少しは角が取れて丸く収まるかもしれぬな。」`,
        },
        effect: { color: '#3f7363', label: '月影翡翠の茶亭', kind: 'golden', radius: 56 },
        statBoost: { culture: 13, stability: 4 },
      };
    },
  },
  // 22. Abyssal Pearl Mausoleum
  {
    id: 'legend_abyssal_pearl',
    siteKind: 'legend_ruin',
    preferredBiomes: ['coast'],
    build: (ctx) => {
      const siteName = `真珠貝の深海霊廟遺跡`;
      const story = `大潮の引き潮にだけ${ctx.nation.name}の入江に姿を現す「${siteName}」が発見された。真珠層で覆われた石室には「かつて海と陸を結んだ人魚王の冠が眠る」という伝承が残され、潮の満ち引きに合わせて訪れる探検家と詩人が後を絶たない。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '深海霊廟',
        color: '#2f6c8a',
        title: `【海洋神話】大潮に現れる「${siteName}」――${ctx.nation.name}の入江に伝承遺跡`,
        description: story,
        siteOriginStory: story,
        siteQuote: `潮が満ちる前に戻らねば、真珠の扉は海神の都へと閉じてしまう。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '深海霊廟', '沿岸遺跡'],
        dualNote: {
          leftLabel: `地元の海女`,
          leftText: `「陽の光が真珠の壁に反射して、石室の中が虹色に輝くのよ。本当に海神のお墓みたいだった。」`,
          rightLabel: `${ctx.cityName}の考古学者`,
          rightText: `「海面上昇前の古代沿岸祭祀場だろう。潮の干満を利用した見事な建築だ。」`,
        },
        effect: { color: '#2f6c8a', label: '真珠貝の深海霊廟', kind: 'star', radius: 58 },
        statBoost: { culture: 10, magic: 9 },
      };
    },
  },
  // 23. Memory Wind-Stones
  {
    id: 'legend_memory_wind_stones',
    siteKind: 'legend_monument',
    preferredBiomes: ['plains', 'hills', 'desert'],
    build: (ctx) => {
      const siteName = `追憶の風鳴り石林`;
      const story = `${ctx.nation.name}の風の丘に林立する奇岩群「${siteName}」では、季節風が変わるたびにかつて滅びた古国の民謡に似た旋律が響き渡るという伝承が生まれた。人々は石林の中心に追憶の碑を据え、忘れられた歴史へ耳を澄ませる場所とした。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '風鳴りの石林',
        color: '#8a528a',
        title: `【伝承・音響奇観】古の歌を奏でる「${siteName}」――${ctx.nation.name}の追憶碑に`,
        description: story,
        siteOriginStory: story,
        siteQuote: `風は忘れない。書物が焼けても、石林が古き民の歌を覚えている。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '風鳴り石林', 'モニュメント'],
        dualNote: {
          leftLabel: `旅の吟遊詩人`,
          leftText: `「石林の風に耳を澄ませると、見たこともない昔の都の情景がまぶたに浮かんでくるんだ。」`,
          rightLabel: `${ctx.rivalName}の旅人`,
          rightText: `「静かな夕暮れにあの旋律を聴くと、国境の争いなどちっぽけに思えてくるから不思議だ。」`,
        },
        effect: { color: '#8a528a', label: '追憶の風鳴り石林', kind: 'ripple', radius: 58 },
        statBoost: { culture: 12, stability: 4 },
      };
    },
  },
  // 24. Overnight Golden Tree
  {
    id: 'legend_overnight_golden_tree',
    siteKind: 'legend_monument',
    preferredBiomes: ['fertile_basin', 'plains', 'forest'],
    build: (ctx) => {
      const siteName = `一夜黄金樹の聖塚`;
      const story = `大飢饉の冬、${ctx.nation.name}の痩せた丘に一夜にして芽吹き、黄金色の果実を枝いっぱいに実らせて村を救ったという「一夜黄金樹」の奇跡譚が語り継がれている。その根元には感謝の石垣と「${siteName}」が築かれ、豊穣の象徴となった。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '一夜黄金樹',
        color: '#b58428',
        title: `【豊穣伝説】飢えを救った奇跡の樹――${ctx.nation.name}に「${siteName}」`,
        description: story,
        siteOriginStory: story,
        siteQuote: `絶望の冬にも、大地はひと粒の黄金の種を隠し持っている。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '豊穣神話', 'モニュメント'],
        dualNote: {
          leftLabel: `収穫祭の村長`,
          leftText: `「毎年初穂をこの聖塚へ供えるのが習わしだ。黄金樹の恵みは今も畑を潤しているよ。」`,
          rightLabel: `${ctx.cityName}の植物学者`,
          rightText: `「希少な早生品種の突然変異だったのかもしれぬが、民を救った奇跡であることに変わりはない。」`,
        },
        effect: { color: '#b58428', label: '一夜黄金樹の聖塚', kind: 'golden', radius: 58 },
        statBoost: { culture: 9, stability: 7 },
      };
    },
  },
  // 25. Orbital Silver Ark (Late / Sci-Fi Myth)
  {
    id: 'legend_orbital_silver_ark',
    siteKind: 'legend_ruin',
    preferredBiomes: ['wasteland', 'desert', 'snow_peak', 'mountain'],
    minYear: 1200,
    build: (ctx) => {
      const siteName = `天降る銀櫃の墜落遺跡`;
      const story = `${ctx.nation.name}の${ctx.biomeLabel}に、継ぎ目のない銀色の箱舟が半ば埋もれた「${siteName}」が発見された。表面にはどの大陸の地図とも異なる星図が刻まれており、「星海の彼方から漂着した先史の箱舟」という壮大な神話が語られている。`;
      return {
        siteName,
        categoryLabel: '神話・伝承遺跡',
        legendTag: '天降る銀櫃',
        color: '#4a648c',
        title: `【星海神話】未知の星図を刻む「${siteName}」――${ctx.nation.name}辺境に出現`,
        description: story,
        siteOriginStory: story,
        siteQuote: `銀の扉が開く日は、人類が再び星々へ還る日だという。`,
        importance: 3,
        highlighted: true,
        tags: ['伝説・神話・伝承', '星海神話', '銀櫃遺跡'],
        dualNote: {
          leftLabel: `${ctx.nation.name}の星暦学者`,
          leftText: `「この合金は千年経っても一点の錆もない。我々より遥か昔、空の向こうに誰かがいた証だ！」`,
          rightLabel: `${ctx.rivalName}の探検隊`,
          rightText: `「あの銀櫃の星図を解読した国こそ、次の千年の覇者になるだろう。」`,
        },
        effect: { color: '#4a648c', label: '天降る銀櫃遺跡', kind: 'star', radius: 68 },
        statBoost: { tech: 14, magic: 8, culture: 8 },
      };
    },
  },
  // 26. Star-Guide Great Cairn
  {
    id: 'legend_star_guide_cairn',
    siteKind: 'legend_monument',
    preferredBiomes: ['mountain', 'hills', 'snow_peak', 'wasteland'],
    build: (ctx) => {
      const siteName = `星導きの大ケルン`;
      const story = `${ctx.nation.name}の険しい峠道で、行き交う旅人たちが先人の無事を祈って小石を一つずつ積み上げ続けた結果、いつしか塔のように巨大な「${siteName}」へと育った。頂上の石英が星明かりを反射して夜道を照らす、旅人たちの守り神である。`;
      return {
        siteName,
        categoryLabel: '伝説モニュメント',
        legendTag: '旅人の大ケルン',
        color: '#7d6c56',
        title: `【旅人伝承】幾万の祈りが築いた「${siteName}」――${ctx.nation.name}の峠にそびえる`,
        description: story,
        siteOriginStory: story,
        siteQuote: `峠を越える者は石を一つ積め。さすれば次の旅人が道を見失わずに済む。`,
        importance: 2,
        tags: ['伝説・神話・伝承', '旅人伝承', 'モニュメント'],
        dualNote: {
          leftLabel: `峠を越えた行商人`,
          leftText: `「吹雪の夜、ケルンの白い石が見えた瞬間の安堵は一生忘れられぬ。俺も一番綺麗な石を積んできたよ。」`,
          rightLabel: `${ctx.cityName}の年代記編者`,
          rightText: `「王の命令ではなく、名もなき旅人たちの善意だけで築かれた最も美しいモニュメントだ。」`,
        },
        effect: { color: '#b5862e', label: '星導きの大ケルン', kind: 'golden', radius: 56 },
        statBoost: { culture: 9, stability: 6 },
      };
    },
  },
];

export function pickLegendTemplate(
  year: number,
  usedIds: ReadonlySet<string>,
  rng: () => number,
  forcedTemplateId?: string
): LegendEventTemplate | null {
  if (forcedTemplateId) {
    const exact = LEGEND_EVENT_TEMPLATES.find((t) => t.id === forcedTemplateId);
    if (exact) return exact;
  }

  const eligible = LEGEND_EVENT_TEMPLATES.filter((t) => {
    if (usedIds.has(t.id)) return false;
    if (t.minYear !== undefined && year < t.minYear) return false;
    if (t.maxYear !== undefined && year > t.maxYear) return false;
    return true;
  });

  if (eligible.length > 0) {
    return pick(eligible, rng);
  }

  // Fallback if all era-appropriate templates were used: pick any unused template
  const anyUnused = LEGEND_EVENT_TEMPLATES.filter((t) => !usedIds.has(t.id));
  if (anyUnused.length > 0) {
    return pick(anyUnused, rng);
  }

  // Final fallback if all 26 were used in a single 5000-year run: allow reuse
  const eraMatch = LEGEND_EVENT_TEMPLATES.filter(
    (t) => (t.minYear === undefined || year >= t.minYear) && (t.maxYear === undefined || year <= t.maxYear)
  );
  return eraMatch.length > 0 ? pick(eraMatch, rng) : pick(LEGEND_EVENT_TEMPLATES, rng);
}
