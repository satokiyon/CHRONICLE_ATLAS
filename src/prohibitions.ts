import { pick } from './civData';
import type {
  ActiveProhibition,
  ChronicleEvent,
  EventCategory,
  Nation,
  ProhibitionKind,
} from './types';

export interface ProhibitionEnactResult {
  prohibition: ActiveProhibition;
  category: EventCategory;
  title: string;
  description: string;
  tags: string[];
  highlightReason: string;
  effectColor: string;
  effectLabel: string;
  dualNote: NonNullable<ChronicleEvent['dualNote']>;
  applyImmediate: (nation: Nation) => void;
}

export interface ProhibitionBacklashResult {
  category: EventCategory;
  title: string;
  description: string;
  tags: string[];
  dualNote: NonNullable<ChronicleEvent['dualNote']>;
  shortenYears: number;
  applyEffect: (nation: Nation) => void;
}

export interface ProhibitionRepealResult {
  category: EventCategory;
  title: string;
  description: string;
  tags: string[];
  highlightReason: string;
  effectColor: string;
  effectLabel: string;
  dualNote: NonNullable<ChronicleEvent['dualNote']>;
  applyRepeal: (nation: Nation) => void;
}

function clampStat(v: number, min = 5, max = 999): number {
  return Math.max(min, Math.min(max, v));
}

function clampStab(v: number): number {
  return Math.max(15, Math.min(98, v));
}

