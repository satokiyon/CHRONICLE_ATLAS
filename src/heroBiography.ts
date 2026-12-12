import { getGreatPersonClassLabel } from './civData';
import { BookChapter, DiplomacyState, HeroBookStyle, HeroRoleCategory, Nation } from './types';

export const HERO_BOOK_STYLE_LABELS: Record<HeroBookStyle, string> = {
  classic: '王道年代記',
  humor: '滑稽譚・ユーモア',
  horror: '怪異譚・ホラー',
  riddle: '謎掛けの書',
  tall_tale: 'ほら話・大法螺',
  archaic: '古語・実録調',
  bullet_list: '箇条書き記録',
  diary: '本人の日記・手記',
  disciple: '弟子の手記',
  historian: '後世の歴史家の検証',
  cryptic: '謎の言語・解読断片',
};

export const HERO_BOOK_STYLE_ORNAMENTS: Record<HeroBookStyle, string> = {
  classic: 'CHRONICLE BIOGRAPHY',
  humor: 'COMEDIC FOLIO',
  horror: 'FORBIDDEN ARCHIVE',
  riddle: 'CODEX OF RIDDLES',
  tall_tale: 'TALL TALES & BOASTS',
  archaic: 'CLASSICAL ANNALS',
  bullet_list: 'ITEMIZED DOSSIER',
  diary: 'PERSONAL DIARY',
  disciple: 'DISCIPLE MEMOIR',
  historian: 'HISTORICAL CRITIQUE',
  cryptic: 'UNDECIPHERED FRAGMENT',
};

const STYLE_WEIGHTS: Array<{ style: HeroBookStyle; weight: number }> = [
  { style: 'classic', weight: 1.0 },
  { style: 'humor', weight: 1.1 },
  { style: 'horror', weight: 1.0 },
  { style: 'riddle', weight: 1.0 },
  { style: 'tall_tale', weight: 1.05 },
  { style: 'archaic', weight: 1.0 },
  { style: 'bullet_list', weight: 1.0 },
  { style: 'diary', weight: 1.1 },
  { style: 'disciple', weight: 1.05 },
  { style: 'historian', weight: 1.0 },
  { style: 'cryptic', weight: 0.95 },
];

function pickOne<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function pickHeroBookStyle(rng: () => number): HeroBookStyle {
  const total = STYLE_WEIGHTS.reduce((sum, item) => sum + item.weight, 0);
  let r = rng() * total;
  for (const item of STYLE_WEIGHTS) {
    r -= item.weight;
    if (r <= 0) return item.style;
  }
  return 'classic';
}

export interface HeroBioContext {
  name: string;
  title: string;
  role: string;
  nationName: string;
  rivalName: string;
  curYear: number;
  isMythicDawn?: boolean;
  isMiracle?: boolean;
}

export function generateHeroBookTitle(
  style: HeroBookStyle,
  ctx: Pick<HeroBioContext, 'name' | 'title' | 'role' | 'isMythicDawn' | 'isMiracle'>,
  rng: () => number
): string {
  const { name, title, role, isMythicDawn, isMiracle } = ctx;
  if (isMiracle && style === 'classic') {
    return pickOne(
      [`神寵伝『${title} ${name}』`, `${name}神寵実録`, `天啓の書『${name}降臨記』`],
      rng
    );
  }
  switch (style) {
    case 'classic': {
      const classLabel = getGreatPersonClassLabel(role);
      const prefixes = isMythicDawn
        ? ['口承神話', '始祖伝承', '焚き火の謡', '古伝']
        : [`${classLabel}伝`, '偉人伝', '秘録', '列伝', '年代記'];
      return `${pickOne(prefixes, rng)}『${title} ${name}』`;
    }
    case 'humor':
      return pickOne(
        [
          `滑稽伝『${title}・${name}の珍道中』`,
          `爆笑奇譚『${name}、またやらかす』`,
          `酔いどれ酒場の語り草『${name}のドタバタ記』`,
          `宮廷裏話『真面目な顔して変なことする${role}・${name}』`,
        ],
        rng
      );
    case 'horror':
      return pickOne(
        [
          `禁書『${name}怪異見聞録』`,
          `閲覧注意『${title}の影を見た者たち』`,
          `封印文書『${name}の足音が聞こえる夜』`,
          `呪われた写本『${name}と七つの不審』`,
        ],
        rng
      );
    case 'riddle':
      return pickOne(
        [
          `謎書『${title}の三つの問い』`,
          `判じ物草紙『${name}を解く者へ』`,
          `暗号遊戯録『${name}のなぞなぞ伝記』`,
          `問答秘本『誰が${name}の名を知るか』`,
        ],
        rng
      );
    case 'tall_tale':
      return pickOne(
        [
          `大法螺双紙『天下無双・${name}の真実（自称）』`,
          `誇張極まる『${name}、大陸を片手で持ち上げる』`,
          `嘘か誠か『${title}の盛りに盛った武勇伝』`,
          `法螺吹き酒場全集『${name}は三度太陽を殴った』`,
        ],
        rng
      );
    case 'archaic':
      return pickOne(
        [
          `『${name}公実録』`,
          `『${title}本紀・並に遺訓』`,
          `『古記・${name}卿事蹟抄』`,
          `『正史外伝・${name}伝』`,
        ],
        rng
      );
    case 'bullet_list':
      return pickOne(
        [
          `『${name}関係事項抜粋（箇条書）』`,
          `『要覧：${role}・${name}に関する調査メモ』`,
          `『王立書庫・${name}要点一覧』`,
          `『三行でわかる（かもしれない）${name}年譜』`,
        ],
        rng
      );
    case 'diary':
      return pickOne(
        [
          `『${name}私記・日々の備忘録』`,
          `『押入れから見つかった${name}の雑記帳』`,
          `『${title}のぼやき日記』`,
          `『旅の合間に書いた${name}の個人手記』`,
        ],
        rng
      );
    case 'disciple':
      return pickOne(
        [
          `『師匠${name}に振り回された記録』`,
          `『一番弟子の胃痛日記・${name}様随行記』`,
          `『わが師${title}の知られざる素顔』`,
          `『後始末係から見た${name}伝』`,
        ],
        rng
      );
    case 'historian':
      return pickOne(
        [
          `『再検証：${name}は本当に実在したのか』`,
          `『史料批判・${title}伝説の虚実』`,
          `『後世史家による${name}再評価論文集』`,
          `『近代歴史学講座：${name}神話を解剖する』`,
        ],
        rng
      );
    case 'cryptic':
      return pickOne(
        [
          `未解読写本『◈${name}◈断章』`,
          `異言古文書『⍉ ${name} ⍉ 訳注付き』`,
          `謎の石板群『${title}・解読途上録』`,
          `失われた言語の断片『※${name}関係文書』`,
        ],
        rng
      );
  }
}

