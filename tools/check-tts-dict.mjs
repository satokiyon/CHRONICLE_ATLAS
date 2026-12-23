#!/usr/bin/env node
/**
 * CHRONICLE ATLAS 用 TTS 読み辞書チェック＆同期ツール
 *
 * 使い方:
 *   node tools/check-tts-dict.mjs                 # 重複・読み形式・JSON/README同期ズレを検査
 *   node tools/check-tts-dict.mjs --sync          # tools/aivis-user-dict.json と README.md の語数を同期
 *   node tools/check-tts-dict.mjs --diff [base]   # 変更差分の追加行から誤読候補、削除行から未使用語を検出
 *   node tools/check-tts-dict.mjs --unused        # 全辞書語のうちソース内で直接参照0件の語を棚卸し
 *   node tools/check-tts-dict.mjs --scan          # 全朗読テキストから未登録の誤読候補を網羅スキャン
 *   オプション: --aivis http://127.0.0.1:10101    # AivisSpeech Engine の接続先 URL
 *   オプション: --chibi                           # ローカル chibi-yomi (WASM int4) で読みを実測検証
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const DICT_TS_PATH = path.join(ROOT_DIR, 'src', 'aivisUserDict.ts');
const DICT_JSON_PATH = path.join(ROOT_DIR, 'tools', 'aivis-user-dict.json');
const README_PATH = path.join(ROOT_DIR, 'README.md');
const SRC_DIR = path.join(ROOT_DIR, 'src');

// 朗読テキストを含まない辞書・設定・純粋ロジック系ファイル
const SCAN_EXCLUDE_FILES = new Set([
  'aivisUserDict.ts',
  'chibiLocalEngine.ts',
  'chibiTtsClient.ts',
  'jaPronunciation.ts',
  'ttsProviders.ts',
  'platform.ts',
  'types.ts',
  'worldGen.ts',
  'eraBgm.ts',
  'eventVarietyUtils.ts',
  'renderer.ts',
]);

// 難読・神話・幻想・古語・音訓揺れを起こしやすい代表漢字
const TRICKY_KANJI_RE =
  /[磐坩堝謳昂蘇潤燈焔煉竈鍛鋳鎧兜槍戟矛楯砦濠壕筏櫂燭燼瘴骸屍棺柩墳塚廟祠巫僧侶禅傀儡卿宰摂慟哭幽玄秘禁呪詛祓禊硝琥珀翡翠珊瑚瑪瑙瑠璃曜亜磁蒼翠穹嵐瑞龍鳳凰麒麟鷲鷹隼鴉烏鯨亀蛇竜蜥蜴蝙蝠穿紡纏漂囁蠢聳翳湛佇慄哮咆嘶迸燻耀煌閃轟凪淀朽爛熾祓呑喰貪晒剥劈裂鑿祀祷謡唄詠]/;

// 誤読されやすい難読動詞・形容詞の語幹
const TRICKY_VERB_RE =
  /[謳昂蘇潤燈穿紡纏漂囁蠢聳翳湛佇慄哮咆嘶迸燻耀煌閃轟凪淀朽爛熾祓呑嚥噛齧喰貪晒曝剥劈裂鑿祀祷謡唄詠][ぁ-ん]{1,3}/g;

// 一般的な漢数字表現（ノイズ削減用）
const COMMON_NUMERAL_STOP_RE =
  /^(一方|一気|一斉|一部|一歩|一変|一族|一国|一時|一瞬|一新|一致|一掃|一体|一度|一人|一生|一般|一定|一連|一帯|一大|一次|二次|三次|四次|十分|十年|百年|千年|万年|二度|三度|二度目|三倍|二倍|千年前|百年先|千年先|千年後|五千年|数千年|数百年|数十年)$/;

// AivisSpeech 実機読みで誤読傾向が高いパターン
const SUSPECT_READING_RE =
  /フカウミ|ヒジリ|カミ\/|コガミ|タコ\/|イニシエ|マジュ(?!ツ|ウ)|テツト|ホジ|クエ|オオトリ|キュウイン|シンバナシ|セエシカ|ノリ$/;

/**
 * 朗読対象ファイルの相対パス一覧（src/*.ts および index.html）を返す。
 */
