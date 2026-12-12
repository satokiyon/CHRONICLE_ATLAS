import { pick } from './civData';
import {
  MYTHIC_DAWN_END_YEAR_MAX,
  MYTHIC_DAWN_END_YEAR_MIN,
  type EraBgmStyle,
  type Nation,
  type WorldEraPhaseBoundaries,
} from './types';
import { EXTRA_WORLD_ERA_TEMPLATES } from './worldErasExtra';
import { DECLINE_WORLD_ERA_TEMPLATES } from './declineEras';

export interface WorldEraTemplate {
  id: string;
  name: string;
  phase: 0 | 1 | 2 | 3 | 4 | 5;
  color: string;
  /** Sleep-friendly procedural BGM style for this era */
  bgmStyle: EraBgmStyle;
  tags: string[];
  /** Optional randomized duration range [minYears, maxYears] for this era */
  durationRange?: [number, number];
  /** Optional dynamic weighting based on current living nations */
  weight?: (aliveNations: Nation[]) => number;
  startTitle: string;
  startDesc: (leadNationName: string) => string;
  startDual: {
    leftLabel: string;
    leftText: string;
    rightLabel: string;
    rightText: string;
  };
  endTitle: string;
  endDesc: (durationYears: number) => string;
  endDual: {
    leftLabel: string;
    leftText: string;
    rightLabel: string;
    rightText: string;
  };
  /** Subtle passive flavor bonus applied to alive nations on era start */
  applyStartEffect: (aliveNations: Nation[]) => void;
}

export interface ActiveWorldEra {
  template: WorldEraTemplate;
  startYear: number;
  plannedEndYear: number;
}