export function generateOpeningChapter(
  style: HeroBookStyle,
  ctx: HeroBioContext,
  rng: () => number,
  episodeOverride?: string
): BookChapter {
  const { name, title, role, nationName, rivalName, curYear, isMythicDawn, isMiracle } = ctx;
  const rivalFootnote = generateRivalFootnote('opening', ctx, rng);

  if (episodeOverride) {
    return {
      year: curYear,
      chapterTitle: isMythicDawn ? '第一章：神話の始まり' : '第一章：伝説の幕開け',
      prose: episodeOverride,
      rivalFootnote,
    };
  }

  if (style === 'classic') {
    const roleEpisodeMap: Record<string, string> = {
      剣聖: `紀元${curYear}年、${nationName}の危機にただ一本の白銀の剣で立ち塞がり、${rivalName}の精鋭百騎を三息で無力化したと伝えられる。剣閃の風圧だけで城門の旗が裂けたという逸話は、いまも酒場の語り草である。`,
      錬金術師: `紀元${curYear}年、${nationName}の地下工房に七日間籠もり、ついに大河の砂鉄から「不滅の黄金合金」を精製した異端の天才。実験のたびに空が七色に光ったため、隣国${rivalName}は秘密兵器と誤認し一時停戦を申し出たという。`,
      革命家: `紀元${curYear}年、${nationName}の広場に立ち、わずか三十分の演説で旧来の特権制度を覆した変革の旗手。その夜、街じゅうの鐘が一斉に鳴り響き、新しい時代の憲章が羊皮紙に刻まれたと記録されている。`,
      量子魔導師: `紀元${curYear}年、${nationName}の観測尖塔にて魔法陣と量子数式を統合し、複数の未来を同時に覗き見た希代の魔導学者。敵国${rivalName}の砲撃を「当たらなかった世界線」へ書き換えたという誇張された伝説が残る。`,
      稀代の軍師: `紀元${curYear}年、兵力差五倍の絶望的な戦局において、一滴の血も流さず偽の狼煙と川霧だけで${rivalName}の大軍を撤退させた鬼才。以後、その兵法書は五百年以上にわたり諸国の必読書となった。`,
      予言者: `紀元${curYear}年、日食の夜に${nationName}の玉座の前で三つの大予言を記し、そのすべてが寸分違わず的中したことで大陸全土を震撼させた。記された星図の余白には、さらに千年先の謎めいた一節が残されている。`,
      進化の先駆者: `紀元${curYear}年、${nationName}の辺境で新種生態系との共生法を確立し、人類と自然の境界を塗り替えた先覚者。その研究は後世の生命工学と環境思想の礎となった。`,
      哲学者: `紀元${curYear}年、戦火の絶えぬ大陸に向けて『万民理性の書』を著し、王侯から市民まであらゆる階層に衝撃を与えた思想家。論敵であった${rivalName}の学者すら、密かにその写本を枕元に置いていたという。`,
    };
    const prose = isMiracle
      ? `紀元${curYear}年、天より降り注いだ黄金の光のもと、${nationName}に「${title}」と称される${role}・${name}が現れた。民衆はこれを神の奇跡と讃え、新たな時代の幕開けを確信したという。`
      : roleEpisodeMap[role] ??
        (isMythicDawn
          ? `紀元${curYear}年、${nationName}の夜空に白銀の流星が尾を曳いた頃、のちに「${title}」と語り継がれる${role}・${name}が現れた。焚き火を囲む語り部たちは「${name}が石槍を掲げると嵐が静まり、森の獣さえ道を譲った」と神話さながらに歌い継いでいる。`
          : `紀元${curYear}年、${nationName}の空に奇妙な彩雲がたなびいた日、後に「${title}」と謳われる${role}・${name}が歴史の表舞台へと現れた。年代記の編纂者たちは口を揃えて「${name}が歩むだけで河の水位が上がり、宮廷の時計が早鐘を打った」と些か大袈裟に記している。`);
    return {
      year: curYear,
      chapterTitle: isMiracle
        ? `序章：奇跡の光と「${title}」の降臨`
        : isMythicDawn
          ? '第一章：神話の始まり'
          : '第一章：伝説の幕開け',
      prose,
      rivalFootnote,
    };
  }

  const templates: Record<Exclude<HeroBookStyle, 'classic'>, Array<{ ch: string; prose: string }>> = {
    humor: [
      {
        ch: '第一幕：靴を片方なくした日から伝説は始まった',
        prose: `紀元${curYear}年、${nationName}に現れた${role}・${name}の最初の偉業は、なんと「朝寝坊して靴を左右ちぐはぐに履いたまま宮廷へ駆け込んだ」ことだった。ところがその奇妙な足音に驚いた${rivalName}の間者が「新種の秘密兵器だ！」と勝手にパニックを起こして自首したため、結果的に国難を救った「${title}」として大真面目に表彰されてしまったのである。`,
      },
      {
        ch: '第一幕：本人だけは「普通に暮らしたい」と言っていた',
        prose: `紀元${curYear}年、${nationName}の片隅で静かに昼寝をしていただけのはずの${name}だが、寝言で呟いた言葉がたまたま国家の難題を解決する名案に聞こえてしまった。以来、何かをくしゃみするたびに周囲が「深遠な啓示だ！」と書き留めるようになり、不本意ながら「${title}」と呼ばれる希代の${role}へ祭り上げられたという。`,
      },
      {
        ch: '第一幕：鍋を焦がして歴史を動かした男（あるいは女）',
        prose: `紀元${curYear}年、${nationName}の市場で買い食いをしていた${name}は、うっかり落とした焼き芋を拾おうと転んだ拍子に、歴史を塗り替える大発見（兼、大騒動）を引き起こした。目撃者たちは「あれは計算し尽くされた${role}の奥義に違いない」と涙ぐんだが、本人はただ「焼き芋がもったいなかった」と語っている。`,
      },
    ],
    horror: [
      {
        ch: '記録壱：影が二つあった日',
        prose: `紀元${curYear}年、${nationName}の霧深い夜に${name}が初めて姿を現したとき、通りの街灯が一斉に青白く揺らいだという。のちに「${title}」と呼ばれるその${role}は常に穏やかに微笑んでいたが、足元の影だけは本人より半拍遅れて動いていたと、当時の衛兵は震える筆致で書き残している。……なお、その衛兵の記録は翌朝には白紙に戻っていた。`,
      },
      {
        ch: '記録壱：誰もその素顔を正確に思い出せない',
        prose: `紀元${curYear}年、${nationName}に突如現れた${role}・${name}。その功績は輝かしいはずなのに、肖像画を描こうとした画家は三人続けて筆を折り、「描いている最中に絵の目がこちらを追った」と証言した。${rivalName}の国境警備兵でさえ、霧の向こうに${name}の名が書かれた旗を見るだけで理由もなく耳鳴りに襲われたという。`,
      },
      {
        ch: '記録壱：時計が止まった刻限',
        prose: `紀元${curYear}年、${name}が${nationName}の都門をくぐった瞬間、街じゅうの時計と水時計がぴたりと止まり、犬が一斉に北の方角へ向かって遠吠えを上げた。人々は${name}を「${title}」と称えて祝宴を開いたが、宴のあとで数えたはずの出席者が、なぜか一人だけ多かったという噂は今も禁句とされている。`,
      },
    ],
    riddle: [
      {
        ch: '第一問：名を呼ばれぬまま国を動かした影',
        prose: `紀元${curYear}年、${nationName}に「${title}」なる${role}が現れたり。ここに一問――「剣を持たずして敵を退け、翼なくして国境を越え、${rivalName}の王の眠りだけを奪い去るものは何ぞや？」\n【ヒント】その者の名は${name}、携えしは知恵と一つの奇策なり。\n（巻末の余白に逆さ文字で「答：${name}の噂話そのもの」と記されている）`,
      },
      {
        ch: '第一問：三つの鍵を持つ旅人',
        prose: `紀元${curYear}年、${nationName}の広場に謎の貼り紙が残された。「朝には無名、昼には${role}、夜には『${title}』と歌われる者。割れば増え、隠せば光り、${rivalName}が恐れるもの――さて、${name}が懐に隠していた宝とは？」\n読者よ、次章をめくる前に考えてみよ。（小さな註：答は「秘密」と「ほんの少しの度胸」なり）`,
      },
      {
        ch: '第一問：鏡の向こうの年代記',
        prose: `紀元${curYear}年、${name}は${nationName}の王侯にこう問いかけた。「水よりも柔らかく、鉄よりも硬く、${name}が一言放てば千の兵より速く走るもの、何だ？」宮廷の賢者が誰も答えられぬうちに、${name}は笑って歴史を動かしたという。\n（※古写本の隅に鉛筆で「答：言葉、あるいは民衆の心」と落書きがある）`,
      },
    ],
    tall_tale: [
      {
        ch: '第一話：生後三日で山を引っ越させた話',
        prose: `諸君、これは一点の曇りもない真実だ！ 紀元${curYear}年、${nationName}に現れた${role}・${name}は、生まれたその日に「日当たりが悪い」と文句を言って裏山を三キロほど北へ押し動かしたという。しかも朝食前に${rivalName}の軍勢十万人（いや、よく数えたら三百万人だった）をくしゃみ一発で吹き飛ばし、「${title}」の異名と金メダル十二個を同時に授与されたのだ！`,
      },
      {
        ch: '第一話：太陽と腕相撲して勝った朝',
        prose: `信じられぬと言う者もいるが、わしの曾祖父の知り合いの馬が見たのだから間違いない。紀元${curYear}年、${nationName}の${name}は朝日が眩しすぎたので梯子で空へ登り、太陽と腕相撲をして三勝零敗で勝ち越した。そのせいでその年は夏が二週間短くなり、困った${rivalName}が慌てて講和を申し込んだというのだから、「${title}」の名は伊達ではない！`,
      },
      {
        ch: '第一話：大河の水をストローで吸い干した伝説',
        prose: `紀元${curYear}年、${nationName}が洪水に見舞われた際、${role}・${name}は竹筒を一本くわえて大河の水をまるごと飲み干し、乾燥した川底に落ちてきた魚を全部塩焼きにして民に振る舞ったという。もっとも、翌日には飲み込んだ水を${rivalName}の方角へ盛大に吹き返して人工の虹を作ったとか。……え？ 話が矛盾している？ 細かいことを気にするな！`,
      },
    ],
    archaic: [
      {
        ch: '巻之一・発端之記',
        prose: `紀元${curYear}年、${nationName}の地に異才出づ。姓は詳らかならざれども、名を${name}と称し、世人これを「${title}」と仰ぎ奉る。職は${role}にして、その器量尋常ならず。然るに隣邦${rivalName}の徒、これを嫉みて流言を放つと雖も、${name}毫も動ぜず。蓋し天のこの地を扶けんがために遣わし給ひし英傑なりと、古老みな涙を垂れて語り継げり。`,
      },
      {
        ch: '巻之一・龍興の兆し',
        prose: `夫れ天下の乱るるや、必ずや奇傑現れてこれを正す。紀元${curYear}年、${nationName}に${name}なる${role}あり。未だ若年なれど眼光を射ること星辰の如く、一言を発すれば万民首を垂れて聴き入る。${rivalName}の使者これを見て大いに畏れ、「此の者、尋常の器にあらず」と密書に認む。嗚呼、実に一世の雄たる「${title}」の幕開けなりけり。`,
      },
    ],
    bullet_list: [
      {
        ch: '【初期調査メモ】人物基本事項',
        prose: `・確認年：紀元${curYear}年\n・所属：${nationName}（役職：${role}）\n・氏名／通称：${name}（異名「${title}」）\n・初動実績：登場直後から周辺勢力（特に${rivalName}）の警戒水準を二段階引き上げる。\n・特記事項：本人のやる気と世間の評価に若干の温度差あり。要継続観察。`,
      },
      {
        ch: '【速報箇条書】新規重要人物ファイル',
        prose: `・紀元${curYear}年、${nationName}にて新規人物「${name}」を登録。\n・区分：${role}／異名：${title}。\n・特徴①：周囲の常識をだいたい三割ほど無視して行動する。\n・特徴②：${rivalName}方面からの苦情書簡が急増中。\n・暫定評価：歴史を動かす確率92％（書記官の勘による）。`,
      },
    ],
    diary: [
      {
        ch: '紀元' + curYear + '年・某月四日（晴れ）',
        prose: `今日から${nationName}の${role}として本格的に動くことになった。周囲が勝手に私を「${title}」などと呼び始めていて正直むず痒い。${rivalName}の連中が国境で何やら騒いでいるらしいが、それより宿舎のスープが薄味すぎる問題の方が深刻だ。明日は胡椒を買いに行こう。あ、ついでに歴史的な仕事も片付けておくか。`,
      },
      {
        ch: '紀元' + curYear + '年・某月十九日（曇りのち小雨）',
        prose: `疲れた。${nationName}の宮廷は階段が多すぎる。${name}として名前が売れ始めたのは嬉しいが、道端でサインを求められるたびに腰が痛む。今日は${rivalName}の動向を睨みつつ大きな計画を一つ通した。みんな大喜びしていたけれど、私はただ早く帰って温かいお茶が飲みたかっただけなのだ。`,
      },
      {
        ch: '紀元' + curYear + '年・某月廿七日（強風）',
        prose: `帽子が川に飛ばされた。最悪だ。拾いに行ったついでに${nationName}の新しい策を思いついてしまったので、とりあえず紙の端にメモしておいた。これを提出したらまた「さすが${title}！」と持ち上げられるのだろう。頼むから誰か、まずは新しい帽子を支給してほしい。`,
      },
    ],
    disciple: [
      {
        ch: '随行記その一：初日から胃が痛い',
        prose: `紀元${curYear}年、私が${nationName}の「${title}」こと${name}師匠に弟子入りした日のことは一生忘れない。面接の第一声が「君、謝罪文を書くのは得意かね？」だったのだ。案の定、その日の夕方には${rivalName}の外交官を激怒させる大仕事をしでかし、私だけが朝までお茶を淹れ続ける羽目になった。……それでも、師匠の背中が妙に格好いいから困る。`,
      },
      {
        ch: '随行記その一：天才の隣は忙しい',
        prose: `世間では${name}師匠を立派な${role}と崇めているが、実態は靴下を片方ずつ失くす変人である。紀元${curYear}年、${nationName}を揺るがす大事業を成し遂げた朝も、師匠は寝癖を直さぬまま登城し、私が必死に櫛を持って追いかけた。歴史書には絶対に書かれないだろうが、あの歴史的瞬間の裏で師匠の襟を直したのは私だ！`,
      },
    ],
    historian: [
      {
        ch: '序論：一次史料から見る実像と虚像',
        prose: `紀元${curYear}年頃に${nationName}で活動したとされる${role}・${name}（通称「${title}」）については、同時代の年代記に著しい誇張が見られる[要出典]。もっとも、${rivalName}側の徴税台帳や国境警備日誌にも「異常な予算増」が記録されている点から、${name}が実在し一定の政治的・社会的衝撃を与えたこと自体は、現代史学においても概ね合意されている。`,
      },
      {
        ch: '序論：複数人同一人物説の検討',
        prose: `紀元${curYear}年の${nationName}史料に突如登場する${name}だが、その活動範囲があまりに広いため、後世の研究者の間では「実は同姓同名の三人組だったのではないか」という仮説も根強い。しかし筆跡鑑定および${rivalName}の外交文書との照合結果を見る限り、どうやら本当に一人の${role}が常識外れの仕事をこなしていた可能性が高い。`,
      },
    ],
    cryptic: [
      {
        ch: '断片Ⅰ：◈⍉⟁（解読率41％）',
        prose: `«Vael-kor ${name} ◈ ᛉ ⟐ thûn-ara ${nationName}…»\n【訳注】紀元${curYear}年頃の石板より転写。「${name}」と読める刻印の周囲に星と河の象形が並び、後世の翻訳者はこれを「${title}」なる${role}の登場記録と推定している。末尾の「⍉⍉${rivalName}⟁」という記号列は呪詛とも祝詞とも解釈が分かれ、学会でも決着がついていない。`,
      },
      {
        ch: '断片Ⅰ：失われた語彙の写本（虫食い多数）',
        prose: `「……[欠損]……ズォル・カ・${name}……[インク滲み]……${nationName}の空が二度鳴った……◈⟁◈……」\n【編者補記】未知の文法で綴られた紀元${curYear}年の羊皮紙断片。解読班の最新の見解では、${role}・${name}が${rivalName}を驚愕させた最初の出来事を記した歌謡の一部とみられるが、三行目の「光る魚が空を歩く」という直訳の意味は依然として不明である。`,
      },
    ],
  };

  const picked = pickOne(templates[style], rng);
  return {
    year: curYear,
    chapterTitle: picked.ch,
    prose: picked.prose,
    rivalFootnote,
  };
}

