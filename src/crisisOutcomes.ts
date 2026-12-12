import { pick } from './civData';
import type {
  ChronicleEvent,
  CivGenre,
  CrisisCoercionKind,
  GlobalThreatKind,
  MapIconKind,
} from './types';
import { CRISIS_COERCION_LABELS } from './types';

export interface CalamityNationSpec {
  archetypeId: string;
  archetypeLabel: string;
  genre: CivGenre;
  iconKind: MapIconKind;
  nationNames: string[];
  capitalNames: string[];
  palette: { color: string; fillRgba: string; borderColor: string };
  religion: string;
  artStyle: string;
  musicStyle: string;
  mottoList: string[];
  expansionBias: number;
  techBias: number;
  magicBias: number;
  cultureBias: number;
  militaryBias: number;
}

export interface CalamityOutcomeProfile {
  kind: GlobalThreatKind;
  overlordLabel: string;
  nationSpec: CalamityNationSpec;
  preferredCoercions: CrisisCoercionKind[];
  coercionDoctrine: {
    religion: string;
    artStyle: string;
    musicStyle: string;
  };
  outcomeWeights: {
    coalition_victory: number;
    destroy_origin: number;
    found_nation: number;
    temporary_domination: number;
  };
}

function fmtList(names: string[]): string {
  if (names.length === 0) return '周辺諸国';
  if (names.length <= 3) return names.join('・');
  return `${names.slice(0, 3).join('・')}ら${names.length}か国`;
}