function getSpeechTargetFiles() {
  const srcFiles = fs
    .readdirSync(SRC_DIR)
    .filter((f) => f.endsWith('.ts') && !SCAN_EXCLUDE_FILES.has(f))
    .map((f) => `src/${f}`);
  if (fs.existsSync(path.join(ROOT_DIR, 'index.html'))) {
    srcFiles.push('index.html');
  }
  return srcFiles;
}

/**
 * 指定された相対パスが朗読対象ファイルかどうかを判定する。
 */
function isSpeechTargetFile(relPath) {
  const norm = relPath.replace(/\\/g, '/');
  if (norm === 'index.html') return true;
  if (!norm.startsWith('src/') || !norm.endsWith('.ts')) return false;
  const base = path.basename(norm);
  return !SCAN_EXCLUDE_FILES.has(base);
}

/**
 * src/aivisUserDict.ts の RAW_AIVIS_USER_DICT を解析してエントリ一覧と重複情報を返す。
 */
function parseAivisUserDictTs() {
  const src = fs.readFileSync(DICT_TS_PATH, 'utf8');
  const lines = src.split(/\r?\n/);

  const entries = [];
  const seen = new Map();
  const duplicates = [];
  const invalidPronunciations = [];

  let inArray = false;
  const entryRe = /^\s*\[\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*(\d+)(?:\s*,\s*'([^']+)')?(?:\s*,\s*(\d+))?\s*\]/;
  const validKanaRe = /^[ァ-ヶー]+$/;

  lines.forEach((line, idx) => {
    const lineNo = idx + 1;
    if (line.includes('const RAW_AIVIS_USER_DICT')) {
      inArray = true;
      return;
    }
    if (inArray && line.trim() === '];') {
      inArray = false;
      return;
    }
    if (!inArray) return;

    const m = line.match(entryRe);
    if (!m) return;

    const entry = {
      line: lineNo,
      surface: m[1],
      pronunciation: m[2],
      accent_type: Number(m[3]),
      word_type: m[4] || 'COMMON_NOUN',
      priority: Number(m[5] || 8),
    };

    if (!validKanaRe.test(entry.pronunciation)) {
      invalidPronunciations.push(entry);
    }

    if (seen.has(entry.surface)) {
      duplicates.push({ first: seen.get(entry.surface), dup: entry });
    } else {
      seen.set(entry.surface, entry);
      entries.push(entry);
    }
  });

  return { entries, duplicates, invalidPronunciations };
}

/**
 * AivisSpeech / VOICEVOX 互換の決定論的 UUID（v4形式）を生成する。
 * src/aivisUserDict.ts の buildDeterministicUuid と完全一致させる。
 */
function buildDeterministicUuid(index) {
  const hex = (index + 1).toString(16).padStart(12, '0');
  return `c4a71a50-0001-4000-8000-${hex}`;
}

/**
 * tools/aivis-user-dict.json 形式のオブジェクトを構築する。
 */
function buildImportPayload(entries) {
  const payload = {};
  entries.forEach((e, idx) => {
    payload[buildDeterministicUuid(idx)] = {
      surface: e.surface,
      pronunciation: e.pronunciation,
      accent_type: e.accent_type,
      word_type: e.word_type,
      priority: e.priority,
    };
  });
  return payload;
}

/**
 * README.md 内のユーザー辞書語数表記を最新語数へ置換したテキストを返す。
 */