export function generateMidlifeChapter(
  style: HeroBookStyle,
  ctx: HeroBioContext,
  rng: () => number
): BookChapter {
  const { name, title, role, nationName, rivalName, curYear } = ctx;
  const rivalFootnote = generateRivalFootnote('midlife', ctx, rng);

  if (style === 'classic') {
    const midFeats: Record<string, { ch: string; prose: string }> = {
      英雄: {
        ch: '第二章：百戦錬磨の奇跡',
        prose: `絶体絶命の戦場にて、${name}はただ一騎で敵陣の旗本へ突入したという。史書によればその咆哮は雷鳴をかき消し、味方の士気は一挙に十倍へと跳ね上がったとされる。`,
      },
      天才科学者: {
        ch: '第二章：常識を覆す大発明',
        prose: `三日三晩一睡もせず設計図を引き続けた${name}は、ついに時代を三百年先取りする装置を完成させた。公開実験の日、見物人の誰もが「これは神の御業か」と息を呑んだという。`,
      },
      大魔導師: {
        ch: '第二章：星辰を呼ぶ大儀式',
        prose: `満月の夜、${name}が杖を掲げると、大河の水面すべてが鏡のように静まり返り、星々の光が地上へと降り注いだ。以来、この地の魔力濃度は永久に高まったと伝えられる。`,
      },
    };
    const t = midFeats[role] ?? {
      ch: '第二章：時代を揺るがす傑作',
      prose: `円熟期を迎えた${name}は、${nationName}の歴史を塗り替える渾身の偉業を成し遂げた。その名は国境を越え、旅の吟遊詩人たちによって誇張まじりに大陸全土へ語り広められた。`,
    };
    return {
      year: curYear,
      chapterTitle: t.ch,
      prose: t.prose,
      rivalFootnote,
    };
  }

  const templates: Record<Exclude<HeroBookStyle, 'classic'>, Array<{ ch: string; prose: string }>> = {
    humor: [
      {
        ch: '第二幕：歴史的大勝利（ただし会議に遅刻した）',
        prose: `紀元${curYear}年、${name}は${nationName}の重大局面で渾身の策を披露するはずだったが、道中で野良猫と睨み合って三時間遅刻した。ところが「${name}が来ないのは何か恐ろしい罠に違いない」と深読みした${rivalName}側が勝手に撤退してしまい、結果として一滴の汗もかかずに大金星を挙げたのである。`,
      },
      {
        ch: '第二幕：伝説の傑作と、うっかり壊した花瓶',
        prose: `円熟期を迎えた${name}は紀元${curYear}年、${nationName}に永遠に残る大事業をやり遂げた。祝賀会で国王から褒美を賜った際、感極まって肘で国宝の花瓶を割りかけたが、見事な反射神経で空中でキャッチ。「これぞ${title}の奥義！」と拍手喝采を浴び、誰も冷や汗には気づかなかった。`,
      },
    ],
    horror: [
      {
        ch: '記録弐：誰も見ていないはずの夜会',
        prose: `紀元${curYear}年、${name}は${nationName}を救う大業を成し遂げた。だがその前夜、無人のはずの書庫から「二人分の話し声」が聞こえたという証言が複数残っている。扉を開けたとき中にいたのは${name}ただ一人であり、机の上には誰のものとも知れぬ濡れた手形と、${rivalName}の地図だけが残されていた。`,
      },
      {
        ch: '記録弐：肖像画が増えている',
        prose: `紀元${curYear}年、${name}の名声は絶頂に達した。不思議なことに、${nationName}のどの街へ行っても、いつの間にか壁に「${title}」にそっくりな落書きが増えているという。消しても翌朝には元に戻っており、しかも少しずつ笑顔が深くなっているように見えるのは、果たして気のせいだろうか。`,
      },
    ],
    riddle: [
      {
        ch: '第二問：音もなく崩れた城壁',
        prose: `紀元${curYear}年、円熟の${name}は${nationName}の危機に際し、またしても問いを残した。「叩けば割れ、積めば高く、${rivalName}がどれほど築いても、${name}の一筆で紙のように軽くなるものは何ぞや？」\n【ヒント】石ではない。人の胸の内に築かれるものなり。\n（余白の暗号解読：答は「思い込み」、あるいは「疑心暗鬼」）`,
      },
      {
        ch: '第二問：昼に消え、夜に満ちる器',
        prose: `紀元${curYear}年、${name}は${nationName}の頂点に立った夜、酒杯を掲げて詠んだ。「満たせば軽くなり、空にすれば重くなる。与えても減らず、奪えば腐るもの――我が生涯の傑作とは、まさにこれなり」。\n読者よ、${title}が指し示したものを当てられるか？（註：答は「信頼」または「名声」）`,
      },
    ],
    tall_tale: [
      {
        ch: '第二話：雲を編んで橋を架けた日',
        prose: `紀元${curYear}年、${nationName}に急用ができた${name}は、馬に乗るのが面倒だったので空から積乱雲を三つほど引っ張り下ろし、編み物のように編んで雲の高速道路を作った！ その上を全速力で走ったせいで雷が七百回落ちたが、${name}はそれを全部空き瓶に詰めて${rivalName}へお中元として送りつけたという。いや本当だってば！`,
      },
      {
        ch: '第二話：海を真っ二つに割って落とし物を探した話',
        prose: `円熟期の${name}に不可能はない！ 紀元${curYear}年、海辺で銅貨を一枚落とした${name}は、気合の掛け声ひとつで海を真っ二つに割り、海底から銅貨どころか沈没船の財宝と巨大クジラのサインまで持ち帰った。これを見た${rivalName}の艦隊は驚きのあまり全員で拍手し、その日は休戦になったそうである。`,
      },
    ],
    archaic: [
      {
        ch: '巻之二・中興の大業',
        prose: `星霜移りて紀元${curYear}年、${name}の徳望いよいよ高く、${nationName}の民みなその名を唱ふ。時に国難迫りて朝野騒然たるも、${name}泰然自若として奇策を断行し、一挙に形勢を覆し給へり。${rivalName}の諸将これを聞きて舌を巻き、「${title}ある限り、容易に手出しすべからず」と嘆ぜしと伝ふ。`,
      },
      {
        ch: '巻之二・盛名天下に轟く',
        prose: `紀元${curYear}年、${role}・${name}は畢生の偉業を遂げ、${nationName}の社稷を磐石となせり。その事蹟たるや、古の聖賢にも劣らぬ美談にして、遠く異郷の旅人すら道の辺にてこれを称賛す。功成り名遂げてなお驕らず、ただ静かに大河を望みし姿、まことに後世の鑑と謂ふべし。`,
      },
    ],
    bullet_list: [
      {
        ch: '【中間報告】紀元' + curYear + '年・主要業績アップデート',
        prose: `・紀元${curYear}年、${name}が過去最大規模の偉業を達成。\n・${nationName}国内の支持率：推定120％（集計ミスの可能性あり）。\n・${rivalName}側の反応：公式には「遺憾」、非公式には「勘弁してほしい」。\n・健康状態：やや寝不足だが極めて元気。\n・備考：記念像の建造計画がすでに三件持ち上がっている。`,
      },
      {
        ch: '【業務日誌抜粋】特筆すべき転換点',
        prose: `・日時：紀元${curYear}年（円熟期）\n・実施内容：${role}としての集大成となる大プロジェクトを強行突破。\n・被害状況：書記官のペン先が三十本折れた以外、概ね良好。\n・結果：${nationName}の国威が大幅上昇。「${title}」の異名が定着。`,
      },
    ],
    diary: [
      {
        ch: '紀元' + curYear + '年・某月十一日（快晴）',
        prose: `とんでもない大仕事をやり遂げてしまった。${nationName}中がお祭り騒ぎで、窓の外から私の名前を呼ぶ声がうるさくて昼寝もできない。${rivalName}の連中も今ごろ頭を抱えているだろう。……それにしても、祝賀会の料理に出たチーズが妙に美味しかったな。あとで料理長に作り方を聞きに行こう。`,
      },
      {
        ch: '紀元' + curYear + '年・某月廿三日（雷雨）',
        prose: `歳を取ったせいか、最近やたらと「歴史に名を残す」とか大袈裟なことを言われる。今日やったことも、私に言わせれば「放っておくと後で面倒になりそうだったから今のうちに片付けた」だけなのだが。まあ、${nationName}の皆が笑っているならそれでよしとしよう。腰に湿布を貼って寝る。`,
      },
    ],
    disciple: [
      {
        ch: '随行記その二：また歴史が動いてしまった',
        prose: `紀元${curYear}年、${name}師匠がまたしても常識外れの大業を成し遂げた。おかげで${nationName}の民衆は大熱狂だが、裏方で書類を百枚書き直した私の手首はもう限界である。しかも師匠本人は「ほれ、茶菓子を買ってきたぞ」と涼しい顔。……でも、その茶菓子が私の好物だったから、もう少しだけ付いていこうと思う。`,
      },
      {
        ch: '随行記その二：師匠の伝説はだいたい盛られている',
        prose: `紀元${curYear}年の大偉業について、街の吟遊詩人たちは「${title}が雷を操った」と歌っているが、真実を言おう。あれは師匠が徹夜明けでうっかり火鉢をひっくり返した煙が、たまたま奇跡のように見えただけだ。もっとも、その直後の機転で本当に${rivalName}を出し抜いてしまったのだから、やはり師匠は只者ではない。`,
      },
    ],
    historian: [
      {
        ch: '本論：円熟期の業績と経済的影響',
        prose: `紀元${curYear}年に記録された${name}の代表的業績は、従来の通説では「個人の閃きによる奇跡」と片付けられてきた。しかし近年発見された${nationName}の会計簿を精査すると、周到な物資調達と${rivalName}の動向分析に裏打ちされた極めて合理的な成果であったことが判明している。神話のベールを剥ぐと、むしろ驚異的な実務家の姿が浮かび上がる。`,
      },
      {
        ch: '本論：プロパガンダとしての「' + title + '」像',
        prose: `紀元${curYear}年を境に、${nationName}の公文書における${name}への言及数は約四倍に急増する。これは当時の政権が${rivalName}に対する外交的牽制として「${title}」の威名を意図的に利用した側面も否めない。とはいえ、民衆の私信や落書きにまで敬愛の言葉が溢れている点は、単なる宣伝では説明がつかない現象である。`,
      },
    ],
    cryptic: [
      {
        ch: '断片Ⅱ：⟐◈⍉（解読率58％・注釈多数）',
        prose: `«Khar-zen ${curYear} ⟁ ${name} ◈ lum-veth ${nationName} / ⍉ ${rivalName} ᛉ…»\n【訳注】紀元${curYear}年に対応する暦記号の直後に、強い肯定を示す二重記号「◈◈」が刻まれている。${name}の生涯最大の転機を指すことは確実だが、末尾に添えられた「太陽を二つ飲み込む蛙」の挿絵が比喩なのか実話なのか、研究者の間で激しい論争が続いている。`,
      },
      {
        ch: '断片Ⅱ：青銅板の暗号詩（後半焼損）',
        prose: `「……[判読不能]……${title}の御手、三度振るわれ……⟁⍉⟁……${rivalName}の塔は沈黙せり……[以下七行、既知のどの言語とも一致せず]……」\n【編者注】紀元${curYear}年頃に鋳造された青銅板より。なぜか紙ではなく金属に刻まれており、当時の人々が${name}のこの偉業だけは千年先まで消えてほしくないと願った形跡がうかがえる。`,
      },
    ],
  };

  const picked = pickOne(templates[style], rng);
  return {
    year: curYear,
    chapterTitle: picked.ch,
    prose: picked.prose,
    rivalFootnote,
  };
}