export const CALAMITY_OUTCOME_PROFILES: Record<GlobalThreatKind, CalamityOutcomeProfile> = {
  demon_lord: {
    kind: 'demon_lord',
    overlordLabel: '魔王軍',
    nationSpec: {
      archetypeId: 'calamity_demon_empire',
      archetypeLabel: '深淵魔王帝国',
      genre: 'fantasy',
      iconKind: 'fantasy',
      nationNames: ['深淵魔王帝国', '黒炎魔王国', '暗黒覇道帝国', '漆黒魔導領', '瘴気王領メギド'],
      capitalNames: ['黒曜魔城', '深淵玉座都', '紅蓮の魔砦', '暗黒尖塔都'],
      palette: {
        color: '#6b1d4a',
        fillRgba: 'rgba(107, 29, 74, 0.38)',
        borderColor: '#4a0f31',
      },
      religion: '深淵覇道教',
      artStyle: '黒曜魔城様式',
      musicStyle: '暗黒管弦楽',
      mottoList: [
        '力こそが理、闇こそが永遠の秩序',
        '旧き王冠を砕き、魔の玉座を築け',
        '炎と瘴気の中に新しき帝国は目覚める',
      ],
      expansionBias: 1.35,
      techBias: 0.95,
      magicBias: 1.75,
      cultureBias: 1.0,
      militaryBias: 1.65,
    },
    preferredCoercions: ['puppet_rule', 'conversion', 'tribute'],
    coercionDoctrine: {
      religion: '深淵魔王崇拝',
      artStyle: '黒曜威圧建築',
      musicStyle: '鎮圧の暗黒行進曲',
    },
    outcomeWeights: {
      coalition_victory: 0.34,
      destroy_origin: 0.18,
      found_nation: 0.25,
      temporary_domination: 0.23,
    },
  },
  alien_invasion: {
    kind: 'alien_invasion',
    overlordLabel: '異星統治機構',
    nationSpec: {
      archetypeId: 'calamity_alien_dominion',
      archetypeLabel: '異星軌道植民領',
      genre: 'scifi',
      iconKind: 'scifi',
      nationNames: ['星間植民統治領', 'アルクトゥル降下領', 'オメガ軌道自治領', '外宇宙連邦拠点', '蒼白星人総督府'],
      capitalNames: ['軌道降下尖塔', '白銀母艦都市', '星門中枢区', 'オメガ観測都'],
      palette: {
        color: '#1b647d',
        fillRgba: 'rgba(27, 100, 125, 0.38)',
        borderColor: '#104457',
      },
      religion: '星間理性主義',
      artStyle: '幾何学結晶様式',
      musicStyle: '軌道電子共鳴楽',
      mottoList: [
        '混沌の惑星に、星々の規律と計算を',
        '軌道より見下ろす者が新時代の地図を描く',
        '旧文明の境界を書き換え、星間網へ組み込め',
      ],
      expansionBias: 1.2,
      techBias: 1.85,
      magicBias: 0.85,
      cultureBias: 1.05,
      militaryBias: 1.55,
    },
    preferredCoercions: ['tribute', 'puppet_rule', 'conversion'],
    coercionDoctrine: {
      religion: '星間統合規範',
      artStyle: '白銀モノリス様式',
      musicStyle: '信号波アンビエント',
    },
    outcomeWeights: {
      coalition_victory: 0.34,
      destroy_origin: 0.18,
      found_nation: 0.25,
      temporary_domination: 0.23,
    },
  },
  subterranean_invasion: {
    kind: 'subterranean_invasion',
    overlordLabel: '地底帝国軍',
    nationSpec: {
      archetypeId: 'calamity_subterranean_empire',
      archetypeLabel: '地底帝国地上領',
      genre: 'fantasy',
      iconKind: 'capital',
      nationNames: ['マグマリア地上帝国', '黒曜地底王国', '深層坑道連邦', '地殻覇権帝国', '溶岩炉心王領'],
      capitalNames: ['大縦穴要塞都', '黒曜坑道都', '地熱炉心城', '深層門都マグマ'],
      palette: {
        color: '#9c3c16',
        fillRgba: 'rgba(156, 60, 22, 0.38)',
        borderColor: '#6b250b',
      },
      religion: '地核炉火信仰',
      artStyle: '黒曜坑道重厚様式',
      musicStyle: '重低音鍛冶太鼓楽',
      mottoList: [
        '永き地下の眠りを終え、太陽の大地を取り戻す',
        '鉄と溶岩の意志は、地上の城壁を容易く穿つ',
        '深層の叡智と鉱脈が世界を塗り替える',
      ],
      expansionBias: 1.25,
      techBias: 1.5,
      magicBias: 1.05,
      cultureBias: 0.95,
      militaryBias: 1.55,
    },
    preferredCoercions: ['tribute', 'puppet_rule', 'conversion'],
    coercionDoctrine: {
      religion: '地底炉心律法',
      artStyle: '玄武岩坑道様式',
      musicStyle: '地鳴り重低音合唱',
    },
    outcomeWeights: {
      coalition_victory: 0.34,
      destroy_origin: 0.18,
      found_nation: 0.25,
      temporary_domination: 0.23,
    },
  },
  ancient_leviathan: {
    kind: 'ancient_leviathan',
    overlordLabel: '太古巨獣の威圧',
    nationSpec: {
      archetypeId: 'calamity_dragon_cult',
      archetypeLabel: '古龍守護神国',
      genre: 'fantasy',
      iconKind: 'fantasy',
      nationNames: ['古龍守護神国', '竜鱗聖域領', '災厄龍崇拝王朝', '神獣契約帝国'],
      capitalNames: ['竜顎の大聖堂', '焦土の祭壇都', '古龍の巣都', '鱗光王都'],
      palette: {
        color: '#822b20',
        fillRgba: 'rgba(130, 43, 32, 0.36)',
        borderColor: '#591a12',
      },
      religion: '太古龍神崇拝',
      artStyle: '巨石竜鱗様式',
      musicStyle: '咆哮角笛聖歌',
      mottoList: [
        '古龍の翼の下にのみ、真の安寧は許される',
        '神話の炎を敬え、さすれば灰より栄光が芽吹く',
      ],
      expansionBias: 1.15,
      techBias: 0.85,
      magicBias: 1.65,
      cultureBias: 1.15,
      militaryBias: 1.5,
    },
    preferredCoercions: ['tribute', 'conversion'],
    coercionDoctrine: {
      religion: '太古巨獣供犠教',
      artStyle: '竜骨祭壇様式',
      musicStyle: '鎮魂角笛詠唱',
    },
    outcomeWeights: {
      coalition_victory: 0.42,
      destroy_origin: 0.22,
      found_nation: 0.14,
      temporary_domination: 0.22,
    },
  },
  astral_cataclysm: {
    kind: 'astral_cataclysm',
    overlordLabel: '星界異次元勢力',
    nationSpec: {
      archetypeId: 'calamity_astral_realm',
      archetypeLabel: '星界境界自治領',
      genre: 'scifi',
      iconKind: 'scifi',
      nationNames: ['星界境界自治領', '虚空観測評議国', 'アストラル結晶領', '時空裂隙連邦'],
      capitalNames: ['星界門都', '結晶回廊都市', '虚空尖塔都', '鏡面観測都'],
      palette: {
        color: '#522c82',
        fillRgba: 'rgba(82, 44, 130, 0.38)',
        borderColor: '#361a59',
      },
      religion: '星界共鳴哲学',
      artStyle: '結晶鏡面様式',
      musicStyle: '残響ガラス音楽',
      mottoList: [
        '境界の彼方より、世界は新たな理へ書き換わる',
        '時空の綻びこそ、次なる文明の揺籃なり',
      ],
      expansionBias: 1.1,
      techBias: 1.6,
      magicBias: 1.65,
      cultureBias: 1.25,
      militaryBias: 1.25,
    },
    preferredCoercions: ['conversion', 'puppet_rule'],
    coercionDoctrine: {
      religion: '虚空共鳴教義',
      artStyle: '歪曲結晶様式',
      musicStyle: '非調和星界音階',
    },
    outcomeWeights: {
      coalition_victory: 0.4,
      destroy_origin: 0.18,
      found_nation: 0.2,
      temporary_domination: 0.22,
    },
  },
  pandemic: {
    kind: 'pandemic',
    overlordLabel: '隔離統制・変異圏',
    nationSpec: {
      archetypeId: 'calamity_quarantine_state',
      archetypeLabel: '蒼白隔離自治領',
      genre: 'scifi',
      iconKind: 'capital',
      nationNames: ['蒼白隔離自治領', '新免疫評議国', '灰脈検疫連邦', '白霧防衛自治国'],
      capitalNames: ['白霧隔離都', '浄化城壁都市', '検疫中枢都', '蒼白研究所都'],
      palette: {
        color: '#3f6e2d',
        fillRgba: 'rgba(63, 110, 45, 0.36)',
        borderColor: '#27471b',
      },
      religion: '浄化防疫規律',
      artStyle: '白壁隔離要塞様式',
      musicStyle: '静寂鐘楼鎮魂楽',
      mottoList: [
        '疫病を越えて生き残った者だけが、新たな秩序を築く',
        '城壁と規律が、滅びの霧から命を繋ぐ',
      ],
      expansionBias: 1.0,
      techBias: 1.45,
      magicBias: 1.1,
      cultureBias: 1.1,
      militaryBias: 1.2,
    },
    preferredCoercions: ['puppet_rule', 'conversion', 'tribute'],
    coercionDoctrine: {
      religion: '絶対防疫戒律',
      artStyle: '隔離監視様式',
      musicStyle: '警鐘レクイエム',
    },
    outcomeWeights: {
      coalition_victory: 0.46,
      destroy_origin: 0.22,
      found_nation: 0.1,
      temporary_domination: 0.22,
    },
  },
};

