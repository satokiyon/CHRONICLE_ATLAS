import { pick } from './civData';
import type { EventBlueprint, EventGenContext, GeneratedProceduralEvent } from './eventCatalog';

function rName(ctx: EventGenContext): string {
  return ctx.rival?.name ?? '隣り合う部族';
}

function campName(ctx: EventGenContext): string {
  return ctx.secondaryCityName && ctx.rng() < 0.4 ? ctx.secondaryCityName : ctx.capitalName;
}

function clampStat(val: number, min = 5, max = 999): number {
  return Math.max(min, Math.min(max, val));
}

function clampStab(val: number): number {
  return Math.max(18, Math.min(96, val));
}

// ============================================================================
// Combinatorial Vocabulary Banks for the Mythic Age & Dawn of Humanity (Year 0-800)
// ============================================================================

const FIRE_ORIGINS = [
  '雷が古木を裂いた夜に採取した種火',
  '乾いた杉木を錐揉みして熾した摩擦の炎',
  '火打石と黄鉄鉱を打ち合わせて弾いた火花',
  '火山の麓から運び続けた消えぬ熾火',
];

const STONE_BONE_TOOLS = [
  { tool: '黒曜石の鋭利な打製石刃と槍先', benefit: '大型獣の解体と狩猟の成功率が飛躍的に高まった' },
  { tool: '河原の硬石を丹念に磨き上げた磨製石斧', benefit: '大木を伐り倒して竪穴住居と丸木舟を造れるようになった' },
  { tool: '鹿角と獣骨を削り出した返し付きの銛と釣針', benefit: '大河と浅瀬での漁獲量が倍増し、冬の飢えが和らいだ' },
  { tool: '骨針と獣の腱糸による防寒皮衣の裁縫技術', benefit: '厳しい寒波や高地の冬を生き延びる力が備わった' },
];

const POTTERY_STYLES = [
  '縄目を押し付けた素焼きの深鉢土器',
  '赤土を野焼きで仕上げた貯蔵用の大甕',
  '貝殻の縁で波紋を刻んだ煮炊き用土鍋',
  '獣の顔をかたどった祭祀用の飾土器',
];

const CAVE_ART_MOTIFS = [
  '群れをなして駆ける巨牛と鹿の狩猟図',
  '赤土を吹き付けて残した無数の手形と太陽の輪',
  '大河のうねりと夜空の星々を結んだ原初の地図',
  '仮面を被り踊る精霊と人間の交歓図',
];

const HERB_DISCOVERIES = [
  { herb: '柳の樹皮を煎じた解熱の苦汁', effect: '高熱と痛みに苦しむ民を救う最初の薬となった' },
  { herb: '湿地に咲く青葉草の止血湿布', effect: '狩りでの裂傷や化膿から命を繋ぐ知恵として広まった' },
  { herb: '山麓の香草と蜂蜜の咳止め湯', effect: '冬の流行風邪を乗り越える集落の秘薬となった' },
  { herb: '灰汁抜きした木の実と野草の解毒法', effect: 'それまで食べられなかった山の幸が新たな食糧源となった' },
];

const EARLY_DOMESTICATIONS = [
  { target: '大河のほとりの野生麦と粟の種蒔き', detail: 'こぼれた種から翌年芽が出ることに気づいた民が、意図的に土を耕し始めた' },
  { target: '焚き火の周りに寄ってきた人懐こい野犬（狼の仔）との共生', detail: '夜の見張りと狩りの相棒を得たことで、集落の安全と狩猟効率が大きく高まった' },
  { target: '丘陵の野羊と野豚の囲い込み飼育', detail: '獲物を追うだけでなく乳と肉を安定して得る暮らしの芽が生まれた' },
  { target: '湿地の野生稲と芋類の移植栽培', detail: '季節の移動に頼らず一箇所に定住する大集落の礎が築かれた' },
];

const ECLIPSE_MONSTERS = [
  '太陽を丸呑みしようとする漆黒の天蛇',
  '月を噛み砕く銀毛の巨狼',
  '空の光を喰らう双頭の嵐鳥',
  '昼と夜を混ぜ合わせる影の巨神',
];

const ANIMIST_SHRINES = [
  { obj: '千年の雷に打たれても枯れぬ白幹の巨樹', spirit: '森の母霊' },
  { obj: '平原の真ん中に円を描く太古の巨石群', spirit: '大地の長老霊' },
  { obj: '霧の中から姿を見せる人面のような奇岩峰', spirit: '山霧の守護精霊' },
  { obj: '真冬でも凍らぬ湧き水の泉と苔むす磐座', spirit: '水脈の聖霊' },
];

const TABOO_RULES = [
  { rule: '白い羽を持つ河鳥を射てはならぬ', reason: '大河の増水を知らせる神の使いだから' },
  { rule: '新月の夜に北の峠を越えてはならぬ', reason: '影の精霊が旅人の名を奪い去るから' },
  { rule: '炉の火に鉄や骨の欠片を投げ入れてはならぬ', reason: '火の精霊が怒り集落を焼き払うから' },
  { rule: '嵐の日に大声で先祖の真名を呼んではならぬ', reason: '雷神が聞きつけて落雷を落とすから' },
];

const CREATION_MYTHS = [
  { title: '『大河母神の涙と泥の創世譚』', summary: '天地がまだ混沌の霧だった頃、大河の母神が流した涙が川となり、岸辺の赤土をこねて最初の人々を創ったという神話' },
  { title: '『世界を背負う巨亀と双子の星神』', summary: '果てしない原初の海を泳ぐ巨大な亀の甲羅の上に大陸が生まれ、太陽と月の双子神が季節を定めたという創世記' },
  { title: '『天の火を盗んだ白鳥と最初の焚き火』', summary: '凍える暗闇の中で震えていた人類のため、一羽の白鳥が天の炉から熾火を咥えて地上に落としたという火の起源神話' },
  { title: '『巨人の骨から成る山脈と息吹の風』', summary: '太古の巨神が眠りについた姿が山脈となり、その吐息が四季の風となって大地に命を芽吹かせたという口承神話' },
];

const GIANT_BEASTS = [
  { beast: '角が樹冠のように広がる白銀の巨鹿', place: '朝霧の深い原生林' },
  { beast: '鱗が夕日を弾く大河の主（巨大魚竜）', place: '渦巻く大河の淵' },
  { beast: '雲を割って滑空する翼長二十尋の巨鳥', place: '切り立った断崖の彼方' },
  { beast: '足跡がそのまま池になるという太古の巨象', place: '果てしない草原の地平' },
];

const FORBIDDEN_GROVES = [
  '足を踏み入れると必ず元の河原へ戻されてしまう「迷いの白霧林」',
  '星降る夜だけ光る茸が道を照らすという「精霊の休む聖なる谷」',
  '太古の巨獣が眠りにつく場所とされる「静寂の紅杉の杜」',
  '風に揺れる葉音が先祖の声に聞こえるという「囁きの神域」',
];