export function generateFinalChapter(
  style: HeroBookStyle,
  ctx: HeroBioContext,
  rng: () => number
): BookChapter {
  const { name, title, role, nationName, rivalName, curYear } = ctx;
  const rivalFootnote = generateRivalFootnote('final', ctx, rng);

  if (style === 'classic') {
    return {
      year: curYear,
      chapterTitle: `終章：星へと還りし「${title}」`,
      prose: `紀元${curYear}年、${name}は静かにその生涯を閉じた。葬列は${nationName}の大通りを三日三晩埋め尽くし、空には季節外れの流星が流れたと語り継がれる。その遺志は今も書物と歌の中に生き続けている。`,
      rivalFootnote,
    };
  }

  const templates: Record<Exclude<HeroBookStyle, 'classic'>, Array<{ ch: string; prose: string }>> = {
    humor: [
      {
        ch: '大団円：最期の言葉は「明日の昼は何だっけ」',
        prose: `紀元${curYear}年、${name}は多くの民に惜しまれながら大往生を遂げた。歴史家たちは感動的な遺言を期待して枕元に詰めかけたが、${title}が最期に絞り出した言葉は「そういえば、隣の家の鍋、まだ返してないや」だったという。${nationName}の人々は泣きながら笑い、立派な鍋の彫刻を墓石の横に添えた。`,
      },
      {
        ch: '大団円：伝説の引退と謎の麺屋台',
        prose: `紀元${curYear}年、${name}は表舞台から静かに去り、その生涯を閉じた――と公式記録にはある。だが${nationName}の港町では「どう見ても${name}そっくりの老人が、引退後にこっそり屋台で絶品スープを売っていた」という目撃談が絶えない。本当だとすれば、実に${name}らしい幕引きである。`,
      },
    ],
    horror: [
      {
        ch: '最終記録：空だった棺',
        prose: `紀元${curYear}年、${name}の葬儀が${nationName}で厳粛に執り行われた。しかし埋葬の直前、運搬人たちは「棺が異様に軽い」ことに気づいたという。蓋を開けた者は誰もいないが、その夜から${nationName}と${rivalName}の国境沿いでは、霧の深い晩に決まって${role}の足音が聞こえるようになったと伝えられる。`,
      },
      {
        ch: '最終記録：名前だけが残った部屋',
        prose: `紀元${curYear}年、${name}は静かに息を引き取った。遺品を整理した役人によれば、書斎の鏡には内側から指で書いたような「また会おう」の文字が曇りとなって浮かび上がっていたという。拭いても拭いても消えないその鏡は、現在も王立書庫の奥深くに布を掛けて安置されている。`,
      },
    ],
    riddle: [
      {
        ch: '最終問：星図に隠された眠りの場所',
        prose: `紀元${curYear}年、${name}はこの世を去る間際、最後にして最大の謎を遺した。「我が生涯は閉じたり。されど『終われば始まり、消えれば光り、忘れた頃に名を呼ばれるもの』の内に我は在り。見つけし者へ、我が知恵を譲らん」\n――${nationName}の民は今もその答えを探している。（巻末の小さな註：答は「物語」、あるいは「星」）`,
      },
      {
        ch: '最終問：白紙の遺言書',
        prose: `紀元${curYear}年、${title}・${name}が遺した封筒を開けると、中にはただ一行だけ記されていた。「読めば減らず、綴じれば開く。${name}が最も愛したものは何だ？」\n葬列の誰もが首を傾げたが、${nationName}の子どもが一人だけ笑顔で「この本のことだよ！」と答えたという。`,
      },
    ],
    tall_tale: [
      {
        ch: '最終話：彗星に飛び乗って宇宙旅行へ',
        prose: `いいか、${name}は死んだわけじゃない！ 紀元${curYear}年、地上の仕事に飽きた${name}は、たまたま通りかかった大彗星の尻尾にひょいと飛び乗り、「ちょっと銀河の向こうで茶を飲んでくるわ」と言い残して空の彼方へ去っていったのだ！ 証拠に、今でも流れ星が落ちる夜は空から${name}の高笑いが聞こえる……ような気がする！`,
      },
      {
        ch: '最終話：死神と三日間将棋を指した末に',
        prose: `紀元${curYear}年、ついに迎えに来た死神を前に、${name}は「勝負に勝ったら付いていく」と将棋を挑み、なんと三日三晩で百連勝したという。泣きついた死神に同情した${title}は「まあ、そろそろ次の世界も見てみたいし」と自分から歩いて旅立ったそうだ。まったく、最後まで規格外の大法螺……いや、実話である！`,
      },
    ],
    archaic: [
      {
        ch: '終巻・巨星墜つ',
        prose: `紀元${curYear}年、${name}公ついに天寿を全うし、静かに瞑目し給ふ。訃報${nationName}の四方に伝はるや、市井の民みな業を止めて慟哭し、大河の水さえその日は緩やかに流れしと云ふ。嗚呼、人は去れども功業は朽ちず。「${title}」の芳名、万世の後に至るまで星辰と共に輝かん。`,
      },
      {
        ch: '終巻・遺徳の記',
        prose: `紀元${curYear}年、希代の${role}・${name}逝く。享年いづれも惜しまざるはなし。臨終の床にて「我が身は土に還るとも、${nationName}の灯火は絶やすべからず」と遺訓を垂れ、微笑を浮かべて旅立ち給へり。後人その徳を慕ひ、毎年この日を以て書を紐解くを常とす。`,
      },
    ],
    bullet_list: [
      {
        ch: '【最終記録】人物ファイル完了通知',
        prose: `・没年：紀元${curYear}年\n・死因：天寿（あるいは伝説への昇華）\n・葬儀規模：${nationName}史上最大級（参列者多数により交通規制実施）\n・遺品整理結果：未完成のメモ山積み、${rivalName}からの謎の感謝状1通\n・総評：代替不可能な人材。本ファイルを永久保存書庫へ移管する。`,
      },
      {
        ch: '【閉鎖メモ】' + name + '案件クローズ',
        prose: `・紀元${curYear}年をもって${role}・${name}の活動記録を終了。\n・累計功績：多数（数え切れないため省略）。\n・後世への影響：極めて大。\n・残課題：弟子および後継者たちの暴走をどう止めるか。`,
      },
    ],
    diary: [
      {
        ch: '紀元' + curYear + '年・最後の日記',
        prose: `ペンを持つ手がずいぶん重くなった。思えば${nationName}でずいぶん騒がしい人生を送ったものだ。「${title}」だなんて大層な呼び名も、今となっては悪くない気もする。${rivalName}のあいつらとも、もう少し気楽に酒でも飲めたら面白かったのに。さて、少し目を閉じよう。明日は晴れるといいな。\n（――日記はここで途切れている。余白には穏やかな筆跡で花丸が一つ描かれていた）`,
      },
      {
        ch: '紀元' + curYear + '年・某日（書きかけの頁）',
        prose: `窓から大河の風が吹き込んで心地よい。やりたいことはだいたいやったし、言い残すことももうない。ただ一つ、書庫の三段目に隠しておいたお菓子のことだけは誰かに伝えておくべきか……いや、見つけた者の運ということにしよう。さらば、愛しき${nationName}よ。`,
      },
    ],
    disciple: [
      {
        ch: '随行記・最終回：ようやく休めるはずだったのに',
        prose: `紀元${curYear}年、${name}師匠が旅立たれた。「これでやっと無茶振りから解放されて休めるぞ」と強がってみたのに、師匠の空っぽの椅子を見た瞬間、涙が止まらなくなってしまった。机の上には「今までありがとう、謝罪文はもう書かなくていいぞ」と下手な字の置き手紙。……最後までずるい師匠である。`,
      },
      {
        ch: '随行記・最終回：私が語り継ぐ番',
        prose: `紀元${curYear}年、${nationName}の誰もが「${title}」の死を悼んでいる。だが世間の人々は、師匠がどれほど不器用で、どれほど優しかったかを知らない。だから私がこの手記を書き残すことにした。立派な英雄伝より、ちょっと抜けていて人間くさい本当の${name}師匠を、百年先の人にも笑って覚えていてほしいから。`,
      },
    ],
    historian: [
      {
        ch: '結論：十四か所の「伝・' + name + 'の墓」を巡って',
        prose: `紀元${curYear}年に没したとされる${name}だが、現在${nationName}および旧${rivalName}領内には実に十四か所もの「${name}の墓」が存在し、それぞれが観光資源として正統性を主張している。実際の埋葬地は特定できていないものの、これほど多くの地域が${name}の記憶を奪い合った事実そのものが、その歴史的偉大さの何よりの証明と言えよう。`,
      },
      {
        ch: '結論：後世における再評価と遺産',
        prose: `紀元${curYear}年の${name}の死去は、${nationName}における一つの時代の終焉を画した。同時代人は「${title}」を神格化したが、現代の視点から見れば、真に評価すべきは個人の超人的な武勇ではなく、後継者たちが歩める制度と文化の道筋を遺した点にある。本書はその実像に迫るささやかな試みである。`,
      },
    ],
    cryptic: [
      {
        ch: '最終断片：◈⍉⟐……（解読不能）',
        prose: `«Sol-eth ${curYear} ◈ ${name} ⟐⟐⟐ vael-noor… [以下、螺旋状の未知記号が三頁続く]»\n【訳注】紀元${curYear}年の日付記号の後、文体が突如として極めて静謐な韻文調へと変化する。「${name}は星と河の境へ渡った」とも「ただ眠りについただけ」とも訳せるが、最終行の記号「✦」だけは、どの国の言語学者も「ありがとう」に相当する祝詞だと結論づけている。`,
      },
      {
        ch: '最終断片：封印された結語',
        prose: `「……${name}……⍉……${nationName}……◈……[ここで羊皮紙が綺麗に裁断されている]」\n【編者補記】紀元${curYear}年、${title}の生涯の終わりを記したとみられる断片。不思議なことに、切り取られたはずの後半部分を透かして見ると、微かな金粉で「また次の五千年に」と読めるような模様が浮かび上がるという報告もある。`,
      },
    ],
  };

  const picked = pickOne(templates[style], rng);
  return {
    year: curYear,
    chapterTitle: picked.ch,
    prose: picked.prose,
    rivalFootnote,
  };
}