export function buildProhibitionEnactment(
  id: string,
  kind: ProhibitionKind,
  nation: Nation,
  rival: Nation | null,
  curYear: number,
  rng: () => number
): ProhibitionEnactResult {
  const duration = 56 + Math.floor(rng() * 88); // 56..143 years
  const endYear = curYear + duration;
  const rName = rival?.name ?? '周辺諸国';

  switch (kind) {
    case 'ban_magic': {
      const edictName = pick(
        ['大魔導禁止令（禁魔勅令）', '異端魔術根絶令', '反魔導・純理主義宣言'],
        rng
      );
      const reason = pick(
        [
          '相次ぐ魔導暴走事故への民衆の恐怖と不信',
          '特権階級化した魔導師ギルドに対する政権の粛清',
          '反魔術を掲げる厳格な純理主義派の政権掌握',
          '天変地異の元凶を禁呪に帰する世論の沸騰',
        ],
        rng
      );
      return {
        prohibition: {
          id,
          kind,
          title: edictName,
          shortLabel: '魔法禁止中',
          icon: '🚫✦',
          color: '#7a2c6b',
          startYear: curYear,
          endYear,
          reason,
          effectSummary: '魔導成長停止・低下 ／ 科学・政治へ資源集中',
          backlashTriggered: false,
        },
        category: 'science_magic',
        title: `【禁止令発令】${nation.name}、「${edictName}」を布告！国内の魔法行使を全面禁止`,
        description: `${reason}を受け、${nation.name}政府は「${edictName}」を発令した。魔導塔は閉鎖され魔導書の所持すら厳罰となる一方、代替となる機械科学と中央官僚制への大規模投資が始まった。（約${duration}年間の統制体制へ）`,
        tags: ['禁止令', '法令', '魔法禁止', '禁魔令', edictName, nation.name],
        highlightReason: '国家禁止令（魔法禁止）',
        effectColor: '#7a2c6b',
        effectLabel: '🚫 魔法禁止令',
        dualNote: {
          leftLabel: `${nation.name}枢密院の布告`,
          leftText: `「制御不能な魔術は国を滅ぼす毒だ。本日より一切の詠唱と魔具製造を禁じ、確かな理性・科学の道へ舵を切る！」`,
          rightLabel: `${rName}の論評`,
          rightText: `「${nation.name}が自ら魔導の翼をもぐとは！ 亡命してくる魔導師たちを我が国の学院へ迎え入れる好機だ。」`,
        },
        applyImmediate: (n) => {
          n.magicLevel = clampStat(n.magicLevel - 24);
          n.techLevel = clampStat(n.techLevel + 16);
          n.politicsLevel = clampStat(n.politicsLevel + 12);
          n.stability = clampStab(n.stability - 8);
        },
      };
    }

    case 'ban_science': {
      const edictName = pick(
        ['機械・科学技術禁止令', '反啓蒙・古道回帰勅令', '禁断工学封印令'],
        rng
      );
      const reason = pick(
        [
          '急激な機械化による職人層の大量失業と打ちこわし運動',
          '近代兵器と公害への嫌悪から生まれた自然回帰運動の勝利',
          '伝統教団と神秘派による「理性の傲慢」弾劾決議',
          '自動機関の暴走事件を契機とした技術不信の爆発',
        ],
        rng
      );
      return {
        prohibition: {
          id,
          kind,
          title: edictName,
          shortLabel: '科学禁止中',
          icon: '🚫⚙',
          color: '#2c5c7a',
          startYear: curYear,
          endYear,
          reason,
          effectSummary: '科学成長停止・低下 ／ 魔導・伝統文化が伸長、経済減速',
          backlashTriggered: false,
        },
        category: 'economy_politics',
        title: `【禁止令発令】${nation.name}、「${edictName}」を強行！科学実験と機械製造を凍結`,
        description: `${reason}を背景に、${nation.name}は「${edictName}」を公布した。実験室と工場は封印され科学技術は後退する一方、古来の魔導・伝統工芸・精神文化が再び脚光を浴び始めた。（約${duration}年間の統制体制へ）`,
        tags: ['禁止令', '法令', '科学禁止', '反機械主義', edictName, nation.name],
        highlightReason: '国家禁止令（科学禁止）',
        effectColor: '#2c5c7a',
        effectLabel: '🚫 科学禁止令',
        dualNote: {
          leftLabel: `${nation.name}伝統評議会の宣言`,
          leftText: `「冷たい歯車と煙突が人の魂を奪った！ 機械を封印し、古来の知恵と神秘の調和を取り戻すのだ！」`,
          rightLabel: `${rName}の驚愕`,
          rightText: `「${nation.name}が自ら技術時計の針を止めるとは……。工業力では一気に差をつけられるが、彼らの神秘主義の深化は不気味だ。」`,
        },
        applyImmediate: (n) => {
          n.techLevel = clampStat(n.techLevel - 24);
          n.economyLevel = clampStat(n.economyLevel - 12);
          n.magicLevel = clampStat(n.magicLevel + 16);
          n.cultureLevel = clampStat(n.cultureLevel + 14);
          n.stability = clampStab(n.stability - 6);
        },
      };
    }

    case 'ban_war': {
      const edictName = pick(
        ['永世不戦・戦争禁止令', '絶対非戦・武装解除憲章', '平和主義大勅令'],
        rng
      );
      const reason = pick(
        [
          '凄惨な戦乱の記憶から沸き起こった国民的な反戦・平和運動',
          '大聖人と哲学者たちが起草した「恒久平和憲章」の採択',
          '大商業同盟による徹底的な軍縮と通商立国への大転換',
          '天変地異の惨禍を機に「血を流さぬ国」を誓った国民決議',
        ],
        rng
      );
      return {
        prohibition: {
          id,
          kind,
          title: edictName,
          shortLabel: '戦争禁止中',
          icon: '🕊',
          color: '#2e6f4e',
          startYear: curYear,
          endYear,
          reason,
          effectSummary: '宣戦布告を禁止・軍事低下 ／ 経済・文化・政治が大きく繁栄',
          backlashTriggered: false,
        },
        category: 'economy_politics',
        title: `【禁止令発令】${nation.name}、「${edictName}」を宣言！一切の戦争行為を国法で禁止`,
        description: `${reason}により、${nation.name}は歴史上稀有な「${edictName}」を制定した。常備軍を大幅に縮小し対外宣戦を厳禁する代わり、莫大な軍事費が通商・文化・福祉へ注ぎ込まれ未曾有の平和繁栄が始まった。（約${duration}年間）`,
        tags: ['禁止令', '法令', '戦争禁止', '不戦憲章', '平和主義', edictName, nation.name],
        highlightReason: '国家禁止令（戦争禁止・不戦宣言）',
        effectColor: '#2e6f4e',
        effectLabel: '🕊 戦争禁止令',
        dualNote: {
          leftLabel: `${nation.name}平和議会の誓い`,
          leftText: `「剣を鋤へ打ち直そう！ 戦費をすべて商いと芸術と民の暮らしへ投じ、戦わずして最も豊かな国を築くのだ！」`,
          rightLabel: `${rName}の賛否両論`,
          rightText: `「気高い理想か、危うい無防備か。だが${nation.name}の驚くべき経済成長は、我が国の民衆にも静かな衝撃を与えている。」`,
        },
        applyImmediate: (n) => {
          n.militaryPower = clampStat(n.militaryPower - 26);
          n.economyLevel = clampStat(n.economyLevel + 22);
          n.cultureLevel = clampStat(n.cultureLevel + 18);
          n.politicsLevel = clampStat(n.politicsLevel + 16);
          n.stability = clampStab(n.stability + 12);
        },
      };
    }

    case 'ban_culture_art':
    default: {
      const edictName = pick(
        ['芸術・娯楽全面禁止令', '禁欲・文化統制勅令', '音楽・演劇・偶像破却令'],
        rng
      );
      const reason = pick(
        [
          '極端な禁欲主義と質実剛健を説く清教徒的改革派の政権掌握',
          '宮廷の華美な退廃への怒りから起きた過激な粛正革命',
          '「無駄な装飾は国力を削ぐ」とする超実利主義官僚の台頭',
          '非常時総動員体制に向けた徹底的な娯楽・文化の統制',
        ],
        rng
      );
      return {
        prohibition: {
          id,
          kind: 'ban_culture_art',
          title: edictName,
          shortLabel: '芸術文化禁止中',
          icon: '🚫◈',
          color: '#8c4427',
          startYear: curYear,
          endYear,
          reason,
          effectSummary: '文化成長停止・低下 ／ 軍事・経済の実利部門が急伸',
          backlashTriggered: false,
        },
        category: 'religion_art',
        title: `【禁止令発令】${nation.name}、「${edictName}」を布告！音楽・演劇・芸術を厳禁`,
        description: `${reason}を受け、${nation.name}は「${edictName}」を発令した。劇場・楽団・画廊は閉鎖され街から色彩と調べが消えた一方、徹底した質実剛健と実利主義により軍事と生産効率が急激に跳ね上がった。（約${duration}年間）`,
        tags: ['禁止令', '法令', '芸術文化禁止', '文化統制', edictName, nation.name],
        highlightReason: '国家禁止令（芸術・文化禁止）',
        effectColor: '#8c4427',
        effectLabel: '🚫 芸術文化禁止令',
        dualNote: {
          leftLabel: `${nation.name}風紀粛正局の布告`,
          leftText: `「浮華な歌舞音曲と装飾は民の気概を腐らせる！ すべての余力を生産と国防へ捧げよ！」`,
          rightLabel: `${rName}の文化人`,
          rightText: `「歌も絵画も禁じられた灰色の都か……。だが抑圧された美への渇望は、いずれ地下から凄まじい爆発を起こすだろう。」`,
        },
        applyImmediate: (n) => {
          n.cultureLevel = clampStat(n.cultureLevel - 26);
          n.militaryPower = clampStat(n.militaryPower + 18);
          n.economyLevel = clampStat(n.economyLevel + 16);
          n.politicsLevel = clampStat(n.politicsLevel + 10);
          n.stability = clampStab(n.stability - 10);
        },
      };
    }
  }
}

