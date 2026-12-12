import { pick } from './civData';
import type { ChronicleEvent, DeclineDomain, EventCategory, Nation } from './types';
import type { WorldEraTemplate } from './worldEras';

export interface DeclineEraConfig {
  domain: DeclineDomain | 'general';
  techLossPerPulse?: number;
  magicLossPerPulse?: number;
  cultureLossPerPulse?: number;
  economyLossPerPulse?: number;
  politicsLossPerPulse?: number;
  stabilityLossPerPulse?: number;
  popMultPerPulse?: number;
}

export const DECLINE_ERA_CONFIGS: Record<string, DeclineEraConfig> = {
  magic_fading_age: {
    domain: 'magic',
    magicLossPerPulse: 4.5,
    stabilityLossPerPulse: 1.4,
  },
  science_regression_age: {
    domain: 'science',
    techLossPerPulse: 4.5,
    economyLossPerPulse: 1.5,
    stabilityLossPerPulse: 1.6,
    popMultPerPulse: 0.992,
  },
  industrial_depression_age: {
    domain: 'industry',
    techLossPerPulse: 2.5,
    economyLossPerPulse: 4.8,
    politicsLossPerPulse: 1.8,
    stabilityLossPerPulse: 2.4,
    popMultPerPulse: 0.988,
  },
  cultural_decadence_age: {
    domain: 'culture',
    cultureLossPerPulse: 4.5,
    politicsLossPerPulse: 2.0,
    stabilityLossPerPulse: 1.8,
  },
  art_censorship_stagnation_age: {
    domain: 'art',
    cultureLossPerPulse: 4.0,
    magicLossPerPulse: 1.2,
    politicsLossPerPulse: 1.8,
    stabilityLossPerPulse: 1.2,
  },
  long_twilight_decline_age: {
    domain: 'general',
    techLossPerPulse: 2.4,
    magicLossPerPulse: 2.4,
    cultureLossPerPulse: 2.4,
    economyLossPerPulse: 2.6,
    politicsLossPerPulse: 2.2,
    stabilityLossPerPulse: 2.0,
    popMultPerPulse: 0.986,
  },
};