export function generateMiracleChapter(
  style: HeroBookStyle,
  ctx: HeroBioContext,
  miracleTitle: string,
  miracleDesc: string,
  rng: () => number
): BookChapter {
  const { name, nationName, curYear } = ctx;
  const rivalFootnote = generateRivalFootnote('miracle', ctx, rng);

  const proseByStyle: Record<HeroBookStyle, string> = {
    classic: `紀元${curYear}年、天より降りた神の奇跡が${name}に宿った。${miracleDesc} この出来事は${nationName}の年代記に黄金の文字で記され、後世まで語り継がれることとなった。`,
    humor: `紀元${curYear}年、なんと空から正真正銘の神の奇跡が降ってきた！ ${miracleDesc} 本人は「いや、普通に頼んでないんだけど！？」と慌てていたが、ありがたく恩恵だけはしっかり頂戴したらしい。`,
    horror: `紀元${curYear}年、説明のつかない黄金の光が${name}を包んだ。${miracleDesc} 目撃者たちは歓喜の涙を流したが、光の中心にいた${name}の瞳だけは、まるで天上の何者かと無言で契約を交わしたかのように冷たく澄んでいたという。`,
    riddle: `紀元${curYear}年、天より一つの答えなき奇跡が舞い降りた。${miracleDesc} 【問】見えぬ手が差し伸べ、祈らぬ者すら救う光とは何ぞや？（註：${name}は笑って「気まぐれな観測者の贈り物」と答えたという）`,
    tall_tale: `紀元${curYear}年、ついに天界の神々までが${name}のファンになってしまい、わざわざ特上の奇跡を宅配便で届けてきた！ ${miracleDesc} さすがにやりすぎだと天界でも苦情が出たらしいが、${name}は「もっと寄越せ」と笑ったとか！`,
    archaic: `紀元${curYear}年、忽ち天に瑞雲棚引き、神明の加護${name}公に下り給ふ。${miracleDesc} 嗚呼、人智を超えし奇瑞なりと、${nationName}の万民ことごとく地に伏して拝し奉れり。`,
    bullet_list: `・発生年：紀元${curYear}年\n・事象：分類不能の超常現象（「${miracleTitle}」）\n・詳細：${miracleDesc}\n・書記官メモ：因果律の説明を諦め、とりあえず「神の奇跡」として処理した。`,
    diary: `紀元${curYear}年・某日（空が妙に眩しい）\nなんだか急にすごい光に包まれた。${miracleDesc} 世間は「神の奇跡だ！」と大騒ぎだが、私としては誰か空の上から見物している奴がいるような気がして、ちょっと落ち着かない。まあ助かったから礼だけは言っておこう。`,
    disciple: `紀元${curYear}年、師匠の頭上から本物の奇跡が降ってきた。${miracleDesc} ただでさえ規格外な師匠に神様まで味方したら、もう誰にも止められないではないか！ 私の胃薬の消費量がまた倍になりそうである。`,
    historian: `紀元${curYear}年の史料に突如現れる「${miracleTitle}」の記述は極めて異質である。${miracleDesc} 合理的な気象現象や偶然の重なりとして説明しようとする試みもあるが、当時の${nationName}の急激な飛躍を前に、現代史家も首を傾げるばかりである。`,
    cryptic: `«✦✦✦ ${curYear} ◈ ${name} ⟁ [神聖記号・解読不能] ✦✦✦»\n【訳注】${miracleDesc} この箇所だけ文字が金色に発光する特殊な顔料で記されており、翻訳班は「天外からの介入」を示唆する記述とみなしている。`,
  };

  return {
    year: curYear,
    chapterTitle: `神寵の章：${miracleTitle}`,
    prose: proseByStyle[style],
    rivalFootnote,
  };
}

export type RivalNotePhase = 'opening' | 'midlife' | 'final' | 'miracle';

