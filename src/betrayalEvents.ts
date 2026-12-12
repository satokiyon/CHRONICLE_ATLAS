/**
 * 同盟裏切りイベント 30パターン定義モジュール。
 *
 * - 軍事・戦術の裏切り（10パターン）
 * - 外交・経済・謀略の裏切り（10パターン）
 * - 奸臣・占い師・黒幕のそそのかしによる背信と周辺諸国への波及被害（10パターン）
 */

export interface BetrayalStatDelta {
  military?: number;
  politics?: number;
  economy?: number;
  culture?: number;
  stability?: number;
}

export interface BetrayalEventTemplate {
  id: string;
  kind: 'military' | 'diplomatic' | 'manipulated';
  effectLabel: string;
  tags: string[];
  title: (a: string, b: string) => string;
  description: (a: string, b: string, bystanders: string[]) => string;
  leftLabel: (a: string) => string;
  leftText: (a: string, b: string) => string;
  rightLabel: (b: string) => string;
  rightText: (a: string, b: string) => string;
  betrayerDelta: BetrayalStatDelta;
  victimDelta: BetrayalStatDelta;
  /** そそのかし系などで周辺諸国へ与える波及被害 */
  bystanderDelta?: BetrayalStatDelta;
}

function fmtBystanders(bystanders: string[]): string {
  if (bystanders.length === 0) return '周辺諸国';
  if (bystanders.length === 1) return bystanders[0];
  return bystanders.join('や');
}