export function pickCalamityNationName(
  spec: CalamityNationSpec,
  usedNames: Set<string>,
  rng: () => number
): string {
  const unused = spec.nationNames.filter((n) => !usedNames.has(n));
  if (unused.length > 0) {
    const chosen = pick(unused, rng);
    usedNames.add(chosen);
    return chosen;
  }
  const base = pick(spec.nationNames, rng);
  for (let i = 2; i <= 9; i++) {
    const candidate = `新${base}`;
    if (!usedNames.has(candidate)) {
      usedNames.add(candidate);
      return candidate;
    }
    const numbered = `${base}・第${i}期`;
    if (!usedNames.has(numbered)) {
      usedNames.add(numbered);
      return numbered;
    }
  }
  return base;
}

export function buildOriginDestroyedEvent(
  kind: GlobalThreatKind,
  threatName: string,
  originNationName: string,
  originLocation: string,
  scarredCells: number
): {
  title: string;
  description: string;
  dualNote: NonNullable<ChronicleEvent['dualNote']>;
  tags: string[];
} {
  const causePhrase =
    kind === 'demon_lord'
      ? `「${threatName}」の魔軍と暗黒瘴気の直撃を受け、首都の防衛線が完全に崩壊した。`
      : kind === 'alien_invasion'
        ? `「${threatName}」の容赦なき軌道爆撃と制圧部隊により、中枢都市と指揮網が一夜にして灰燼に帰した。`
        : kind === 'subterranean_invasion'
          ? `「${threatName}」の巨大坑道網によって足元の地盤ごと崩落させられ、王都と領土が地底の闇へ呑み込まれた。`
          : kind === 'ancient_leviathan'
            ? `「${threatName}」の業火と咆哮に抗しきれず、都も城壁も焦土と化した。`
            : kind === 'astral_cataclysm'
              ? `「${threatName}」の時空歪曲が首都中枢を呑み込み、国家機構ごと異界の霧へ消え去った。`
              : `「${threatName}」の致死的流行が首都と農村を直撃し、統治機構が完全に麻痺・崩壊した。`;

  return {
    title: `【大災厄・国家滅亡】${originNationName}、「${threatName}」の猛威により滅亡！`,
    description:
      `${originLocation}で発生した大災厄「${threatName}」は、発生地の国家・${originNationName}を根底から打ち砕いた。${causePhrase}` +
      `旧領は荒廃した無主地（荒野${scarredCells}区画）と遺跡へと姿を変え、生き残った難民たちが周辺諸国へ絶望を伝えている。`,
    dualNote: {
      leftLabel: `旧${originNationName}・生存者の証言`,
      leftText: `「あれは戦争ではない、天災と滅びそのものだった……。${originNationName}の名と誇りだけは、誰か記憶に留めてくれ。」`,
      rightLabel: '周辺諸国の戦慄',
      rightText: `「一国が地図から消された……！ 次に『${threatName}』の刃が向くのは我が国かもしれぬ。」`,
    },
    tags: ['大災厄', '国家滅亡', '廃墟', threatName, originNationName],
  };
}