export function buildProhibitionBacklash(
  prohibition: ActiveProhibition,
  nation: Nation,
  rival: Nation | null,
  rng: () => number
): ProhibitionBacklashResult {
  const rName = rival?.name ?? '隣国';
  switch (prohibition.kind) {
    case 'ban_magic':
      return {
        category: 'science_magic',
        title: `【禁魔下の地下運動】${nation.name}で秘密魔導結社が禁書写本を密売`,
        description: `「${prohibition.title}」の厳しい監視を潜り抜け、${nation.name}の地下回廊では禁断の魔導書と密造魔具が密かに取引されている。若き学者たちの間に禁魔令緩和を求める声が広がり始めた。`,
        tags: ['禁止令', '魔法禁止', '地下結社', '反動', nation.name],
        dualNote: {
          leftLabel: '地下魔導結社の囁き',
          leftText: `「どれほど塔を封じても、星の理と魔力の灯は消せぬ。いつか必ず復権の日が来る。」`,
          rightLabel: `${nation.name}異端審問局`,
          rightText: `「密輸された魔導書はすべて押収せよ！ だが取り締まるほど地下網が巧妙化している……」`,
        },
        shortenYears: 12 + Math.floor(rng() * 14),
        applyEffect: (n) => {
          n.magicLevel = clampStat(n.magicLevel + 8);
          n.stability = clampStab(n.stability - 6);
        },
      };

    case 'ban_science':
      return {
        category: 'invention',
        title: `【禁科学の地下工房】${nation.name}の地下室で密造精密機械が流通`,
        description: `「${prohibition.title}」によって表舞台から消えた技師たちが、倉庫や地下室で時計・望遠鏡・小型機関を密造する「闇の学会」を結成。${rName}との密貿易を通じて科学の火種が守り継がれている。`,
        tags: ['禁止令', '科学禁止', '地下工房', '反動', nation.name],
        dualNote: {
          leftLabel: '闇の学会の記録',
          leftText: `「歯車を禁じられても、人の好奇心までは縛れぬ。夜更けの蝋燭の下で設計図を描き続ける。」`,
          rightLabel: `${rName}の密貿易商`,
          rightText: `「${nation.name}の地下技師たちは驚くほど優秀だ。禁止令が解けた日には一気に世界へ躍り出るだろう。」`,
        },
        shortenYears: 12 + Math.floor(rng() * 14),
        applyEffect: (n) => {
          n.techLevel = clampStat(n.techLevel + 8);
          n.economyLevel = clampStat(n.economyLevel + 6);
          n.stability = clampStab(n.stability - 5);
        },
      };

    case 'ban_war':
      return {
        category: 'economy_politics',
        title: `【不戦国家のジレンマ】${nation.name}で武装派の焦燥と国際平和賞賛が交錯`,
        description: `「${prohibition.title}」の下で空前の繁栄を謳歌する${nation.name}だが、周辺国の軍拡を危惧する一部タカ派が非公式の義勇自警団を結成し、国論は「理想の貫徹」か「自衛の再編」かで揺れている。`,
        tags: ['禁止令', '戦争禁止', '平和主義', '国論分裂', nation.name],
        dualNote: {
          leftLabel: '市民平和派の声',
          leftText: `「不戦の誓いこそ我が国の誇りであり繁栄の源だ。再び戦火の愚を繰り返してはならぬ！」`,
          rightLabel: '国防憂慮派の訴え',
          rightText: `「善意だけでは国境は守れぬ。せめて自衛の備えだけでも復活させるべきだ！」`,
        },
        shortenYears: 10 + Math.floor(rng() * 12),
        applyEffect: (n) => {
          n.politicsLevel = clampStat(n.politicsLevel + 8);
          n.militaryPower = clampStat(n.militaryPower + 6);
          n.stability = clampStab(n.stability - 4);
        },
      };

    case 'ban_culture_art':
    default:
      return {
        category: 'religion_art',
        title: `【地下サロン開花】${nation.name}の禁欲令下で「禁断の夜想曲・地下劇場」が大流行`,
        description: `「${prohibition.title}」で公の音楽と演劇が禁じられた結果、かえって${nation.name}の民衆の美への渇望が爆発。仮面をつけた地下劇場と密画サロンが夜の都で爆発的な人気を博している。`,
        tags: ['禁止令', '芸術文化禁止', '地下劇場', 'サブカルチャー', nation.name],
        dualNote: {
          leftLabel: '地下劇場の観客',
          leftText: `「禁じられているからこそ、この一音一音が魂に刺さる！ 歴史上もっとも熱い芸術がここにある！」`,
          rightLabel: `${nation.name}風紀局の嘆き`,
          rightText: `「取り締まっても取り締まっても新しい歌が路地裏から湧き上がる……。もはや統制の限界か。」`,
        },
        shortenYears: 14 + Math.floor(rng() * 14),
        applyEffect: (n) => {
          n.cultureLevel = clampStat(n.cultureLevel + 12);
          n.stability = clampStab(n.stability - 6);
        },
      };
  }
}