export const DECLINE_WORLD_ERA_TEMPLATES: WorldEraTemplate[] = [
  {
    id: 'magic_fading_age',
    name: '魔力枯渇・魔法喪失時代',
    phase: 2,
    color: '#644875',
    bgmStyle: 'dungeon_synth',
    tags: ['時代変遷', '衰退の時代', '魔力枯渇', '魔法喪失', '衰退'],
    durationRange: [180, 360],
    weight: (nations) => (nations.some((n) => n.magicLevel >= 55) ? 1.55 : 0.75),
    startTitle: '【衰退の時代】「魔力枯渇・魔法喪失時代」が始まる……',
    startDesc: (lead) =>
      `大陸の竜脈が突如として細り始め、${lead}をはじめ各地の魔導塔で術式が次々と不発に終わった。かつて世界を彩った魔法の輝きが静かに失われてゆく「魔力枯渇・魔法喪失時代」の幕が開く。`,
    startDual: {
      leftLabel: '老魔導師の嘆き',
      leftText: '「空から星露の魔力が消えてゆく……杖を振るっても、もう二度と古の奇跡は呼び戻せないのか。」',
      rightLabel: '現実派の技術者',
      rightText: '「魔法という気まぐれな杖が折れた今こそ、歯車と鉄と確かな実学へ立ち返る時だ。」',
    },
    endTitle: '【時代の終焉】「魔力枯渇・魔法喪失時代」が終わり、新たな息吹が芽生える',
    endDesc: (dur) =>
      `${dur}年に及んだ「魔力枯渇・魔法喪失時代」は、枯れ果てた竜脈の奥からかすかな脈動が戻り始めたこと、そして魔法に頼らぬ新たな知恵が根付いたことでついに幕を閉じた。`,
    endDual: {
      leftLabel: '年代記の記録者',
      leftText: '「魔法を失った痛みを乗り越えたことで、文明はよりしなやかな土台を手に入れた。」',
      rightLabel: '古秘術の継承者',
      rightText: '「失われた大術式は戻らずとも、書庫に守り抜いた断片から再び魔導の灯を点してみせよう。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.magicLevel = Math.max(8, n.magicLevel - 14);
        n.stability = Math.max(20, n.stability - 6);
      }
    },
  },
  {
    id: 'science_regression_age',
    name: '科学衰退・忘却の暗黒時代',
    phase: 3,
    color: '#4e5563',
    bgmStyle: 'quiet_classical',
    tags: ['時代変遷', '衰退の時代', '科学衰退', '忘却', '暗黒時代'],
    durationRange: [170, 340],
    weight: (nations) => (nations.some((n) => n.techLevel >= 80) ? 1.45 : 0.8),
    startTitle: '【衰退の時代】「科学衰退・忘却の暗黒時代」が到来……',
    startDesc: (lead) =>
      `${lead}の大図書館焼失と技術者ギルドの解体を発端に、精密機械の設計図や学術書が各地で失われ始めた。理性と検証の灯が揺らぎ、科学技術が後退してゆく「科学衰退・忘却の暗黒時代」が始まる。`,
    startDual: {
      leftLabel: '追われた学者の手記',
      leftText: '「先人が百年かけて築いた数式と観測記録が、無知と迷信の炎に焼かれてゆく……せめて写本だけでも残さねば。」',
      rightLabel: '反科学思潮の説教師',
      rightText: '「傲慢な機械と理屈が世界を狂わせたのだ！ 禁断の知識を封じ、素朴な古き世へ戻れ！」',
    },
    endTitle: '【時代の終焉】「科学衰退・忘却の暗黒時代」が明け、知の再発見が始まる',
    endDesc: (dur) =>
      `${dur}年続いた「科学衰退・忘却の暗黒時代」は、修道院や遺跡に隠されていた古写本が次々と再発見されたことで静かに終わりを告げた。`,
    endDual: {
      leftLabel: '若き再興学者',
      leftText: '「灰の中から掘り出した古の図面が、再び歯車と望遠鏡を動かし始めた！」',
      rightLabel: '老史家の回顧',
      rightText: '「一度失われた技術を取り戻すのに、これほど長い歳月がかかるとはな……」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.max(10, n.techLevel - 16);
        n.stability = Math.max(18, n.stability - 7);
      }
    },
  },
  {
    id: 'industrial_depression_age',
    name: '大恐慌・産業衰退時代',
    phase: 3,
    color: '#6e523a',
    bgmStyle: 'chill_lofi',
    tags: ['時代変遷', '衰退の時代', '大恐慌', '産業衰退', '工場閉鎖', '不況'],
    durationRange: [160, 320],
    weight: (nations) => (nations.some((n) => n.techLevel >= 70) ? 1.4 : 0.85),
    startTitle: '【衰退の時代】「大恐慌・産業衰退時代」が大陸を覆う……',
    startDesc: (lead) =>
      `${lead}の主要商会と銀行網の連鎖破綻を契機に、大陸全土の工場・造船所・鉱山が次々と操業停止へ追い込まれた。錆びついた鉄道と静まり返った港が広がる「大恐慌・産業衰退時代」の始まりである。`,
    startDual: {
      leftLabel: '閉鎖工場の職人',
      leftText: '「煙突の煙が消え、街から仕事と笑い声が消えた……明日のパンをどう繋げばいいのだ。」',
      rightLabel: '緊縮派の大臣',
      rightText: '「過剰な拡大と投機が招いた報いだ。今は痛みを耐えてでも、財政と流通を立て直すほかない。」',
    },
    endTitle: '【時代の終焉】「大恐慌・産業衰退時代」から脱却、復興の槌音が響く',
    endDesc: (dur) =>
      `${dur}年にわたり諸国の経済を冷え込ませた「大恐慌・産業衰退時代」は、新たな互助交易網と堅実な産業再編が軌道に乗ったことでようやく終焉を迎えた。`,
    endDual: {
      leftLabel: '復興商会の代表',
      leftText: '「錆びた線路を磨き直し、再び港に帆と汽笛が戻ってきた！」',
      rightLabel: '経済史家の警告',
      rightText: '「繁栄の陰には常に恐慌の種が潜む。この長い冬の記憶を決して忘れてはならない。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.max(10, n.techLevel - 10);
        n.economyLevel = Math.max(8, n.economyLevel - 18);
        n.politicsLevel = Math.max(8, n.politicsLevel - 8);
        n.stability = Math.max(16, n.stability - 10);
        n.population = Math.max(400, Math.floor(n.population * 0.94));
      }
    },
  },
  {
    id: 'cultural_decadence_age',
    name: '文化退廃・伝統喪失時代',
    phase: 2,
    color: '#7a5a52',
    bgmStyle: 'quiet_classical',
    tags: ['時代変遷', '衰退の時代', '文化退廃', '伝統喪失', '衰退'],
    durationRange: [170, 330],
    startTitle: '【衰退の時代】「文化退廃・伝統喪失時代」が始まる……',
    startDesc: (lead) =>
      `${lead}の宮廷で広がった享楽と無関心の風潮が各国へ伝播し、古来の祭礼・口承詩・古典言語が急速に忘れ去られ始めた。文明の誇りと精神が薄れてゆく「文化退廃・伝統喪失時代」の幕開けだ。`,
    startDual: {
      leftLabel: '憂国の老詩人',
      leftText: '「祖先の叙事詩も古の礼節も、いまや誰も覚えていない。魂を失った帝国に明日などあるものか。」',
      rightLabel: '退廃貴族のうそぶき',
      rightText: '「堅苦しい伝統など埃をかぶった書庫にしまっておけ。今宵の宴が楽しければそれで十分よ。」',
    },
    endTitle: '【時代の終焉】「文化退廃・伝統喪失時代」が終わり、新たな精神文化が芽吹く',
    endDesc: (dur) =>
      `${dur}年続いた「文化退廃・伝統喪失時代」は、辺境の村々に息づいていた素朴な民俗と若者たちの文化復興運動によって静かに克服された。`,
    endDual: {
      leftLabel: '文化復興運動の担い手',
      leftText: '「失われた古語と歌謡を一つずつ拾い集め、我らの言葉で新しい時代を語り直そう！」',
      rightLabel: '史書編纂官',
      rightText: '「退廃の時代を経たからこそ、人々は文化を守り継ぐことの重みを思い知ったのだ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.max(8, n.cultureLevel - 16);
        n.politicsLevel = Math.max(8, n.politicsLevel - 10);
        n.stability = Math.max(18, n.stability - 7);
      }
    },
  },
  {
    id: 'art_censorship_stagnation_age',
    name: '芸術停滞・検閲沈黙時代',
    phase: 3,
    color: '#5a4a5e',
    bgmStyle: 'dungeon_synth',
    tags: ['時代変遷', '衰退の時代', '芸術停滞', '検閲', '様式喪失'],
    durationRange: [160, 310],
    startTitle: '【衰退の時代】「芸術停滞・検閲沈黙時代」が訪れる……',
    startDesc: (lead) =>
      `${lead}で発布された厳格な表現統制令が諸国へ波及し、絵画・彫刻・音楽・演劇に対する検閲と様式破壊が相次いだ。アトリエと楽堂が静まり返る「芸術停滞・検閲沈黙時代」が始まる。`,
    startDual: {
      leftLabel: '筆を折られた芸術家',
      leftText: '「許されるのは型通りの賛美歌と灰色の石像だけ……自由な色彩も旋律も、地下室に隠すほかない。」',
      rightLabel: '検閲官の布告',
      rightText: '「民心を乱す異端の絵画と過激な音楽を禁ずる。統一された質素な様式こそ秩序の礎である。」',
    },
    endTitle: '【時代の終焉】「芸術停滞・検閲沈黙時代」が明け、禁じられた色彩が解き放たれる',
    endDesc: (dur) =>
      `${dur}年もの沈黙を強いた「芸術停滞・検閲沈黙時代」は、地下工房で密かに描き続けられた名画と楽譜が白日の下に掲げられたことでついに幕を閉じた。`,
    endDual: {
      leftLabel: '解放された楽団長',
      leftText: '「閉ざされていた音楽堂の扉が開いた！ 百年分の想いを乗せて、今こそ自由な調べを奏でよう！」',
      rightLabel: '美術史家',
      rightText: '「検閲の嵐で失われた傑作は数知れないが、抑圧の中で研ぎ澄まされた表現が新時代を拓いた。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.max(8, n.cultureLevel - 15);
        n.politicsLevel = Math.max(8, n.politicsLevel - 8);
        n.stability = Math.max(20, n.stability - 5);
      }
    },
  },
  {
    id: 'long_twilight_decline_age',
    name: '文明黄昏・大停滞時代',
    phase: 4,
    color: '#574c44',
    bgmStyle: 'ambient_cosmic',
    tags: ['時代変遷', '衰退の時代', '文明黄昏', '大停滞', '人口減少'],
    durationRange: [180, 350],
    startTitle: '【衰退の時代】「文明黄昏・大停滞時代」が静かに広がる……',
    startDesc: (lead) =>
      `長き繁栄の反動のように、${lead}をはじめ大陸の諸大国で人口減少・辺境放棄・技術と魔導の緩やかな停滞が同時に進行し始めた。夕暮れの静寂が世界を包む「文明黄昏・大停滞時代」の到来である。`,
    startDual: {
      leftLabel: '黄昏の観測者',
      leftText: '「巨大都市の灯りが一つ、また一つと消えてゆく。だがこの静かな休息もまた、歴史の呼吸なのだろう。」',
      rightLabel: '辺境開拓者の決意',
      rightText: '「中央が老いて縮むなら、我ら辺境の民が次の千年の種火を守り抜くまでだ。」',
    },
    endTitle: '【時代の終焉】「文明黄昏・大停滞時代」が終わり、新たな夜明けが訪れる',
    endDesc: (dur) =>
      `${dur}年にわたる静かな縮小と内省の「文明黄昏・大停滞時代」が終わり、大陸の各地で再び若き世代と新興勢力が歴史の歯車を回し始めた。`,
    endDual: {
      leftLabel: '新時代の年代記作者',
      leftText: '「長い黄昏を越えた世界は、かつての過ちを糧に、より穏やかで深い文明へと生まれ変わった。」',
      rightLabel: '老市長の微笑み',
      rightText: '「空き家だらけだった通りに、ようやく子どもたちの駆け回る声が戻ってきたよ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.max(10, n.techLevel - 10);
        n.magicLevel = Math.max(8, n.magicLevel - 10);
        n.cultureLevel = Math.max(8, n.cultureLevel - 10);
        n.economyLevel = Math.max(8, n.economyLevel - 12);
        n.politicsLevel = Math.max(8, n.politicsLevel - 10);
        n.stability = Math.max(18, n.stability - 8);
        n.population = Math.max(400, Math.floor(n.population * 0.93));
      }
    },
  },
];