export function buildDevastationEndEvent(
  kind: GlobalThreatKind,
  threatName: string,
  originNationName: string | null,
  aftermathSummary: string
): {
  title: string;
  description: string;
  dualNote: NonNullable<ChronicleEvent['dualNote']>;
  tags: string[];
} {
  const fadeLine =
    kind === 'demon_lord'
      ? `「${threatName}」は荒廃し尽くした大地に深い呪痕を残したまま、突如として深淵の裂け目へと姿を消した。`
      : kind === 'alien_invasion'
        ? `「${threatName}」は地表の破壊と標本採取を終えると、迎撃を嘲笑うかのように軌道上へ引き揚げていった。`
        : kind === 'subterranean_invasion'
          ? `「${threatName}」は地上の資源と領土を蹂躙し尽くしたのち、崩落する縦穴の奥へと軍勢を引き返した。`
          : kind === 'ancient_leviathan'
            ? `「${threatName}」は大陸の一角を焦土に変えた末、満たされたように再び深き眠りへと沈んだ。`
            : kind === 'astral_cataclysm'
              ? `「${threatName}」は周囲の現実を書き換えたままエネルギーを使い果たし、異界の荒野を残して静かに閉じた。`
              : `「${threatName}」は多くの命を奪い尽くした末にようやく自然鎮静へと向かった。`;

  return {
    title: `【災厄爪痕】「${threatName}」、甚大な破壊を残し沈静化`,
    description:
      `諸国が決定的な勝利を掴めぬまま、${fadeLine}` +
      (originNationName ? `発生地の${originNationName}はついに帰らぬ国となり、` : '') +
      ` ${aftermathSummary}`,
    dualNote: {
      leftLabel: '生き残った諸国の記録',
      leftText: `「我らは『${threatName}』に勝ったのではない。ただ嵐が過ぎ去るのを廃墟の中で耐え抜いただけだ。」`,
      rightLabel: '歴史家の冷徹な注釈',
      rightText: `「空白となった旧領と荒野を巡り、生き残った諸国の勢力図はこれから大きく塗り替わることになる。」`,
    },
    tags: ['大災厄', '焦土', '爪痕', '沈静化', threatName],
  };
}

