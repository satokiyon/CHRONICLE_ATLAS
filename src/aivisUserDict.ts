/**
 * CHRONICLE ATLAS 用 AivisSpeech Engine（VOICEVOX互換）ユーザー辞書定義。
 *
 * - AivisSpeech Engine 接続時に GET /user_dict と照合し、未登録語のみを自動登録する。
 * - http://127.0.0.1:10101/setting から手動インポート可能な JSON 出力にも対応。
 * - 未同期・同期失敗時は同じ定義をひらがなへ変換し、jaPronunciation.ts の
 *   フォールバック辞書として自動利用する。
 */

export type AivisUserDictWordType = 'PROPER_NOUN' | 'COMMON_NOUN' | 'VERB' | 'ADJECTIVE' | 'SUFFIX';

export interface AivisUserDictEntry {
  surface: string;
  pronunciation: string;
  accentType: number;
  wordType: AivisUserDictWordType;
  priority: number;
}

export interface AivisUserDictImportWord {
  surface: string;
  pronunciation: string;
  accent_type: number;
  word_type: AivisUserDictWordType;
  priority: number;
}

type RawEntry = readonly [
  surface: string,
  pronunciation: string,
  accentType: number,
  wordType?: AivisUserDictWordType,
  priority?: number,
];

const RAW_AIVIS_USER_DICT: ReadonlyArray<RawEntry> = [
  // --- 国名・都市名・地名パーツ（civData.ts / cataclysms.ts 等） ---
  ['陽炎', 'カゲロウ', 0, 'COMMON_NOUN', 8],
  ['陽炎の塩原', 'カゲロウノシオバラ', 0, 'PROPER_NOUN', 8],
  ['塩原', 'シオバラ', 0, 'PROPER_NOUN', 7],
  ['瑞龍', 'ズイリュウ', 0, 'PROPER_NOUN', 8],
  ['翠嵐', 'スイラン', 0, 'PROPER_NOUN', 8],
  ['朱雀', 'スザク', 1, 'PROPER_NOUN', 8],
  ['玄武', 'ゲンブ', 1, 'PROPER_NOUN', 8],
  ['蓬莱', 'ホウライ', 0, 'PROPER_NOUN', 8],
  ['天翔', 'テンショウ', 0, 'PROPER_NOUN', 8],
  ['青蓮', 'セイレン', 0, 'PROPER_NOUN', 8],
  ['白鳳', 'ハクホウ', 0, 'PROPER_NOUN', 8],
  ['蒼穹', 'ソウキュウ', 0, 'COMMON_NOUN', 8],
  ['飛鳥', 'アスカ', 1, 'PROPER_NOUN', 8],
  ['福知山', 'フクチヤマ', 3, 'PROPER_NOUN', 8],
  ['潮音', 'シオネ', 0, 'PROPER_NOUN', 8],
  ['蒼溝', 'ソウコウ', 0, 'PROPER_NOUN', 8],
  ['海淵', 'カイエン', 0, 'COMMON_NOUN', 8],
  ['極光', 'キョッコウ', 0, 'COMMON_NOUN', 8],
  ['黄金蓮', 'オウゴンレン', 0, 'PROPER_NOUN', 8],
  ['紅玉', 'コウギョク', 1, 'COMMON_NOUN', 8],
  ['紅玉宮', 'コウギョクキュウ', 0, 'PROPER_NOUN', 8],
  ['白河', 'シラカワ', 0, 'PROPER_NOUN', 8],
  ['金砂', 'キンサ', 1, 'PROPER_NOUN', 8],
  ['星見', 'ホシミ', 0, 'PROPER_NOUN', 8],
  ['蒼港', 'ソウコウ', 0, 'PROPER_NOUN', 8],
  ['翡翠', 'ヒスイ', 0, 'COMMON_NOUN', 8],
  ['暁', 'アカツキ', 0, 'COMMON_NOUN', 8],
  ['月影', 'ツキカゲ', 0, 'COMMON_NOUN', 8],
  ['鉄床', 'カナトコ', 0, 'COMMON_NOUN', 8],
  ['風見', 'カザミ', 0, 'PROPER_NOUN', 8],
  ['霧峰', 'キリミネ', 0, 'PROPER_NOUN', 8],
  ['珊瑚', 'サンゴ', 1, 'COMMON_NOUN', 8],
  ['琥珀', 'コハク', 0, 'COMMON_NOUN', 8],
  ['銀橋', 'ギンキョウ', 0, 'PROPER_NOUN', 8],
  ['天蓋', 'テンガイ', 0, 'COMMON_NOUN', 8],
  ['深緑', 'シンリョク', 0, 'COMMON_NOUN', 7],
  ['青磁', 'セイジ', 1, 'COMMON_NOUN', 8],
  ['朱門', 'シュモン', 1, 'PROPER_NOUN', 8],
  ['蓮池', 'ハスイケ', 2, 'PROPER_NOUN', 8],
  ['龍門', 'リュウモン', 0, 'PROPER_NOUN', 8],
  ['黒曜', 'コクヨウ', 0, 'COMMON_NOUN', 8],
  ['黒曜石', 'コクヨウセキ', 3, 'COMMON_NOUN', 8],
  ['結縄', 'ケツジョウ', 0, 'COMMON_NOUN', 8],
  ['潮門', 'シオモン', 0, 'PROPER_NOUN', 8],
  ['薔薇水', 'バラスイ', 0, 'COMMON_NOUN', 8],
  ['白夜', 'ビャクヤ', 1, 'COMMON_NOUN', 8],
  ['大河', 'タイガ', 1, 'COMMON_NOUN', 8],
  ['島嶼', 'トウショ', 1, 'COMMON_NOUN', 8],
  ['都護府', 'トゴフ', 2, 'PROPER_NOUN', 8],
  ['大汗国', 'ダイカンコク', 3, 'PROPER_NOUN', 8],
  ['中興朝', 'チュウコウチョウ', 0, 'PROPER_NOUN', 8],
  ['海商朝', 'カイショウチョウ', 0, 'PROPER_NOUN', 8],
  ['蒼天領', 'ソウテンリョウ', 0, 'PROPER_NOUN', 8],
  ['翠樹領', 'スイジュリョウ', 0, 'PROPER_NOUN', 8],
  ['宝船領', 'タカラブネリョウ', 0, 'PROPER_NOUN', 8],

  // --- 人名・英雄・奇才・天才・二つ名（civData.ts） ---
  ['明蘭', 'メイラン', 0, 'PROPER_NOUN', 8],
  ['玄宗', 'ゲンソウ', 1, 'PROPER_NOUN', 8],
  ['翠蓮', 'スイレン', 0, 'PROPER_NOUN', 8],
  ['蒼真', 'ソウマ', 1, 'PROPER_NOUN', 8],
  ['李白雲', 'リハクウン', 3, 'PROPER_NOUN', 8],
  ['天海', 'テンカイ', 1, 'PROPER_NOUN', 8],
  ['花蓮', 'カレン', 1, 'PROPER_NOUN', 8],
  ['慧明', 'ケイメイ', 0, 'PROPER_NOUN', 8],
  ['光秀', 'ミツヒデ', 2, 'PROPER_NOUN', 8],
  ['烈火丸', 'レッカマル', 3, 'PROPER_NOUN', 8],
  ['虎徹', 'コテツ', 0, 'PROPER_NOUN', 8],
  ['朱音', 'アカネ', 0, 'PROPER_NOUN', 8],
  ['蒼穹丸', 'ソウキュウマル', 4, 'PROPER_NOUN', 8],
  ['白銀衛', 'シロガネエ', 4, 'PROPER_NOUN', 8],
  ['迅雷', 'ジンライ', 0, 'PROPER_NOUN', 8],
  ['楓牙', 'フウガ', 1, 'PROPER_NOUN', 8],
  ['天翔丸', 'テンショウマル', 4, 'PROPER_NOUN', 8],
  ['黒鉄', 'クロガネ', 0, 'PROPER_NOUN', 8],
  ['月詠', 'ツクヨミ', 2, 'PROPER_NOUN', 8],
  ['紫苑', 'シオン', 1, 'PROPER_NOUN', 8],
  ['紅蓮華', 'グレンゲ', 2, 'PROPER_NOUN', 8],
  ['白露', 'シラツユ', 2, 'PROPER_NOUN', 8],
  ['夕凪', 'ユウナギ', 0, 'PROPER_NOUN', 8],
  ['玉響', 'タマユラ', 0, 'PROPER_NOUN', 8],
  ['胡蝶', 'コチョウ', 1, 'PROPER_NOUN', 8],
  ['星詠', 'ホシヨミ', 0, 'PROPER_NOUN', 8],
  ['星詠み', 'ホシヨミ', 0, 'COMMON_NOUN', 8],
  ['風花', 'カザハナ', 2, 'PROPER_NOUN', 8],
  ['算聖', 'サンセイ', 0, 'PROPER_NOUN', 8],
  ['渾天斎', 'コンテンサイ', 3, 'PROPER_NOUN', 8],
  ['玄理', 'ゲンリ', 1, 'PROPER_NOUN', 8],
  ['白澤', 'ハクタク', 0, 'PROPER_NOUN', 8],
  ['翠墨軒', 'スイボクケン', 3, 'PROPER_NOUN', 8],
  ['星暦堂', 'セイレキドウ', 3, 'PROPER_NOUN', 8],
  ['青藍', 'セイラン', 0, 'PROPER_NOUN', 8],
  ['知水', 'チスイ', 1, 'PROPER_NOUN', 8],
  ['天球斎', 'テンキュウサイ', 4, 'PROPER_NOUN', 8],
  ['白翼', 'ハクヨク', 0, 'COMMON_NOUN', 8],
  ['聖傑', 'セイケツ', 0, 'COMMON_NOUN', 8],
  ['一太刀', 'ヒトタチ', 2, 'COMMON_NOUN', 8],
  ['渾天儀', 'コンテンギ', 3, 'COMMON_NOUN', 8],
  ['紅蓮', 'グレン', 1, 'COMMON_NOUN', 8],
  ['蒼炎', 'ソウエン', 0, 'COMMON_NOUN', 8],
  ['織手', 'オリテ', 0, 'COMMON_NOUN', 8],
  ['語り部', 'カタリベ', 3, 'COMMON_NOUN', 8],
  ['楽聖', 'ガクセイ', 0, 'COMMON_NOUN', 8],
  ['詩聖', 'シセイ', 0, 'COMMON_NOUN', 8],
  ['彫師', 'ホリシ', 0, 'COMMON_NOUN', 8],
  ['鬼才', 'キサイ', 0, 'COMMON_NOUN', 8],
  ['奇才', 'キサイ', 0, 'COMMON_NOUN', 8],
  ['智将', 'チショウ', 0, 'COMMON_NOUN', 8],
  ['松明', 'タイマツ', 1, 'COMMON_NOUN', 8],
  ['翠翼', 'スイヨク', 0, 'COMMON_NOUN', 8],
  ['両棲', 'リョウセイ', 0, 'COMMON_NOUN', 8],
  ['陰陽', 'オンミョウ', 0, 'COMMON_NOUN', 8],

  // --- 時代名・歴史・天変地異・危機・ファンタジー/SF・文語難読語 ---
  ['傀儡', 'クグツ', 0, 'COMMON_NOUN', 8],
  ['機巧', 'キコウ', 0, 'COMMON_NOUN', 8],
  ['蒼光', 'ソウコウ', 0, 'COMMON_NOUN', 8],
  ['静謐', 'セイヒツ', 0, 'COMMON_NOUN', 8],
  ['豊穣', 'ホウジョウ', 0, 'COMMON_NOUN', 8],
  ['肥沃', 'ヒヨク', 0, 'COMMON_NOUN', 8],
  ['硝子', 'ガラス', 0, 'COMMON_NOUN', 8],
  ['巫女', 'ミコ', 1, 'COMMON_NOUN', 8],
  ['叡智', 'エイチ', 1, 'COMMON_NOUN', 8],
  ['稀代', 'キダイ', 1, 'COMMON_NOUN', 8],
  ['席巻', 'セッケン', 0, 'COMMON_NOUN', 8],
  ['飢饉', 'キキン', 1, 'COMMON_NOUN', 8],
  ['疫病', 'エキビョウ', 0, 'COMMON_NOUN', 8],
  ['勃発', 'ボッパツ', 0, 'COMMON_NOUN', 8],
  ['凱旋', 'ガイセン', 0, 'COMMON_NOUN', 8],
  ['禁呪', 'キンジュ', 1, 'COMMON_NOUN', 8],
  ['禁忌', 'キンキ', 1, 'COMMON_NOUN', 8],
  ['呪術', 'ジュジュツ', 1, 'COMMON_NOUN', 8],
  ['口承', 'コウショウ', 0, 'COMMON_NOUN', 8],
  ['玉蜀黍', 'トウモロコシ', 3, 'COMMON_NOUN', 8],
  ['黎明', 'レイメイ', 0, 'COMMON_NOUN', 8],
  ['終焉', 'シュウエン', 0, 'COMMON_NOUN', 8],
  ['興亡', 'コウボウ', 0, 'COMMON_NOUN', 8],
  ['要衝', 'ヨウショウ', 0, 'COMMON_NOUN', 8],
  ['版図', 'ハント', 1, 'COMMON_NOUN', 8],
  ['末裔', 'マツエイ', 0, 'COMMON_NOUN', 8],
  ['開闢', 'カイビャク', 0, 'COMMON_NOUN', 8],
  ['謳歌', 'オウカ', 1, 'COMMON_NOUN', 8],
  ['息吹', 'イブキ', 1, 'COMMON_NOUN', 8],
  ['灯火', 'トモシビ', 0, 'COMMON_NOUN', 8],
  ['彼方', 'カナタ', 1, 'COMMON_NOUN', 8],
  ['星辰', 'セイシン', 0, 'COMMON_NOUN', 8],
  ['星露', 'ホシツユ', 2, 'COMMON_NOUN', 8],
  ['星霜', 'セイソウ', 0, 'COMMON_NOUN', 8],
  ['星暦', 'セイレキ', 0, 'COMMON_NOUN', 8],
  ['竜脈', 'リュウミャク', 0, 'COMMON_NOUN', 8],
  ['潮汐', 'チョウセキ', 0, 'COMMON_NOUN', 8],
  ['深淵', 'シンエン', 0, 'COMMON_NOUN', 8],
  ['灌漑', 'カンガイ', 0, 'COMMON_NOUN', 8],
  ['大灌漑', 'ダイカンガイ', 3, 'COMMON_NOUN', 8],
  ['詩歌', 'シイカ', 1, 'COMMON_NOUN', 8],
  ['数多', 'アマタ', 1, 'COMMON_NOUN', 8],
  ['爪痕', 'ツメアト', 0, 'COMMON_NOUN', 8],
  ['産声', 'ウブゴエ', 0, 'COMMON_NOUN', 8],
  ['災厄', 'サイヤク', 0, 'COMMON_NOUN', 8],
  ['朝貢', 'チョウコウ', 0, 'COMMON_NOUN', 8],
  ['服属', 'フゾク', 0, 'COMMON_NOUN', 8],
  ['瘴気', 'ショウキ', 1, 'COMMON_NOUN', 8],
  ['蹂躙', 'ジュウリン', 0, 'COMMON_NOUN', 8],
  ['群雄割拠', 'グンユウカッキョ', 5, 'COMMON_NOUN', 8],
  ['遷都', 'セント', 1, 'COMMON_NOUN', 8],
  ['崩御', 'ホウギョ', 1, 'COMMON_NOUN', 8],
  ['叙事詩', 'ジョジシ', 2, 'COMMON_NOUN', 8],
  ['叙情詩', 'ジョジョウシ', 2, 'COMMON_NOUN', 8],
  ['大公', 'タイコウ', 1, 'COMMON_NOUN', 8],
  ['大帝', 'タイテイ', 0, 'COMMON_NOUN', 8],
  ['一夜', 'イチヤ', 2, 'COMMON_NOUN', 7],
  ['一挙', 'イッキョ', 1, 'COMMON_NOUN', 7],
  ['旅人', 'タビビト', 2, 'COMMON_NOUN', 8],
  ['狩人', 'カリュウド', 2, 'COMMON_NOUN', 8],
  ['雨乞い', 'アマゴイ', 2, 'COMMON_NOUN', 8],
  ['夢織り', 'ユメオリ', 0, 'COMMON_NOUN', 8],
  ['行方', 'ユクエ', 0, 'COMMON_NOUN', 8],
  ['異名', 'イミョウ', 0, 'COMMON_NOUN', 8],
  ['礎', 'イシズエ', 0, 'COMMON_NOUN', 8],
  ['楔', 'クサビ', 0, 'COMMON_NOUN', 8],
  ['轍', 'ワダチ', 0, 'COMMON_NOUN', 8],
  ['双肩', 'ソウケン', 0, 'COMMON_NOUN', 8],
  ['曙光', 'ショコウ', 0, 'COMMON_NOUN', 8],
  ['俊英', 'シュンエイ', 0, 'COMMON_NOUN', 8],
  ['卓見', 'タッケン', 0, 'COMMON_NOUN', 8],
  ['胆力', 'タンリョク', 1, 'COMMON_NOUN', 8],
  ['柱石', 'チュウセキ', 0, 'COMMON_NOUN', 8],
  ['旗印', 'ハタジルシ', 3, 'COMMON_NOUN', 8],
  ['戦塵', 'センジン', 0, 'COMMON_NOUN', 8],
  ['喝采', 'カッサイ', 0, 'COMMON_NOUN', 8],
  ['威容', 'イヨウ', 0, 'COMMON_NOUN', 8],
  ['学府', 'ガクフ', 1, 'COMMON_NOUN', 8],
  ['一陣', 'イチジン', 2, 'COMMON_NOUN', 8],
  ['大旱魃', 'ダイカンバツ', 3, 'COMMON_NOUN', 8],
  ['大干魃', 'ダイカンバツ', 3, 'COMMON_NOUN', 8],
  ['旱魃', 'カンバツ', 0, 'COMMON_NOUN', 8],
  ['干魃', 'カンバツ', 0, 'COMMON_NOUN', 8],
  ['干涸びた', 'ヒカラビタ', 3, 'ADJECTIVE', 8],
  ['古文書', 'コモンジョ', 2, 'COMMON_NOUN', 8],
  ['編年史', 'ヘンネンシ', 3, 'COMMON_NOUN', 8],
  ['簒奪', 'サンダツ', 0, 'COMMON_NOUN', 8],
  ['戴冠', 'タイカン', 0, 'COMMON_NOUN', 8],
  ['摂政', 'セッショウ', 1, 'COMMON_NOUN', 8],
  ['宰相', 'サイショウ', 0, 'COMMON_NOUN', 8],
  ['謀反', 'ムホン', 1, 'COMMON_NOUN', 8],
  ['叛乱', 'ハンラン', 0, 'COMMON_NOUN', 8],
  ['籠城', 'ロウジョウ', 0, 'COMMON_NOUN', 8],
  ['祭祀', 'サイシ', 1, 'COMMON_NOUN', 8],
  ['秘儀', 'ヒギ', 1, 'COMMON_NOUN', 8],
  ['鋳造', 'チュウゾウ', 0, 'COMMON_NOUN', 8],
  ['鍛造', 'タンゾウ', 0, 'COMMON_NOUN', 8],
  ['開墾', 'カイコン', 0, 'COMMON_NOUN', 8],
  ['暦法', 'レキホウ', 0, 'COMMON_NOUN', 8],
  ['冥界', 'メイカイ', 0, 'COMMON_NOUN', 8],
  ['永劫', 'エイゴウ', 0, 'COMMON_NOUN', 8],
  ['永劫回帰', 'エイゴウカイキ', 5, 'COMMON_NOUN', 8],
  ['刹那', 'セツナ', 1, 'COMMON_NOUN', 8],
  ['悠久', 'ユウキュウ', 0, 'COMMON_NOUN', 8],
  ['渾沌', 'コントン', 0, 'COMMON_NOUN', 8],
  ['斜陽', 'シャヨウ', 0, 'COMMON_NOUN', 8],
  ['中興', 'チュウコウ', 0, 'COMMON_NOUN', 8],
  ['栄華', 'エイガ', 1, 'COMMON_NOUN', 8],
  ['栄枯', 'エイコ', 1, 'COMMON_NOUN', 8],
  ['盛衰', 'セイスイ', 0, 'COMMON_NOUN', 8],
  ['乱世', 'ランセ', 1, 'COMMON_NOUN', 8],
  ['治世', 'チセイ', 1, 'COMMON_NOUN', 8],
  ['泰平', 'タイヘイ', 0, 'COMMON_NOUN', 8],
  ['凱歌', 'ガイカ', 1, 'COMMON_NOUN', 8],
  ['割譲', 'カツジョウ', 0, 'COMMON_NOUN', 8],
  ['蔓延', 'マンエン', 0, 'COMMON_NOUN', 8],
  ['竣工', 'シュンコウ', 0, 'COMMON_NOUN', 8],
  ['敷設', 'フセツ', 0, 'COMMON_NOUN', 8],
  ['架橋', 'カキョウ', 0, 'COMMON_NOUN', 8],
  ['掘削', 'クッサク', 0, 'COMMON_NOUN', 8],
  ['戯曲', 'ギキョク', 1, 'COMMON_NOUN', 8],
  ['系譜', 'ケイフ', 1, 'COMMON_NOUN', 8],
  ['碑文', 'ヒブン', 0, 'COMMON_NOUN', 8],
  ['逝去', 'セイキョ', 1, 'COMMON_NOUN', 8],
  ['陵墓', 'リョウボ', 1, 'COMMON_NOUN', 8],
  ['鎮魂', 'チンコン', 0, 'COMMON_NOUN', 8],
  ['砦', 'トリデ', 0, 'COMMON_NOUN', 8],
  ['魔導師', 'マドウシ', 2, 'COMMON_NOUN', 8],
  ['魔導', 'マドウ', 0, 'COMMON_NOUN', 8],
  ['魔素', 'マソ', 1, 'COMMON_NOUN', 8],
  ['丸木舟', 'マルキブネ', 3, 'COMMON_NOUN', 8],
  ['宿場町', 'シュクバマチ', 3, 'COMMON_NOUN', 8],
  ['随行記', 'ズイコウキ', 3, 'COMMON_NOUN', 8],
  ['好敵手', 'コウテキシュ', 3, 'COMMON_NOUN', 8],
  ['機械仕掛け', 'キカイジカケ', 4, 'COMMON_NOUN', 8],
  ['無主地', 'ムシュチ', 2, 'COMMON_NOUN', 8],
  ['国号', 'コクゴウ', 0, 'COMMON_NOUN', 8],
  ['執政', 'シッセイ', 0, 'COMMON_NOUN', 8],
  ['瓦解', 'ガカイ', 0, 'COMMON_NOUN', 8],
  ['王都', 'オウト', 1, 'COMMON_NOUN', 8],
  ['帝都', 'テイト', 1, 'COMMON_NOUN', 8],
  ['古都', 'コト', 1, 'COMMON_NOUN', 8],
  ['燈台', 'トウダイ', 0, 'COMMON_NOUN', 8],
  ['焚き火', 'タキビ', 0, 'COMMON_NOUN', 8],
  ['万象調和', 'バンショウチョウワ', 5, 'COMMON_NOUN', 8],
  ['聖泉湧出', 'セイセンユウシュツ', 5, 'COMMON_NOUN', 8],
  ['蒼白熱', 'ソウハクネツ', 4, 'COMMON_NOUN', 8],
  ['紅霧', 'ベニギリ', 0, 'COMMON_NOUN', 8],
  ['灰脈', 'カイミャク', 0, 'COMMON_NOUN', 8],
  ['第四次', 'ダイヨジ', 1, 'COMMON_NOUN', 8],
  ['律令王朝', 'リツリョウオウチョウ', 5, 'COMMON_NOUN', 8],
  ['雲上王朝', 'ウンジョウオウチョウ', 5, 'COMMON_NOUN', 8],
  ['秘術尖塔', 'ヒジュツセントウ', 5, 'COMMON_NOUN', 8],
];