export const WORLD_ERA_TEMPLATES: WorldEraTemplate[] = [
  // Phase 0: 0 ~ 500..800 (神話時代・人類の黎明期)
  {
    id: 'mythic_dawn_age',
    name: '神話時代・人類の黎明期',
    phase: 0,
    color: '#8f6224',
    bgmStyle: 'dungeon_synth',
    tags: ['時代変遷', '神話時代', '人類の黎明期', '黎明', '神話'],
    durationRange: [MYTHIC_DAWN_END_YEAR_MIN, MYTHIC_DAWN_END_YEAR_MAX],
    startTitle: '【時代の幕開け】「神話時代・人類の黎明期」の始まり',
    startDesc: (lead) =>
      `まだ文字も金属も知らぬ原初の民が、${lead}をはじめとする大河のほとりに焚き火を灯した。石器と火の発見、星々や精霊への畏れ、口承神話と迷信が世界を包む「神話時代・人類の黎明期」の幕が開く。`,
    startDual: {
      leftLabel: '焚き火の語り部',
      leftText: '「石の刃と消えぬ火があれば、冬の闇も越えられる。森と大河の精霊に祈りながら、我らの物語を始めよう。」',
      rightLabel: '後世の考古学者',
      rightText: '「あらゆる大帝国も科学も魔導も、この神話と迷信と初歩的発見の数百年から静かに芽生えたのだ。」',
    },
    endTitle: '【時代の終焉】「神話時代・人類の黎明期」が幕を閉じ、本格文明が胎動する！',
    endDesc: (dur) =>
      `${dur}年にわたって続いた「神話時代・人類の黎明期」は、各地で文字記録・金属精錬・組織的農耕と法が芽生えたことでついに幕を閉じた。部族と伝説の霧が晴れ、本格的な国家形成・学術・産業の時代が今まさに解き放たれる！`,
    endDual: {
      leftLabel: '新時代の鍛冶師と書記官',
      leftText: '「炉の炎が鉱石を溶かし、粘土板に言葉が刻まれた日、神話の霧は晴れた。これからは人類が自ら歴史を築く本格文明の世だ！」',
      rightLabel: '古き森の語り部',
      rightText: '「精霊と巨獣がすぐそばにいた素朴な神話の日々は終わるのだな……だが焚き火の歌は、これからも都の書庫に生き続けるだろう。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) n.stability = Math.min(96, n.stability + 4);
    },
  },

  // Phase 1: 450 ~ 1150
  {
    id: 'bronze_iron_age',
    name: '青銅・鉄器時代',
    phase: 1,
    color: '#9c5a2c',
    bgmStyle: 'dungeon_synth',
    tags: ['時代変遷', '青銅器時代', '鉄器時代', '古代帝国'],
    startTitle: '【時代の幕開け】「青銅・鉄器時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の鍛冶炉から始まった金属精錬技術が大陸全土へ波及。青銅の祭器と鋼鉄の農具・武具が文明の規模を一挙に押し上げる「青銅・鉄器時代」が到来した。`,
    startDual: {
      leftLabel: '都市国家の王侯',
      leftText: '「鉄の鋤が荒野を田畑に変え、鉄の剣が国境を定める。まさに大国の時代だ！」',
      rightLabel: '辺境部族の危機感',
      rightText: '「金属武器を握った大河の帝国に呑み込まれる前に、我らも製鉄の秘術を掴まねば。」',
    },
    endTitle: '【時代の終焉】「青銅・鉄器時代」が終焉を迎える',
    endDesc: (dur) =>
      `${dur}年続いた「青銅・鉄器時代」は、文字・法典・遠距離交易が世界を結びつけたことで次の新たな潮流へと引き継がれた。`,
    endDual: {
      leftLabel: '年代記の記録者',
      leftText: '「武力と金属の覇権争いを超え、世界は知と海と魔導の新たな段階へと歩みを進めた。」',
      rightLabel: '古鍛冶ギルドの嘆息',
      rightText: '「剣の輝きだけで世を治められた単純な時代は、もう戻ってこないのかもしれぬ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.militaryPower = Math.min(999, n.militaryPower + 8);
        n.techLevel = Math.min(999, n.techLevel + 6);
      }
    },
  },
  {
    id: 'classical_myth_age',
    name: '古典神話・法典時代',
    phase: 1,
    color: '#7d5a34',
    bgmStyle: 'quiet_classical',
    tags: ['時代変遷', '古典時代', '神話', '法典'],
    startTitle: '【時代の幕開け】「古典神話・法典時代」が開花！',
    startDesc: (lead) =>
      `${lead}を中心に成文法・哲学対話・叙事詩の編纂が大陸規模で花開き、文明の精神的基盤が築かれる「古典神話・法典時代」が幕を開けた。`,
    startDual: {
      leftLabel: '古典哲学者',
      leftText: '「法と美と理性が人間の証。この時代の言葉は千年後の教科書となるだろう。」',
      rightLabel: '現実派の軍人',
      rightText: '「広場での弁論は結構だが、国境を守る城壁と兵糧を忘れるなよ。」',
    },
    endTitle: '【時代の終焉】「古典神話・法典時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年続いた「古典神話・法典時代」は、新たな宗教運動・技術革新・海洋進出の波に押される形で壮麗な幕を下ろした。`,
    endDual: {
      leftLabel: '歴史家の総括',
      leftText: '「古典の遺産は消えたのではない。次なる時代のルネサンスを待つ種として書庫に眠るのだ。」',
      rightLabel: '新進の冒険者',
      rightText: '「古い書物を暗記するより、まだ見ぬ海の彼方と新しい知識へ飛び出す時だ！」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 12);
        n.politicsLevel = Math.min(999, n.politicsLevel + 12);
      }
    },
  },

  // Phase 2: 1100 ~ 2100
  {
    id: 'age_of_discovery',
    name: '大航海時代',
    phase: 2,
    color: '#2f7c78',
    bgmStyle: 'chill_lofi',
    tags: ['時代変遷', '大航海時代', '海洋交易', '羅針盤'],
    startTitle: '【時代の幕開け】「大航海時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の遠洋船団が外洋航路を切り拓いたのを皮切りに、各国が競って羅針盤と海図を手に未知の島々・香辛料・新大陸を目指す「大航海時代」が幕を開けた！`,
    startDual: {
      leftLabel: '遠洋船団の船長',
      leftText: '「水平線の向こうに世界の果てなどない！ 黄金と未知の文化が我らの帆を待っている！」',
      rightLabel: '内陸伝統国の警戒',
      rightText: '「海を制する連中が世界中の富を吸い上げ始めた。陸の覇権だけでは取り残されるぞ。」',
    },
    endTitle: '【時代の終焉】「大航海時代」が幕を閉じる',
    endDesc: (dur) =>
      `地球のほぼすべての海図が描き尽くされ、${dur}年に及んだロマンと激動の「大航海時代」はついに終焉を迎えた。世界は次なる大転換期へと突入する。`,
    endDual: {
      leftLabel: '地図製作者の感慨',
      leftText: '「海図の空白はすべて埋まった。だがその航路が結んだ文化と交易は永遠に残る。」',
      rightLabel: '老船乗りの呟き',
      rightText: '「未知の島を夢見て出帆した時代は終わったか……これからは組織と資本の海になるな。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 10);
        n.cultureLevel = Math.min(999, n.cultureLevel + 10);
        n.economyLevel = Math.min(999, n.economyLevel + 16);
      }
    },
  },
  {
    id: 'great_magic_age',
    name: '大魔法時代',
    phase: 2,
    color: '#7d4b8a',
    bgmStyle: 'dungeon_synth',
    tags: ['時代変遷', '大魔法時代', '魔導', '竜脈'],
    weight: (nations) => (nations.some((n) => n.genre === 'fantasy' || n.magicLevel > 60) ? 1.8 : 0.9),
    startTitle: '【時代の幕開け】「大魔法時代」が到来！',
    startDesc: (lead) =>
      `大陸全土の竜脈が一斉に活性化し、${lead}の魔導院を起点に都市生活から軍事・芸術までが魔術によって刷新される空前の「大魔法時代」が始まった！`,
    startDual: {
      leftLabel: '大魔導評議会',
      leftText: '「大気そのものが魔力に満ちている！ 魔法は一部の秘儀ではなく万人の翼となるのだ！」',
      rightLabel: '非魔導国の焦燥',
      rightText: '「魔術師たちが空を飛び城を築く時代に、科学と鋼だけでどう対抗すればよいのか……」',
    },
    endTitle: '【時代の終焉】「大魔法時代」が静かに幕を閉じる',
    endDesc: (dur) =>
      `活発だった竜脈の潮流が穏やかに沈静化し、${dur}年続いた華麗なる「大魔法時代」は終焉を迎えた。遺された魔導具と術式は古典秘術として語り継がれる。`,
    endDual: {
      leftLabel: '老賢者の回顧',
      leftText: '「光り輝く魔導の季節は過ぎた。だが魔法が人々に教えた想像力は決して滅びぬ。」',
      rightLabel: '合理派技術者',
      rightText: '「魔力の気まぐれに頼らぬ再現可能な科学と工学こそ、これからの時代の主役だ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) n.magicLevel = Math.min(999, n.magicLevel + 18);
    },
  },
  {
    id: 'alchemy_arcane_age',
    name: '錬金・秘術黄金時代',
    phase: 2,
    color: '#6d437a',
    bgmStyle: 'quiet_classical',
    tags: ['時代変遷', '錬金術', '秘術', '想像学術'],
    startTitle: '【時代の幕開け】「錬金・秘術黄金時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の王宮に設立された大錬金工房を皮切りに、物質変換・占星統計・夢織り学などの神秘学術が大陸中を席巻する「錬金・秘術黄金時代」が開幕した。`,
    startDual: {
      leftLabel: '錬金術師ギルド',
      leftText: '「万物の根源を解き明かし、病も貧困も黄金と霊薬で超克してみせよう！」',
      rightLabel: '厳格な神官団',
      rightText: '「創造の領域へ踏み込む危うい熱狂だ。いつか手痛いしっぺ返しを食らうぞ。」',
    },
    endTitle: '【時代の終焉】「錬金・秘術黄金時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年続いた「錬金・秘術黄金時代」は、実験手法が近代化学と精密理学へと分化・洗練されたことで発展的な終焉を迎えた。`,
    endDual: {
      leftLabel: '科学史家の評',
      leftText: '「錬金術師たちの無謀な夢があったからこそ、今日の精密化学と薬学が生まれたのだ。」',
      rightLabel: '最後の秘術師',
      rightText: '「世界が数式だけで説明されるようになるのは、少し寂しい気もするものだな。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.magicLevel = Math.min(999, n.magicLevel + 12);
        n.techLevel = Math.min(999, n.techLevel + 8);
      }
    },
  },

  // Phase 3: 2050 ~ 3200
  {
    id: 'industrial_revolution_age',
    name: '産業革命時代',
    phase: 3,
    color: '#5b6c7a',
    bgmStyle: 'chill_lofi',
    tags: ['時代変遷', '産業革命時代', '蒸気機関', '工業化'],
    startTitle: '【時代の幕開け】「産業革命時代」が幕を開ける！',
    startDesc: (lead) =>
      `${lead}の工場群から立ち昇った白煙と歯車の轟音が大陸を一変させた。蒸気・鉄道・大量生産が人類の生産力を十倍へ引き上げる「産業革命時代」の始まりだ！`,
    startDual: {
      leftLabel: '実業家と技師',
      leftText: '「鉄と蒸気が距離と時間を打ち砕いた！ 豊かさはもはや王侯だけのものではない！」',
      rightLabel: '手工業職人・詩人',
      rightText: '「煤煙が空を覆い、熟練の手仕事が機械に置き換わってゆく……これは進歩なのか？」',
    },
    endTitle: '【時代の終焉】「産業革命時代」が終焉を迎える',
    endDesc: (dur) =>
      `重工業と鉄道網が成熟し、${dur}年続いた激動の「産業革命時代」は幕を閉じた。世界はさらなる国際競争と新エネルギーの時代へと移行してゆく。`,
    endDual: {
      leftLabel: '経済史家の記録',
      leftText: '「煙突と鉄道が築いた資本と都市は、現代文明の骨格そのものとなった。」',
      rightLabel: '都市市民の声',
      rightText: '「ようやく空に青さが戻り始めた。次は暮らしの質と知性を磨く時代であってほしい。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 16);
        n.economyLevel = Math.min(999, n.economyLevel + 18);
      }
    },
  },
  {
    id: 'imperialism_age',
    name: '帝国主義時代',
    phase: 3,
    color: '#9e3a2e',
    bgmStyle: 'quiet_classical',
    tags: ['時代変遷', '帝国主義時代', '列強', '地政学'],
    startTitle: '【時代の幕開け】「帝国主義時代」が幕を開ける！',
    startDesc: (lead) =>
      `${lead}をはじめとする列強各国が、資源・市場・戦略要衝を巡って熾烈な勢力圏争いと艦隊拡張を繰り広げる「帝国主義時代」へと突入した！`,
    startDual: {
      leftLabel: '列強の拡張主義者',
      leftText: '「世界は限られた盤面だ。先んじて要衝と資源を押さえた大国だけが生き残る！」',
      rightLabel: '小国・反帝国派',
      rightText: '「大国同士の覇権ゲームに巻き込まれてたまるか。民族自決と連帯で抗ってみせる！」',
    },
    endTitle: '【時代の終焉】「帝国主義時代」が幕を閉じる',
    endDesc: (dur) =>
      `度重なる衝突と膨大な維持費に列強が疲弊し、各地の独立運動が高まったことで、${dur}年続いた「帝国主義時代」はついに終焉を迎えた。`,
    endDual: {
      leftLabel: '国際協調派の宣言',
      leftText: '「力による領土分割の時代は終わった。これからは対話と国際法の枠組みを築く時だ。」',
      rightLabel: '旧帝国軍人の述懐',
      rightText: '「太陽の沈まぬ帝国を夢見た時代も、歴史の波には逆らえなかったか。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.militaryPower = Math.min(999, n.militaryPower + 14);
        n.politicsLevel = Math.min(999, n.politicsLevel + 10);
        n.economyLevel = Math.min(999, n.economyLevel + 10);
      }
    },
  },
  {
    id: 'enlightenment_renaissance_age',
    name: '啓蒙・学術ルネサンス時代',
    phase: 3,
    color: '#435e8a',
    bgmStyle: 'quiet_classical',
    tags: ['時代変遷', '啓蒙時代', 'ルネサンス', '学術'],
    startTitle: '【時代の幕開け】「啓蒙・学術ルネサンス時代」が開花！',
    startDesc: (lead) =>
      `${lead}の百科全書編纂とサロン文化を契機に、理性・数学・考古学・建築芸術が一斉に花開く知性の祝祭「啓蒙・学術ルネサンス時代」が始まった！`,
    startDual: {
      leftLabel: '啓蒙思想家',
      leftText: '「無知と迷信の霧を理性の光で払い、すべての市民へ学問の扉を開こう！」',
      rightLabel: '旧権威の保守派',
      rightText: '「何でも疑い批判する風潮は社会の絆を壊す。伝統の重みを忘れるな。」',
    },
    endTitle: '【時代の終焉】「啓蒙・学術ルネサンス時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年にわたり世界を照らした「啓蒙・学術ルネサンス時代」は、その理念が憲法・大学・市民社会へ定着したことで静かに次の時代へバトンを渡した。`,
    endDual: {
      leftLabel: '大学総長の祝辞',
      leftText: '「啓蒙の灯火は消えていない。今や大陸中の学校と図書館の中で当たり前に燃えているのだ。」',
      rightLabel: 'ロマン派詩人',
      rightText: '「理性だけでは語り尽くせぬ夢と神秘の季節が、また巡ってくるに違いない。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 16);
        n.techLevel = Math.min(999, n.techLevel + 10);
        n.politicsLevel = Math.min(999, n.politicsLevel + 14);
      }
    },
  },

  // Phase 4: 3150 ~ 4200
  {
    id: 'cold_war_age',
    name: '冷戦時代',
    phase: 4,
    color: '#4a6b82',
    bgmStyle: 'ambient_cosmic',
    tags: ['時代変遷', '冷戦時代', '諜報戦', '軍拡競争'],
    startTitle: '【時代の幕開け】「冷戦時代」が幕を開ける！',
    startDesc: (lead) =>
      `全面戦争の破滅を避けつつも、${lead}を中心とする陣営と対立勢力が諜報戦・代理紛争・宇宙開発・技術競争で睨み合う緊張の「冷戦時代」が始まった！`,
    startDual: {
      leftLabel: '安全保障戦略家',
      leftText: '「一発も撃たずに勝利する――それが抑止力と科学競争で戦う冷戦の鉄則だ。」',
      rightLabel: '平和運動の市民',
      rightText: '「見えない鉄のカーテンが世界を二分している。対立の壁をいつか壊さねばならない。」',
    },
    endTitle: '【時代の終焉】「冷戦時代」が歴史的終焉を迎える！',
    endDesc: (dur) =>
      `長きにわたり大陸を分断していた対立構造が雪解けを迎え、${dur}年続いた「冷戦時代」がついに終結。軍事技術の多くが平和産業と国際通信へと転用された。`,
    endDual: {
      leftLabel: '歓喜する国境の市民',
      leftText: '「ついに分断の壁が崩れた！ 対立ではなく協調で未来を語れる日が来たのだ！」',
      rightLabel: '冷静な外交官',
      rightText: '「二極の緊張は終わったが、多極化した世界にはまた別の複雑な課題が待っている。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 14);
        n.militaryPower = Math.min(999, n.militaryPower + 12);
        n.politicsLevel = Math.min(999, n.politicsLevel + 12);
      }
    },
  },
  {
    id: 'quantum_info_age',
    name: '量子・情報革命時代',
    phase: 4,
    color: '#1f7a7a',
    bgmStyle: 'chill_lofi',
    tags: ['時代変遷', '量子時代', '情報革命', '半導体'],
    startTitle: '【時代の幕開け】「量子・情報革命時代」が到来！',
    startDesc: (lead) =>
      `${lead}で開通した大陸横断光通信網と量子演算装置が世界中の知識を瞬時に結びつけ、経済・学術・外交の速度が次元を超える「量子・情報革命時代」が始まった！`,
    startDual: {
      leftLabel: '情報工学の開拓者',
      leftText: '「地球上のすべての書物と知性が指先で繋がる。人類は一つの巨大な知性圏へ進化した！」',
      rightLabel: 'アナログ派の哲学者',
      rightText: '「情報は溢れているのに、静かに思索する時間と真実を見抜く眼が失われつつあるのでは？」',
    },
    endTitle: '【時代の終焉】「量子・情報革命時代」が次段階へ移行',
    endDesc: (dur) =>
      `${dur}年続いた「量子・情報革命時代」は、情報インフラが空気のように当たり前の基盤となったことで、さらに高次の文明段階へと発展的終焉を迎えた。`,
    endDual: {
      leftLabel: '未来史家の記録',
      leftText: '「情報の海を泳ぎ切った文明は、ついに知性そのものの統合と共生へ挑み始めた。」',
      rightLabel: '古書店主',
      rightText: '「どれほど技術が進んでも、羊皮紙をめくる手触りを愛する人はいなくならないさ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 18);
        n.economyLevel = Math.min(999, n.economyLevel + 14);
      }
    },
  },
  {
    id: 'dream_esoteric_age',
    name: '夢織り・幻想学術時代',
    phase: 4,
    color: '#6d437a',
    bgmStyle: 'ambient_cosmic',
    tags: ['時代変遷', '幻想学術', '夢織り時代', '民俗・呪術'],
    startTitle: '【時代の幕開け】「夢織り・幻想学術時代」が開幕！',
    startDesc: (lead) =>
      `${lead}の夢織り学院と記憶地図学会の台頭により、科学と民俗・呪術・芸術が境界を溶かし合う摩訶不思議な「夢織り・幻想学術時代」が世界を包み込んだ！`,
    startDual: {
      leftLabel: '幻想学術の旗手',
      leftText: '「現実の地図だけでなく、夢と記憶の地図まで描き出すことこそ究極の教養だ！」',
      rightLabel: '現実主義の財務官',
      rightText: '「夢の中で外交条約を結ぶのは斬新だが、せめて起床後に正式な印章を押してほしいものだ。」',
    },
    endTitle: '【時代の終焉】「夢織り・幻想学術時代」が静かに幕を閉じる',
    endDesc: (dur) =>
      `甘美で幻想的な${dur}年間の「夢織り・幻想学術時代」は、壮大な文学と奇想発明の数々を後世に遺して穏やかに幕を下ろした。`,
    endDual: {
      leftLabel: '幻想文学の編者',
      leftText: '「あの時代は、世界全体が一つの長い美しい白昼夢を見ていたかのようだった。」',
      rightLabel: '次世代の科学者',
      rightText: '「夢から覚めた今こそ、あの奇想天外な発想を確かな現実の技術へ昇華させる番だ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.magicLevel = Math.min(999, n.magicLevel + 14);
        n.cultureLevel = Math.min(999, n.cultureLevel + 14);
      }
    },
  },

  // Phase 5: 4150 ~ 5000
  {
    id: 'mother_computer_age',
    name: 'マザーコンピュータ時代',
    phase: 5,
    color: '#2c688a',
    bgmStyle: 'ambient_cosmic',
    tags: ['時代変遷', 'マザーコンピュータ時代', '超知性', 'SF'],
    weight: (nations) => (nations.some((n) => n.genre === 'scifi' || n.techLevel > 180) ? 2.0 : 1.1),
    startTitle: '【時代の幕開け】「マザーコンピュータ時代」が始まる！',
    startDesc: (lead) =>
      `${lead}で起動した超統合演算中枢「マザーコンピュータ」が気象予測・物流・都市統治・学術発見を最適化し始め、人類と超知性が共生する「マザーコンピュータ時代」が幕を開けた！`,
    startDual: {
      leftLabel: '統合演算評議会',
      leftText: '「飢饉も渋滞も計算ミスも過去の遺物だ。マザーコンピュータの導きが永遠の調和をもたらす！」',
      rightLabel: '人間主義者の警鐘',
      rightText: '「すべてを機械の最適解に委ねてしまえば、人間の失敗する自由と創造の火花が消えてしまうぞ！」',
    },
    endTitle: '【時代の終焉】「マザーコンピュータ時代」が新たな地平へ',
    endDesc: (dur) =>
      `${dur}年にわたり世界を支えた「マザーコンピュータ時代」は、中央集権的な超知性が人間と自然へ権限を分散・調和させたことで静かな円環を閉じた。`,
    endDual: {
      leftLabel: 'マザーコンピュータの最終ログ',
      leftText: '「最適解ノ探索完了。人類ハ自ラノ意志デ未来ヲ選ブ準備ガ整イマシタ。」',
      rightLabel: '新世代の市民',
      rightText: '「ありがとう、偉大な導き手よ。ここからの五千年は、また私たちの手で描いてゆこう。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 20);
        n.stability = Math.min(96, n.stability + 8);
      }
    },
  },
  {
    id: 'astral_symbiosis_age',
    name: '星暦・生態共生時代',
    phase: 5,
    color: '#2e6f4e',
    bgmStyle: 'chill_lofi',
    tags: ['時代変遷', '星暦時代', '生態共生', '未来'],
    startTitle: '【時代の幕開け】「星暦・生態共生時代」が始まる！',
    startDesc: (lead) =>
      `${lead}が提唱した「大河と星々の共生憲章」に諸国が呼応。軌道都市・発光樹林・魔導と科学が調和する「星暦・生態共生時代」が五千年史のクライマックスを彩る！`,
    startDual: {
      leftLabel: '星暦議会の宣言',
      leftText: '「自然を征服する時代は終わった。大河と森と星々とともに響き合う文明を築こう！」',
      rightLabel: '懐疑派の論客',
      rightText: '「美しい理想だが、利害と野心が消えたわけではない。この調和をどこまで保てるか見ものだ。」',
    },
    endTitle: '【時代の終焉】「星暦・生態共生時代」が大団円を迎える',
    endDesc: (dur) =>
      `${dur}年の歳月を紡いだ「星暦・生態共生時代」は、五千年の記憶をすべて抱えたまま次なる未知の千年紀へと静かに幕を下ろした。`,
    endDual: {
      leftLabel: '五千年史の編纂者',
      leftText: '「石器から星暦まで、すべての時代が一本の大きな河のように今ここへ流れ着いた。」',
      rightLabel: '未来の旅人',
      rightText: '「終わりはいつも始まり。この地図の余白に、次の物語が書かれる日が楽しみだ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 16);
        n.magicLevel = Math.min(999, n.magicLevel + 12);
        n.stability = Math.min(96, n.stability + 8);
      }
    },
  },

  // --- Imaginative / Sci-Fi / Fantasy / Surreal World Eras across Phases 1–5 ---
  {
    id: 'mythic_beast_symbiosis_age',
    name: '神獣共生時代',
    phase: 1,
    color: '#3e7a48',
    bgmStyle: 'dungeon_synth',
    tags: ['時代変遷', '神獣共生時代', '幻想', '生態'],
    weight: () => 1.25,
    startTitle: '【時代の幕開け】「神獣共生時代」が始まる！',
    startDesc: (lead) =>
      `${lead}の民が翼を持つ大河の霊獣と盟約を交わしたのを契機に、各地の国家が巨鳥・竜・結晶鹿と暮らしと輸送を共にする「神獣共生時代」が幕を開けた。`,
    startDual: {
      leftLabel: '神獣調教師の言葉',
      leftText: '「翼と蹄を借りれば、山脈も砂漠もひと飛びだ。人と神獣は同じ大地の同胞である。」',
      rightLabel: '慎重派の長老',
      rightText: '「神獣の気まぐれひとつで城壁が崩れかねぬ。敬意と規律を忘れてはならない。」',
    },
    endTitle: '【時代の終焉】「神獣共生時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年続いた「神獣共生時代」は、都市の拡大と新たな交通手段の普及により、神獣たちが静かに秘境へと退いたことで幕を下ろした。`,
    endDual: {
      leftLabel: '博物学者の手記',
      leftText: '「空を見上げれば翼の影があった時代は終わったが、紋章と音楽に神獣の記憶は生きている。」',
      rightLabel: '若手技師',
      rightText: '「これからは人の手で造った船と機関で、神獣の飛んだ空を追いかける番だ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.magicLevel = Math.min(999, n.magicLevel + 10);
        n.cultureLevel = Math.min(999, n.cultureLevel + 10);
      }
    },
  },
  {
    id: 'otherworldly_trade_age',
    name: '異世界交易時代',
    phase: 2,
    color: '#8a528a',
    bgmStyle: 'ambient_cosmic',
    tags: ['時代変遷', '異世界交易時代', '異界門', '交易', 'ファンタジー'],
    weight: () => 1.5,
    startTitle: '【時代の幕開け】「異世界交易時代」が開幕！',
    startDesc: (lead) =>
      `${lead}の港湾と秘境に「異界の裂け目」が安定出現し、別次元の商隊と未知の香辛料・星鉄・異界楽器が往来する空前の「異世界交易時代」が始まった！`,
    startDual: {
      leftLabel: '次元商会の頭取',
      leftText: '「海の向こうどころか、別世界の市場が開いたのだ！ 異界の織物と音色が大陸の常識を塗り替える！」',
      rightLabel: '国境関税庁の懸念',
      rightText: '「異世界の通貨と未知の契約法が流れ込み、国内の相場が大混乱している。早急な条約が必要だ。」',
    },
    endTitle: '【時代の終焉】「異世界交易時代」が幕を閉じる',
    endDesc: (dur) =>
      `次元航路の潮目が変わり、${dur}年にわたり大陸を熱狂させた「異世界交易時代」は静かに幕を下ろした。残された異界の工芸と音楽は各国文化の核となった。`,
    endDual: {
      leftLabel: '交易史家の回顧',
      leftText: '「異世界との交わりは、この世界の宗教・芸術・音楽に二度と消えない彩りを刻み込んだ。」',
      rightLabel: '古物商の呟き',
      rightText: '「異界産の結晶ランプも今や骨董品だ。いつかまた裂け目が開く日を待つとしよう。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.cultureLevel = Math.min(999, n.cultureLevel + 16);
        n.magicLevel = Math.min(999, n.magicLevel + 12);
        n.economyLevel = Math.min(999, n.economyLevel + 18);
      }
    },
  },
  {
    id: 'magitech_clockwork_age',
    name: '蒸気魔導機巧時代',
    phase: 3,
    color: '#b5862e',
    bgmStyle: 'chill_lofi',
    tags: ['時代変遷', '蒸気魔導機巧時代', '魔導工学', '飛行船'],
    weight: () => 1.35,
    startTitle: '【時代の幕開け】「蒸気魔導機巧時代」が到来！',
    startDesc: (lead) =>
      `${lead}で魔力炉と蒸気歯車を融合させた飛行船と自動人形が実用化され、雲海を航路とする華麗な「蒸気魔導機巧時代」が幕を開けた。`,
    startDual: {
      leftLabel: '飛空艇団の設計士',
      leftText: '「蒸気とルーンが噛み合えば、山脈も海原も関係ない。空こそ新たな大交易路だ！」',
      rightLabel: '地上鉄道連盟',
      rightText: '「頭上を巨大な飛空艇が飛び交うのは壮観だが、魔力炉の安全基準をもっと厳格にせよ。」',
    },
    endTitle: '【時代の終焉】「蒸気魔導機巧時代」が幕を閉じる',
    endDesc: (dur) =>
      `${dur}年続いた真鍮と魔力の「蒸気魔導機巧時代」は、より高密度な量子・宇宙技術へと主役を譲り、壮麗な時代章を終えた。`,
    endDual: {
      leftLabel: '工芸美術館の館長',
      leftText: '「歯車と魔導灯が奏でた美学は、後の世代にもロマンとして愛され続けるだろう。」',
      rightLabel: '次世代工学者',
      rightText: '「重い真鍮の船体を脱ぎ捨て、次は成層圏と宇宙の彼方を目指す時だ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 14);
        n.magicLevel = Math.min(999, n.magicLevel + 12);
      }
    },
  },
  {
    id: 'space_exploration_age',
    name: '宇宙開発時代',
    phase: 4,
    color: '#2c688a',
    bgmStyle: 'ambient_cosmic',
    tags: ['時代変遷', '宇宙開発時代', '宇宙工学', '軌道都市', 'SF'],
    weight: () => 1.65,
    startTitle: '【時代の幕開け】「宇宙開発時代」が始まる！',
    startDesc: (lead) =>
      `${lead}から打ち上げられた初の軌道探査船が星々の海へ到達。各国が競って宇宙港・軌道エレベーター・月面拠点の建設へ乗り出す「宇宙開発時代」が幕を開けた！`,
    startDual: {
      leftLabel: '宇宙開発局の総裁',
      leftText: '「大河のほとりから始まった文明が、ついに星々の海へ漕ぎ出した。無限のフロンティアが待っている！」',
      rightLabel: '地上福祉派の議員',
      rightText: '「星を目指す夢は尊いが、地上の貧困や国境紛争を置き去りにしては本末転倒だ。」',
    },
    endTitle: '【時代の終焉】「宇宙開発時代」が新たな段階へ',
    endDesc: (dur) =>
      `${dur}年にわたる「宇宙開発時代」を経て、軌道航路と惑星間通信は日常のインフラとなり、文明はさらなる星間・高次元フェーズへと移行した。`,
    endDual: {
      leftLabel: '軌道飛行士の回想',
      leftText: '「宇宙から見下ろした大陸に国境線は見えなかった。あの景色が世界の価値観を変えたのだ。」',
      rightLabel: '歴史家の記録',
      rightText: '「最初のロケットが雲を突き抜けた日こそ、五千年史最大の転換点であった。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 20);
        n.cultureLevel = Math.min(999, n.cultureLevel + 10);
      }
    },
  },
  {
    id: 'quantum_magic_age',
    name: '量子魔法時代',
    phase: 4,
    color: '#7a2255',
    bgmStyle: 'dungeon_synth',
    tags: ['時代変遷', '量子魔法時代', '量子力学', '魔導', 'SFファンタジー'],
    weight: () => 1.6,
    startTitle: '【時代の幕開け】「量子魔法時代」が到来！',
    startDesc: (lead) =>
      `${lead}の研究陣が「魔力粒子と量子もつれの統一理論」を実証。観測者の意志と数式が時空を編み直す驚異の「量子魔法時代」が始まった！`,
    startDual: {
      leftLabel: '量子魔導院の教授',
      leftText: '「科学と魔法は同じ真理の両面だったのだ！ 量子術式があれば距離も物質の壁も超えられる！」',
      rightLabel: '古典派の科学者・魔導師',
      rightText: '「観測するたびに結果が変わる魔法など制御できるのか？ 因果律の崩壊を招かぬよう監視が要る。」',
    },
    endTitle: '【時代の終焉】「量子魔法時代」が収束する',
    endDesc: (dur) =>
      `${dur}年続いた奇跡と実験の「量子魔法時代」は、国際的な因果律保全条約の締結により安定した基礎技術として定着し、静かに幕を閉じた。`,
    endDual: {
      leftLabel: '統一理論の継承者',
      leftText: '「量子と魔法の融合は、人類の知性が到達した最も美しい詩だった。」',
      rightLabel: '現実派の行政官',
      rightText: '「ようやく昨日の出来事が明日も変わらない安心な日常が戻ってきたよ。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 16);
        n.magicLevel = Math.min(999, n.magicLevel + 18);
      }
    },
  },
  {
    id: 'chrono_multiverse_age',
    name: '時間航行・多世界時代',
    phase: 5,
    color: '#4c5c96',
    bgmStyle: 'ambient_cosmic',
    tags: ['時代変遷', '時間航行', '多世界時代', '星暦', 'SF'],
    weight: () => 1.4,
    startTitle: '【時代の幕開け】「時間航行・多世界時代」が開幕！',
    startDesc: (lead) =>
      `${lead}の星暦観測所が並行世界との通信と微小な時間観測に成功。歴史そのものを俯瞰し、別世界線の芸術と知恵を交換する「時間航行・多世界時代」が始まった！`,
    startDual: {
      leftLabel: '多世界観測官',
      leftText: '「滅びたはずの帝国が栄える別世界から音楽が届いた。歴史は一本の線ではなく壮大な織物なのだ。」',
      rightLabel: '時間倫理委員会',
      rightText: '「過去への干渉は厳禁だ。我々はあくまで敬意ある観測者にとどまらねばならない。」',
    },
    endTitle: '【時代の終焉】「時間航行・多世界時代」が静かに閉じる',
    endDesc: (dur) =>
      `${dur}年に及ぶ「時間航行・多世界時代」は、あらゆる可能性を見届けた諸国が「今この世界の歴史」を慈しむ決断を下したことで穏やかな終章を迎えた。`,
    endDual: {
      leftLabel: '年代記の語り部',
      leftText: '「無数の並行世界を覗いた末に、人々が最も愛したのはこの大河と地図の物語だった。」',
      rightLabel: '星暦技師',
      rightText: '「観測門は閉じたが、記録庫には五千年分を超える知恵と旋律が眠っている。」',
    },
    applyStartEffect: (nations) => {
      for (const n of nations) {
        n.techLevel = Math.min(999, n.techLevel + 18);
        n.magicLevel = Math.min(999, n.magicLevel + 14);
        n.cultureLevel = Math.min(999, n.cultureLevel + 16);
      }
    },
  },
  ...EXTRA_WORLD_ERA_TEMPLATES,
  ...DECLINE_WORLD_ERA_TEMPLATES,
];