export function buildFoundNationEvent(
  kind: GlobalThreatKind,
  threatName: string,
  newNationName: string,
  capitalName: string,
  archetypeLabel: string,
  destroyedOriginName: string | null,
  affectedNames: string[]
): {
  title: string;
  description: string;
  dualNote: NonNullable<ChronicleEvent['dualNote']>;
  tags: string[];
} {
  const foundingLine =
    kind === 'demon_lord'
      ? `「${threatName}」は侵攻を止め、奪い取った大地の中枢に「${capitalName}」を築いて新国家・${newNationName}（${archetypeLabel}）の樹立を宣言した！`
      : kind === 'alien_invasion'
        ? `「${threatName}」は降下拠点を恒久植民都市「${capitalName}」へ転換し、この星に新たな勢力・${newNationName}（${archetypeLabel}）を正式に樹立した！`
        : kind === 'subterranean_invasion'
          ? `「${threatName}」は大縦穴の周囲を要塞都市「${capitalName}」として固め、地上への恒久進出を掲げる新国家・${newNationName}（${archetypeLabel}）を建国した！`
          : kind === 'ancient_leviathan'
            ? `「${threatName}」の威光に跪いた民と信奉者たちが「${capitalName}」に集い、巨獣を戴く新国家・${newNationName}（${archetypeLabel}）を建国した！`
            : kind === 'astral_cataclysm'
              ? `「${threatName}」の裂け目から現れた異界の知性体と適応者たちが「${capitalName}」を都とし、新国家・${newNationName}（${archetypeLabel}）の成立を宣言した！`
              : `「${threatName}」の汚染圏で独自の免疫と統治網を築いた生存者たちが「${capitalName}」を拠点に独立し、新国家・${newNationName}（${archetypeLabel}）を樹立した！`;

  const originClause = destroyedOriginName
    ? `かつてこの地を治めていた${destroyedOriginName}は滅亡し、その灰の上から異質な旗印が翻っている。`
    : `周辺諸国（${fmtList(affectedNames)}）は、災厄そのものが隣国として居座るという前代未聞の現実に直面した。`;

  return {
    title: `【大災厄・新国家樹立】「${threatName}」が「${newNationName}」を建国！`,
    description: `${foundingLine}${originClause} これから五千年の歴史に、異端の超大国が正式な一員として刻まれることとなる。`,
    dualNote: {
      leftLabel: `${newNationName}の建国宣言`,
      leftText: `「我らは一過性の災厄ではない。ここ『${capitalName}』を礎に、古き世界の秩序を塗り替える新たな主となる！」`,
      rightLabel: '周辺諸国の衝撃',
      rightText: `「討伐するはずの『${threatName}』が国境線を引き、国家を名乗るとは……。もはや共存か全面戦争かの二択しかない。」`,
    },
    tags: ['大災厄', '新国家樹立', '異質国家', threatName, newNationName],
  };
}