export function generateRivalFootnote(
  phase: RivalNotePhase,
  ctx: Pick<HeroBioContext, 'name' | 'title' | 'role' | 'nationName' | 'rivalName' | 'isMythicDawn'>,
  rng: () => number
): string {
  const { name, title, role, nationName, rivalName, isMythicDawn } = ctx;

  // Phase-specific gems mixed with a huge pool of surprising, varied perspectives!
  const openingSpecific: string[] = [
    `${rivalName}の密偵報告書：「${nationName}に${name}なる厄介な${role}が現れた模様。あちらは『${title}』などと持ち上げているが、どうせ過大評価……いや、ちょっと待て、今すごいことが起きたぞ。」`,
    `${rivalName}の税関職員メモ：「${name}の噂が国境を越えて流入中。関税を掛けられないのが腹立たしい。」`,
    `${rivalName}の宮廷占星術師の言い訳：「我が国の星図には『${nationName}に大した人物は出ない』と出ていたのだ！ ……星の方が間違えたに違いない！」`,
    `${rivalName}の市場の噂話：「聞いたか？ ${nationName}の${name}って人、実は双子で、片方が寝てる間にもう片方が働いてるらしいぜ。」`,
  ];

  const midlifeSpecific: string[] = [
    `${rivalName}の予算会議議事録：「${name}対策費が三年連続で予算を圧迫しております！ 誰かあの${role}に有給休暇を取らせる策はないのですか！」`,
    `${rivalName}の学術院・非公式メモ：「悔しいので${name}の手法を真似してみたら、我が国の実験塔の屋根が吹き飛んだ。当面この件は極秘とする。」`,
    `${rivalName}の将軍の個人日記：「正直に告白しよう。${name}との駆け引きは、どんな宮廷舞踏会より胸が躍る。……この日記は死ぬ前に燃やすこと。」`,
    `${rivalName}の瓦版：「『${title}』の活躍は誇張に違いない！ ……と一面に書いたが、読者から『嘘つけ、格好いいじゃないか』と投書が殺到して困っている。」`,
  ];

  const finalSpecific: string[] = [
    `${rivalName}の宮廷年代記：「ようやくあの厄介な${name}も天に召されたか。これで枕を高くして眠れよう――もっとも、一番の好敵手を失って妙に寂しいのが気に食わぬが。」`,
    `${rivalName}の宿敵だった老将の独白：「${name}よ、先に逝くとはずるいではないか。約束通り、今夜はそちらの方角へ向かって一番高い酒を空けてやろう。」`,
    `${rivalName}の国境観光案内（後世）：「かつてあの伝説の『${title}』が睨みつけた丘！ 今なら記念の焼き菓子セットを好評発売中！」`,
    `${rivalName}の検閲官の退職メモ：「${name}の訃報を聞いて、思わず職場のみんなで黙祷してしまった。敵国の人物なのに、変な時代だったな。」`,
    `${rivalName}の怪談集：「${name}が亡くなったはずの夜、我が国の兵舎の靴が全部${nationName}の方角へ綺麗に揃えられていたという。……冗談だと言ってくれ。」`,
  ];

  const miracleSpecific: string[] = [
    `${rivalName}の外交抗議文：「${nationName}の${name}にだけ神の奇跡が起きるのは明らかなルール違反である！ 我が国にも同等の奇跡を申請したいのだが、窓口はどこだ！」`,
    `${rivalName}の密偵の悲鳴：「報告します！ ${name}が空から謎の光を浴びてパワーアップしました！ もう無理です！ 異動願いを出させてください！」`,
    `${rivalName}の酒場の酔っ払い：「おい、${nationName}の${name}、神様と知り合いらしいぞ。……じゃあ俺たちの神様は今ごろ昼寝でもしてるのか？」`,
  ];

  const mythicSpecific: string[] = [
    `${rivalName}の焚き火の囁き：「${nationName}の${name}は、森の精霊と石投げ勝負して勝ったらしいぞ。本当かよ……いや、あっちの魚がやけに旨いのはそのせいか？」`,
    `${rivalName}の長老のぼやき：「『${title}』だかなんだか知らんが、うちの若者まで${name}の真似をして石槍を振り回し始めた。危ないからやめてほしい。」`,
  ];

  // Rich universal pool of surprising & diverse rival annotations
  const universalPool: string[] = [
    // 1. 渋々の敬意 (Begrudging respect)
    `${rivalName}の戦史編纂官：「腹立たしいことこの上ないが、${name}の腕前だけは本物だ。敵に回したくない人物ランキング堂々の第一位である。」`,
    // 2. 些細な難癖 (Petty complaints)
    `${rivalName}の宮廷評論：「${name}の功績？ まあ大したものかもしれないが、マントの色が派手すぎるし、字が妙に丸っこくて威厳がない！ そこは減点だ！」`,
    `${rivalName}の儀典長メモ：「${nationName}の${name}は、くしゃみの音が大きすぎて国境の鳥が驚いている。実にマナーがなっていない。」`,
    // 3. 突拍子もない陰謀論 (Bizarre conspiracy theory)
    `${rivalName}の闇瓦版（陰謀論特集）：「極秘情報！ 実は${name}は人間ではなく、${nationName}のパン屋組合が動かしている精巧なからくり人形である！」`,
    `${rivalName}の怪しげな評論家：「気づいてしまったぞ！ 『${title}』こと${name}の正体は、三匹の賢いアナグマが外套の中に積み重なっているだけだ！」`,
    // 4. うっかり絶賛 (Accidental praise)
    `${rivalName}の広報局草稿：「${name}など取るに足らぬ卑怯者であり、その華麗なる手腕と民を思う優しさと圧倒的なカリスマ性は……ハッ！ いかん、褒めてしまった！ 書き直し！」`,
    // 5. 料理・文化への嫉妬 (Culinary / cultural envy)
    `${rivalName}の料理人ギルド抗議文：「${name}が好物だと語った${nationName}風シチューが、なぜか我が国の王都で大流行している！ 悔しいが食べてみたら確かに美味かった！」`,
    `${rivalName}の流行観察記：「『${title}』の髪型を真似する若者が我が国でも急増中。敵国の人物だというのに、お洒落には国境がないらしい。」`,
    // 6. 官僚的な細かいツッコミ (Bureaucratic nitpicking)
    `${rivalName}の行政監察局：「${name}の一連の偉業について調査した結果、国境付近での騒音届および魔力使用許可証（様式第4号）が未提出であることが判明した。厳重注意とする。」`,
    // 7. 迷信的な恐怖 (Superstitious fear)
    `${rivalName}の辺境の言い伝え：「夜に『${name}』の名を三回唱えると、翌朝うっかり税金を払いすぎるという迷信が広まり、魔除けのニンニクが売り切れた。」`,
    // 8. ロマンチックな宿敵意識 (Romanticized rivalry)
    `${rivalName}の若き騎士の手紙：「いつか戦場か議論の場で、${name}殿と正面から刃を交えたい。……あの方の背中を追いかけるうちに、気づけば一番の理解者になってしまったようだ。」`,
    // 9. 海賊版・隠れファン (Bootleg merch / secret fan club)
    `${rivalName}の治安維持局報告：「${name}の伝記の海賊版が闇市で飛ぶように売れている。取り締まった衛兵の懐からも限定版ブロマイドが出てきたため、捜査は難航中。」`,
    // 10. 商人の経済的計算 (Merchant / economic angle)
    `${rivalName}の大商人の帳簿：「${name}が動くたびに穀物とインクの相場が跳ね上がる。敵国だろうが何だろうが、儲けさせてくれるうちはありがたい存在だ。」`,
    // 11. 歴史の張り合い・元祖主張 (Revisionist one-upmanship)
    `${rivalName}の古老の主張：「ふん、${name}のやったことなど、わしの叔父さんが三十年前にとっくに思いついておったわ！ ただ紙に書き忘れただけじゃ！」`,
    // 12. 予期せぬ感謝・便乗 (Unexpected gratitude)
    `${rivalName}の国境村の村長：「表立っては言えんが、${name}のおかげで近隣の山賊が震え上がって引っ越してくれた。こっそりお礼に干し肉でも送ろうかのう。」`,
    // 13. 疲れ果てた密偵の愚痴 (Exhausted spy's complaint)
    `${rivalName}の密偵の経費精算書：「${name}を尾行していたら親切に道案内されてお茶までご馳走になってしまった。……もう向こうに転職してもいいですか？」`,
    // 14. 敵国の子供たちの遊び (Rival children's game)
    `${rivalName}の教育委員会の悩み：「王都の子供たちが『${title}ごっこ』に夢中になり、誰も悪役（我が国の将軍役）をやりたがらない。実に由々しき事態である。」`,
    // 15. 検閲官のうっかり本音 (Censor's accidental margin note)
    `${rivalName}の図書検閲官メモ：「この${name}の章は我が国の威信に関わるため削除対象とする。（※鉛筆の小さな追記：でもここ、めちゃくちゃ面白いんだよなあ……）」`,
    // 16. 動物たちの反応 (Animal reaction)
    `${rivalName}の騎兵隊日誌：「どういうわけか、我が軍の伝書鳩がときどき勝手に${nationName}の${name}のところへ飛んでいって餌をもらっているらしい。裏切り鳩め。」`,
    // 17. 謎の対抗心を燃やす無関係な職人 (Unrelated craftsman rivalry)
    `${rivalName}の陶芸家の宣言：「${name}がどれほど立派な${role}だろうと関係ない！ わしは茶碗の美しさだけで『${title}』に勝ってみせるぞ！」`,
    // 18. 国境の酒場の歪んだ噂 (Distorted border tavern rumor)
    `${rivalName}の酒場の常連客：「なあ、${nationName}の${name}って、本当は身長が三メートルあって、朝ごはんに鉄の釘を齧るってマジか？」`,
  ];

  const pool: string[] = [...universalPool];
  if (isMythicDawn) {
    pool.push(...mythicSpecific, ...mythicSpecific);
  }
  if (phase === 'opening') {
    pool.push(...openingSpecific, ...openingSpecific);
  } else if (phase === 'midlife') {
    pool.push(...midlifeSpecific, ...midlifeSpecific);
  } else if (phase === 'final') {
    pool.push(...finalSpecific, ...finalSpecific);
  } else if (phase === 'miracle') {
    pool.push(...miracleSpecific, ...miracleSpecific);
  }

  return pickOne(pool, rng);
}

/**
 * Deterministic, varied, and surprising rival nation commentary for the Focus Panel's
 * Dual Perspective (自国 vs 敵国・隣国の視点) on Nations.
 */