/** Lookup a world era template by ID */
export function getWorldEraById(eraId: string): WorldEraTemplate | undefined {
  return WORLD_ERA_TEMPLATES.find((e) => e.id === eraId);
}

/** Resolve the sleep-friendly BGM style assigned to a given era ID */
export function getBgmStyleForEra(eraId: string): EraBgmStyle {
  return getWorldEraById(eraId)?.bgmStyle ?? 'chill_lofi';
}

/** Per-era randomized duration ranges [minYears, maxYears] so every era varies across playthroughs */
export const WORLD_ERA_DURATION_RANGES: Record<string, [number, number]> = {
  mythic_dawn_age: [MYTHIC_DAWN_END_YEAR_MIN, MYTHIC_DAWN_END_YEAR_MAX],
  // Phase 1
  bronze_iron_age: [260, 540],
  classical_myth_age: [240, 500],
  mythic_beast_symbiosis_age: [220, 460],
  // Phase 2
  age_of_discovery: [240, 520],
  great_magic_age: [260, 540],
  alchemy_arcane_age: [220, 480],
  otherworldly_trade_age: [200, 440],
  // Phase 3
  industrial_revolution_age: [220, 460],
  imperialism_age: [180, 400],
  enlightenment_renaissance_age: [220, 460],
  magitech_clockwork_age: [200, 440],
  // Phase 4
  cold_war_age: [160, 380],
  quantum_info_age: [220, 460],
  dream_esoteric_age: [200, 440],
  space_exploration_age: [240, 500],
  quantum_magic_age: [220, 460],
  // Phase 5
  mother_computer_age: [240, 520],
  astral_symbiosis_age: [260, 560],
  chrono_multiverse_age: [220, 480],
};