// ============================================================================
// Mythic Age & Dawn of Humanity Blueprints (~24 distinct blueprints)
// ============================================================================

export const MYTHIC_DAWN_BLUEPRINTS: EventBlueprint[] = [
  // --------------------------------------------------------------------------
  // A. RUDIMENTARY DISCOVERIES (初歩的な発見)
  // --------------------------------------------------------------------------
  {
    id: 'dawn_fire_taming',
    weight: (ctx) => (ctx.year < (ctx.mythicDawnEndYear ?? 700) * 0.56 ? 1.5 : 0.8),
    build: (ctx) => {
      const origin = pick(FIRE_ORIGINS, ctx.rng);
      const camp = campName(ctx);
      return {
        category: 'invention',
        title: `【原初の発見】${ctx.nation.name}の民、火の制御と「消えぬ炉」を会得！`,
        description: `${camp}の集落で、${origin}を絶やさず守り育てる技が確立された。闇と寒さ、猛獣の脅威を退けた焚き火の周りに人々が集い、加熱調理と夜語りの文化が芽生え始めた。`,
        importance: 3,
        tags: ['神話時代', '人類の黎明期', '初歩的発見', '火の制御'],
        dualNote: {
          leftLabel: `${camp}の火守り役`,
          leftText: '「この赤い花があれば、凍える冬も闇夜の獣も恐れることはない。火を絶やすな、命の灯だ！」',
          rightLabel: `${rName(ctx)}の斥候`,
          rightText: '「夜の森の向こうに赤々と灯る光が見える……あの一族は雷の精霊を手懐けたのか？」',
        },
        effect: { color: '#c85a24', label: '火の制御', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 6);
          nation.cultureLevel = clampStat(nation.cultureLevel + 8);
          nation.stability = clampStab(nation.stability + 7);
          return { popFactor: 1.05 };
        },
      };
    },
  },
  {
    id: 'dawn_stone_bone_tools',
    weight: () => 1.35,
    build: (ctx) => {
      const item = pick(STONE_BONE_TOOLS, ctx.rng);
      const camp = campName(ctx);
      return {
        category: 'invention',
        title: `【石器・骨角器】${ctx.nation.name}で「${item.tool}」が考案される`,
        description: `${camp}の熟練の石打ち職人が「${item.tool}」の製法を生み出した。${item.benefit}。道具の知恵は隣り合う集落へも少しずつ広まっていった。`,
        importance: 2,
        tags: ['神話時代', '人類の黎明期', '初歩的発見', '石器・骨角器'],
        dualNote: {
          leftLabel: '石器作りの長老',
          leftText: '「石にも目がある。叩く角度さえ見極めれば、どんな獣の牙よりも鋭い刃が生まれるのだ。」',
          rightLabel: '若き狩人',
          rightText: '「この新しい石槍と骨の銛があれば、遠くの谷の獲物も逃さずに済む！」',
        },
        effect: { color: '#8f6224', label: '石器・骨角器', kind: 'ripple', radius: 48 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 5);
          nation.militaryPower = clampStat(nation.militaryPower + 5);
          return { popFactor: 1.04 };
        },
      };
    },
  },
  {
    id: 'dawn_early_pottery',
    weight: () => 1.25,
    build: (ctx) => {
      const style = pick(POTTERY_STYLES, ctx.rng);
      const camp = campName(ctx);
      return {
        category: 'invention',
        title: `【土器の誕生】${ctx.nation.name}の河畔で「${style}」が焼かれる`,
        description: `${camp}の粘土層から土を練り上げ、焚き火で焼き固めた「${style}」が誕生した。木の実の灰汁抜きや温かい煮炊き、食糧の長期貯蔵が可能となり、定住生活の土台が整い始めた。`,
        importance: 2,
        tags: ['神話時代', '人類の黎明期', '初歩的発見', '初期土器'],
        dualNote: {
          leftLabel: '土器を焼いた女衆',
          leftText: '「泥が火をくぐると石のように固くなる！ これでドングリも貝も煮て食べられるし、冬まで蓄えられるよ。」',
          rightLabel: '後世の語り部',
          rightText: '「器に刻まれた素朴な縄目こそ、まだ文字を持たなかった先祖たちが残した最初の美意識だった。」',
        },
        effect: { color: '#a36b43', label: '素焼き土器', kind: 'ripple', radius: 48 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 5);
          nation.cultureLevel = clampStat(nation.cultureLevel + 7);
          nation.stability = clampStab(nation.stability + 5);
          return { popFactor: 1.05 };
        },
      };
    },
  },
  {
    id: 'dawn_cave_paintings',
    weight: () => 1.25,
    build: (ctx) => {
      const motif = pick(CAVE_ART_MOTIFS, ctx.rng);
      return {
        category: 'religion_art',
        title: `【洞窟壁画】${ctx.nation.name}の岩陰に「${motif}」が描かれる`,
        description: `松明の揺らめく光のもと、${ctx.biomeLabel}の深い洞窟の岩壁に赤土と木炭で「${motif}」が描かれた。狩猟の成功と一族の記憶を岩に刻む、人類最古の芸術と祈りの証である。`,
        importance: 2,
        tags: ['神話時代', '人類の黎明期', '初歩的発見', '洞窟壁画', '原始芸術'],
        dualNote: {
          leftLabel: '壁画を描いた祈祷師',
          leftText: '「岩に描かれた獣の魂は、明日の狩りで我らの前へ姿を現す。この手形は我らがここに生きた証だ。」',
          rightLabel: '洞窟を覗いた子ども',
          rightText: '「火を近づけると、壁の鹿たちが本当に走り出したみたいに見えるよ！」',
        },
        effect: { color: '#8a528a', label: '洞窟壁画', kind: 'golden', radius: 50 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          nation.magicLevel = clampStat(nation.magicLevel + 4);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_stargazing_calendar',
    weight: () => 1.25,
    build: (ctx) => {
      const camp = campName(ctx);
      return {
        category: 'academia_culture',
        title: `【星辰観測】${ctx.nation.name}の民、月の満ち欠けと星々から季節の巡りを読む`,
        description: `${camp}の高台に立てた目印の石柱と夜空の星々の動きを何十年も記録し続けた長老が、大河の増水期と渡り鳥の到来を正確に言い当てた。原初の季節暦がここに芽吹いた。`,
        importance: 2,
        tags: ['神話時代', '人類の黎明期', '初歩的発見', '星辰観測', '原初暦'],
        dualNote: {
          leftLabel: '星見の長老',
          leftText: '「蒼い星が東の山の肩から昇る頃、必ず大河が潤う。空の灯は我らに種蒔きの時を教えているのだ。」',
          rightLabel: `${rName(ctx)}の旅人`,
          rightText: '「あの一族は星と会話しているらしい。増水の前に必ず高台へ荷を移すのだから不思議だ。」',
        },
        effect: { color: '#435e8a', label: '星辰観測', kind: 'star', radius: 52 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 6);
          nation.cultureLevel = clampStat(nation.cultureLevel + 8);
          nation.stability = clampStab(nation.stability + 5);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_medicinal_herbs',
    weight: () => 1.2,
    build: (ctx) => {
      const herb = pick(HERB_DISCOVERIES, ctx.rng);
      return {
        category: 'invention',
        title: `【薬草の知恵】${ctx.nation.name}で「${herb.herb}」の効能が発見される`,
        description: `${ctx.biomeLabel}の草木を観察し続けた薬草師が「${herb.herb}」を見出し、${herb.effect}。自然の恵みと毒を見分ける口伝の知恵が世代を超えて受け継がれ始めた。`,
        importance: 2,
        tags: ['神話時代', '人類の黎明期', '初歩的発見', '薬草', '癒やし'],
        dualNote: {
          leftLabel: '薬草の老女',
          leftText: '「傷ついた鹿が噛んでいた葉を真似てみたのさ。森は恐ろしいばかりじゃない、命を救う草も隠している。」',
          rightLabel: '癒やされた狩人',
          rightText: '「悪霊の祟りだと諦めていた熱がすっと引いた！ あの葉は森の精霊の贈り物に違いない。」',
        },
        effect: { color: '#3e7a48', label: '薬草の発見', kind: 'ripple', radius: 48 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 4);
          nation.stability = clampStab(nation.stability + 6);
          return { popFactor: 1.05 };
        },
      };
    },
  },
  {
    id: 'dawn_dugout_canoes',
    weight: () => 1.2,
    build: (ctx) => {
      const camp = campName(ctx);
      return {
        category: 'invention',
        title: `【丸木舟の進水】${ctx.nation.name}の民、巨木をくり抜き大河を渡る`,
        description: `火で焦がしながら石斧で巨木の幹をくり抜いた丸木舟と葦束の筏が${camp}の岸辺から漕ぎ出された。激流の向こう岸の果実や魚群、見知らぬ対岸の部族へと道が拓かれた。`,
        importance: 2,
        tags: ['神話時代', '人類の黎明期', '初歩的発見', '丸木舟', '水上移動'],
        dualNote: {
          leftLabel: '最初の漕ぎ手',
          leftText: '「木が水に浮くのなら、人もその背に乗れるはずだ！ さあ、対岸の森には何が待っている？」',
          rightLabel: '岸辺で見守る長老',
          rightText: '「川の主を怒らせぬよう、舳先に木の実を供えてから漕ぎ出すのだぞ。」',
        },
        effect: { color: '#2f7c78', label: '丸木舟', kind: 'ripple', radius: 50 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 6);
          nation.cultureLevel = clampStat(nation.cultureLevel + 5);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_early_farming_domestication',
    weight: (ctx) => (ctx.year >= (ctx.mythicDawnEndYear ?? 700) * 0.25 ? 1.5 : 0.9),
    build: (ctx) => {
      const dom = pick(EARLY_DOMESTICATIONS, ctx.rng);
      const camp = campName(ctx);
      return {
        category: 'growth',
        title: `【農耕・家畜化の芽生え】${ctx.nation.name}で「${dom.target}」が始まる`,
        description: `${camp}の周辺で、${dom.detail}。狩猟採集だけの不安定な暮らしから、大地と生き物を育む新たな時代への静かな一歩が刻まれた。`,
        importance: 3,
        tags: ['神話時代', '人類の黎明期', '初歩的発見', '初期農耕', '家畜化'],
        dualNote: {
          leftLabel: '最初の耕作者',
          leftText: '「獲物を追って山野を彷徨わなくても、春に種を蒔けば秋には黄金の穂が応えてくれるのだ！」',
          rightLabel: '昔気質の遊動狩人',
          rightText: '「一つの土地に縛り付けられて楽しいものか。だが……冬に飢えぬ彼らの倉庫は少し羨ましいな。」',
        },
        effect: { color: '#4d7c3f', label: '農耕・家畜化', kind: 'golden', radius: 56 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 7);
          nation.stability = clampStab(nation.stability + 8);
          return { popFactor: 1.07 };
        },
      };
    },
  },
  {
    id: 'dawn_weaving_basketry',
    weight: () => 1.0,
    build: (ctx) => {
      const craft = pick(
        ['蔓と葦を編んだ防水籠と漁網', '樹皮繊維の編み布と草木染め', '獣脂と樹皮タンニンによる柔らかな革なめし'],
        ctx.rng
      );
      return {
        category: 'invention',
        title: `【手仕事の知恵】${ctx.nation.name}で「${craft}」が広まる`,
        description: `身の回りの植物と獣皮を無駄なく活かす「${craft}」が集落に定着。運搬・保存・防寒の質が上がり、暮らしにささやかな彩りと余裕が生まれた。`,
        importance: 1,
        tags: ['神話時代', '人類の黎明期', '初歩的発見', '原始工芸'],
        dualNote: {
          leftLabel: '編み物の名手',
          leftText: '「蔓を三本まとめて撚れば、大魚がかかっても切れない丈夫な網になるのさ。」',
          rightLabel: '集落の若者',
          rightText: '「茜の根で染めた腰布は祭りの夜に映えるな。隣の集落の娘も驚くぞ！」',
        },
        effect: { color: '#8f6224', label: '原始工芸', kind: 'ripple', radius: 44 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 6);
          nation.techLevel = clampStat(nation.techLevel + 4);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_barter_obsidian_trail',
    weight: (ctx) => (ctx.neighbor ? 1.2 : 0.4),
    build: (ctx) => {
      const other = ctx.neighbor?.name ?? rName(ctx);
      const goods = pick(['黒曜石の原石と海辺の貝殻', '岩塩の塊と毛皮', '赤土の顔料と干し魚'], ctx.rng);
      return {
        category: 'diplomacy',
        title: `【原初の物々交換】${ctx.nation.name}と${other}、河原で「${goods}」を交換`,
        description: `まだ言葉も十分に通じぬ${ctx.nation.name}と${other}の民が、国境の浅瀬に互いの品（「${goods}」）を置き合って交換する「沈黙交易」を開始。見知らぬ隣人との最初の絆が結ばれた。`,
        importance: 2,
        tags: ['神話時代', '人類の黎明期', '物々交換', '部族交流'],
        involveNeighbor: true,
        dualNote: {
          leftLabel: `${ctx.nation.name}の交換役`,
          leftText: '「石を置いて森へ下がると、向こうの民が白い塩の塊を置いて去っていった。戦わずとも欲しい物が手に入る！」',
          rightLabel: `${other}の長老`,
          rightText: '「あの一族の黒曜石はよく切れる。次の満月にもまた同じ河原へ貝殻を運ぼう。」',
        },
        effect: { color: '#2f7c78', label: '原初物々交換', kind: 'ripple', radius: 50 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 6);
          nation.stability = clampStab(nation.stability + 4);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // B. SUPERSTITION-BASED EVENTS (迷信をもとにしたイベント)
  // --------------------------------------------------------------------------
  {
    id: 'dawn_eclipse_wrath',
    weight: () => 1.45,
    build: (ctx) => {
      const monster = pick(ECLIPSE_MONSTERS, ctx.rng);
      const camp = campName(ctx);
      return {
        category: 'folklore_occult',
        title: `【日食の畏怖】白昼の闇に${ctx.nation.name}が震撼――「${monster}」を払う大騒動`,
        description: `真昼の空が突如として暗闇に呑まれた皆既日食の日、${camp}の民は「${monster}が神の怒りで光を喰らっている」と恐れおののいた。全員が石と丸太の太鼓を打ち鳴らし空へ矢を放ち続けた末、再び陽が射すと「祈りが勝った」と歓喜に沸いた。`,
        importance: 3,
        tags: ['神話時代', '迷信', '日食', '神の怒り', '呪術'],
        dualNote: {
          leftLabel: `${camp}の祈祷長`,
          leftText: '「見よ、我らが打ち鳴らした太鼓の響きが天の怪物を退けた！ 太陽神は再び我らを許されたのだ！」',
          rightLabel: '震え上がる若者',
          rightText: '「昼なのに星が見えた……二度と神の怒りに触れぬよう、今夜は一番大きな鹿を供えよう。」',
        },
        effect: { color: '#6d437a', label: '日食・神の怒り', kind: 'crisis', radius: 60 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 8);
          nation.magicLevel = clampStat(nation.magicLevel + 6);
          nation.stability = clampStab(nation.stability - 4);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_animism_megalith_tree',
    weight: () => 1.4,
    build: (ctx) => {
      const shrine = pick(ANIMIST_SHRINES, ctx.rng);
      return {
        category: 'religion_art',
        title: `【精霊崇拝】${ctx.nation.name}の民、「${shrine.obj}」を神域として祀る`,
        description: `${ctx.biomeLabel}に佇む「${shrine.obj}」に「${shrine.spirit}」が宿ると信じた民が、木の実と貝殻の首飾りを捧げる素朴な祭祀を始めた。自然万物に魂を見るアニミズムの信仰が集落の心を一つに結んだ。`,
        importance: 2,
        tags: ['神話時代', '迷信', '精霊崇拝', '巨木・巨石', 'アニミズム'],
        dualNote: {
          leftLabel: '聖域の守り人',
          leftText: `「風が枝を鳴らすのは${shrine.spirit}の返事だ。敬意を払う限り、この大地は我らを見捨てぬ。」`,
          rightLabel: `${rName(ctx)}の旅人`,
          rightText: '「あの巨石の周りには不思議な静けさがある。思わず頭を垂れてしまったよ。」',
        },
        effect: { color: '#3e7a48', label: '巨木・巨石崇拝', kind: 'golden', radius: 52 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 9);
          nation.magicLevel = clampStat(nation.magicLevel + 7);
          nation.stability = clampStab(nation.stability + 6);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_bone_shell_divination',
    weight: () => 1.35,
    build: (ctx) => {
      const medium = pick(['鹿の肩甲骨', '大河の亀の甲羅', '野猪の顎骨'], ctx.rng);
      const auspicious = ctx.rng() < 0.62;
      const camp = campName(ctx);
      return {
        category: 'folklore_occult',
        title: `【骨卜・亀甲占い】${ctx.nation.name}、火で炙った「${medium}」の裂け目で進路を占う`,
        description: `${camp}の巫女が「${medium}」を焚き火の熱枝で炙り、走ったひび割れの形から次の狩りと移住の吉凶を判じた。${
          auspicious
            ? '「大吉の兆し」と出たことで民は奮い立ち、新たな豊穣の地を切り拓いた。'
            : '「凶兆の裂け目」が出たため、集落は三日間の謹慎と厄払いの儀礼に徹することとなった。'
        }`,
        importance: 2,
        tags: ['神話時代', '迷信', '獣骨占い', '亀甲占い', '呪術'],
        dualNote: {
          leftLabel: '占いの巫女',
          leftText: auspicious
            ? '「見よ、裂け目は東の大河へ向かって真っ直ぐ伸びている！ 祖霊が豊漁を約束された証だ。」'
            : '「火の割れ目が途中で折れた……今は森の奥へ入ってはならぬ。静かに嵐が過ぎるのを待つのだ。」',
          rightLabel: '懐疑的な狩人',
          rightText: '「骨のひびで明日の獲物が分かれば苦労はないが……逆らって怪我をするよりは従っておくか。」',
        },
        effect: {
          color: auspicious ? '#b5862e' : '#6d437a',
          label: '獣骨・亀甲占い',
          kind: 'ripple',
          radius: 48,
        },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 7);
          nation.magicLevel = clampStat(nation.magicLevel + 5);
          nation.stability = clampStab(nation.stability + (auspicious ? 5 : -2));
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_rainmaking_ritual',
    weight: () => 1.3,
    build: (ctx) => {
      const rained = ctx.rng() < 0.65;
      const camp = campName(ctx);
      return {
        category: 'folklore_occult',
        title: rained
          ? `【雨乞いの奇跡】${ctx.nation.name}の三日三晩の祈りの舞に慈雨が降り注ぐ！`
          : `【雨乞いの儀礼】干ばつに苦しむ${ctx.nation.name}、仮面と太鼓で天へ雨を乞う`,
        description: `長い日照りで川床が干上がりかけた${camp}で、羽毛と泥の仮面を纏った民が河原で雨乞いの舞を捧げた。${
          rained
            ? '四日目の夕暮れに黒雲が湧き大粒の雨が降り出すと、祈祷師の名は神の使いとして一躍語り草となった。'
            : '空はなお晴れ渡ったままだったが、共に踊り明かしたことで集落の結束はかえって深まった。'
        }`,
        importance: 2,
        tags: ['神話時代', '迷信', '雨乞い', '儀礼', '干ばつ'],
        dualNote: {
          leftLabel: '雨乞いの舞い手',
          leftText: rained
            ? '「天の雲が我らの歌を聞いたのだ！ 枯れかけた大地に命の水が戻ってきたぞ！」'
            : '「まだ天の扉は開かぬか……だが諦めるな、声が枯れるまで雲の神を呼び続けるのだ！」',
          rightLabel: '後世の語り部',
          rightText: '「この時生まれた雨乞いの旋律と舞は、千年後の宮廷音楽の源流となったという。」',
        },
        effect: { color: '#2c688a', label: rained ? '雨乞い成就' : '雨乞いの舞', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 8);
          nation.stability = clampStab(nation.stability + (rained ? 8 : -3));
          return rained ? { popFactor: 1.03 } : {};
        },
      };
    },
  },
  {
    id: 'dawn_taboos_and_curses',
    weight: () => 1.25,
    build: (ctx) => {
      const taboo = pick(TABOO_RULES, ctx.rng);
      return {
        category: 'folklore_occult',
        title: `【禁忌と祟り】${ctx.nation.name}に「${taboo.rule}」という古き掟が定まる`,
        description: `集落で相次いだ不運を「精霊の祟り」と恐れた長老たちが、「${taboo.rule}（${taboo.reason}）」という厳格な禁忌（タブー）と塩・煙による厄払いの儀を定めた。迷信ながらも結果的に集落の秩序と自然保護を保つ掟となった。`,
        importance: 2,
        tags: ['神話時代', '迷信', '禁忌', '祟り', '厄払い'],
        dualNote: {
          leftLabel: '集落の長老会議',
          leftText: `「掟を破れば必ず災いが降る。${taboo.rule}――この言葉は子々孫々まで決して忘れるな。」`,
          rightLabel: `${rName(ctx)}の民の噂`,
          rightText: '「あの一族には奇妙な決まりごとが多いが、不思議と病や飢えが少ない気もするな。」',
        },
        effect: { color: '#6d437a', label: '禁忌と厄払い', kind: 'ripple', radius: 46 },
        apply: ({ nation }) => {
          nation.stability = clampStab(nation.stability + 5);
          nation.cultureLevel = clampStat(nation.cultureLevel + 6);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_prophetic_dreams',
    weight: () => 1.2,
    build: (ctx) => {
      const vision = pick(
        ['白銀の蛇が大河の進路を変える夢', '星々が地上に落ちて黄金の麦穂となる夢', '赤い霧が南の谷から迫る不吉な夢'],
        ctx.rng
      );
      const camp = campName(ctx);
      return {
        category: 'folklore_occult',
        title: `【予知夢と神託】${ctx.nation.name}の巫女が見た「${vision}」が集落を動かす`,
        description: `${camp}の盲目の巫女が三夜続けて見た「${vision}」を神託として語り、集落全体が高台への移設や大祭の準備へと一斉に動き出した。夢を神々の言葉と信じる時代ならではの出来事だった。`,
        importance: 2,
        tags: ['神話時代', '迷信', '予知夢', '神託', '巫女'],
        dualNote: {
          leftLabel: '神託を告げる巫女',
          leftText: '「眠りの淵で神々が囁かれたのだ。目を開けていては見えぬ未来が、夢の中には描かれている。」',
          rightLabel: '集落の若き長',
          rightText: '「半信半疑だったが、高台へ移った直後に川が氾濫した……巫女の夢は侮れぬな。」',
        },
        effect: { color: '#8a528a', label: '予知夢・神託', kind: 'star', radius: 50 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 7);
          nation.cultureLevel = clampStat(nation.cultureLevel + 6);
          nation.stability = clampStab(nation.stability + 4);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_comet_omen',
    weight: () => 1.05,
    build: (ctx) => {
      const good = ctx.rng() < 0.55;
      return {
        category: 'folklore_occult',
        title: `【天の凶兆か吉兆か】夜空を裂く「ほうき星」に${ctx.nation.name}が騒然`,
        description: `幾夜にもわたって夜空を横切る長い光の尾を曳く彗星が出現。${ctx.nation.name}の民は${
          good
            ? '「新しい英雄と豊穣を告げる天の松明だ」と焚き火を囲んで祝祭を開いた。'
            : '「天界で神々の戦いが始まった不吉な印だ」と恐れ、供物を積んで災厄の回避を祈り続けた。'
        }`,
        importance: 2,
        tags: ['神話時代', '迷信', '彗星', '吉凶', '天体異変'],
        dualNote: {
          leftLabel: '夜空を見上げる民',
          leftText: good
            ? '「あんなに美しい光の帯は初めて見た！ きっと今年は木の実も魚も溢れるほど採れるぞ！」'
            : '「空が血のように裂けている……今夜は子どもを外へ出すな、悪霊が降りてくる！」',
          rightLabel: `${rName(ctx)}の語り部`,
          rightText: '「同じ星を見ても、吉と喜ぶ民と凶と恐れる民がいる。人の心は空よりも不思議なものだ。」',
        },
        effect: { color: good ? '#d4a64a' : '#6d437a', label: 'ほうき星の兆し', kind: 'star', radius: 54 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 7);
          nation.stability = clampStab(nation.stability + (good ? 5 : -4));
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // C. MYTHS & LEGENDS (神話と伝説)
  // --------------------------------------------------------------------------
  {
    id: 'dawn_creation_myth',
    weight: () => 1.45,
    build: (ctx) => {
      const myth = pick(CREATION_MYTHS, ctx.rng);
      return {
        category: 'religion_art',
        title: `【創世神話】${ctx.nation.name}に口承神話${myth.title}が語り継がれる`,
        description: `焚き火の煙が星々へ昇る夜、${ctx.nation.name}の語り部たちによって${myth.title}が紡がれた。${myth.summary}。この物語はやがて一族の誇りと世界観の核となってゆく。`,
        importance: 3,
        tags: ['神話時代', '神話・伝説', '創世神話', '口承伝承'],
        dualNote: {
          leftLabel: '焚き火の語り部',
          leftText: '「聴くがよい子らよ。我らがどこから来て、なぜこの大河を愛するのか――その答えはすべて始まりの歌にある。」',
          rightLabel: `${rName(ctx)}の異伝`,
          rightText: '「我らの伝承では世界を創ったのは風の鷹神だが……隣の一族の創世譚もなかなか壮大だな。」',
        },
        effect: { color: '#b5862e', label: '創世神話誕生', kind: 'golden', radius: 58 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          nation.stability = clampStab(nation.stability + 7);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_giant_beast_spirit',
    weight: () => 1.4,
    build: (ctx) => {
      const enc = pick(GIANT_BEASTS, ctx.rng);
      const hunter = ctx.livingHero ? ctx.livingHero.name : '名もなき若き狩人';
      return {
        category: 'folklore_occult',
        title: `【巨獣・精霊伝説】${ctx.nation.name}の${hunter}、${enc.place}で「${enc.beast}」に遭遇！`,
        description: `${enc.place}へ分け入った${hunter}が、人知を超えた威容を放つ「${enc.beast}」と対峙したという伝説が生まれた。矢を放たず静かに頭を垂れたところ、巨獣は光を残して霧へ消え、以来その地は神聖な伝承の舞台となった。`,
        importance: 3,
        tags: ['神話時代', '神話・伝説', '太古の巨獣', '精霊遭遇'],
        involveHero: Boolean(ctx.livingHero),
        dualNote: {
          leftLabel: `${hunter}の証言`,
          leftText: `「あれはただの獣ではない。瞳の奥に千年の森と星が映っていた……弓を引くことなどできなかったのだ。」`,
          rightLabel: '集落の子どもたち',
          rightText: '「ねえ、その白い巨獣は今でも霧の向こうで僕たちを見守っているの？」',
        },
        effect: { color: '#3e7a48', label: '太古の巨獣伝説', kind: 'star', radius: 58 },
        apply: ({ nation, livingHero }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 10);
          nation.cultureLevel = clampStat(nation.cultureLevel + 9);
          return livingHero
            ? {
                heroFameDelta: 14,
                heroChapter: {
                  title: `神話の章：「${enc.beast}」との邂逅`,
                  prose: `${enc.place}にて${livingHero.name}は太古の主「${enc.beast}」と目を見交わしたという。以来、その名には神々の加護が宿ると語り継がれた。`,
                  rivalFootnote: `${rName(ctx)}の囁き：「どうせ霧の見間違いだろう……だが、あの一族の士気が異常に上がったのは厄介だ。」`,
                },
              }
            : {};
        },
      };
    },
  },
  {
    id: 'dawn_hero_deification',
    weight: () => 1.35,
    build: (ctx) => {
      const heroLabel = ctx.livingHero
        ? `伝説の導き手・${ctx.livingHero.name}`
        : pick(['猛獣から村を守った初代狩人', '大飢饉に実りの谷を見つけた老母', '最初の火を灯した始祖の長老'], ctx.rng);
      const deityTitle = pick(['大河の守護祖神', '焚き火と恵みの祖霊', '星導きの英雄神', '森と狩りの始祖神'], ctx.rng);
      return {
        category: 'hero_betrayal',
        title: `【始祖の神格化】${ctx.nation.name}の民、${heroLabel}を「${deityTitle}」として祀る！`,
        description: `幾世代にもわたり語り継がれるうち、${heroLabel}の武勇と知恵は人間を超えた奇跡として膨らみ、ついに「${deityTitle}」として祭壇と祈りの対象へと昇華された。`,
        importance: 3,
        tags: ['神話時代', '神話・伝説', '英雄神格化', '始祖神'],
        involveHero: Boolean(ctx.livingHero),
        dualNote: {
          leftLabel: `${ctx.nation.name}の祭司`,
          leftText: `「${deityTitle}は今も雲の上から我らを見守り、危機の折には必ず道を示してくださる！」`,
          rightLabel: `${rName(ctx)}の老語り部`,
          rightText: '「昔はただの勇敢な人間だったはずだが、百年も語り継げば人は神になるものなのだな。」',
        },
        effect: { color: '#d4a64a', label: '始祖英雄の神格化', kind: 'golden', radius: 60 },
        apply: ({ nation, livingHero }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 12);
          nation.stability = clampStab(nation.stability + 8);
          nation.militaryPower = clampStat(nation.militaryPower + 5);
          return livingHero ? { heroFameDelta: 18 } : {};
        },
      };
    },
  },
  {
    id: 'dawn_sacred_grove_forbidden',
    weight: () => 1.25,
    build: (ctx) => {
      const grove = pick(FORBIDDEN_GROVES, ctx.rng);
      return {
        category: 'folklore_occult',
        title: `【聖域と禁足地】${ctx.nation.name}領内の「${grove}」が神域と定められる`,
        description: `${ctx.biomeLabel}の奥に広がる「${grove}」は神々が降り立つ聖域とされ、みだりに木を伐り獣を追うことが禁じられた。神話の畏れが結果として豊かな原生自然を幾世紀も守り抜くこととなった。`,
        importance: 2,
        tags: ['神話時代', '神話・伝説', '聖なる森', '禁足地', '神域'],
        dualNote: {
          leftLabel: '境界の標石を置く長老',
          leftText: '「ここより先は神々の庭だ。人の欲を持ち込まねば、森は永遠に清らかな水を湧かせ続けるだろう。」',
          rightLabel: '好奇心旺盛な若者',
          rightText: '「一度だけ境目の木陰から覗いたけれど、見たこともない青い蝶が舞っていて息を呑んだよ。」',
        },
        effect: { color: '#2e6f4e', label: '聖域・禁足地', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 8);
          nation.stability = clampStab(nation.stability + 5);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_oral_epic_poetry',
    weight: () => 1.35,
    build: (ctx) => {
      const epicTitle = pick(
        ['『大河渡りと七つの試練の歌』', '『氷の冬を越えた始祖たちの叙事詩』', '『星々の戦いと最初の夜明けの謡』', '『白鹿を追った兄弟の長詩』'],
        ctx.rng
      );
      return {
        category: 'academia_culture',
        title: `【口承叙事詩】${ctx.nation.name}の焚き火で長編謡${epicTitle}が歌い継がれる`,
        description: `まだ文字を持たぬ時代、骨笛と獣皮の太鼓に乗せて何百節にも及ぶ口承叙事詩${epicTitle}が紡がれた。長老から若者へ暗誦で受け継がれる韻律が、部族の歴史と言葉を磨き上げてゆく。`,
        importance: 2,
        tags: ['神話時代', '神話・伝説', '口承叙事詩', '語り部', '原始音楽'],
        dualNote: {
          leftLabel: '老語り部',
          leftText: '「文字がなくても、歌の拍子に載せた記憶は石よりも長く生き残る。さあ、次の節を復唱せよ！」',
          rightLabel: `${rName(ctx)}の旅の楽師`,
          rightText: '「あの一族の長い歌は実に耳に残る。旋律だけでも持ち帰って我が集落で奏でてみよう。」',
        },
        effect: { color: '#b5862e', label: '口承叙事詩', kind: 'golden', radius: 52 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 11);
          nation.stability = clampStab(nation.stability + 4);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_flood_ark_legend',
    weight: () => 1.1,
    build: (ctx) => {
      return {
        category: 'folklore_occult',
        title: `【大洪水神話】${ctx.nation.name}に「世界を呑んだ太古の大水と木舟」の伝説が刻まれる`,
        description: `かつて四十日の豪雨で大地が沈んだ際、鳥の導きで高い山頂へ辿り着いた一艘の木舟から人類が再び広がったという大洪水伝承が、${ctx.nation.name}の祭りで厳粛に語られるようになった。`,
        importance: 2,
        tags: ['神話時代', '神話・伝説', '大洪水神話', '口承伝承'],
        dualNote: {
          leftLabel: '祭りの語り部',
          leftText: '「川は恵みであると同時に、怒れば世界を洗い流す。高台に舟を繋ぐ知恵を忘れるな。」',
          rightLabel: '後世の比較神話学者',
          rightText: '「大陸のあちこちの民族に驚くほど似た大洪水神話が残っているのは、氷河期後の記憶なのかもしれない。」',
        },
        effect: { color: '#2c688a', label: '大洪水神話', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 9);
          nation.stability = clampStab(nation.stability + 4);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_sky_river_constellation',
    weight: () => 1.15,
    build: (ctx) => {
      const constellation = pick(['大河の白鳥座', '弓を引く始祖の星列', '双子の火種星', '眠る巨亀の星環', '羽蛇の星帯', '海溝の蒼鯨座'], ctx.rng);
      return {
        category: 'religion_art',
        title: `【星座神話】${ctx.nation.name}の民、夜空に「${constellation}」の物語を刻む`,
        description: `澄み渡る夜空の星々を「${constellation}」と呼び、季節ごとの方角と部族の教えを星々の物語に結びつける風習が定着した。見上げるだけで迷わず帰れる「天の地図」がここに生まれた。`,
        importance: 2,
        tags: ['神話時代', '神話・伝説', '星座神話', '夜空の語り'],
        dualNote: {
          leftLabel: '夜空を指さす母',
          leftText: `「森で道に迷ったら、あの${constellation}を探すんだよ。あれが私らの集落へ帰る目印だからね。」`,
          rightLabel: '旅の狩人',
          rightText: '「昼は山と川、夜は星々の物語が道案内だ。もう見知らぬ荒野も怖くはない。」',
        },
        effect: { color: '#4c5c96', label: '星座神話', kind: 'star', radius: 50 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 8);
          nation.techLevel = clampStat(nation.techLevel + 4);
          return {};
        },
      };
    },
  },

  // --------------------------------------------------------------------------
  // D. ASIAN, MESOAMERICAN/ANDEAN & UNDERSEA/ABYSSAL MYTHIC/DAWN EVENTS
  // --------------------------------------------------------------------------
  {
    id: 'dawn_asian_rice_silk_jade',
    weight: () => 1.35,
    build: (ctx) => {
      const find = pick(
        [
          { name: '湿地帯の野生稲の穂摘みと水辺栽培', detail: '泥田に水を引いて稲を育てる原初の稲作が芽生え、多くの民を養う豊かな実りをもたらした。' },
          { name: '桑の葉を喰む繭から紡いだ輝く絹糸', detail: '湯に浸した白い繭から細く強い糸が解けることに気づき、祭司の聖衣と交易の至宝が生まれた。' },
          { name: '河原の翡翠原石を砂と竹で磨いた勾玉と玉璧', detail: '何ヶ月もかけて磨き上げた緑の玉は、天と地を繋ぐ霊力が宿る護符として尊ばれた。' },
          { name: '山野の茶葉を煮出した醒め湯と竹細工', detail: '湧き水に香り高い野茶の葉を浮かべて飲む風習と、しなやかな竹籠・竹笛の知恵が集落へ広まった。' },
        ],
        ctx.rng
      );
      return {
        category: 'invention',
        title: `【東方黎明の知恵】${ctx.nation.name}で「${find.name}」が発見される`,
        description: `${campName(ctx)}の民が自然と向き合う中で「${find.name}」を見出した。${find.detail}`,
        importance: 2,
        tags: ['神話時代', '人類の黎明期', '東方文明', '初歩的発見'],
        dualNote: {
          leftLabel: `${campName(ctx)}の賢者`,
          leftText: '「水と土と草木の巡りに寄り添えば、大地は尽きぬ恵みを返してくれる。」',
          rightLabel: `${rName(ctx)}の旅人`,
          rightText: '「あの水辺の集落で振る舞われた香り高い茶と緑の玉の美しさが忘れられない。」',
        },
        effect: { color: '#4d7c3f', label: '東方黎明の知恵', kind: 'golden', radius: 52 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 6);
          nation.cultureLevel = clampStat(nation.cultureLevel + 9);
          return { popFactor: 1.05 };
        },
      };
    },
  },
  {
    id: 'dawn_asian_dragon_vein_myth',
    weight: () => 1.25,
    build: (ctx) => {
      const myth = pick(
        [
          { name: '大河を治める蒼龍と五色の石の伝承', desc: '天の裂け目を五色の石で塞ぎ、氾濫する大河を蒼龍が導いたという東方の創世神話が語り継がれ始めた。' },
          { name: '山河の気を読む原初の風水・陰陽の言い伝え', desc: '北に山を背負い南に川を望む地に集落を築くと栄えるという、大地の気の流れを敬う習俗が根付いた。' },
          { name: '竹林の奥に棲む白狐と五穀豊穣の神託', desc: '収穫前に現れる白い獣を山の使いと信じ、初穂を供える厳かな秋の祭りが始まった。' },
        ],
        ctx.rng
      );
      return {
        category: 'folklore_occult',
        title: `【東方神話・迷信】${ctx.nation.name}に「${myth.name}」が広まる`,
        description: `${myth.desc}`,
        importance: 2,
        tags: ['神話時代', '東方神話', '迷信', '龍脈・精霊'],
        dualNote: {
          leftLabel: '里の老語り部',
          leftText: '「山と川の姿をよく見よ。そこには眠れる龍の背骨が走っているのだ。」',
          rightLabel: '若き開拓者',
          rightText: '「長老の教え通り南向きの河岸に家を建てたら、冬の北風が嘘のように和らいだよ！」',
        },
        effect: { color: '#2f7c78', label: '蒼龍・風水伝承', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 9);
          nation.magicLevel = clampStat(nation.magicLevel + 6);
          nation.stability = clampStab(nation.stability + 5);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_mesoamerican_maize_obsidian_quipu',
    weight: () => 1.35,
    build: (ctx) => {
      const find = pick(
        [
          { name: '黄金玉蜀黍（トウモロコシ）とカカオの実の栽培', detail: '密林の恵みから甘い穀粒と香り高いカカオ豆を育てる技が生まれ、神聖な飲み物と主食が確立された。' },
          { name: '火山の黒曜石刃と翡翠の祭祀仮面', detail: 'ガラスのように鋭い黒曜石の刃と緑の翡翠仮面が、狩りと太陽祭の象徴として尊ばれた。' },
          { name: '色糸の結び目で数と季節を記す原初の「結縄（キープ）」', detail: '文字のない時代に、紐の結び目の位置と色で収穫量や月の巡りを正確に記録する知恵が誕生した。' },
          { name: '急峻な山腹を石で段状に切り拓く原初の棚田と芋栽培', detail: '高地の寒暖差を活かして色とりどりの塊茎芋と穀物を育てる雲上の農耕が始まった。' },
        ],
        ctx.rng
      );
      return {
        category: 'invention',
        title: `【太陽と密林の発見】${ctx.nation.name}で「${find.name}」が芽生える`,
        description: `${campName(ctx)}の民が「${find.name}」を編み出した。${find.detail}`,
        importance: 2,
        tags: ['神話時代', '人類の黎明期', '中南米・アンデス風', '初歩的発見'],
        dualNote: {
          leftLabel: '結縄と種を護る長老',
          leftText: '「この結び目と黄金の粒こそ、太陽神が我らに授けた暮らしの柱だ。」',
          rightLabel: `${rName(ctx)}の斥候`,
          rightText: '「文字を書かずに紐の結び目だけで十年の収穫を覚えているとは驚くべき知恵だ！」',
        },
        effect: { color: '#b58428', label: '太陽・密林の発見', kind: 'golden', radius: 52 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 6);
          nation.cultureLevel = clampStat(nation.cultureLevel + 9);
          return { popFactor: 1.05 };
        },
      };
    },
  },
  {
    id: 'dawn_mesoamerican_feathered_serpent_myth',
    weight: () => 1.25,
    build: (ctx) => {
      const myth = pick(
        [
          { name: '翼持つ翡翠の羽蛇神と石壇の太陽祭', desc: '春分と秋分に石段へ落ちる影が巨大な羽蛇の姿を描くという伝承が生まれ、太陽の巡りを祈る祭壇が築かれた。' },
          { name: '日食を呼ぶ黒ジャガーの迷信と石笛の祓い', desc: '太陽が欠けるのは天の黒ジャガーが噛みつくためだと信じられ、密林中に石笛と太鼓の音が鳴り響いた。' },
          { name: '雲上のコンドル神が運んだ黄金の杖伝説', desc: '大いなるコンドルが山脈の頂へ落とした黄金の杖の地に、永遠に滅びぬ都が建つという神話が語り継がれた。' },
        ],
        ctx.rng
      );
      return {
        category: 'religion_art',
        title: `【太陽神話・密林伝承】${ctx.nation.name}に「${myth.name}」が刻まれる`,
        description: `${myth.desc}`,
        importance: 2,
        tags: ['神話時代', '中南米・アンデス風', '神話・伝説', '太陽暦'],
        dualNote: {
          leftLabel: '石壇の星見祭司',
          leftText: '「石段の影が蛇のように這う日こそ、種を蒔き太陽へ感謝を捧げる聖なる節目だ。」',
          rightLabel: '集落の若者',
          rightText: '「緑の羽根を纏った神の物語を聞くと、密林の闇も誇らしく思えてくるよ。」',
        },
        effect: { color: '#b85f30', label: '羽蛇・太陽神話', kind: 'golden', radius: 54 },
        apply: ({ nation }) => {
          nation.cultureLevel = clampStat(nation.cultureLevel + 10);
          nation.magicLevel = clampStat(nation.magicLevel + 6);
          return {};
        },
      };
    },
  },
  {
    id: 'dawn_abyssal_pearl_tidal_lore',
    weight: () => 1.35,
    build: (ctx) => {
      const find = pick(
        [
          { name: '素潜りによる真珠採取と発光貝の灯り', detail: '浅瀬と岩礁へ潜る海人たちが、闇夜に淡く光る深海貝と真珠を集めて夜の集落を照らす知恵を見出した。' },
          { name: '潮の満ち引きと海流を読む「波紋の海図」', detail: '流木と貝殻を編み合わせた原初の海流盤で、潮目と嵐の兆しを読み解く技が沿岸部族に広まった。' },
          { name: '珊瑚礁の潮溜まりを活かした原初の魚垣（いしがき）漁', detail: '引き潮で魚を残す珊瑚石の囲いを築き、嵐の日でも安定した海の幸を得られるようになった。' },
        ],
        ctx.rng
      );
      return {
        category: 'invention',
        title: `【蒼海黎明の知恵】${ctx.nation.name}の沿岸で「${find.name}」が生まれる`,
        description: `${campName(ctx)}の海辺の民が「${find.name}」を会得した。${find.detail}`,
        importance: 2,
        tags: ['神話時代', '人類の黎明期', '海底・深海文明', '初歩的発見', '潮汐'],
        dualNote: {
          leftLabel: '蒼海の潜り手',
          leftText: '「波の底には陸よりも豊かな庭が広がっている。潮の流れに逆らわず身を任せれば海は優しい。」',
          rightLabel: '内陸の狩人',
          rightText: '「夜に青白く光る貝の灯りだって？ 海の民は星を水底から拾ってくるのか！」',
        },
        effect: { color: '#2f6c8a', label: '蒼海黎明の知恵', kind: 'ripple', radius: 52 },
        apply: ({ nation }) => {
          nation.techLevel = clampStat(nation.techLevel + 6);
          nation.cultureLevel = clampStat(nation.cultureLevel + 8);
          return { popFactor: 1.04 };
        },
      };
    },
  },
  {
    id: 'dawn_abyssal_leviathan_coral_myth',
    weight: () => 1.3,
    build: (ctx) => {
      const myth = pick(
        [
          { name: '海溝の底に眠る蒼き巨獣（リヴァイアサン）と潮汐の誓い', desc: '大津波を鎮めるため、長老が真珠と歌を海溝へ捧げたところ、深海から蒼く光る巨獣が顔を覗かせて波を静めたという伝説が生まれた。' },
          { name: '波の彼方に沈む「発光珊瑚の宮殿」と水棲の民の噂', desc: '嵐の夜、水面の底で七色に瞬く珊瑚の城塞と、鱗を持つ両棲の民の歌声を聴いたという漁師の証言が神秘の伝承となった。' },
          { name: '海面の青い夜光虫を「海神の灯火」と崇める迷信', desc: '夜の波が青白く燃え上がる現象を深海の精霊が道を示す合図と信じ、舟出の吉凶を占う習俗が根付いた。' },
        ],
        ctx.rng
      );
      return {
        category: 'folklore_occult',
        title: `【深海神話・蒼海伝承】${ctx.nation.name}に「${myth.name}」が語り継がれる`,
        description: `${myth.desc}`,
        importance: 3,
        tags: ['神話時代', '海底・深海文明', '神話・伝説', '深海巨獣', '迷信'],
        dualNote: {
          leftLabel: '海辺の語り部',
          leftText: '「海溝の奥深くには、陸の民がまだ知らぬ光の都と古き主が息づいているのだよ。」',
          rightLabel: `${rName(ctx)}の旅人`,
          rightText: '「夜の入江が青く光るのを見た時、本当に水底に誰かが暮らしているように思えた。」',
        },
        effect: { color: '#2c688a', label: '深海巨獣・珊瑚伝説', kind: 'star', radius: 56 },
        apply: ({ nation }) => {
          nation.magicLevel = clampStat(nation.magicLevel + 9);
          nation.cultureLevel = clampStat(nation.cultureLevel + 9);
          return {};
        },
      };
    },
  },
];

export function generateMythicDawnEvent(
  ctx: EventGenContext,
  recentTemplateIds: string[]
): GeneratedProceduralEvent {
  const eligible = MYTHIC_DAWN_BLUEPRINTS.map((bp) => ({
    bp,
    weight: bp.weight ? bp.weight(ctx) : 1.0,
  })).filter((entry) => entry.weight > 0);

  const fresh = eligible.filter((entry) => !recentTemplateIds.includes(entry.bp.id));
  const pool = fresh.length > 0 ? fresh : eligible;

  let totalWeight = 0;
  for (const entry of pool) totalWeight += entry.weight;

  let r = ctx.rng() * totalWeight;
  let chosen = pool[pool.length - 1].bp;
  for (const entry of pool) {
    r -= entry.weight;
    if (r <= 0) {
      chosen = entry.bp;
      break;
    }
  }

  const built = chosen.build(ctx);
  return {
    templateId: chosen.id,
    ...built,
  };
}
