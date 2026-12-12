import type { BiomeType, GlobalThreatKind } from './types';
import { pick } from './civData';

export type CrisisScarVisual = 'crisis_blight' | 'crisis_scorch' | 'crisis_astral';

export interface CrisisTemplate {
  kind: GlobalThreatKind;
  shortLabel: string;
  icon: string;
  color: string;
  preferredBiomes: BiomeType[];
  scarVisual: CrisisScarVisual;
  monumentSuffix: string;
  threatNames: string[];
  keywords: string[];
  makeOutbreakTitle: (threatName: string, originLocation: string) => string;
  makeOutbreakDesc: (
    threatName: string,
    originLocation: string,
    originNationName: string | null
  ) => string;
  makeSpreadTitle: (threatName: string, newNationName: string) => string;
  makeSpreadDesc: (
    threatName: string,
    newNationName: string,
    affectedNames: string[],
    scarredCells: number
  ) => string;
  makeCoalitionTitle: (threatName: string) => string;
  makeCoalitionDesc: (
    threatName: string,
    coalitionNames: string[],
    leaderName: string | null,
    reluctantName: string | null,
    affectedNames: string[]
  ) => string;
  makeMidpointTitle: (threatName: string) => string;
  makeMidpointDesc: (
    threatName: string,
    coalitionNames: string[],
    leaderName: string | null
  ) => string;
  makeResolutionTitle: (threatName: string) => string;
  makeResolutionDesc: (
    threatName: string,
    coalitionNames: string[],
    leaderName: string | null,
    aftermathSummary: string
  ) => string;
  makeCoalitionView: (threatName: string, coalitionCount: number) => string;
  makeRivalOrThreatView: (threatName: string, reluctantName: string | null) => string;
  makeHeroOutbreakChapter: (
    heroName: string,
    nationName: string,
    threatName: string,
    coalitionNames: string[],
    originLocation: string
  ) => { title: string; prose: string; rivalFootnote: string };
  makeHeroResolutionChapter: (
    heroName: string,
    nationName: string,
    threatName: string,
    coalitionNames: string[],
    aftermathSummary: string
  ) => { title: string; prose: string; rivalFootnote: string };
}

function fmtList(names: string[]): string {
  if (names.length === 0) return '周辺諸国';
  if (names.length <= 3) return names.join('・');
  return `${names.slice(0, 3).join('・')}ら${names.length}か国`;
}