export const BETRAYAL_EVENT_TEMPLATES: readonly BetrayalEventTemplate[] = [
  // ============================================================================
  // 1. 軍事・戦術の裏切り（10パターン）
  // ============================================================================
  {
    id: 'blitz_invasion',
    kind: 'military',
    effectLabel: '裏切り電撃開戦！',
    tags: ['裏切り', '電撃侵攻', '背信の年'],
    title: (a, b) => `【衝撃の裏切り】${a}が盟友${b}へ電撃侵攻！`,
    description: (a, b) =>
      `固い誓いを交わしていたはずの${a}が、突如として同盟を破棄し${b}の無防備な国境へ兵を進めた。「背信の年」として後世まで語られる衝撃の出来事となった。`,
    leftLabel: (a) => `${a}の開戦布告`,
    leftText: (_a, b) => `「情勢は変わった。${b}との旧約はすでに歴史の遺物である。」`,
    rightLabel: (b) => `${b}の緊急声明`,
    rightText: (a) => `「昨日の盟友が刃を向けるとは……${a}の背信を万世まで許さぬ！」`,
    betrayerDelta: { politics: -10, military: 6 },
    victimDelta: { stability: -8, military: -6 },
  },
  {
    id: 'fortress_seizure',
    kind: 'military',
    effectLabel: '共同要塞奪取！',
    tags: ['裏切り', '要塞奪取', '奇襲'],
    title: (a, b) => `【要塞乗っ取り】${a}が${b}との共同防衛要塞を奇襲占拠！`,
    description: (a, b) =>
      `国境警備の名目で駐留していた${a}の守備隊が、深夜に突如として${b}の駐屯兵を武装解除し要塞を占拠した。戦略的要衝を一夜で奪われた${b}は激怒し全面戦争へ突入した。`,
    leftLabel: (a) => `${a}の前線司令官`,
    leftText: () => `「この要塞を押さえた者が大陸の覇権を握る。先手を取ったまでだ。」`,
    rightLabel: (b) => `${b}の生き残り守備兵`,
    rightText: (a) => `「同じ釜の飯を食った${a}の兵が、眠る我々に銃口を向けたのだ……」`,
    betrayerDelta: { politics: -12, military: 10 },
    victimDelta: { military: -10, stability: -6 },
  },
  {
    id: 'supply_line_cut',
    kind: 'military',
    effectLabel: '補給路遮断！',
    tags: ['裏切り', '兵糧攻め', '補給遮断'],
    title: (a, b) => `【兵糧の裏切り】${a}が${b}軍の補給線を突如遮断！`,
    description: (a, b) =>
      `合同演習を装って進軍していた${a}が、突如として${b}の主力部隊の背後へ回り込み補給路を断った。孤立した前線部隊を救うため、${b}は直ちに反撃を宣言した。`,
    leftLabel: (a) => `${a}の参謀本部`,
    leftText: (_a, b) => `「${b}の軍勢はすでに袋の鼠だ。今こそ力関係を塗り替える好機である。」`,
    rightLabel: (b) => `${b}の遠征将軍`,
    rightText: (a) => `「背後を預けた${a}に補給を断たれるとは、戦史に残る卑劣な裏切りだ！」`,
    betrayerDelta: { politics: -10, military: 8, economy: 4 },
    victimDelta: { military: -12, economy: -6 },
  },
  {
    id: 'truce_night_raid',
    kind: 'military',
    effectLabel: '深夜の背信夜襲！',
    tags: ['裏切り', '夜襲', '奇襲'],
    title: (a, b) => `【闇夜の背信】${a}が祝祭の夜に${b}の国境都市へ夜襲！`,
    description: (a, b) =>
      `両国の友好記念祭で警戒が緩んだ深夜、${a}の精鋭騎兵隊が松明を掲げて${b}の国境都市へ雪崩れ込んだ。祝祭の灯火は瞬く間に戦火へと変わった。`,
    leftLabel: (a) => `${a}の騎兵隊長`,
    leftText: () => `「祝宴の酒に酔う敵ほど脆いものはない。一気に国境線を押し上げる！」`,
    rightLabel: (b) => `${b}の市民の証言`,
    rightText: (a) => `「友好の鐘が鳴り止まぬうちに、${a}の軍靴が街を踏み荒らしたのだ。」`,
    betrayerDelta: { politics: -14, culture: -6, military: 8 },
    victimDelta: { stability: -10, economy: -6 },
  },
  {
    id: 'fleet_ambush',
    kind: 'military',
    effectLabel: '同盟艦隊奇襲！',
    tags: ['裏切り', '海戦', '艦隊奇襲'],
    title: (a, b) => `【裏切りの砲火】${a}艦隊が寄港中の${b}船団を奇襲！`,
    description: (a, b) =>
      `共同警備のため並走していた${a}の艦隊が、突如として砲門を開き${b}の主力船団へ一斉射撃を浴びせた。制海権をめぐる血塗られた裏切りが海上で幕を開けた。`,
    leftLabel: (a) => `${a}の提督`,
    leftText: () => `「この海の覇者は一国で足りる。今日をもって海路は我が国のものだ。」`,
    rightLabel: (b) => `${b}の海軍司令部`,
    rightText: (a) => `「友好旗を掲げたまま砲撃するとは、${a}は海の誇りを捨てたか！」`,
    betrayerDelta: { politics: -10, military: 8, economy: 6 },
    victimDelta: { military: -8, economy: -10 },
  },
  {
    id: 'rear_artillery',
    kind: 'military',
    effectLabel: '背後砲撃の背信！',
    tags: ['裏切り', '背後攻撃', '戦乱'],
    title: (a, b) => `【背後からの一撃】${a}が${b}の防衛陣地へ背後から砲撃！`,
    description: (a, b) =>
      `共通の脅威に備えて築かれた${b}の防衛線を、同盟国であったはずの${a}が背後から砲撃した。前線は大混乱に陥り、両国の関係は修復不能な戦乱へと転落した。`,
    leftLabel: (a) => `${a}の強硬派将校`,
    leftText: () => `「防衛線がこちらに向いていない今こそ、最大の勝機だ。」`,
    rightLabel: (b) => `${b}の前線防衛隊`,
    rightText: (a) => `「まさか背後の${a}から砲弾が飛んでくるとは夢にも思わなかった！」`,
    betrayerDelta: { politics: -12, military: 7 },
    victimDelta: { military: -10, stability: -8 },
  },
  {
    id: 'feigned_retreat_trap',
    kind: 'military',
    effectLabel: '偽装演習の罠！',
    tags: ['裏切り', '謀略戦', '挟撃'],
    title: (a, b) => `【偽りの救援要請】${a}が${b}の援軍を誘い込み包囲攻撃！`,
    description: (a, b) =>
      `国境の異変を装って救援を求めた${a}に対し、善意で駆けつけた${b}の精鋭部隊が渓谷で待ち伏せ攻撃を受けた。信義を逆手に取った冷酷な罠に諸国が震撼した。`,
    leftLabel: (a) => `${a}の策謀家`,
    leftText: (_a, b) => `「${b}のお人好しな援軍を叩けば、国境の均衡は一気に崩れる。」`,
    rightLabel: (b) => `${b}の国王`,
    rightText: (a) => `「助けを請う声に応えた兵を罠に嵌めるとは、${a}に人の心はないのか！」`,
    betrayerDelta: { politics: -14, military: 9 },
    victimDelta: { military: -11, stability: -7 },
  },
  {
    id: 'blueprint_leak',
    kind: 'military',
    effectLabel: '防衛機密の売却！',
    tags: ['裏切り', '機密漏洩', '諜報'],
    title: (a, b) => `【機密裏切り】${a}が${b}の防衛網設計図を奪い先制攻撃！`,
    description: (a, b) =>
      `同盟の軍事交流で共有されていた${b}の城塞・防衛網の機密図面を使い、${a}が弱点を的確に突く先制侵攻を開始した。信頼の証がそのまま刃となって突き刺さった。`,
    leftLabel: (a) => `${a}の諜報長官`,
    leftText: () => `「同盟とは、相手の急所を最も近くで観察できる特等席のことだ。」`,
    rightLabel: (b) => `${b}の築城技師`,
    rightText: (a) => `「共に築いた防衛線の弱点を${a}自ら突くとは、痛恨の極みだ！」`,
    betrayerDelta: { politics: -10, military: 6 },
    victimDelta: { military: -9, stability: -7 },
  },
  {
    id: 'secret_weapon_strike',
    kind: 'military',
    effectLabel: '秘密兵器で背信攻撃！',
    tags: ['裏切り', '秘密兵器', '先制攻撃'],
    title: (a, b) => `【禁断の先制打撃】${a}が秘匿兵器を投入し盟友${b}を急襲！`,
    description: (a, b) =>
      `同盟国にも隠し続けていた新型の破壊兵器・魔導砲を、${a}が突如として${b}の前線拠点へ向けて放った。轟音とともに同盟の時代は灰燼に帰した。`,
    leftLabel: (a) => `${a}の兵器開発局`,
    leftText: () => `「新兵器の真価を試すのに、油断した同盟国の陣地ほど適した標的はない。」`,
    rightLabel: (b) => `${b}の戦災記録`,
    rightText: (a) => `「${a}は友好の笑顔の裏で、我々を焼き払う兵器を磨き上げていたのだ。」`,
    betrayerDelta: { politics: -12, military: 10, stability: -4 },
    victimDelta: { military: -12, stability: -8 },
  },
  {
    id: 'bridge_sabotage',
    kind: 'military',
    effectLabel: '国境橋梁爆破！',
    tags: ['裏切り', '破壊工作', '開戦'],
    title: (a, b) => `【橋梁破壊と侵攻】${a}工作員が${b}の主要橋梁を爆破し開戦！`,
    description: (a, b) =>
      `両国の友好の象徴だった大河の橋梁と街道網を、${a}の工作部隊が一斉に爆破。増援を封じた隙に${a}軍が${b}領内へ雪崩れ込んだ。`,
    leftLabel: (a) => `${a}の工兵隊`,
    leftText: () => `「退路と増援を断った。これで国境の都市は孤立無援だ。」`,
    rightLabel: (b) => `${b}の地方長官`,
    rightText: (a) => `「共に架けた友好の橋を自らの手で落とすとは、${a}は狂ったか！」`,
    betrayerDelta: { politics: -10, economy: -4, military: 7 },
    victimDelta: { economy: -10, military: -7 },
  },

  // ============================================================================
  // 2. 外交・経済・謀略の裏切り（10パターン）
  // ============================================================================
  {
    id: 'secret_pact_defection',
    kind: 'diplomatic',
    effectLabel: '密約寝返り！',
    tags: ['裏切り', '密約', '寝返り'],
    title: (a, b) => `【衝撃の密約】${a}が敵対勢力と結託し盟友${b}へ宣戦布告！`,
    description: (a, b) =>
      `裏で${b}の敵対勢力と秘密分割条約を結んでいた${a}が、突如として仮面を脱ぎ捨て${b}へ宣戦を布告した。外交史に残る冷徹な寝返りに大陸中が騒然となった。`,
    leftLabel: (a) => `${a}の外務宰相`,
    leftText: () => `「永遠の友など存在せぬ。あるのは永遠の国益のみだ。」`,
    rightLabel: (b) => `${b}の外務大臣`,
    rightText: (a) => `「握手しながら背中で分割地図を描いていたとは、${a}の二枚舌は許し難い！」`,
    betrayerDelta: { politics: -12, economy: 6 },
    victimDelta: { politics: -8, stability: -10 },
  },
  {
    id: 'merchant_convoy_seizure',
    kind: 'diplomatic',
    effectLabel: '交易船団拿捕！',
    tags: ['裏切り', '通商破壊', '拿捕'],
    title: (a, b) => `【通商の裏切り】${a}が${b}の交易船団と隊商を一斉拿捕！`,
    description: (a, b) =>
      `免税通商の約束を信じて${a}領内へ入った${b}の大隊商と商船団が、突如として積荷ごと一斉に接収された。強奪同然の裏切りに${b}は即座に報復開戦を決断した。`,
    leftLabel: (a) => `${a}の財務長官`,
    leftText: () => `「国庫を満たす莫大な積荷が手に入った。もはや遠慮は無用だ。」`,
    rightLabel: (b) => `${b}の商人ギルド`,
    rightText: (a) => `「同盟の通行証を踏み躙り積荷を奪うとは、${a}は盗賊国家に成り下がった！」`,
    betrayerDelta: { politics: -12, economy: 14 },
    victimDelta: { economy: -14, stability: -6 },
  },
  {
    id: 'forged_treaty_pretext',
    kind: 'diplomatic',
    effectLabel: '偽造密書で開戦！',
    tags: ['裏切り', '偽書', '謀略'],
    title: (a, b) => `【偽造密書の陰謀】${a}が偽の陰謀文書を掲げ${b}との同盟を破棄！`,
    description: (a, b) =>
      `${a}の宮廷が自ら捏造した「${b}による暗殺計画書」を突如公開し、自衛を名目に同盟破棄と侵攻を宣言した。見え透いた口実に諸国から非難の声が上がった。`,
    leftLabel: (a) => `${a}の公式布告`,
    leftText: (_a, b) => `「${b}の不穏な陰謀を未然に防ぐため、やむなく剣を抜く。」`,
    rightLabel: (b) => `${b}の反論声明`,
    rightText: (a) => `「筆跡も印璽も偽物だ！ ${a}は侵略のために嘘をでっち上げたのだ！」`,
    betrayerDelta: { politics: -14, culture: -6 },
    victimDelta: { politics: -6, stability: -8 },
  },
  {
    id: 'vassal_incitement',
    kind: 'diplomatic',
    effectLabel: '辺境離反を扇動！',
    tags: ['裏切り', '扇動', '内乱工作'],
    title: (a, b) => `【離反工作発覚】${a}が${b}の辺境諸侯を買収し反乱を扇動！`,
    description: (a, b) =>
      `友好国であるはずの${a}が、密かに大量の金貨と武器を流し込んで${b}の辺境諸侯を離反させたことが発覚。さらに混乱に乗じて${a}軍が国境を越えた。`,
    leftLabel: (a) => `${a}の工作員`,
    leftText: (_a, b) => `「内側から崩せば、${b}の堅固な城壁も紙同然に倒れる。」`,
    rightLabel: (b) => `${b}の治安総監`,
    rightText: (a) => `「反乱軍の武器に${a}の刻印がある！ 盟友が我が国を裂こうとしたのだ！」`,
    betrayerDelta: { politics: -12, economy: -6, military: 6 },
    victimDelta: { stability: -14, politics: -8 },
  },
  {
    id: 'blood_banquet',
    kind: 'diplomatic',
    effectLabel: '血の晩餐事件！',
    tags: ['裏切り', '血の晩餐', '暗殺'],
    title: (a, b) => `【血の晩餐】${a}が和平祝宴の席で${b}使節団を突如襲撃！`,
    description: (a, b) =>
      `同盟更新を祝う豪華な晩餐会の最中、${a}の衛兵が突如として剣を抜き、招かれていた${b}の使節団と高官たちを拘束・襲撃した。前代未聞の蛮行に両国は即座に戦火を交えた。`,
    leftLabel: (a) => `${a}の宮廷強硬派`,
    leftText: () => `「敵の重臣を一網打尽にした。これで相手の指揮系統は麻痺する。」`,
    rightLabel: (b) => `${b}の悲憤の布告`,
    rightText: (a) => `「杯を交わした客人に刃を向けるとは……${a}の名は汚辱とともに永遠に刻まれる！」`,
    betrayerDelta: { politics: -16, culture: -10, military: 6 },
    victimDelta: { politics: -12, stability: -10 },
  },
  {
    id: 'succession_intervention',
    kind: 'diplomatic',
    effectLabel: '王位継承へ武力介入！',
    tags: ['裏切り', '継承介入', '傀儡工作'],
    title: (a, b) => `【傀儡擁立の野望】${a}が${b}の政争に乗じ武力介入を強行！`,
    description: (a, b) =>
      `${b}の指導部交代に伴う僅かな揺らぎを見逃さず、${a}は親${a}派の傀儡政権を据えるため同盟を反故にして軍を送り込んだ。`,
    leftLabel: (a) => `${a}の宮廷声明`,
    leftText: (_a, b) => `「${b}の秩序を守るため、我が国が正統な後継者を擁立する。」`,
    rightLabel: (b) => `${b}の議会宣言`,
    rightText: (a) => `「内政干渉どころか露骨な併合狙いだ！ ${a}の野心を打ち砕け！」`,
    betrayerDelta: { politics: -10, military: 5 },
    victimDelta: { politics: -10, stability: -10 },
  },
  {
    id: 'mine_and_leyline_seizure',
    kind: 'diplomatic',
    effectLabel: '共同鉱脈を武力独占！',
    tags: ['裏切り', '資源強奪', '竜脈独占'],
    title: (a, b) => `【資源の裏切り】${a}が${b}と共同管理の鉱脈・竜脈を武力独占！`,
    description: (a, b) =>
      `国境地帯で両国が折半していた豊かな鉱脈と魔力脈を、${a}が突如として軍を派遣し単独占拠した。抗議する${b}の技師団は追放され、資源争奪戦が勃発した。`,
    leftLabel: (a) => `${a}の資源庁`,
    leftText: () => `「この富を他国と分け合う必要はない。すべて我が国の繁栄に充てる。」`,
    rightLabel: (b) => `${b}の鉱山技師団`,
    rightText: (a) => `「共同採掘の契約書を目の前で破り捨てるとは、${a}は信義を忘れたか！」`,
    betrayerDelta: { politics: -10, economy: 12 },
    victimDelta: { economy: -12, stability: -6 },
  },
  {
    id: 'tariff_blockade',
    kind: 'diplomatic',
    effectLabel: '経済封鎖と宣戦！',
    tags: ['裏切り', '経済封鎖', '通商戦争'],
    title: (a, b) => `【突如の経済封鎖】${a}が${b}への関税封鎖と国境閉鎖を強行！`,
    description: (a, b) =>
      `同盟国の生命線である交易路と港湾を${a}が突如封鎖し、莫大な通行税と領土割譲を要求した。屈辱的な最後通牒を拒否した${b}との間で激しい戦乱が始まった。`,
    leftLabel: (a) => `${a}の通商評議会`,
    leftText: () => `「兵糧と物資を握っているのはこちらだ。膝を屈するほかあるまい。」`,
    rightLabel: (b) => `${b}の首相`,
    rightText: (a) => `「盟友の喉元を絞め上げるような卑劣な脅迫に、我が国は屈しない！」`,
    betrayerDelta: { politics: -10, economy: 8 },
    victimDelta: { economy: -12, stability: -6 },
  },
  {
    id: 'counterfeit_currency',
    kind: 'diplomatic',
    effectLabel: '偽造通貨工作！',
    tags: ['裏切り', '経済破壊', '偽造通貨'],
    title: (a, b) => `【経済謀略】${a}による${b}通貨の大量偽造が発覚し同盟崩壊！`,
    description: (a, b) =>
      `${b}国内で急激な物価高騰を引き起こしていた精巧な偽造貨幣の製造元が、同盟国${a}の国営造幣所であることが発覚。激怒した${b}と${a}の間で戦端が開かれた。`,
    leftLabel: (a) => `${a}の秘密財務局`,
    leftText: (_a, b) => `「戦わずして${b}の経済を瓦解させる完璧な策のはずだった……」`,
    rightLabel: (b) => `${b}の中央銀行`,
    rightText: (a) => `「友好国の仮面を被って我が国の市場を破壊しようとした${a}を断じて許さぬ！」`,
    betrayerDelta: { politics: -14, economy: 6 },
    victimDelta: { economy: -14, stability: -8 },
  },
  {
    id: 'envoy_hostage',
    kind: 'diplomatic',
    effectLabel: '親善使節を拘束！',
    tags: ['裏切り', '使節拘束', '人質外交'],
    title: (a, b) => `【外交の禁忌】${a}が${b}の親善使節団を人質に取り領土を要求！`,
    description: (a, b) =>
      `外交特権を無視し、${a}が首都に滞在していた${b}の親善使節団を突如幽閉。国境地帯の割譲を迫る暴挙に対し、${b}は使節奪還を掲げて出陣した。`,
    leftLabel: (a) => `${a}の宮廷布告`,
    leftText: () => `「使節の命が惜しければ、速やかに国境の城を明け渡すがよい。」`,
    rightLabel: (b) => `${b}の救出軍`,
    rightText: (a) => `「使節を人質に取るなど文明国の所業ではない！ ${a}へ鉄槌を下す！」`,
    betrayerDelta: { politics: -16, culture: -8 },
    victimDelta: { politics: -6, stability: -8 },
  },

  // ============================================================================
  // 3. 奸臣・占い師・黒幕のそそのかしによる背信と周辺被害（10パターン）
  // ============================================================================
  {
    id: 'evil_minister_slander',
    kind: 'manipulated',
    effectLabel: '奸臣の讒言で暴走！',
    tags: ['裏切り', '奸臣', '讒言', '周辺被害'],
    title: (a, b) => `【奸臣の讒言】邪悪な側近にそそのかされた${a}の指導者が${b}へ侵攻！`,
    description: (a, b, bystanders) =>
      `${a}のトップが邪悪な側近（奸臣）の巧みな讒言を信じ込み、「${b}が謀反を企てている」と誤認して突如同盟を破棄し出兵。無謀な戦火は${b}のみならず${fmtBystanders(bystanders)}の国境地帯にも深刻な被害を広げた。`,
    leftLabel: (a) => `${a}の奸臣の囁き`,
    leftText: (_a, b) => `「陛下、${b}は表向き笑顔でも裏では玉座を狙っておりますぞ。今すぐ討つべきです！」`,
    rightLabel: (b) => `${b}の悲痛な抗議`,
    rightText: (a) => `「${a}の指導者は奸臣に耳を塞がれてしまったのか……周辺諸国まで巻き込む暴挙だ！」`,
    betrayerDelta: { politics: -16, stability: -10, military: 4 },
    victimDelta: { stability: -10, economy: -8 },
    bystanderDelta: { stability: -6, economy: -6 },
  },
  {
    id: 'false_fortuneteller_oracle',
    kind: 'manipulated',
    effectLabel: '偽占い師の予言で暴走！',
    tags: ['裏切り', '占い師', '偽予言', '周辺被害'],
    title: (a, b) => `【妖言の災い】怪しい占い師に惑わされた${a}が盟友${b}と周辺を攻撃！`,
    description: (a, b, bystanders) =>
      `宮廷に入り込んだ怪しい占い師の「隣国の方角に不吉な凶星あり、焼き払わねば国が滅ぶ」という妖言を${a}の指導者が妄信。突如として${b}へ先制攻撃を命じ、${fmtBystanders(bystanders)}の交易路まで戦火に巻き込まれた。`,
    leftLabel: (a) => `${a}宮廷の怪しい占い師`,
    leftText: () => `「星々が告げております……盟友の都を灰にせねば、大いなる災いが降りかかりましょう。」`,
    rightLabel: (b) => `${b}の老賢者`,
    rightText: (a) => `「占いの戯言で同盟を破り周辺国まで焼くとは、${a}の迷走は目も当てられぬ。」`,
    betrayerDelta: { politics: -14, culture: -8, stability: -10 },
    victimDelta: { stability: -9, economy: -7 },
    bystanderDelta: { stability: -5, economy: -7 },
  },
  {
    id: 'fanatic_priest_crusade',
    kind: 'manipulated',
    effectLabel: '狂信司祭の扇動開戦！',
    tags: ['裏切り', '狂信', '異端討伐', '周辺被害'],
    title: (a, b) => `【狂信の背信】過激な宮廷司祭にそそのかされた${a}が${b}を異端認定し侵攻！`,
    description: (a, b, bystanders) =>
      `狂信的な宮廷司祭に心を操られた${a}の最高指導者が、長年の盟友${b}を突如「異端」と断罪して聖戦を宣言。過激な進軍は${b}だけでなく${fmtBystanders(bystanders)}の聖域や村落にも被害をもたらした。`,
    leftLabel: (a) => `${a}の狂信的司祭`,
    leftText: () => `「妥協は罪なり！ 異教の隣国を浄化せよとの天啓が下ったのだ！」`,
    rightLabel: (b) => `${b}の宗教評議会`,
    rightText: (a) => `「かつて共に祈りを捧げた${a}が、狂信者の口車に乗せられて刃を向けるとは！」`,
    betrayerDelta: { politics: -14, culture: -10, stability: -8 },
    victimDelta: { culture: -8, stability: -10 },
    bystanderDelta: { culture: -5, stability: -6 },
  },
  {
    id: 'dark_court_mage_experiment',
    kind: 'manipulated',
    effectLabel: '闇魔導師の禁忌暴走！',
    tags: ['裏切り', '宮廷魔導師', '禁忌実験', '周辺被害'],
    title: (a, b) => `【禁呪の囁き】闇の宮廷魔導師に唆された${a}が${b}国境で禁忌術式を行使！`,
    description: (a, b, bystanders) =>
      `「無敵の力を授ける」という闇の宮廷魔導師の甘言に乗せられた${a}の指導者が、同盟国${b}との国境地帯で禁忌の魔導兵器実験を強行。暴走した瘴気と衝撃波は${b}と${fmtBystanders(bystanders)}の農地・都市に甚大な被害を与えた。`,
    leftLabel: (a) => `${a}の闇魔導師`,
    leftText: () => `「隣国の領地が少し荒れようと些細なこと。これで陛下は神にも等しい力を得られます。」`,
    rightLabel: (b) => `${b}の被災地報告`,
    rightText: (a) => `「${a}の無謀な禁呪実験で国境の川が濁り、周辺諸国まで被害を受けている！」`,
    betrayerDelta: { politics: -15, stability: -10, military: 6 },
    victimDelta: { stability: -10, economy: -10 },
    bystanderDelta: { stability: -7, economy: -7 },
  },
  {
    id: 'greedy_merchant_cabal',
    kind: 'manipulated',
    effectLabel: '豪商と側近の略奪策謀！',
    tags: ['裏切り', '汚職', '略奪', '周辺被害'],
    title: (a, b) => `【強欲の策謀】豪商と側近に操られた${a}が${b}と周辺国の商路を略奪！`,
    description: (a, b, bystanders) =>
      `莫大な賄賂で${a}の中枢を掌握した強欲な豪商と奸臣が指導者をそそのかし、競合する${b}の商都と交易路への武力略奪を強行。巻き添えとなった${fmtBystanders(bystanders)}の商業網も大打撃を受けた。`,
    leftLabel: (a) => `${a}の暗躍豪商`,
    leftText: () => `「同盟の商都を潰せば、大陸中の相場は我らの思い通りになりますぞ。」`,
    rightLabel: (b) => `${b}の商業会議所`,
    rightText: (a) => `「${a}の指導者は金に目が眩んだ側近の傀儡と化し、大陸の交易を破壊している！」`,
    betrayerDelta: { politics: -14, economy: 8, stability: -10 },
    victimDelta: { economy: -14, stability: -6 },
    bystanderDelta: { economy: -10, stability: -4 },
  },
  {
    id: 'paranoid_purge_betrayal',
    kind: 'manipulated',
    effectLabel: '疑心暗鬼の粛清開戦！',
    tags: ['裏切り', '疑心暗鬼', '粛清', '周辺被害'],
    title: (a, b) => `【偽密書の罠】側近の謀略で疑心暗鬼に陥った${a}トップが${b}へ狂乱の開戦！`,
    description: (a, b, bystanders) =>
      `権力掌握を狙う側近が次々と偽の密告書を差し出した結果、${a}の指導者が深刻な疑心暗鬼に陥り、親同盟派の重臣を粛清した上で${b}へ突如宣戦布告。国境封鎖と略奪が${fmtBystanders(bystanders)}にも波及した。`,
    leftLabel: (a) => `${a}の指導者の独白`,
    leftText: () => `「誰も信じられぬ……盟友も隣国も、皆わしを陥れようとしているのだ！」`,
    rightLabel: (b) => `${b}の亡命外交官`,
    rightText: (a) => `「良識ある重臣たちが粛清され、${a}は側近の嘘に踊る暴走国家となってしまった。」`,
    betrayerDelta: { politics: -18, stability: -12 },
    victimDelta: { stability: -8, military: -6 },
    bystanderDelta: { stability: -6, politics: -4 },
  },
  {
    id: 'shadow_puppet_master',
    kind: 'manipulated',
    effectLabel: '影の黒幕による侵略！',
    tags: ['裏切り', '黒幕', '宮廷陰謀', '周辺被害'],
    title: (a, b) => `【宮廷の黒幕】影の操り手に籠絡された${a}指導者が${b}と周囲へ無謀な侵略！`,
    description: (a, b, bystanders) =>
      `宮廷の奥で実権を握った正体不明の黒幕に完全に籠絡された${a}の指導者が、国庫を傾けて${b}への全面侵攻を命令。無秩序な軍勢は${fmtBystanders(bystanders)}の辺境領土にまで押し寄せ混乱を広げた。`,
    leftLabel: (a) => `${a}宮廷の黒幕`,
    leftText: () => `「玉座の主が頷くだけで、幾万の兵が動く。実に愉快な盤面だ。」`,
    rightLabel: (b) => `${b}の諜報報告`,
    rightText: (a) => `「${a}の不可解な背信の裏には、宮廷を操る冷酷な黒幕の存在がある。」`,
    betrayerDelta: { politics: -16, economy: -10, stability: -10 },
    victimDelta: { stability: -10, military: -8 },
    bystanderDelta: { stability: -7, economy: -5 },
  },
  {
    id: 'warlord_puppet_ruler',
    kind: 'manipulated',
    effectLabel: '奸将に祭り上げられ開戦！',
    tags: ['裏切り', '軍閥', '奸将', '周辺被害'],
    title: (a, b) => `【軍閥の暴走】野心家の将軍にそそのかされた${a}が${b}との平和条約を破り周辺を蹂躙！`,
    description: (a, b, bystanders) =>
      `戦功による出世を目論む軍閥の野心家（奸将）に祭り上げられた${a}の指導者が、盟友${b}との平和条約を一方的に破棄。暴走した軍勢は${b}国境を突破し${fmtBystanders(bystanders)}の農村にも戦禍を広げた。`,
    leftLabel: (a) => `${a}の野心家将軍`,
    leftText: () => `「平和な時代では軍の威信が錆びつく。今こそ華々しい大勝を陛下に捧げましょう！」`,
    rightLabel: (b) => `${b}の防衛司令官`,
    rightText: (a) => `「軍閥の私欲のために同盟と地域の平和を焼き払うとは、${a}の罪は重い！」`,
    betrayerDelta: { politics: -14, stability: -8, military: 8 },
    victimDelta: { military: -8, stability: -9 },
    bystanderDelta: { stability: -6, economy: -6 },
  },
  {
    id: 'mysterious_foreign_advisor',
    kind: 'manipulated',
    effectLabel: '謎の顧問の謀略破壊！',
    tags: ['裏切り', '異邦顧問', '水源破壊', '周辺被害'],
    title: (a, b) => `【謎の顧問の囁き】異邦の顧問に従った${a}が${b}の水源と聖域を破壊し開戦！`,
    description: (a, b, bystanders) =>
      `どこからともなく現れ${a}の指導者の寵愛を得た謎の顧問の助言により、${a}軍が同盟国${b}と共有する大河の堰と聖域を突如破壊。下流の${b}のみならず${fmtBystanders(bystanders)}の農地まで渇水と混乱に陥った。`,
    leftLabel: (a) => `${a}の謎の顧問`,
    leftText: () => `「水を制する者が大陸を制す。同盟などという紙切れに縛られる必要はありません。」`,
    rightLabel: (b) => `${b}の治水長官`,
    rightText: (a) => `「大河の堰を壊せば周辺諸国まで飢えることを知らぬのか！ ${a}の暴挙を止めねば！」`,
    betrayerDelta: { politics: -16, culture: -8, stability: -8 },
    victimDelta: { economy: -12, stability: -10 },
    bystanderDelta: { economy: -8, stability: -7 },
  },
  {
    id: 'false_prophet_hegemony',
    kind: 'manipulated',
    effectLabel: '偽預言者の覇権妄執！',
    tags: ['裏切り', '偽預言者', '覇権妄執', '周辺被害'],
    title: (a, b) => `【偽預言の狂気】偽預言者に心酔した${a}指導者が${b}と周辺都市へ奇襲！`,
    description: (a, b, bystanders) =>
      `「大陸を血で統一すれば不滅の黄金期が訪れる」と説く偽預言者に心酔した${a}の指導者が、盟友${b}の首都圏へ突如奇襲を敢行。狂気じみた遠征は${fmtBystanders(bystanders)}にも難民と戦乱の波を押し広げた。`,
    leftLabel: (a) => `${a}の偽預言者`,
    leftText: () => `「旧き盟約を焼き尽くせ！ 灰の向こうにこそ永遠の玉座が現れるのだ！」`,
    rightLabel: (b) => `${b}の年代記作者`,
    rightText: (a) => `「一人の偽預言者の言葉が${a}を狂わせ、周辺の国々まで深い傷を負うこととなった。」`,
    betrayerDelta: { politics: -16, stability: -12, military: 6 },
    victimDelta: { stability: -11, military: -7 },
    bystanderDelta: { stability: -7, economy: -5 },
  },
];