export interface DeclineEventSpec {
  domain: DeclineDomain;
  category: EventCategory;
  title: string;
  description: string;
  tags: string[];
  effectLabel: string;
  effectColor: string;
  dualNote: NonNullable<ChronicleEvent['dualNote']>;
  apply: (nation: Nation) => void;
}

export function buildDeclineEvent(
  nation: Nation,
  domain: DeclineDomain,
  rng: () => number
): DeclineEventSpec {
  const n = nation.name;

  if (domain === 'magic') {
    const variant = Math.floor(rng() * 2);
    if (variant === 0) {
      return {
        domain,
        category: 'science_magic',
        title: `【魔法衰退】${n}で竜脈が枯渇、秘伝術式の多くが失伝`,
        description: `${n}の聖域を潤していた魔力脈が突如として細り、長年受け継がれてきた高階魔導術式が次々と発動不能に陥った。魔導院は縮小を余儀なくされ、魔導具はただの装飾品へと還りつつある。`,
        tags: ['魔法衰退', '魔力枯渇', '失伝', '衰退', n],
        effectLabel: '✦ 魔力枯渇',
        effectColor: '#644875',
        dualNote: {
          leftLabel: `${n}魔導院の記録`,
          leftText: '「どれほど詠唱を重ねても、もはや虚空から光は応えない。魔法の時代は終わりつつあるのか。」',
          rightLabel: '周辺国の見立て',
          rightText: `「${n}の誇る魔導戦力が衰えた今、勢力均衡が大きく傾き始めている。」`,
        },
        apply: (nat) => {
          nat.magicLevel = Math.max(6, nat.magicLevel - 14);
          nat.stability = Math.max(16, nat.stability - 6);
          if (nat.eraStatus === '黄金期' || nat.eraStatus === '興隆') nat.eraStatus = '停滞';
        },
      };
    }
    return {
      domain,
      category: 'revolution_decline',
      title: `【魔導忌避】${n}で魔法禁令が発布、魔導師ギルドが解体`,
      description: `相次ぐ術式暴走と魔力枯渇への恐怖から、${n}の宮廷は魔導研究の大幅な制限を断行。多くの魔導書が封印・焼却され、国内の神秘技術は大きく後退した。`,
      tags: ['魔法衰退', '魔導忌避', '衰退', n],
      effectLabel: '✦ 魔導禁令',
      effectColor: '#644875',
      dualNote: {
        leftLabel: `${n}の保守派`,
        leftText: '「制御できぬ魔法に頼り続ければ国が滅ぶ。今こそ魔導の鎖を断ち切る時だ。」',
        rightLabel: '追放された魔導師',
        rightText: '「千年かけて築いた知恵を恐怖だけで焼き捨てるとは……いずれ後悔する日が来る。」',
      },
      apply: (nat) => {
        nat.magicLevel = Math.max(6, nat.magicLevel - 12);
        nat.cultureLevel = Math.max(8, nat.cultureLevel - 5);
        nat.politicsLevel = Math.max(8, nat.politicsLevel - 5);
        nat.stability = Math.max(16, nat.stability - 5);
      },
    };
  }

  if (domain === 'science') {
    const variant = Math.floor(rng() * 2);
    if (variant === 0) {
      return {
        domain,
        category: 'science_magic',
        title: `【科学後退】${n}の大書庫・研究機関が焼失、先端技術が断絶`,
        description: `${n}が誇る王立書庫と精密工学工房が大火と内紛で灰燼に帰し、設計図や観測記録の多くが永久に失われた。後継者を失った高度な装置は修理不能となり、技術水準が大きく後退した。`,
        tags: ['科学衰退', '技術喪失', '書庫焼失', '衰退', n],
        effectLabel: '⚙ 科学後退',
        effectColor: '#4e5563',
        dualNote: {
          leftLabel: `${n}技術院の嘆息`,
          leftText: '「先代の機械を動かすことはできても、もう誰もその仕組みを一から作り直せないのだ……」',
          rightLabel: '隣国の学者',
          rightText: `「${n}の書庫が燃えたのは一国だけの損失ではない。人類全体の知が百年後退した。」`,
        },
        apply: (nat) => {
          nat.techLevel = Math.max(8, nat.techLevel - 15);
          nat.economyLevel = Math.max(8, nat.economyLevel - 6);
          nat.stability = Math.max(16, nat.stability - 7);
          if (nat.eraStatus === '黄金期' || nat.eraStatus === '興隆') nat.eraStatus = '衰退';
        },
      };
    }
    return {
      domain,
      category: 'revolution_decline',
      title: `【反理性思潮】${n}で科学忌避運動が広がり、学院が相次ぎ閉鎖`,
      description: `社会の閉塞感を背景に、${n}では「過度な科学と機械が災いを招いた」とする反理性運動が台頭。多くの研究所と天文台が閉鎖され、学術活動が長い停滞期に入った。`,
      tags: ['科学衰退', '反科学', '停滞', n],
      effectLabel: '⚙ 学院閉鎖',
      effectColor: '#4e5563',
      dualNote: {
        leftLabel: '反理性派の演説',
        leftText: '「冷たい歯車と数式は民を幸福にしなかった！ 古き素朴な暮らしを取り戻せ！」',
        rightLabel: '亡命する科学者',
        rightText: '「真理から目を背けた国はやがて時代に置き去りにされる。研究ノートだけは持ち出さねば。」',
      },
      apply: (nat) => {
        nat.techLevel = Math.max(8, nat.techLevel - 12);
        nat.politicsLevel = Math.max(8, nat.politicsLevel - 6);
        nat.stability = Math.max(16, nat.stability - 6);
      },
    };
  }

  if (domain === 'industry') {
    const variant = Math.floor(rng() * 2);
    if (variant === 0) {
      return {
        domain,
        category: 'industry_secondary',
        title: `【産業恐慌】${n}で深刻な大恐慌が発生、主要工場と鉱山が連鎖閉鎖`,
        description: `資源枯渇と信用収縮が重なり、${n}の工業都市で大規模な工場閉鎖と失業が連鎖した。かつて活気に満ちた港と鉄道網は閑散とし、国力と人口がじわじわと縮小している。`,
        tags: ['産業衰退', '大恐慌', '工場閉鎖', '経済危機', n],
        effectLabel: '⚒ 産業恐慌',
        effectColor: '#6e523a',
        dualNote: {
          leftLabel: `${n}の労働者たち`,
          leftText: '「炉の火が落ち、荷馬車も船も止まった。このままでは街ごとゴーストタウンになるぞ……」',
          rightLabel: '他国商会の評',
          rightText: `「${n}との交易債権が焦げ付きつつある。恐慌の波が我が国へ波及する前に手を打たねば。」`,
        },
        apply: (nat) => {
          nat.techLevel = Math.max(8, nat.techLevel - 9);
          nat.economyLevel = Math.max(6, nat.economyLevel - 18);
          nat.politicsLevel = Math.max(8, nat.politicsLevel - 6);
          nat.stability = Math.max(15, nat.stability - 11);
          nat.population = Math.max(400, Math.floor(nat.population * 0.93));
          if (nat.eraStatus !== '戦乱' && nat.eraStatus !== '共闘' && nat.eraStatus !== '支配下') {
            nat.eraStatus = '衰退';
          }
        },
      };
    }
    return {
      domain,
      category: 'industry_tertiary',
      title: `【交易網崩壊】${n}の流通・商業ギルドが衰退、地方都市が孤立`,
      description: `街道の荒廃と海運の縮小により、${n}の誇る広域交易網が機能不全に陥った。市場の物資は乏しくなり、多くの商館が暖簾を下ろして自給自足へと逆戻りしている。`,
      tags: ['産業衰退', '交易崩壊', '商業不振', '衰退', n],
      effectLabel: '⚒ 交易衰退',
      effectColor: '#6e523a',
      dualNote: {
        leftLabel: `${n}の老商人`,
        leftText: '「昔は遠い海の香辛料も絹も毎日届いたものだが、今では隣町との往来すら途絶えがちだ。」',
        rightLabel: '地方領主の焦燥',
        rightText: '「中央からの税収も物資も届かぬ。領内だけで生き延びる備蓄を急がねばならぬ。」',
      },
      apply: (nat) => {
        nat.economyLevel = Math.max(6, nat.economyLevel - 16);
        nat.politicsLevel = Math.max(8, nat.politicsLevel - 8);
        nat.stability = Math.max(15, nat.stability - 9);
        nat.militaryPower = Math.max(8, nat.militaryPower - 6);
        nat.population = Math.max(400, Math.floor(nat.population * 0.95));
      },
    };
  }

  if (domain === 'culture') {
    return {
      domain,
      category: 'academia_culture',
      title: `【文化退廃】${n}で伝統儀礼と古典語が忘却、社会の退廃が深刻化`,
      description: `長年の安逸と世代断絶の末、${n}では建国以来の祭礼・叙事詩・伝統的な「${nation.religion}」の教えが形骸化し、人々の連帯意識が急速に薄れている。`,
      tags: ['文化退廃', '伝統喪失', '衰退', n],
      effectLabel: '📖 文化退廃',
      effectColor: '#7a5a52',
      dualNote: {
        leftLabel: `${n}の古老と史家`,
        leftText: '「古の言葉を読める若者がもはや片手で数えるほどしかいない。国の記憶が砂のように零れ落ちてゆく。」',
        rightLabel: '宮廷の享楽派',
        rightText: '「古いしきたりに縛られて何になる。昨日より今日が気楽であればそれでよいではないか。」',
      },
      apply: (nat) => {
        nat.cultureLevel = Math.max(8, nat.cultureLevel - 15);
        nat.politicsLevel = Math.max(8, nat.politicsLevel - 8);
        nat.stability = Math.max(16, nat.stability - 8);
        if (nat.eraStatus === '黄金期' || nat.eraStatus === '興隆') nat.eraStatus = '停滞';
      },
    };
  }

  // domain === 'art'
  return {
    domain: 'art',
    category: 'religion_art',
    title: `【芸術停滞】${n}で表現検閲と様式破壊が横行、「${nation.artStyle}」が衰退`,
    description: `${n}の当局が厳格な表現検閲と画一化を命じた結果、誇りであった「${nation.artStyle}」の工房や「${nation.musicStyle}」の楽団が次々と解散・亡命し、国内の芸術表現は長い冬の時代へ沈んだ。`,
    tags: ['芸術停滞', '検閲', '様式喪失', '衰退', n],
    effectLabel: '◈ 芸術停滞',
    effectColor: '#5a4a5e',
    dualNote: {
      leftLabel: `${n}の芸術家・楽師`,
      leftText: `「自由な筆致も『${nation.musicStyle}』の調べも禁じられた……魂を閉じ込められた都に美は宿らぬ。」`,
      rightLabel: `${n}検閲局の声明`,
      rightText: '「華美で軟弱な装飾を排し、質実剛健な公定様式へ統一することこそ国家の規律を守る道である。」',
    },
    apply: (nat) => {
      nat.cultureLevel = Math.max(8, nat.cultureLevel - 14);
      nat.politicsLevel = Math.max(8, nat.politicsLevel - 6);
      nat.stability = Math.max(16, nat.stability - 5);
      if (nat.eraStatus === '黄金期') nat.eraStatus = '停滞';
    },
  };
}