function syncReadmeDictCountText(readmeText, count) {
  return readmeText
    .replace(/(\*\*)\d+語(\*\*\s*の難読語・歴史用語・架空名称向けユーザー辞書)/g, `$1${count}語$2`)
    .replace(/(###\s*難読語ユーザー辞書（)\d+語(）)/g, `$1${count}語$2`)
    .replace(/(aivisUserDict\.ts\s+#\s*AivisSpeech\s*用\s*)\d+語(ユーザー辞書定義)/g, `$1${count}語$2`);
}

/**
 * 1行のソースコードから文字列リテラル内の未登録候補を抽出する。
 */
function extractCandidatesFromLine(line, registered, sample, candidates, includeBroaderKanji = false) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('import ')) return;

  const addCandidate = (w, cat) => {
    if (registered.has(w)) return;
    if (!candidates.has(w)) candidates.set(w, { cat, count: 0, sample });
    candidates.get(w).count++;
  };

  // HTML行またはTSの文字列リテラル内を対象にする
  const segments = sample.startsWith('index.html')
    ? [trimmed.replace(/<[^>]+>/g, ' ')]
    : (trimmed.match(/(['"`])(?:\\.|(?!\1)[\s\S])*?\1/g) || []).map((s) => s.slice(1, -1));

  for (const inner of segments) {
    if (!/[一-龥]/.test(inner)) continue;

    // 1. 難読・幻想漢字を含む2〜5字熟語（差分モードでは一般2〜4字熟語も少し広めに確認）
    for (const w of inner.match(/[一-龥々ヶ]{2,5}/g) || []) {
      if (TRICKY_KANJI_RE.test(w)) {
        addCandidate(w, '難読・幻想語');
      } else if (includeBroaderKanji && w.length >= 2 && w.length <= 4) {
        addCandidate(w, '熟語');
      }
    }
    // 2. 詩的・文脈依存句
    for (const w of inner.match(/[一-龥々]{1,3}の(?:理|刻|謡|唄|灯|刃)/g) || []) {
      addCandidate(w, '詩的・文脈句');
    }
    // 3. 1字漢字＋カタカナ語（羽ペン型）
    for (const w of inner.match(/(?<![一-龥])[一-龥][ァ-ヶー]{2,5}/g) || []) {
      addCandidate(w, '漢字+カタカナ');
    }
    // 4. 漢数字表現
    for (const w of inner.match(/[一二三四五六七八九十百千万][一-龥]{1,2}/g) || []) {
      if (!COMMON_NUMERAL_STOP_RE.test(w)) {
        addCandidate(w, '数詞表現');
      }
    }
    // 5. 難読動詞・形容詞
    for (const w of inner.match(TRICKY_VERB_RE) || []) {
      addCandidate(w, '難読動詞');
    }
  }
}

/**
 * AivisSpeech Engine へ接続できるか確認し、利用可能な styleId と話者名を返す。
 */
async function probeAivisSpeaker(aivisUrl) {
  try {
    const res = await fetch(`${aivisUrl}/speakers`, { signal: AbortSignal.timeout(2000) });
    if (!res.ok) return null;
    const speakers = await res.json();
    const styleId = speakers?.[0]?.styles?.[0]?.id ?? null;
    if (styleId === null) return null;
    return { styleId, name: speakers[0].name };
  } catch {
    return null;
  }
}

/**
 * 候補語リストを AivisSpeech /audio_query で一括裏取りする。
 */
async function queryAivisReadings(aivisUrl, styleId, list) {
  const results = [];
  const CHUNK = 15;
  for (let i = 0; i < list.length; i += CHUNK) {
    const slice = list.slice(i, i + CHUNK);
    const batch = await Promise.all(
      slice.map(async ([w, info]) => {
        try {
          const r = await fetch(
            `${aivisUrl}/audio_query?text=${encodeURIComponent(w)}&speaker=${styleId}`,
            { method: 'POST', signal: AbortSignal.timeout(5000) }
          );
          if (!r.ok) return { w, ...info, kana: 'ERR' };
          const q = await r.json();
          const kana = (q.accent_phrases || [])
            .map((p) => (p.moras || []).map((m) => m.text).join(''))
            .join('/');
          return { w, ...info, kana };
        } catch {
          return { w, ...info, kana: 'ERR' };
        }
      })
    );
    results.push(...batch);
  }
  return results;
}

/**
 * 全朗読対象ファイルの結合テキストを読み込む（未使用語判定用）。
 */
function loadAllSpeechSourceText() {
  const files = getSpeechTargetFiles();
  return files.map((rel) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')).join('\n');
}

/**
 * 重複・読み形式・JSON同期ズレ・README語数同期ズレを検査する。
 */
function runCheck() {
  const { entries, duplicates, invalidPronunciations } = parseAivisUserDictTs();
  let hasError = false;

  console.log(`[辞書チェック] ユニーク語数: ${entries.length}語`);

  if (duplicates.length > 0) {
    hasError = true;
    console.error(`[NG] 重複エントリが ${duplicates.length}件 あります:`);
    for (const d of duplicates.slice(0, 20)) {
      console.error(`  - ${d.dup.surface} (L${d.dup.line} は L${d.first.line} と重複)`);
    }
    if (duplicates.length > 20) {
      console.error(`  ... 他 ${duplicates.length - 20}件`);
    }
  } else {
    console.log('[OK] RAW_AIVIS_USER_DICT に重複はありません。');
  }

  if (invalidPronunciations.length > 0) {
    hasError = true;
    console.error(`[NG] カタカナ以外の読みを含むエントリが ${invalidPronunciations.length}件 あります:`);
    for (const e of invalidPronunciations) {
      console.error(`  - L${e.line}: ${e.surface} => ${e.pronunciation}`);
    }
  } else {
    console.log('[OK] すべての読みが全角カタカナ形式です。');
  }

  // tools/aivis-user-dict.json との同期確認
  const expectedJson = JSON.stringify(buildImportPayload(entries), null, 2) + '\n';
  if (!fs.existsSync(DICT_JSON_PATH)) {
    hasError = true;
    console.error('[NG] tools/aivis-user-dict.json が存在しません。--sync で生成してください。');
  } else {
    const actualJson = fs.readFileSync(DICT_JSON_PATH, 'utf8').replace(/\r\n/g, '\n');
    if (actualJson !== expectedJson) {
      hasError = true;
      console.error('[NG] tools/aivis-user-dict.json が src/aivisUserDict.ts と同期していません。');
      console.error('     `node tools/check-tts-dict.mjs --sync` を実行してください。');
    } else {
      console.log('[OK] tools/aivis-user-dict.json は src/aivisUserDict.ts と完全一致しています。');
    }
  }

  // README.md の語数表記同期確認
  if (fs.existsSync(README_PATH)) {
    const actualReadme = fs.readFileSync(README_PATH, 'utf8');
    const syncedReadme = syncReadmeDictCountText(actualReadme, entries.length);
    if (actualReadme !== syncedReadme) {
      hasError = true;
      console.error(`[NG] README.md の辞書語数表記が ${entries.length}語 と一致していません。`);
      console.error('     `node tools/check-tts-dict.mjs --sync` を実行してください。');
    } else {
      console.log(`[OK] README.md の辞書語数表記は最新（${entries.length}語）です。`);
    }
  }

  return !hasError;
}

/**
 * tools/aivis-user-dict.json および README.md の語数表記を同期再生成する。
 */
function runSync() {
  const { entries, duplicates } = parseAivisUserDictTs();
  if (duplicates.length > 0) {
    console.warn(`[警告] 重複エントリが ${duplicates.length}件 あります（先勝ちで出力します）。`);
  }
  const payload = buildImportPayload(entries);
  fs.writeFileSync(DICT_JSON_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`[完了] tools/aivis-user-dict.json を更新しました（計 ${entries.length}語）。`);

  if (fs.existsSync(README_PATH)) {
    const before = fs.readFileSync(README_PATH, 'utf8');
    const after = syncReadmeDictCountText(before, entries.length);
    if (before !== after) {
      fs.writeFileSync(README_PATH, after, 'utf8');
      console.log(`[完了] README.md の辞書語数表記を ${entries.length}語 へ更新しました。`);
    } else {
      console.log(`[OK] README.md の辞書語数表記はすでに ${entries.length}語 です。`);
    }
  }
}

/**
 * git diff の追加・更新・削除行を対象に、未登録の誤読候補と未使用化した辞書語を検出する。
 */
async function runDiffCheck(baseRef, aivisUrl, useChibi = false) {
  const { entries } = parseAivisUserDictTs();
  const registered = new Set(entries.map((e) => e.surface));

  const diffArgs = ['diff', '-U0', baseRef || 'HEAD', '--', 'src', 'index.html'];
  let diffOutput = '';
  try {
    diffOutput = execFileSync('git', diffArgs, { cwd: ROOT_DIR, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  } catch (err) {
    console.error(`[エラー] git diff の取得に失敗しました: ${err.message}`);
    process.exit(1);
  }

  const addedLines = [];
  const removedLines = [];
  let currentFile = '';

  for (const rawLine of diffOutput.split(/\r?\n/)) {
    if (rawLine.startsWith('+++ b/')) {
      currentFile = rawLine.slice(6).trim();
      continue;
    }
    if (!currentFile || !isSpeechTargetFile(currentFile)) continue;

    if (rawLine.startsWith('+') && !rawLine.startsWith('+++')) {
      addedLines.push({ file: currentFile, line: rawLine.slice(1) });
    } else if (rawLine.startsWith('-') && !rawLine.startsWith('---')) {
      removedLines.push({ file: currentFile, line: rawLine.slice(1) });
    }
  }

  // 未追跡の新規 src/*.ts ファイルも追加行として取り込む（baseRef 未指定時）
  if (!baseRef) {
    try {
      const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '--', 'src'], {
        cwd: ROOT_DIR,
        encoding: 'utf8',
      })
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s && isSpeechTargetFile(s));
      for (const rel of untracked) {
        const lines = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8').split(/\r?\n/);
        for (const l of lines) addedLines.push({ file: rel, line: l });
      }
    } catch {
      // git ls-files 失敗時は無視
    }
  }

  console.log(
    `[差分チェック] 比較対象: ${baseRef || '作業ツリー vs HEAD'} / 朗読対象ファイルの追加行: ${addedLines.length}行, 削除行: ${removedLines.length}行`
  );

  // 1. 追加・更新行からの未登録候補抽出
  const candidates = new Map();
  for (const item of addedLines) {
    extractCandidatesFromLine(item.line, registered, item.file, candidates, true);
  }

  if (candidates.size === 0) {
    console.log('[OK] 追加・更新行に未登録のチェック候補はありませんでした。');
  } else {
    const list = [...candidates.entries()].sort((a, b) => b[1].count - a[1].count);
    const speaker = await probeAivisSpeaker(aivisUrl);

    if (speaker) {
      console.log(
        `[AivisSpeech接続] ${aivisUrl} (話者: ${speaker.name}) で追加・更新候補 ${list.length}語 の実機読みを確認します...`
      );
      const probed = await queryAivisReadings(aivisUrl, speaker.styleId, list);
      const flagged = probed.filter(
        (x) => SUSPECT_READING_RE.test(x.kana) || (x.w.length <= 3 && x.kana.includes('/'))
      );

      console.log(`\n=== 追加・更新行の未登録候補（実機読み確認: ${probed.length}語 / うち要確認: ${flagged.length}語） ===`);
      for (const item of probed) {
        const mark = flagged.includes(item) ? '[要確認] ' : '         ';
        console.log(`  ${mark}${item.w}\t=>\t${item.kana}\t[${item.cat}] (${item.sample})`);
      }
    } else if (useChibi) {
      const probed = queryChibiYomiReadings(list);
      if (probed) {
        console.log(`\n=== 追加・更新行の未登録候補（chibi-yomi 実測確認: ${probed.length}語） ===`);
        for (const item of probed) {
          console.log(`  ${item.w}\t=>\t${item.kana}\t[${item.cat}] (${item.sample})`);
        }
      } else {
        console.log('[注意] chibi-yomi の実測に失敗しました。静的解析で抽出した候補を確認してください:');
        for (const [w, info] of list) {
          console.log(`  - [${info.cat}] ${w} (${info.sample})`);
        }
      }
    } else {
      console.log(
        `[注意] AivisSpeech (${aivisUrl}) は未起動のため実機未裏取りです。静的解析で抽出した候補を確認してください:`
      );
      for (const [w, info] of list) {
        console.log(`  - [${info.cat}] ${w} (${info.sample})`);
      }
    }
  }

  // 2. 削除行により未使用化した既存辞書語の検出
  if (removedLines.length > 0) {
    const removedText = removedLines.map((x) => x.line).join('\n');
    const touchedDictEntries = entries.filter((e) => removedText.includes(e.surface));

    if (touchedDictEntries.length > 0) {
      const currentAllText = loadAllSpeechSourceText();
      const newlyUnused = touchedDictEntries.filter((e) => !currentAllText.includes(e.surface));

      if (newlyUnused.length > 0) {
        console.log(`\n=== 削除・更新によりソース内で参照0件になった辞書語（${newlyUnused.length}語） ===`);
        console.log('※ 動的合成語・アーカイブ互換語でないことを確認のうえ、不要であれば削除してください。');
        for (const e of newlyUnused) {
          const note =
            e.word_type === 'PROPER_NOUN' || e.word_type === 'SUFFIX'
              ? ` (${e.word_type}: 動的合成の可能性あり)`
              : '';
          console.log(`  - ${e.surface} (${e.pronunciation})${note}`);
        }
      } else {
        console.log('\n[OK] 削除行に含まれていた辞書語は、他の箇所で引き続き使用されています。');
      }
    }
  }
}

/**
 * 全辞書語のうち、ソースコード内で直接出現が0件の語を棚卸しする。
 */
function runUnusedReport() {
  const { entries } = parseAivisUserDictTs();
  const allText = loadAllSpeechSourceText();

  const unusedGeneral = [];
  const unusedDynamic = [];

  for (const e of entries) {
    if (allText.includes(e.surface)) continue;
    // 固有名詞・接尾辞・王朝合成語・語句パーツは動的合成される可能性が高い
    const isLikelyDynamic =
      e.word_type === 'PROPER_NOUN' ||
      e.word_type === 'SUFFIX' ||
      /(?:王朝|朝|領|国|府)$/.test(e.surface);
    if (isLikelyDynamic) {
      unusedDynamic.push(e);
    } else {
      unusedGeneral.push(e);
    }
  }

  console.log(`[未使用語棚卸し] 全辞書語: ${entries.length}語`);
  console.log(`  - 一般語（直接参照0件・要確認）: ${unusedGeneral.length}語`);
  console.log(`  - 固有名詞/接尾辞/動的合成候補（直接参照0件・原則保護）: ${unusedDynamic.length}語`);

  if (unusedGeneral.length > 0) {
    console.log('\n--- 一般語の直接参照0件リスト ---');
    console.log(unusedGeneral.map((e) => `${e.surface}(${e.pronunciation})`).join(', '));
  }
}

/**
 * tools/chibi-yomi-batch.mjs を呼び出し、本番と同一の chibi-yomi (WASM int4) で候補語の読みを一括実測する。
 */
function queryChibiYomiReadings(candidatesList) {
  const batchScript = path.join(ROOT_DIR, 'tools', 'chibi-yomi-batch.mjs');
  if (!fs.existsSync(batchScript)) {
    console.error(`[chibi-yomi] スクリプトが見つかりません: ${batchScript}`);
    return null;
  }
  const texts = candidatesList.map(([w]) => w);
  try {
    const out = execFileSync(process.execPath, [batchScript], {
      cwd: ROOT_DIR,
      input: JSON.stringify({ texts }),
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    const parsed = JSON.parse(out);
    const map = parsed?.results || {};
    return candidatesList.map(([w, info]) => {
      const r = map[w];
      const kana = r?.reading || r?.tokens || '(読み取得不可)';
      return { w, kana, ...info };
    });
  } catch (err) {
    console.error(`[chibi-yomi] 実測実行エラー: ${err?.message || err}`);
    return null;
  }
}

/**
 * 全朗読テキストから未登録の誤読リスク候補を抽出し、AivisSpeech または chibi-yomi で実測確認する。
 */
async function runScan(aivisUrl, useChibi = false) {
  const { entries } = parseAivisUserDictTs();
  const registered = new Set(entries.map((e) => e.surface));
  const files = getSpeechTargetFiles();

  const candidates = new Map();
  for (const rel of files) {
    const lines = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
      extractCandidatesFromLine(line, registered, `${rel}:${idx + 1}`, candidates, false);
    });
  }

  console.log(`[全体スキャン] 対象ファイル: ${files.length}件 / 未登録候補: ${candidates.size}語`);

  const list = [...candidates.entries()].sort((a, b) => b[1].count - a[1].count);

  if (useChibi) {
    console.log(`[chibi-yomi] 上位 ${Math.min(list.length, 80)}語 の読みをローカル WASM で実測します...`);
    const probed = queryChibiYomiReadings(list.slice(0, 80));
    if (probed) {
      console.log(`\n=== chibi-yomi 実測読み一覧（上位 ${probed.length}語） ===`);
      for (const item of probed) {
        console.log(`  ${item.w}\t=>\t${item.kana}\t[${item.cat}] (${item.count}回, ${item.sample})`);
      }
      return;
    }
  }

  const speaker = await probeAivisSpeaker(aivisUrl);

  if (!speaker) {
    console.log(`[情報] AivisSpeech (${aivisUrl}) は未起動のため静的候補（上位50件）のみ表示します。`);
    for (const [w, info] of list.slice(0, 50)) {
      console.log(`  [${info.cat}] ${w} (${info.count}回, ${info.sample})`);
    }
    return;
  }

  console.log(`[AivisSpeech接続] ${aivisUrl} (話者: ${speaker.name}) で実機読みを裏取りします...`);
  const probed = await queryAivisReadings(aivisUrl, speaker.styleId, list);
  const flagged = probed.filter(
    (item) => SUSPECT_READING_RE.test(item.kana) || (item.w.length <= 3 && item.kana.includes('/'))
  );

  console.log(`\n=== AivisSpeech 実機裏取りで要確認と判定された語: ${flagged.length}件 ===`);
  for (const item of flagged.slice(0, 80)) {
    console.log(`  ${item.w}\t=>\t${item.kana}\t[${item.cat}] (${item.count}回, ${item.sample})`);
  }
}

// CLI エントリポイント
const args = process.argv.slice(2);
const doSync = args.includes('--sync');
const doScan = args.includes('--scan');
const doUnused = args.includes('--unused');
const useChibi = args.includes('--chibi');
const diffIdx = args.indexOf('--diff');
const doDiff = diffIdx !== -1;
const diffBase =
  doDiff && args[diffIdx + 1] && !args[diffIdx + 1].startsWith('--') ? args[diffIdx + 1] : null;

const aivisArgIdx = args.indexOf('--aivis');
const aivisUrl =
  aivisArgIdx !== -1 && args[aivisArgIdx + 1]
    ? args[aivisArgIdx + 1].replace(/\/+$/, '')
    : 'http://127.0.0.1:10101';

if (doSync) {
  runSync();
}
if (doDiff) {
  await runDiffCheck(diffBase, aivisUrl, useChibi);
}
if (doUnused) {
  runUnusedReport();
}
if (doScan) {
  await runScan(aivisUrl, useChibi);
}
if (!doSync && !doDiff && !doUnused && !doScan) {
  const ok = runCheck();
  if (!ok) process.exit(1);
}