export function buildDominationStartEvent(
  kind: GlobalThreatKind,
  threatName: string,
  subjugatedNames: string[],
  coercionKind: CrisisCoercionKind
): {
  title: string;
  description: string;
  dualNote: NonNullable<ChronicleEvent['dualNote']>;
  tags: string[];
} {
  const coercionLabel = CRISIS_COERCION_LABELS[coercionKind];
  const detail =
    coercionKind === 'tribute'
      ? `「${threatName}」は${fmtList(subjugatedNames)}の軍事抵抗を打ち砕き、莫大な貢納と資源供出を義務づける「${coercionLabel}」体制を強いた。`
      : coercionKind === 'puppet_rule'
        ? `「${threatName}」は${fmtList(subjugatedNames)}の宮廷を制圧して傀儡政権を据え、独立外交と軍備を禁じる「${coercionLabel}」を開始した。`
        : `「${threatName}」は${fmtList(subjugatedNames)}の民と指導層に自らの教義と様式を受け入れさせる「${coercionLabel}」を断行した。`;

  const overlordQuote =
    kind === 'demon_lord'
      ? `「滅びを免れたければ膝を屈せよ。我が玉座へ忠誠と貢物を捧げる限り、生かしてやろう。」`
      : kind === 'alien_invasion'
        ? `「現地文明の自治権を凍結する。星間統治プロトコルに従い、指定された資源と秩序を維持せよ。」`
        : kind === 'subterranean_invasion'
          ? `「地上の王たちよ、これよりはお前たちが我ら地底帝国へ仕える番だ。逆らえば都ごと地中へ沈める。」`
          : `「抗うことは無意味だ。新たな理と支配を受け入れた者のみが、明日の太陽を拝むことができる。」`;

  return {
    title: `【大災厄・支配体制】「${threatName}」、${fmtList(subjugatedNames)}を服属させ${coercionLabel}を開始！`,
    description: `${detail} 諸国は即座の撃退を果たせず、大陸はしばらくの間、災厄の影の下で息を潜める屈辱と忍従の時代へ突入した。`,
    dualNote: {
      leftLabel: `支配下の${fmtList(subjugatedNames)}`,
      leftText: `「今は屈するほかない……だが民の心まで売り渡したわけではない。いつの日か必ずこの鎖を断ち切る！」`,
      rightLabel: `${threatName}の布告`,
      rightText: overlordQuote,
    },
    tags: ['大災厄', '一時支配', '服属', coercionLabel, threatName, ...subjugatedNames],
  };
}

export function buildDominationPulseEvent(
  threatName: string,
  targetNationName: string,
  coercionKind: CrisisCoercionKind,
  convertedTrait: string | null
): {
  title: string;
  description: string;
  tags: string[];
} {
  if (coercionKind === 'tribute') {
    return {
      title: `【支配下の朝貢】${targetNationName}、「${threatName}」へ重税と資源を献上`,
      description: `${threatName}の支配下に置かれた${targetNationName}では、過酷な朝貢令によって穀物・鉱物・人材が徴発され続けている。街角では密かに反抗の歌が囁かれ始めた。`,
      tags: ['一時支配', '朝貢', threatName, targetNationName],
    };
  }
  if (coercionKind === 'puppet_rule') {
    return {
      title: `【傀儡統治】${targetNationName}にて「${threatName}」の監督官が圧政を敷く`,
      description: `${threatName}が送り込んだ監督官と駐留軍が${targetNationName}の政務を掌握し、反体制派の弾圧を強めている。表向きは平穏だが、地下組織が着実に勢力を広げている。`,
      tags: ['一時支配', '傀儡統治', threatName, targetNationName],
    };
  }
  return {
    title: `【強制改宗】${targetNationName}、「${threatName}」の様式「${convertedTrait ?? '異端教義'}」を受容`,
    description: `${threatName}の思想統制と布教強制により、${targetNationName}の都市では伝統が塗り替えられ「${convertedTrait ?? '異端教義'}」が公定様式として広まりつつある。`,
    tags: ['一時支配', '強制改宗', threatName, targetNationName],
  };
}