const REGIME_SUFFIX_STRIP = [
  '統一大帝国',
  '統一帝国',
  '連合王国',
  '連邦帝国',
  '自由共和国',
  '人民共和国',
  '立憲連邦',
  '革命評議国',
  '軍事執政領',
  '護国統治府',
  '鉄血帝国',
  '最高執政国',
  '軌道都市国家',
  '草原部族連合',
  'オアシス首長国',
  '聖騎士王国',
  '島嶼王国',
  '精霊王国',
  '深海王国',
  '棚田帝国',
  '鍛冶連邦',
  '神殿連盟',
  '騎馬連盟',
  '太陽王朝',
  '商都同盟',
  '共和国',
  '大公国',
  '王国',
  '帝国',
  '王朝',
  '連邦',
  '連盟',
  '公国',
  '統治領',
  '自治領',
  '評議国',
  '集落',
  '都市',
  '文明',
  '村',
  '領',
  '国',
];

export function extractNationCoreStem(fullName: string): string {
  let stem = fullName.replace(/^(大|新|旧)/, '');
  for (const suf of REGIME_SUFFIX_STRIP) {
    if (stem.endsWith(suf) && stem.length > suf.length + 1) {
      stem = stem.slice(0, -suf.length);
      break;
    }
  }
  return stem.length >= 2 ? stem : fullName.slice(0, Math.min(4, fullName.length));
}