export function generateNationRivalComment(
  nation: Nation,
  rival: Nation,
  rel: DiplomacyState
): { rivalTag: string; rivalText: string } {
  const seed = stableHash(`${nation.id}:${rival.id}:${rel}:${nation.eraStatus}`);

  const pickDet = (arr: readonly string[]): string => arr[seed % arr.length];

  if (rel === 'war') {
    return {
      rivalTag: pickDet([
        '交戦国の視点',
        '敵国の戦時プロパガンダ',
        '敵前線からの愚痴',
        '交戦国の意外な本音',
      ]),
      rivalText: pickDet([
        `「${nation.name}こそ平和を乱す強欲な侵略者だ！ 奴らの『${nation.motto}』など偽善に過ぎず、今こそ鉄槌を下す時！」`,
        `「戦っている最中に言うのも何だが、${nation.name}の軍楽隊が奏でる${nation.musicStyle}が妙に耳に残って、我が兵士たちまで鼻歌を歌い出して困っている！」`,
        `「${nation.name}の野戦スープの匂いが風に乗って塹壕まで届いてくる。あれは明らかに士気を挫くための卑劣な心理戦に違いない！」`,
        `「敵ながら${nation.name}のしぶとさには舌を巻く。……もっとも、停戦したらまずあちらの${nation.artStyle}の工房を見学してみたいと思っている将校が少なくない。」`,
        `「${nation.name}の旗印を見るだけで腹が立つ！ しかもデザインが妙にお洒落なのが余計に癪に障るのだ！」`,
        `「我が国の占星術師は『${nation.name}は三日で降伏する』と予言したのに、まだ続いている！ 敵国より先に占星術師をどうにかすべきかもしれぬ。」`,
      ]),
    };
  }

  if (rel === 'rival') {
    return {
      rivalTag: pickDet([
        '宿敵の視点',
        'ライバル国の嫉妬',
        '宿敵の陰謀論',
        '好敵手のツンデレ評',
      ]),
      rivalText: pickDet([
        `「${nation.name}の${nation.genre === 'scifi' ? '不気味な先端技術' : nation.genre === 'fantasy' ? '異端の魔術' : '傲慢な拡張主義'}は看過できぬ。次に国境が動けば、容赦はしない。」`,
        `「認めたくはないが、${nation.name}の${nation.artStyle}には少しだけ嫉妬している。我が国も来月までに三倍豪華な様式を発明してみせるぞ！」`,
        `「${nation.name}の急成長の裏には、きっと大河の底に眠る古代の秘密結社が関わっているに違いない。……証拠？ これから探すのだ！」`,
        `「もし${nation.name}が滅びたら、我が国の政治家たちは誰のせいにして予算を通せばいいのか分からなくなる。だから程々に元気でいてくれないと困るのだ。」`,
        `「${nation.name}の市民は朝ごはんに何を食っているのか調査させたところ、普通にパンとスープだった。……くそっ、却って不気味ではないか！」`,
        `「表向きは犬猿の仲だが、${nation.name}の${nation.musicStyle}の海賊版楽譜が我が国の宮廷で密かに流行していることは国王陛下には内密である。」`,
      ]),
    };
  }

  if (rel === 'ally') {
    return {
      rivalTag: pickDet([
        '同盟国の本音',
        '盟友のちょっとした愚痴',
        '同盟国の裏話',
      ]),
      rivalText: pickDet([
        `「表向きは良き盟友だが、${nation.name}の${nation.religion}や${nation.musicStyle}が自国へ浸透し過ぎぬよう密かに注視している。」`,
        `「${nation.name}との同盟は頼もしい限りだ。ただ、合同晩餐会で毎回${nation.name}側が料理の皿を綺麗に平らげるので、食費だけは少し心配している。」`,
        `「良き同盟国ではあるが、${nation.name}の『${nation.motto}』という標語、ちょっと格好良すぎて我が国の標語が地味に見えるのは勘弁してほしい。」`,
        `「困ったときに一番早く駆けつけてくれるのは結局${nation.name}だ。……もっとも、恩着せがましく語り継がれるので早めにお返しをしておきたい。」`,
      ]),
    };
  }

  if (rel === 'trade') {
    return {
      rivalTag: pickDet([
        '交易相手の視点',
        '商人の本音',
        '隣国市場の評判',
      ]),
      rivalText: pickDet([
        `「${nation.name}との交易は実りが大きい。特にあちらの${nation.musicStyle}と${nation.artStyle}は我が国の市場でも大評判だ。」`,
        `「${nation.name}の商人は笑顔で値切るのが上手すぎる！ 悔しいが、品物の品質だけは文句のつけようがないので結局また買ってしまうのだ。」`,
        `「${nation.name}産の香辛料と織物が人気すぎて、我が国の職人たちが『うちが元祖だ』と言い張り始めた。文化交流とは賑やかなものである。」`,
        `「政治家同士は色々言っているが、商売人にとって${nation.name}は最高のお得意様だ。どうかこのまま平和に繁栄してくれ。」`,
      ]),
    };
  }

  return {
    rivalTag: pickDet([
      '隣国の警戒',
      '隣国のうわさ話',
      '国境警備隊のメモ',
      '隣国官僚のつぶやき',
    ]),
    rivalText: pickDet([
      `「${nation.name}は侮れぬ隣人だ。${nation.artStyle}の華やかさの裏で、虎視眈々と我が領土の肥沃な流域を狙っているに違いない。」`,
      `「最近${nation.name}の方角から妙に楽しそうな${nation.musicStyle}が聞こえてくる。何かの祝祭か、それとも新手の心理戦か……とりあえず菓子を持って様子を見に行こう。」`,
      `「${nation.name}は静かにしているときほど怖い。国境の川で向こうの兵士が釣りをしていただけなのに、我が国の参謀本部では三時間の緊急会議が開かれた。」`,
      `「${nation.name}の『${nation.motto}』という理念、最初は冗談かと思っていたが、どうやら本気で実践するつもりらしい。侮れぬ隣人である。」`,
      `「我が国の旅人によると、${nation.name}の宿屋は枕がふかふからしい。……くそっ、内政面でも負けてはいられぬ！」`,
    ]),
  };
}

export interface GreatPersonAppearanceContext {
  category: HeroRoleCategory;
  personClass: '英雄' | '奇才' | '天才';
  name: string;
  title: string;
  role: string;
  roleDisplay: string;
  titleRolePart: string;
  nationName: string;
  rivalName: string;
  bookTitle: string;
  isMythicDawn: boolean;
}

export interface GreatPersonAppearanceText {
  title: string;
  description: string;
}

type GreatPersonAppearanceTemplate = (
  ctx: GreatPersonAppearanceContext
) => GreatPersonAppearanceText;

function chronicleRef(ctx: GreatPersonAppearanceContext): string {
  return ctx.isMythicDawn
    ? `焚き火の口承伝承『${ctx.bookTitle}』`
    : `『英雄録』と書物『${ctx.bookTitle}』`;
}

function mythPrefix(ctx: GreatPersonAppearanceContext, normalTitle: string, mythicTitle: string): string {
  return ctx.isMythicDawn ? `【神話の${ctx.personClass}】${mythicTitle}` : normalTitle;
}

export const GREAT_PERSON_APPEARANCE_PATTERNS: Record<
  HeroRoleCategory,
  readonly GreatPersonAppearanceTemplate[]