export function buildProhibitionRepeal(
  prohibition: ActiveProhibition,
  nation: Nation,
  curYear: number,
  overturned: boolean
): ProhibitionRepealResult {
  const span = Math.max(1, curYear - prohibition.startYear);
  const modeLabel = overturned ? '政変により撤廃' : '期間満了・正式解除';

  switch (prohibition.kind) {
    case 'ban_magic':
      return {
        category: 'science_magic',
        title: `【禁止令解除】${nation.name}、「${prohibition.title}」を撤廃！魔導ルネサンスが開幕`,
        description: `${span}年に及んだ「${prohibition.title}」がついに${modeLabel}された。封印されていた魔導書庫が開かれ、禁魔時代に育まれた科学技術と融合した新たな魔導ルネサンスが${nation.name}に花開いた。`,
        tags: ['禁止令解除', '魔法解禁', 'ルネサンス', nation.name],
        highlightReason: '禁止令の撤廃（魔法解禁）',
        effectColor: '#9b59b6',
        effectLabel: '✦ 魔法禁止令 解除！',
        dualNote: {
          leftLabel: `${nation.name}新魔導院の祝辞`,
          leftText: `「${span}年の沈黙を経て、再び星脈の扉が開かれた！ 科学と魔導の融和こそ新時代の礎だ！」`,
          rightLabel: '歴史家の総括',
          rightText: `「奇妙なことに、禁魔令の間に培われた精密工学が、解禁後の魔導発展をむしろ何倍にも加速させた。」`,
        },
        applyRepeal: (n) => {
          n.magicLevel = clampStat(n.magicLevel + 28);
          n.cultureLevel = clampStat(n.cultureLevel + 12);
          n.stability = clampStab(n.stability + 10);
        },
      };

    case 'ban_science':
      return {
        category: 'invention',
        title: `【禁止令解除】${nation.name}、「${prohibition.title}」を廃止！技術復古と産業大躍進`,
        description: `${span}年間続いた「${prohibition.title}」が${modeLabel}され、地下に潜伏していた学者と技師たちが一斉に表舞台へ帰還した。溜め込まれていた設計図が次々と実用化され、${nation.name}は猛烈な技術復古期へ突入した。`,
        tags: ['禁止令解除', '科学解禁', '技術復古', nation.name],
        highlightReason: '禁止令の撤廃（科学解禁）',
        effectColor: '#2c688a',
        effectLabel: '⚙ 科学禁止令 解除！',
        dualNote: {
          leftLabel: `${nation.name}王立科学院の復権`,
          leftText: `「封印された工房に再び火が灯った！ 失われた${span}年を一気に取り戻し、世界を驚かせてみせる！」`,
          rightLabel: '歴史家の総括',
          rightText: `「抑圧されていた知の奔流は凄まじく、解禁から十年で${nation.name}の工業力は往時を凌駕した。」`,
        },
        applyRepeal: (n) => {
          n.techLevel = clampStat(n.techLevel + 30);
          n.economyLevel = clampStat(n.economyLevel + 16);
          n.stability = clampStab(n.stability + 10);
        },
      };

    case 'ban_war':
      return {
        category: 'economy_politics',
        title: `【不戦令転換】${nation.name}、「${prohibition.title}」が終結！新国防体制へ移行`,
        description: `${span}年にわたり戦火を遠ざけてきた「${prohibition.title}」が${modeLabel}された。長き平和の間に蓄えた莫大な国富と外交信用を背景に、${nation.name}は近代的な自衛軍を再編し新たな国際秩序へ踏み出した。`,
        tags: ['禁止令解除', '不戦令終結', '再軍備', nation.name],
        highlightReason: '禁止令の終結（不戦令解除）',
        effectColor: '#4a6b82',
        effectLabel: '⚖ 不戦令 終結',
        dualNote: {
          leftLabel: `${nation.name}議会の総括`,
          leftText: `「${span}年間の不戦時代は我が国に黄金の繁栄をもたらした。これからは平和の遺産を守る力も備えていく。」`,
          rightLabel: '歴史家の総括',
          rightText: `「戦わずに富を極めた${nation.name}の実験は、後世の国際政治学において永遠の議論の的となった。」`,
        },
        applyRepeal: (n) => {
          n.militaryPower = clampStat(n.militaryPower + 24);
          n.politicsLevel = clampStat(n.politicsLevel + 10);
          n.stability = clampStab(n.stability + 6);
        },
      };

    case 'ban_culture_art':
    default:
      return {
        category: 'religion_art',
        title: `【禁止令解除】${nation.name}、「${prohibition.title}」が崩壊！禁断芸術が百花繚乱の大爆発`,
        description: `${span}年の長きにわたり芸術と娯楽を縛り続けた「${prohibition.title}」がついに${modeLabel}された。地下サロンで研ぎ澄まされた音楽・絵画・演劇が一斉に街へ溢れ出し、大陸史上空前の文化大爆発が巻き起こった！`,
        tags: ['禁止令解除', '芸術解禁', '文化大爆発', nation.name],
        highlightReason: '禁止令の撤廃（芸術・文化解禁）',
        effectColor: '#c98a2c',
        effectLabel: '◈ 文化統制令 解除！',
        dualNote: {
          leftLabel: `${nation.name}祝祭広場の歓声`,
          leftText: `「${span}年ぶりに鐘と弦楽が都に鳴り響いた！ もう二度と俺たちの歌と色彩を奪わせはしない！」`,
          rightLabel: '歴史家の総括',
          rightText: `「厳しい禁欲令は結果的に地下芸術を極限まで先鋭化させ、解禁後に史上最大の文化黄金期を生み出した。」`,
        },
        applyRepeal: (n) => {
          n.cultureLevel = clampStat(n.cultureLevel + 36);
          n.stability = clampStab(n.stability + 12);
        },
      };
  }
}