export function generateRenamedNationName(
  oldName: string,
  mode: 'revolution' | 'coup' | 'unification',
  usedNames: Set<string>,
  rng: () => number,
  partnerName?: string
): string {
  const stem = extractNationCoreStem(oldName);
  const candidates: string[] = [];

  if (mode === 'revolution') {
    candidates.push(
      `${stem}自由共和国`,
      `${stem}人民評議国`,
      `新${stem}立憲連邦`,
      `${stem}革命共和国`,
      `${stem}市民連邦`
    );
  } else if (mode === 'coup') {
    candidates.push(
      `${stem}軍事執政領`,
      `${stem}鉄血帝国`,
      `${stem}護国統治府`,
      `新${stem}最高執政国`,
      `${stem}戒厳帝国`
    );
  } else {
    const pStem = partnerName ? extractNationCoreStem(partnerName) : '';
    candidates.push(
      `大${stem}統一帝国`,
      `${stem}連邦帝国`,
      `新${stem}連合王国`,
      pStem && pStem !== stem ? `${stem}・${pStem}連合帝国` : `大${stem}統治連邦`,
      `大${stem}協和帝国`
    );
  }

  const unused = candidates.filter((c) => c !== oldName && !usedNames.has(c));
  const chosen = unused.length > 0 ? pick(unused, rng) : `${mode === 'unification' ? '大' : '新'}${stem}${mode === 'revolution' ? '共和国' : mode === 'coup' ? '執政領' : '統一帝国'}`;
  usedNames.add(chosen);
  return chosen;
}