function rollInt(min: number, max: number, rng: () => number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** Roll randomized era phase transition boundaries for a single world playthrough */
export function rollEraPhaseBoundaries(rng: () => number): WorldEraPhaseBoundaries {
  const phase1Start = rollInt(MYTHIC_DAWN_END_YEAR_MIN, MYTHIC_DAWN_END_YEAR_MAX, rng);
  const phase2Start = Math.max(phase1Start + 420, rollInt(1250, 1700, rng));
  const phase3Start = Math.max(phase2Start + 520, rollInt(2000, 2550, rng));
  const phase4Start = Math.max(phase3Start + 580, rollInt(2950, 3500, rng));
  const phase5Start = Math.min(4550, Math.max(phase4Start + 580, rollInt(3900, 4450, rng)));
  return {
    phase1Start,
    phase2Start,
    phase3Start,
    phase4Start,
    phase5Start,
  };
}

/** Roll a randomized duration in years for the given era template */
export function rollEraDuration(tpl: WorldEraTemplate, rng: () => number): number {
  const range = tpl.durationRange ?? WORLD_ERA_DURATION_RANGES[tpl.id] ?? [240, 480];
  return rollInt(range[0], range[1], rng);
}

/** Roll a randomized inter-era transition gap in years */
export function rollInterEraGap(endedEraId: string, rng: () => number): number {
  if (endedEraId === 'mythic_dawn_age') {
    return rollInt(4, 22, rng);
  }
  return rollInt(10, 50, rng);
}

export function pickNextWorldEra(
  phase: 0 | 1 | 2 | 3 | 4 | 5,
  usedIds: Set<string>,
  aliveNations: Nation[],
  rng: () => number
): WorldEraTemplate | null {
  const samePhase = WORLD_ERA_TEMPLATES.filter((e) => e.phase === phase && !usedIds.has(e.id));

  // In Phases 1-5, occasionally include adjacent-phase eras (~18% chance) so repeated runs feel wonderfully unpredictable
  let pool = samePhase;
  if (phase >= 1 && rng() < 0.18) {
    const adjacent = WORLD_ERA_TEMPLATES.filter(
      (e) => e.phase >= 1 && Math.abs(e.phase - phase) <= 1 && !usedIds.has(e.id)
    );
    if (adjacent.length > 0) {
      pool = adjacent;
    }
  }
  if (pool.length === 0) {
    pool = WORLD_ERA_TEMPLATES.filter((e) => e.phase >= 1 && !usedIds.has(e.id));
  }
  if (pool.length === 0) {
    pool = WORLD_ERA_TEMPLATES.filter((e) => !usedIds.has(e.id));
  }
  if (pool.length === 0) return null;

  let total = 0;
  const weights = pool.map((e) => {
    const w = e.weight ? e.weight(aliveNations) : 1.0;
    total += w;
    return w;
  });
  let r = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pick(pool, rng);
}