export const CRISIS_TEMPLATES: CrisisTemplate[] = [
  {
    kind: 'pandemic',
    shortLabel: '感染症の大流行',
    icon: '☣',
    color: '#4e7a34',
    preferredBiomes: ['fertile_basin', 'plains', 'coast'],
    scarVisual: 'crisis_blight',
    monumentSuffix: '防疫鎮魂碑',
    threatNames: ['蒼白熱', '星霜疫病', '紅霧ペスト', '灰脈流行病'],
    keywords: ['感染症', '疫病', 'パンデミック', '世界的脅威', '医療連合', '共闘', '特効薬'],
    makeOutbreakTitle: (t, loc) => `【異変発生】${loc}にて未知の疫病「${t}」が発生`,
    makeOutbreakDesc: (t, loc, nat) =>
      `${loc}の宿場町で原因不明の高熱と枯死をもたらす感染症「${t}」が確認された。` +
      (nat
        ? `${nat}は直ちに局地封鎖と隔離を命じたが、交易路と河川を伝って周囲の村落へじわじわと広がり始めている。`
        : `最初は辺境の風土病と思われていたが、旅人と隊商を媒介に近隣地域へ広がり始めている。`),
    makeSpreadTitle: (t, newNat) => `【脅威拡大】疫病「${t}」が国境を越え${newNat}へ波及！`,
    makeSpreadDesc: (t, newNat, affected, scarred) =>
      `封じ込めを突破した「${t}」の感染圏が拡大し、ついに隣国・${newNat}の領内でも流行が始まった。${fmtList(affected)}の農地と都市が疲弊し、${scarred > 0 ? `荒廃した無人の土地が${scarred}区画以上に広がっている。` : '人口減少と社会不安が深刻化している。'}`,
    makeCoalitionTitle: (t) => `【世界的危機・国際共闘】「${t}」の大流行を受け、諸国が国際医療連合を結成！`,
    makeCoalitionDesc: (t, names, leader, reluctant, affected) =>
      `${fmtList(affected)}を蝕む「${t}」が大陸全体の存亡を脅かす規模に達した。事態を重く見た${fmtList(names)}は国境と遺恨を越えて「国際防疫・医療連合」を組織。` +
      (leader ? `特効薬開発と防疫網の総指揮には英雄${leader}が推挙された。` : '') +
      (reluctant ? `一方、${reluctant}は検疫主権を巡り当初は慎重姿勢を示した。` : ''),
    makeMidpointTitle: (t) => `【共闘の転機】「${t}」に対する共同特効薬の試作に成功`,
    makeMidpointDesc: (t, names, leader) =>
      `${fmtList(names)}の学者と魔導師が知見を結集し、「${t}」の感染連鎖を断つ治療法と防疫網を確立。ついに感染圏の拡大が止まり、収束への反撃が始まった。` +
      (leader ? `${leader}の陣頭指揮により発生源の徹底浄化が進められている。` : ''),
    makeResolutionTitle: (t) => `【危機克服】国際連合、感染症「${t}」の終息を宣言！`,
    makeResolutionDesc: (t, names, leader, aftermath) =>
      `数多の犠牲と長い闘いの末、${fmtList(names)}の共同防疫と治療薬の普及によって「${t}」はついに終息を迎えた。` +
      (leader ? `${leader}の名は世界を救った恩人として万国の史書に刻まれた。` : '') +
      ` ${aftermath}`,
    makeCoalitionView: (t, count) =>
      `「病に国境はない。${count}か国の叡智と薬学を束ねて『${t}』を根絶することこそ、文明の証明だ！」`,
    makeRivalOrThreatView: (t, rel) =>
      rel
        ? `${rel}の懐疑派：「他国の医師団を領内へ招き入れるなど危険極まりない。『${t}』収束後に秘密を持ち帰られぬよう監視を強めよ。」`
        : `流行の爪痕：「『${t}』は王侯も庶民も等しく襲い、各国の閉鎖主義を根底から揺さぶった。」`,
    makeHeroOutbreakChapter: (hero, nat, t, names, loc) => ({
      title: `特別章：疫病「${t}」と国境なき救済`,
      prose: `${loc}に端を発し大陸を蝕んだ感染症「${t}」が隣国へ波及する中、${nat}の${hero}は敵国の宮廷へ単身赴き、${fmtList(names)}の共同防疫会議を実現させた。自ら汚染地帯へ踏み込み処方箋を書き続けた姿は、敵味方の区別なく民衆の涙を誘ったという。`,
      rivalFootnote: `周辺国の記録：「普段は憎き好敵手である${nat}の${hero}だが、今回ばかりはその献身と手腕を認めざるを得まい。」`,
    }),
    makeHeroResolutionChapter: (hero, _nat, t, names, aftermath) => ({
      title: `凱旋章：「${t}」終息の立役者`,
      prose: `${fmtList(names)}の協力をまとめ上げた${hero}の尽力により、ついに「${t}」の終息が宣言された。${aftermath} 発生源の地には慰霊と感謝の碑が建ち、戦火の絶えなかった国境にしばしの静穏が訪れた。`,
      rivalFootnote: `懐疑派の論評：「確かに疫病は退けたが、${hero}の声望が大陸中に広がり過ぎたのは外交上いささか厄介だ。」`,
    }),
  },
  {
    kind: 'demon_lord',
    shortLabel: '魔王の登場',
    icon: '♛',
    color: '#7a2255',
    preferredBiomes: ['mountain', 'wasteland', 'forest', 'hills'],
    scarVisual: 'crisis_scorch',
    monumentSuffix: '魔王封印跡',
    threatNames: ['深淵の魔王ヴォルガロス', '黒炎の魔王アザレト', '災厄魔王ゼノヴァ', '漆黒王メギド'],
    keywords: ['魔王', '魔軍', '世界的脅威', '討伐連合', '共闘', '勇者', '聖戦'],
    makeOutbreakTitle: (t, loc) => `【異変発生】${loc}に暗黒の瘴気！「${t}」が覚醒`,
    makeOutbreakDesc: (t, loc, nat) =>
      `${loc}の暗がりから禍々しい瘴気が噴き出し、魔軍を従えた「${t}」が姿を現した。` +
      (nat
        ? `最前線となった${nat}の守備隊は必死の防戦を試みるも、周囲の土地が次々と黒く焼け焦げ、魔の領域がじわじわと広がり始めている。`
        : `辺境の集落が次々と魔瘴に呑み込まれ、周辺諸国へ不穏な報せが駆け巡った。`),
    makeSpreadTitle: (t, newNat) => `【脅威拡大】${t}の魔軍が侵攻、${newNat}も戦火に巻き込まれる！`,
    makeSpreadDesc: (t, newNat, affected, scarred) =>
      `${t}の支配領域が拡大し、国境の防衛線を突破された${newNat}にも魔軍がなだれ込んだ。${fmtList(affected)}の領土が侵食され、${scarred > 0 ? `瘴気に焼かれた荒野が${scarred}区画に及んでいる。` : '各地で難民が相次いでいる。'}`,
    makeCoalitionTitle: (t) => `【世界的危機・国際共闘】${t}の猛威を前に諸国が宿怨を捨て大討伐連合を結成！`,
    makeCoalitionDesc: (t, names, leader, reluctant, affected) =>
      `${fmtList(affected)}を焦土に変えつつ拡大する「${t}」の脅威は、もはや一国では止められぬ水準に達した。かつて剣を交えた${fmtList(names)}は即座に停戦し、世界防衛の「大討伐連合」を結成。` +
      (leader ? `連合軍の旗手として英雄${leader}が討伐の先陣に立った。` : '') +
      (reluctant ? `なお${reluctant}は自国防衛を優先しつつ後方支援に回った。` : ''),
    makeMidpointTitle: (t) => `【共闘の転機】連合軍、${t}の暗黒結界を突破！`,
    makeMidpointDesc: (t, names, leader) =>
      `${fmtList(names)}の騎士団・魔導部隊・機甲戦力が息の合った連係を見せ、拡大を続けていた${t}の魔域を押し戻し始めた。` +
      (leader ? `${leader}が魔城の中枢へ斬り込み、決定的な綻びを生じさせた。` : ''),
    makeResolutionTitle: (t) => `【危機克服】諸国連合、${t}を打ち倒し世界に光を取り戻す！`,
    makeResolutionDesc: (t, names, leader, aftermath) =>
      `激闘の末、${fmtList(names)}の連合軍はついに${t}を討伐・封印した。` +
      (leader ? `決戦を制した${leader}は「世界を救いし英雄」として五千年史に名を残した。` : '') +
      ` ${aftermath}`,
    makeCoalitionView: (t, count) =>
      `「${t}の闇を前にして内輪揉めなど愚の骨頂！ ${count}か国の剣と魔導を一つに束ね、明日を奪い返すのだ！」`,
    makeRivalOrThreatView: (t, rel) =>
      rel
        ? `${rel}の本音：「${t}の脅威は確かだが、連合軍の主導権を他国に握られれば戦後の勢力図で不利になる。戦力は温存しておきたい。」`
        : `${t}の咆哮：「脆く貪欲な人間どもの仮初めの結束など、我が闇の一撃で容易く砕け散るわ！」`,
    makeHeroOutbreakChapter: (hero, nat, t, names, loc) => ({
      title: `特別章：${t}降臨と諸国連合の旗印`,
      prose: `${loc}より広がった暗雲と${t}の魔軍が隣国を呑み込み始めた年、${nat}の${hero}は「今は敵も味方もない」と叫び、${fmtList(names)}の諸王を同じ円卓へと集めた。かつての宿敵と固い握手を交わした場面は、後世の名画に幾度も描かれている。`,
      rivalFootnote: `敵対していた国の戦史：「あの${hero}と肩を並べて戦う日が来るとは夢にも思わなんだ。……もっとも、背中は預けられる男だった。」`,
    }),
    makeHeroResolutionChapter: (hero, _nat, t, names, aftermath) => ({
      title: `凱旋章：${t}討伐の叙事詩`,
      prose: `${fmtList(names)}の総力を結集した最終決戦にて、${hero}はついに${t}の玉座を打ち砕いた。${aftermath} 晴れ渡った空の下、異なる旗印を掲げた兵士たちが抱き合って勝利を叫んだという。`,
      rivalFootnote: `隣国の宮廷評：「${t}を倒した功績は文句なしだが、我が国の英雄の活躍ももう少し大きく書いてほしかったものだ。」`,
    }),
  },
  {
    kind: 'alien_invasion',
    shortLabel: '宇宙人の侵略',
    icon: '🛸',
    color: '#256c8a',
    preferredBiomes: ['plains', 'hills', 'desert', 'coast'],
    scarVisual: 'crisis_scorch',
    monumentSuffix: '異星母艦墜落跡',
    threatNames: ['異星艦隊「星喰い船団」', '蒼白星人アルクトゥル侵略軍', '軌道知性体「オメガ艦隊」', '外宇宙の侵略者'],
    keywords: ['宇宙人', '異星人', '侵略', 'UFO', '世界的脅威', '星間防衛連合', '共闘'],
    makeOutbreakTitle: (t, loc) => `【異変発生】${loc}の上空に未知の降下艇！「${t}」が橋頭堡を築く`,
    makeOutbreakDesc: (t, loc, nat) =>
      `夜空を引き裂く光条とともに、外宇宙からの侵略者「${t}」の先遣部隊が${loc}へ降下し、幾何学的な侵略拠点を展開した。` +
      (nat
        ? `${nat}の守備軍が即座に迎撃へ向かったが、未知の熱線兵器によって周囲の大地が焼き払われ、占領圏が徐々に広がっている。`
        : `周辺の大地が軌道照射で焦土化し、近隣諸国に衝撃が走った。`),
    makeSpreadTitle: (t, newNat) => `【脅威拡大】「${t}」の侵略網が${newNat}領内へ拡大！`,
    makeSpreadDesc: (t, newNat, affected, scarred) =>
      `増援を降下させた「${t}」の制圧圏が拡大し、新たに${newNat}の領土と都市が軌道爆撃に晒された。${fmtList(affected)}の防衛線は後退を余儀なくされ、${scarred > 0 ? `${scarred}区画もの大地が焼き払われた。` : '甚大な被害が広がっている。'}`,
    makeCoalitionTitle: (t) => `【世界的危機・国際共闘】「${t}」の本格侵攻に対し、諸国が惑星防衛連合を発足！`,
    makeCoalitionDesc: (t, names, leader, reluctant, affected) =>
      `${fmtList(affected)}を蹂躙し大陸全土の制圧を狙う「${t}」を前に、${fmtList(names)}は科学と魔導の壁を超えた「惑星防衛連合」を急遽発足させた。` +
      (leader ? `対異星作戦の総指揮には英雄${leader}が抜擢された。` : '') +
      (reluctant ? `一方、${reluctant}は異星技術との単独交渉を模索し議論を呼んだ。` : ''),
    makeMidpointTitle: (t) => `【共闘の転機】「${t}」の防護障壁を解析、反撃開始！`,
    makeMidpointDesc: (t, names, leader) =>
      `${fmtList(names)}が共同で墜落機を解析し、魔導共鳴と先端科学を融合させた対空迎撃網を構築。${t}の侵略圏を押し返し、母艦に初めて痛打を与えた。` +
      (leader ? `${leader}の立案した陽動作戦が見事に的中した。` : ''),
    makeResolutionTitle: (t) => `【危機克服】惑星防衛連合、宇宙人「${t}」を撃退！`,
    makeResolutionDesc: (t, names, leader, aftermath) =>
      `${fmtList(names)}の総力反撃により「${t}」の中枢艦が撃沈され、残存艦隊は星々の彼方へと撤退した。` +
      (leader ? `${leader}の英断と各国の結束が星の未来を繋いだ。` : '') +
      ` ${aftermath}`,
    makeCoalitionView: (t, count) =>
      `「我らはこの星に生きる同じ同胞だ！ ${count}か国の科学と魔術を総動員し、宇宙の侵略者『${t}』を空の彼方へ追い返せ！」`,
    makeRivalOrThreatView: (t, rel) =>
      rel
        ? `${rel}の密書：「連合への協力は建前だ。墜落した『${t}』の残骸と超技術だけは、他国より先に我が国が回収する。」`
        : `${t}の通信傍受：「分裂していた原始文明が突如統合反撃を開始――予測外の連帯係数を確認。」`,
    makeHeroOutbreakChapter: (hero, nat, t, names, loc) => ({
      title: `特別章：空からの侵略者「${t}」への抗戦`,
      prose: `${loc}へ降下し周囲を焦土化させながら拡大する異星艦隊「${t}」を前に多くの民が絶望する中、${nat}の${hero}は「空を恐れるな、星々の理も我らが解き明かせる」と喝破。${fmtList(names)}の英知を一つに結び、反撃の狼煙を上げた。`,
      rivalFootnote: `他国技術院の覚書：「${hero}の異星機構解析は驚異的だが、あれほどの才能を${nat}に独占させておくのは実に惜しい。」`,
    }),
    makeHeroResolutionChapter: (hero, _nat, t, names, aftermath) => ({
      title: `凱旋章：蒼穹を守りし日`,
      prose: `${fmtList(names)}の迎撃網が火を噴き、ついに「${t}」の母艦が夜空に砕け散った。${aftermath} ${hero}は残骸から得た知識を独占せず万国へ公開し、新たな時代の扉を開いたと伝えられる。`,
      rivalFootnote: `隣国の外交官記：「見事な勝利だった。だが戦後、異星技術の配分を巡って早くも次の火種が燻っている。」`,
    }),
  },
  {
    kind: 'subterranean_invasion',
    shortLabel: '地底人の侵略',
    icon: '⛏',
    color: '#a8481e',
    preferredBiomes: ['mountain', 'hills', 'wasteland', 'plains'],
    scarVisual: 'crisis_scorch',
    monumentSuffix: '大縦穴封鎖碑',
    threatNames: ['地底帝国マグマリア', '深層坑道民「黒曜軍団」', '地底人の大侵攻軍', '地殻深部の古帝国'],
    keywords: ['地底人', '地底帝国', '侵略', '世界的脅威', '地上防衛連合', '共闘', '大地震'],
    makeOutbreakTitle: (t, loc) => `【異変発生】${loc}の大地が陥没！「${t}」が坑道より出現`,
    makeOutbreakDesc: (t, loc, nat) =>
      `局地的な群発地震の末、${loc}に巨大な縦穴が口を開け、「${t}」の掘削戦車と地底兵団が地上へ溢れ出した。` +
      (nat
        ? `${nat}の辺境守備隊が交戦に入ったが、地下坑道網を通じて侵食域が周囲へ広がりつつある。`
        : `地殻の亀裂が放射状に広がり、周辺諸国へ不穏な地鳴りが伝わっている。`),
    makeSpreadTitle: (t, newNat) => `【脅威拡大】「${t}」の地下坑道が${newNat}へ到達、戦線が拡大！`,
    makeSpreadDesc: (t, newNat, affected, scarred) =>
      `地底から掘り進んだ「${t}」の部隊が新たに${newNat}の領内へも出現した。${fmtList(affected)}の都市が陥没と奇襲に見舞われ、${scarred > 0 ? `${scarred}区画の土地が荒廃した陥没地帯へと変貌している。` : '地上側の防衛線が圧迫されている。'}`,
    makeCoalitionTitle: (t) => `【世界的危機・国際共闘】「${t}」の大侵攻を阻むため地上防衛連合が発足！`,
    makeCoalitionDesc: (t, names, leader, reluctant, affected) =>
      `${fmtList(affected)}の足元を掘り崩して拡大する「${t}」の危機に、地上の存亡を懸けて${fmtList(names)}が「地上防衛連合」を結成。` +
      (leader ? `英雄${leader}が連合の地下迎撃作戦を統括することとなった。` : '') +
      (reluctant ? `一方、${reluctant}は自国の鉱山網が狙われることを恐れ独自の防衛線を敷いた。` : ''),
    makeMidpointTitle: (t) => `【共闘の転機】「${t}」の巨大坑道網を分断・封鎖！`,
    makeMidpointDesc: (t, names, leader) =>
      `${fmtList(names)}の工兵と魔導師が連携し、${t}の主要補給坑道を次々と崩落・封鎖。地上軍がついに反撃へ転じ、侵食域を押し戻し始めた。` +
      (leader ? `${leader}は自ら暗黒の地下回廊へ踏み込み、敵の指揮中枢を突き止めた。` : ''),
    makeResolutionTitle: (t) => `【危機克服】地上連合、地底人「${t}」を押し戻し封鎖へ！`,
    makeResolutionDesc: (t, names, leader, aftermath) =>
      `激しい地下戦の末、${fmtList(names)}の連合軍は「${t}」の主力部隊を撃破し、大縦穴の封印と不可侵協定を勝ち取った。` +
      (leader ? `${leader}の勇断は地上の全文明から称賛された。` : '') +
      ` ${aftermath}`,
    makeCoalitionView: (t, count) =>
      `「足元の揺らぎは万国共通の危機だ。${count}か国が手を携えて『${t}』を押し戻し、地上の平穏を守り抜く！」`,
    makeRivalOrThreatView: (t, rel) =>
      rel
        ? `${rel}の軍議録：「『${t}』が掘り出した希少鉱脈の利権は大きい。連合の美名に酔うだけでなく、戦後の採掘権を確保せよ。」`
        : `${t}の宣言：「太陽の下を独占してきた地上民よ、永き眠りから覚めた真の地の主を迎えよ！」`,
    makeHeroOutbreakChapter: (hero, nat, t, names, loc) => ({
      title: `特別章：大地の裂け目と「${t}」の襲来`,
      prose: `${loc}の大地が裂け「${t}」が隣国まで掘り進んできた未曾有の危機に、${nat}の${hero}は迷わず${fmtList(names)}へ急使を飛ばした。「国境線を争っている間に、足元の大地ごと奪われるぞ」との一喝が、諸国の結束を決定づけたという。`,
      rivalFootnote: `好敵手国の記録：「口惜しいが、あの緊急時に最も冷静に地形と坑道図を読み解いたのは${hero}であった。」`,
    }),
    makeHeroResolutionChapter: (hero, _nat, t, names, aftermath) => ({
      title: `凱旋章：深層からの凱旋`,
      prose: `${fmtList(names)}の共同作戦を指揮した${hero}は、ついに「${t}」の大侵攻を退けた。${aftermath} 陽光の差す地上へ帰還した際、各国の民が花びらを撒いて迎えたと年代記は伝える。`,
      rivalFootnote: `周辺国の評：「地底の脅威は去ったが、${hero}が持ち帰った地底鍛冶の設計図を巡り各国が水面下で駆け引きを始めている。」`,
    }),
  },
  {
    kind: 'ancient_leviathan',
    shortLabel: '太古巨獣の覚醒',
    icon: '🐉',
    color: '#8c3b2b',
    preferredBiomes: ['coast', 'mountain', 'forest'],
    scarVisual: 'crisis_scorch',
    monumentSuffix: '巨獣討伐記念碑',
    threatNames: ['太古の災厄龍バハムール', '世界蛇ヨルムンガル', '眠りし巨獣レヴィアタン'],
    keywords: ['巨獣', '古龍', '災厄', '世界的脅威', '討伐連合', '共闘'],
    makeOutbreakTitle: (t, loc) => `【異変発生】${loc}にて神話の巨獣「${t}」が覚醒！`,
    makeOutbreakDesc: (t, loc, nat) =>
      `天地を揺るがす咆哮とともに、${loc}の深奥から神話時代の巨獣「${t}」が目覚めた。` +
      (nat
        ? `${nat}の辺境が瞬く間に焼き払われ、巨獣の進路と嵐の圏域がじわじわと広がり始めている。`
        : `咆哮の余波だけで山林が薙ぎ倒され、周辺諸国に戦慄が走った。`),
    makeSpreadTitle: (t, newNat) => `【脅威拡大】「${t}」の猛威が${newNat}へ波及！`,
    makeSpreadDesc: (t, newNat, affected, scarred) =>
      `進撃を続ける「${t}」の災厄圏が拡大し、隣国・${newNat}の領土も炎と嵐に呑み込まれた。${fmtList(affected)}の都市が被害を受け、${scarred > 0 ? `${scarred}区画が焦土と化している。` : '単独での迎撃は限界に達している。'}`,
    makeCoalitionTitle: (t) => `【世界的危機・国際共闘】「${t}」討伐のため諸国が共同迎撃軍を編成！`,
    makeCoalitionDesc: (t, names, leader, reluctant, affected) =>
      `${fmtList(affected)}を焼き尽くす「${t}」の猛威に対し、単独での撃退は不可能と悟った${fmtList(names)}は直ちに共同迎撃軍を編成。` +
      (leader ? `英雄${leader}が伝説の巨獣封じ作戦を指揮することとなった。` : '') +
      (reluctant ? `${reluctant}は進路を見極めつつ慎重に兵を出した。` : ''),
    makeMidpointTitle: (t) => `【共闘の転機】連合軍、「${t}」の鱗を貫く大包囲網を展開`,
    makeMidpointDesc: (t, names, leader) =>
      `${fmtList(names)}の砲撃と大魔術が重なり合い、ついに「${t}」の進撃を食い止め包囲網を狭め始めた。` +
      (leader ? `${leader}の号令で全軍が一斉に弱点へ攻撃を集中させた。` : ''),
    makeResolutionTitle: (t) => `【危機克服】諸国連合、太古の巨獣「${t}」を再び眠りへ！`,
    makeResolutionDesc: (t, names, leader, aftermath) =>
      `大陸を揺るがした「${t}」は、${fmtList(names)}の命懸けの共闘によってついに討伐・再封印された。` +
      (leader ? `${leader}の偉業は神話の新たな一節となった。` : '') +
      ` ${aftermath}`,
    makeCoalitionView: (t, count) =>
      `「神話の災厄『${t}』を前に、小さな国境争いに意味はない。${count}か国の総力で世界を護る！」`,
    makeRivalOrThreatView: (t, rel) =>
      rel
        ? `${rel}の宮廷評：「『${t}』の襲来は恐ろしいが、隣国の要塞を焼き払ってくれたのなら皮肉な幸いとも言える……いや、今は協力せねば。」`
        : `${t}の猛威：「人の世の営みなど、太古の巨獣にとっては一瞬の瞬きに過ぎなかった。」`,
    makeHeroOutbreakChapter: (hero, nat, t, names, loc) => ({
      title: `特別章：神話の巨獣「${t}」に挑む`,
      prose: `${loc}に目覚め隣国まで焼き尽くさんとする巨影「${t}」を前に、${nat}の${hero}は怯むことなく${fmtList(names)}の将兵を鼓舞し、史上最大の共同包囲網を描き上げた。`,
      rivalFootnote: `敵国の戦記：「無謀と笑った我らが愚かだった。${hero}は本当に神話の怪物へ刃を向けたのだ。」`,
    }),
    makeHeroResolutionChapter: (hero, _nat, t, names, aftermath) => ({
      title: `凱旋章：巨獣殺しの栄光`,
      prose: `${fmtList(names)}の総力戦の果てに「${t}」が崩れ落ちた瞬間、${hero}の名は大陸中の吟遊詩人によって不滅の歌となった。${aftermath}`,
      rivalFootnote: `隣国の評：「巨獣の鱗と魔石の分配だけは、しっかり公平にやってもらいたいものだ。」`,
    }),
  },
  {
    kind: 'astral_cataclysm',
    shortLabel: '異次元災厄の暴走',
    icon: '✦',
    color: '#5b368a',
    preferredBiomes: ['forest', 'mountain', 'fertile_basin', 'hills'],
    scarVisual: 'crisis_astral',
    monumentSuffix: '星界修復の聖標',
    threatNames: ['異次元裂け目「虚空の渦」', '星界崩壊現象', '時空嵐「アストラル・リフト」'],
    keywords: ['異次元', '時空', '災厄', '世界的脅威', '学術連合', '共闘', '魔法', '科学'],
    makeOutbreakTitle: (t, loc) => `【異変発生】${loc}の空間が歪曲！「${t}」が出現`,
    makeOutbreakDesc: (t, loc, nat) =>
      `${loc}の上空がガラスのようにひび割れ、「${t}」から異常気象と異界の霧が溢れ出した。` +
      (nat
        ? `${nat}の学者と魔導師が封鎖を試みたものの、歪曲領域は周囲の地形を変質させながら徐々に膨張している。`
        : `空間の亀裂は周囲の草木を結晶化させながらゆっくりと広がり始めている。`),
    makeSpreadTitle: (t, newNat) => `【脅威拡大】「${t}」の歪曲領域が${newNat}へ波及！`,
    makeSpreadDesc: (t, newNat, affected, scarred) =>
      `膨張を続ける「${t}」の異界霧が国境を越え、${newNat}の領内でも時空異常が発生した。${fmtList(affected)}の都市機能が混乱し、${scarred > 0 ? `${scarred}区画の土地が異界の荒野へ変質している。` : 'このままでは大陸全体が呑み込まれかねない。'}`,
    makeCoalitionTitle: (t) => `【世界的危機・国際共闘】「${t}」封鎖へ、科学と魔導の国際連合が結成！`,
    makeCoalitionDesc: (t, names, leader, reluctant, affected) =>
      `${fmtList(affected)}を呑み込みながら広がる「${t}」から世界の理を守るため、${fmtList(names)}は秘匿してきた科学・魔導技術を解放し共同封鎖計画を始動した。` +
      (leader ? `理論の統合役には英雄${leader}が選ばれた。` : '') +
      (reluctant ? `${reluctant}は機密流出を警戒しながらも技術陣を派遣した。` : ''),
    makeMidpointTitle: (t) => `【共闘の転機】「${t}」の共鳴制御塔が各地で起動！`,
    makeMidpointDesc: (t, names, leader) =>
      `${fmtList(names)}の領内に築かれた共鳴塔が一斉に光を放ち、「${t}」の膨張がついに止まり縮小へ転じ始めた。` +
      (leader ? `${leader}の精密な計算が奇跡的な同期を実現した。` : ''),
    makeResolutionTitle: (t) => `【危機克服】国際連合、「${t}」の完全修復に成功！`,
    makeResolutionDesc: (t, names, leader, aftermath) =>
      `${fmtList(names)}の学者と魔導師たちの献身により、「${t}」はついに閉じられ、空に平穏な星々が戻った。` +
      (leader ? `${leader}の統合理論は次世代の黄金時代を拓いた。` : '') +
      ` ${aftermath}`,
    makeCoalitionView: (t, count) =>
      `「科学も魔導も、この世界を救うための双翼だ。${count}か国の叡智で『${t}』を必ず修復してみせる！」`,
    makeRivalOrThreatView: (t, rel) =>
      rel
        ? `${rel}の学術院：「共同研究は結構だが、我が国独自の秘術だけは絶対に他国へ渡すな。『${t}』封鎖後は即座に機密を引き上げよ。」`
        : `${t}の異変：「空間の歪みは歴史と物理の境界を曖昧にし、あらゆる文明に連帯を迫った。」`,
    makeHeroOutbreakChapter: (hero, nat, t, names, loc) => ({
      title: `特別章：裂けゆく空と「${t}」`,
      prose: `${loc}に生まれ世界を呑み込もうとする「${t}」を前に、${nat}の${hero}は秘匿されていた研究書を惜しみなく公開し、${fmtList(names)}の碩学たちを一つの計画へと導いた。`,
      rivalFootnote: `好敵手国の学術誌：「普段の秘密主義が嘘のようだ。だが${hero}の論文がなければ我らも手の施しようがなかった。」`,
    }),
    makeHeroResolutionChapter: (hero, _nat, t, names, aftermath) => ({
      title: `凱旋章：星界を縫い合わせた者`,
      prose: `${fmtList(names)}の共鳴塔が最後の光を放ち「${t}」が閉じた夜、${hero}は「知恵は分かち合ってこそ世界を救う」と静かに語ったという。${aftermath}`,
      rivalFootnote: `隣国の評：「見事な統合理論だった。おかげで我が国の学者たちも刺激を受け、競争がさらに激化しそうだ。」`,
    }),
  },
];

export function pickCrisisTemplate(
  rng: () => number,
  preferredKind?: GlobalThreatKind,
  recentKinds: GlobalThreatKind[] = []
): CrisisTemplate {
  if (preferredKind) {
    const exact = CRISIS_TEMPLATES.find((t) => t.kind === preferredKind);
    if (exact) return exact;
  }
  const fresh = CRISIS_TEMPLATES.filter((t) => !recentKinds.includes(t.kind));
  const pool = fresh.length > 0 ? fresh : CRISIS_TEMPLATES;
  return pick(pool, rng);
}