> = {
  // 英雄（軍事・国家系）：12パターン
  hero: [
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `${ctx.personClass}の登場：${ctx.titleRolePart}「${ctx.name}」`,
        `${ctx.titleRolePart}「${ctx.name}」の伝承が生まれる`
      ),
      description: `${ctx.nationName}に「${ctx.title}」の異名を持つ${ctx.roleDisplay}が彗星のごとく登場！その活躍は早くも${chronicleRef(ctx)}に刻まれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `${ctx.personClass}台頭：${ctx.nationName}の${ctx.titleRolePart}「${ctx.name}」`,
        `辺境より立ち上がる${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `${ctx.nationName}の辺境から頭角を現した${ctx.roleDisplay}は、「${ctx.title}」の威名で兵と民の心を一気につかんだ。語り草となる武勇は${chronicleRef(ctx)}に綴られ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `新たな旗印：${ctx.personClass}「${ctx.name}」（${ctx.titleRolePart}）`,
        `民を導く旗印・${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `揺れ動く時代の只中、${ctx.nationName}に新たな旗印を掲げたのが「${ctx.title}」こと${ctx.roleDisplay}である。その歩みは${chronicleRef(ctx)}の第一章を飾ることとなった。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `隣国震撼：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」現る`,
        `部族に轟く武名・${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `${ctx.nationName}に現れた${ctx.roleDisplay}の圧倒的な威容と胆力は、たちまち${ctx.rivalName}をも警戒させた。「${ctx.title}」の伝説は${chronicleRef(ctx)}として語り継がれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `歓呼の凱歌：${ctx.personClass}「${ctx.name}」の出現`,
        `喝采に迎えられる${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `民衆の歓呼と喝采に迎えられ、${ctx.nationName}の表舞台へ躍り出た${ctx.roleDisplay}。「${ctx.title}」の名は希望の象徴となり、早くも${chronicleRef(ctx)}に編まれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `戦塵の彼方より：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `荒野を拓く${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `幾多の試練と戦塵をくぐり抜けた${ctx.roleDisplay}が、ついに${ctx.nationName}の命運を動かす存在として名を上げた。「${ctx.title}」の軌跡は${chronicleRef(ctx)}に記録されつつある。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `盤面を覆す者：${ctx.personClass}「${ctx.name}」登場`,
        `知略と勇気の${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `鮮やかな統率力と果断な一手をもって、${ctx.nationName}に「${ctx.title}」と呼ばれる${ctx.roleDisplay}が登場した。${ctx.rivalName}との力関係を塗り替える物語が${chronicleRef(ctx)}に始まる。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `夜明けの曙光：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `黎明を告げる${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `混迷の霧が立ち込める${ctx.nationName}に、一筋の曙光のごとく${ctx.roleDisplay}が現れた。「${ctx.title}」と称えられるその決断力は、${chronicleRef(ctx)}に不滅の章を刻み始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `風雲児の出現：${ctx.personClass}「${ctx.name}」`,
        `嵐を呼ぶ${ctx.titleRolePart}「${ctx.name}」の伝承`
      ),
      description: `古き停滞を打ち破る風雲児として、${ctx.nationName}に「${ctx.title}」の異名を持つ${ctx.roleDisplay}が名乗りを上げた。時代を揺さぶる活躍は${chronicleRef(ctx)}へと収められ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `国家の柱石：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `民を護る柱石・${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `${ctx.nationName}の未来を双肩に担う新たな巨星、${ctx.roleDisplay}が歴史の舞台に立った。「${ctx.title}」と謳われるその気概は、早くも${chronicleRef(ctx)}に記され始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `不屈の誓い：${ctx.personClass}「${ctx.name}」立ち上がる`,
        `揺るがぬ誓いの${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `「${ctx.title}」の異名を背負う${ctx.roleDisplay}が、${ctx.nationName}の誇りを守るため決然と立ち上がった。その雄姿は人々の記憶に焼き付き、${chronicleRef(ctx)}として語り継がれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `覇道の幕開け：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `大河に名を刻む${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `${ctx.nationName}の都から辺境に至るまで、「${ctx.title}」と称される${ctx.roleDisplay}の名が瞬く間に広がった。歴史の転換点を告げる足跡が、今まさに${chronicleRef(ctx)}に綴られ始めている。`,
    }),
  ],

  // 奇才（宗教・芸術系）：12パターン
  maverick: [
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `${ctx.personClass}の登場：${ctx.titleRolePart}「${ctx.name}」`,
        `${ctx.titleRolePart}「${ctx.name}」の伝承が生まれる`
      ),
      description: `${ctx.nationName}に「${ctx.title}」の異名を持つ${ctx.roleDisplay}が鮮烈に登場！常識を軽やかに超えるその表現は、早くも${chronicleRef(ctx)}に編まれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `天啓の響き：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `星々の声を紡ぐ${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `天啓にも似た霊感を宿し、${ctx.nationName}に${ctx.roleDisplay}が現れた。「${ctx.title}」と畏敬されるその言葉と響きは、人々の魂を震わせ${chronicleRef(ctx)}に刻まれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `異能の閃き：${ctx.personClass}「${ctx.name}」現る`,
        `不思議を纏う${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `既成の枠に収まらぬ異能の閃きで、${ctx.nationName}の空気を一変させた${ctx.roleDisplay}。「${ctx.title}」と呼ばれる型破りな魅力は、たちまち${chronicleRef(ctx)}の主役となった。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `聖堂と広場の喝采：${ctx.personClass}「${ctx.name}」`,
        `焚き火を囲む喝采・${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `聖堂の静寂から街角の広場まで、${ctx.nationName}の人々は「${ctx.title}」こと${ctx.roleDisplay}の登場に息を呑んだ。その美と祈りの軌跡は${chronicleRef(ctx)}に記され始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `時代を先駆ける魂：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `遠き未来を視る${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `百年先を見据えるかのような独創性をもって、${ctx.nationName}に${ctx.roleDisplay}が姿を現した。「${ctx.title}」の異名とともに、その稀有な足跡は${chronicleRef(ctx)}に綴られ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `賛否の旋風：${ctx.personClass}「${ctx.name}」の出現`,
        `異端か啓示か・${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `異端か天啓かと${ctx.nationName}中で論議の嵐を巻き起こしながら、「${ctx.title}」を名乗る${ctx.roleDisplay}が登場した。誰の目も惹きつけて離さぬ姿が${chronicleRef(ctx)}に刻まれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `国境を越える魅力：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `旅人が語り継ぐ${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `${ctx.nationName}に現れた${ctx.roleDisplay}の噂は国境を越え、${ctx.rivalName}の旅人さえ足を止めて聴き入るほどになった。「${ctx.title}」の逸話は${chronicleRef(ctx)}として広まり始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `祈りと物語の灯火：${ctx.personClass}「${ctx.name}」`,
        `魂を結ぶ${ctx.titleRolePart}「${ctx.name}」の伝承`
      ),
      description: `人々の不安を包み込み、心を一つの調べへ結ぶ${ctx.roleDisplay}が${ctx.nationName}に誕生した。「${ctx.title}」の優しい啓示と創作は、早くも${chronicleRef(ctx)}に収められ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `一陣の新風：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」登場`,
        `古き殻を破る${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `古い慣習の殻を軽やかに打ち破る一陣の新風として、${ctx.nationName}に「${ctx.title}」こと${ctx.roleDisplay}が現れた。自由な魂の軌跡は${chronicleRef(ctx)}に鮮やかな彩りを添え始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `夢と現の境界より：${ctx.personClass}「${ctx.name}」`,
        `月影に謡う${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `まるで夢と現のあわいから歩み出たかのように、${ctx.nationName}へ現れた${ctx.roleDisplay}。「${ctx.title}」の不思議な佇まいと啓示は、早くも${chronicleRef(ctx)}に語り継がれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `魂を揺さぶる調べ：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `大河に響く歌・${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `たった一編の言葉と旋律で時代の空気を塗り替えたのが、${ctx.nationName}の${ctx.roleDisplay}である。「${ctx.title}」の異名とともに、その余韻は${chronicleRef(ctx)}へと刻まれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `神秘の芽吹き：${ctx.personClass}「${ctx.name}」の名が響く`,
        `精霊に愛されし${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `路地裏のささやきから宮廷の広間まで、${ctx.nationName}の誰もが「${ctx.title}」と呼ばれる${ctx.roleDisplay}の名を口にし始めた。神秘に満ちた物語が${chronicleRef(ctx)}に幕を開ける。`,
    }),
  ],

  // 天才（科学・魔導・哲学などその他）：12パターン
  genius: [
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `${ctx.personClass}の登場：${ctx.titleRolePart}「${ctx.name}」`,
        `${ctx.titleRolePart}「${ctx.name}」の伝承が生まれる`
      ),
      description: `${ctx.nationName}に「${ctx.title}」の異名を持つ${ctx.roleDisplay}が彗星のごとく登場！世界の理へ挑むその叡智は、早くも${chronicleRef(ctx)}に編まれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `知の巨星誕生：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `知恵の火を灯す${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `工房と書庫の灯火を絶やさず思索を重ねた${ctx.roleDisplay}が、ついに${ctx.nationName}の歴史を動かす発見を成し遂げた。「${ctx.title}」の偉業は${chronicleRef(ctx)}に綴られ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `難題を一夜で解く：${ctx.personClass}「${ctx.name}」現る`,
        `森と星を読み解く${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `幾世代も誰も解けなかった難題を一夜で紐解いたと噂される${ctx.roleDisplay}が、${ctx.nationName}に現れた。「${ctx.title}」の驚くべき頭脳は${chronicleRef(ctx)}に記され始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `前人未到の仮説：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `未知の技を拓く${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `常識の壁を軽々と飛び越える前人未到の仮説を携え、${ctx.nationName}に「${ctx.title}」こと${ctx.roleDisplay}が登場した。文明の扉を押し広げる歩みが${chronicleRef(ctx)}に始まる。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `学府の衝撃：${ctx.personClass}「${ctx.name}」の出現`,
        `賢者らを驚嘆させる${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `${ctx.nationName}の学府と評議会をどよめかせた若き俊英、それが「${ctx.title}」と呼ばれる${ctx.roleDisplay}である。常識を書き換える卓見は早くも${chronicleRef(ctx)}に記録されつつある。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `世界の理を拓く：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `自然の理を悟る${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `見えざる法則を鮮やかに可視化し、${ctx.nationName}の知識体系を一段引き上げた${ctx.roleDisplay}。「${ctx.title}」と称えられるその洞察力は、${chronicleRef(ctx)}の新たな章を飾っている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `星図と秘術の極み：${ctx.personClass}「${ctx.name}」登場`,
        `秘められた知恵の${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `星図と数式、そして秘術の奥義を自在に操る${ctx.roleDisplay}が${ctx.nationName}に誕生した。「${ctx.title}」の異名とともに、その圧倒的な叡智は${chronicleRef(ctx)}に刻まれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `未知への先駆者：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `初めての技を授ける${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `尽きぬ好奇心の赴くまま未知の領域へ踏み込んだ${ctx.roleDisplay}が、${ctx.nationName}に新たな知の地平を拓いた。「${ctx.title}」の挑戦は早くも${chronicleRef(ctx)}に編まれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `隣国も乞う卓見：${ctx.personClass}「${ctx.name}」の名が響く`,
        `遠き部族も慕う${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `${ctx.nationName}に現れた「${ctx.title}」こと${ctx.roleDisplay}の卓見は瞬く間に広まり、${ctx.rivalName}からも教えを乞う使者が訪れるほどとなった。その足跡は${chronicleRef(ctx)}に綴られている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `閃きの瞬間：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `ひらめきの賢者・${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `ささやかな日常の疑問から歴史を揺るがす着想を得た${ctx.roleDisplay}が、${ctx.nationName}で一躍注目の的となった。「${ctx.title}」の閃きは${chronicleRef(ctx)}として後世へ語り継がれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `叡智の灯火：${ctx.personClass}「${ctx.name}」が時代を照らす`,
        `暗闇を照らす知恵・${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `古今の知を読み尽くし、未来の文明を照らす灯火を掲げたのが${ctx.nationName}の${ctx.roleDisplay}である。「${ctx.title}」の名と理論は早くも${chronicleRef(ctx)}に刻まれ始めている。`,
    }),
    (ctx) => ({
      title: mythPrefix(
        ctx,
        `思考革命の旗手：${ctx.personClass}・${ctx.titleRolePart}「${ctx.name}」`,
        `知の転換点を築く${ctx.titleRolePart}「${ctx.name}」`
      ),
      description: `「不可能」と諦められていた壁を鮮やかな発想で打ち破り、${ctx.nationName}に「${ctx.title}」の異名を持つ${ctx.roleDisplay}が登場した。時代を飛躍させる物語が${chronicleRef(ctx)}に幕を開ける。`,
    }),
  ],
};

export function generateGreatPersonAppearanceText(
  ctx: GreatPersonAppearanceContext,
  rng: () => number
): GreatPersonAppearanceText {
  const pool = GREAT_PERSON_APPEARANCE_PATTERNS[ctx.category] ?? GREAT_PERSON_APPEARANCE_PATTERNS.genius;
  const template = pickOne(pool, rng);
  return template(ctx);
}