export function buildDominationEndEvent(
  kind: GlobalThreatKind,
  threatName: string,
  endMode: 'overthrown' | 'withdrawn' | 'settled',
  subjugatedNames: string[],
  leaderName: string | null,
  newNationName: string | null,
  aftermathSummary: string
): {
  title: string;
  description: string;
  dualNote: NonNullable<ChronicleEvent['dualNote']>;
  highlightReason: string;
  tags: string[];
} {
  if (endMode === 'overthrown') {
    return {
      title: `【支配打倒・解放蜂起】${fmtList(subjugatedNames)}が一斉蜂起、「${threatName}」の支配を打倒！`,
      description:
        `長き屈辱と服属の時を経て、${fmtList(subjugatedNames)}の地下抵抗組織と諸軍がついに一斉蜂起した。` +
        (leaderName ? `解放の旗手となった英雄${leaderName}の指揮のもと、` : '') +
        `「${threatName}」の支配中枢はついに打ち砕かれ、鎖に繋がれていた諸国が自由を取り戻した。${aftermathSummary}`,
      dualNote: {
        leftLabel: '解放諸国の歓喜',
        leftText: `「長い夜がついに明けた！ 『${threatName}』の鎖を断ち切ったこの日を、永遠の解放記念日としよう！」`,
        rightLabel: `${threatName}の末路`,
        rightText: `「服従したはずの弱者どもが、水面下でこれほどの刃を研いでいたとは……！」`,
      },
      highlightReason: '災厄支配からの解放',
      tags: ['大災厄', '支配打倒', '解放', threatName, ...subjugatedNames],
    };
  }

  if (endMode === 'settled' && newNationName) {
    return {
      title: `【支配体制の変質】「${threatName}」の占領中枢が新国家「${newNationName}」へ移行、諸国は自治を回復`,
      description:
        `数十年に及んだ「${threatName}」の強制支配は、やがて直接占領から恒久統治へと変質した。中枢拠点は独立国家「${newNationName}」として地図に定着し、` +
        `${fmtList(subjugatedNames)}は深い文化的・政治的影響を残したまま自治を取り戻した。${aftermathSummary}`,
      dualNote: {
        leftLabel: `${newNationName}の統治声明`,
        leftText: `「直接支配の時代は終わった。これより我ら『${newNationName}』は、この大陸の正当な覇権国として君臨する。」`,
        rightLabel: `旧被支配国（${fmtList(subjugatedNames)}）`,
        rightText: `「ようやく自国の旗を掲げ直せたが、かつての支配者が隣国として居座る現実を忘れることはできぬ。」`,
      },
      highlightReason: '災厄支配の新国家化',
      tags: ['大災厄', '新国家樹立', '支配変質', threatName, newNationName],
    };
  }

  const withdrawReason =
    kind === 'alien_invasion'
      ? `莫大な資源と観測記録を回収し終えた「${threatName}」は、突如として全艦隊を軌道上へ撤収させた。`
      : kind === 'subterranean_invasion'
        ? `地上の鉱脈と貢納を十分に吸い上げた「${threatName}」は、地殻変動の兆しとともに深層世界へ引き揚げた。`
        : kind === 'demon_lord'
          ? `「${threatName}」は内部の権力抗争と魔力枯渇により支配網を維持できなくなり、闇の彼方へと退いた。`
          : `「${threatName}」の強制力は歳月とともに次第に薄れ、ついに支配体制は自然解体を迎えた。`;

  return {
    title: `【支配終焉】「${threatName}」が撤退・衰退、${fmtList(subjugatedNames)}が独立を回復`,
    description: `${withdrawReason} ${fmtList(subjugatedNames)}は再び独立を回復したが、支配期に植え付けられた傷跡と異質な文化は長く残り続ける。${aftermathSummary}`,
    dualNote: {
      leftLabel: `独立を回復した${fmtList(subjugatedNames)}`,
      leftText: `「支配者は去った。だが我らの街にも信仰にも、『${threatName}』の影が消えぬ刻印として残っている。」`,
      rightLabel: '後世の年代記評',
      rightText: `「武力で打ち倒したのではなく『去るのを待った』という記憶は、諸国に深い戒めと軍拡への焦りを植え付けた。」`,
    },
    highlightReason: '災厄支配の終焉',
    tags: ['大災厄', '支配終焉', '撤退', threatName, ...subjugatedNames],
  };
}