// 重複を排除した正規リストを構築
const seenSurfaces = new Set<string>();
export const AIVIS_USER_DICT_ENTRIES: readonly AivisUserDictEntry[] = RAW_AIVIS_USER_DICT.filter(
  ([surface]) => {
    if (seenSurfaces.has(surface)) return false;
    seenSurfaces.add(surface);
    return true;
  }
).map(([surface, pronunciation, accentType, wordType = 'COMMON_NOUN', priority = 8]) => ({
  surface,
  pronunciation,
  accentType,
  wordType,
  priority,
}));

/**
 * 安定した決定論的UUID（v4形式）を生成する。
 * AivisSpeech / VOICEVOX の /import_user_dict が要求する UUID キー形式に準拠。
 */
function buildDeterministicUuid(index: number): string {
  const hex = (index + 1).toString(16).padStart(12, '0');
  return `c4a71a50-0001-4000-8000-${hex}`;
}

/**
 * AivisSpeech Engine の `POST /import_user_dict` および設定画面
 * (`http://127.0.0.1:10101/setting`) でそのままインポートできる JSON オブジェクトを生成する。
 */
export function buildAivisUserDictImportPayload(
  entries: readonly AivisUserDictEntry[] = AIVIS_USER_DICT_ENTRIES
): Record<string, AivisUserDictImportWord> {
  const payload: Record<string, AivisUserDictImportWord> = {};
  entries.forEach((entry, idx) => {
    payload[buildDeterministicUuid(idx)] = {
      surface: entry.surface,
      pronunciation: entry.pronunciation,
      accent_type: entry.accentType,
      word_type: entry.wordType,
      priority: entry.priority,
    };
  });
  return payload;
}

/** カタカナをひらがなへ変換（未同期時のフロントエンド読み補正フォールバック用） */
function katakanaToHiragana(str: string): string {
  return str.replace(/[\u30A1-\u30F6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

/**
 * ユーザー辞書が未同期・登録失敗時に jaPronunciation.ts で使用する
 * `[表記, ひらがな読み]` ペア一覧を返す。
 */
export function getAivisUserDictFallbackReadingPairs(): ReadonlyArray<readonly [string, string]> {
  return AIVIS_USER_DICT_ENTRIES.map((e) => [e.surface, katakanaToHiragana(e.pronunciation)] as const);
}
