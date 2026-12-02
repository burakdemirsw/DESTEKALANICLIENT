#!/usr/bin/env node
/**
 * İki dil denetimi (A7). Kullanım: node tools/i18n/check.js [klasör ...] [--untranslated] [--json]
 *  - Eksik çeviri: şablonda `'…' | t`, kodda t('…') ile kullanılıp İngilizce sözlükte (src/app/i18n/en/*.ts) olmayan
 *    metinler.
 *  - Çift anahtar: aynı Türkçe metin iki sözlük dosyasında.
 *  - --untranslated: şablonlarda `| t` ile sarılmamış görünen Türkçe metinler (yaklaşık; metin düğümü ve placeholder /
 *    title / aria-label / alt öznitelikleri). Yalnız verilen klasörlere bakar (varsayılan src/app).
 * Çıkış kodu: eksik çeviri ya da çift anahtar varsa 1.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const appDir = path.join(root, 'src', 'app');
const dictDir = path.join(appDir, 'i18n', 'en');

const args = process.argv.slice(2);
const showUntranslated = args.includes('--untranslated');
const asJson = args.includes('--json');
const folders = args.filter(a => !a.startsWith('--')).map(a => path.resolve(root, a));
if (!folders.length) folders.push(appDir);

function walk(dir, out = []) {
  if (fs.statSync(dir).isFile()) return [dir];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function unescape(raw, quote) {
  return raw.replace(/\\(.)/g, (m, c) => (c === 'n' ? '\n' : c === quote || c === '\\' ? c : m));
}

// Sözlük: her dosyada `'anahtar': 'değer',` satırları (tek ya da çift tırnak)
const dictionary = new Map();
const duplicates = [];
// Kaçış (\x) ve sıradan karakter ayrık tutulur ([^\\\n]): ters eğik çizgili uzun satırda geri izleme patlamaz
const entryRe = /^\s*(['"])((?:\\.|(?!\1)[^\\\n])*)\1\s*:\s*['"`]/gm;
for (const file of fs.readdirSync(dictDir).filter(f => f.endsWith('.ts') && f !== 'index.ts')) {
  const text = fs.readFileSync(path.join(dictDir, file), 'utf8');
  let m;
  entryRe.lastIndex = 0;
  while ((m = entryRe.exec(text))) {
    const key = unescape(m[2], m[1]);
    if (dictionary.has(key)) duplicates.push({ key, files: [dictionary.get(key), file] });
    else dictionary.set(key, file);
  }
}

const usedRes = [
  /(['"])((?:\\.|(?!\1)[^\\\n])+?)\1\s*\|\s*t\b/g, // 'metin' | t
  /(?<![\w.$])t\(\s*(['"])((?:\\.|(?!\1)[^\\\n])+?)\1/g, // t('metin' …)
];

const missing = new Map();
const untranslated = [];
const pipeMissing = [];
const letter = /[A-Za-zÇĞİÖŞÜçğıöşü]/;
const turkishHint = /[ÇĞİÖŞÜçğıöşü]|\b(ve|ile|bir|için|yok|var|Kaydet|Sil|Ekle|Ara|Tamam|Kapat|Yeni|Adı|Not)\b/;

for (const folder of folders) {
  for (const file of walk(folder)) {
    if (!/\.(html|ts)$/.test(file) || file.startsWith(dictDir) || file.endsWith('.spec.ts') || /[\\/]core[\\/](data|i18n)[\\/]/.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const rel = path.relative(root, file).replace(/\\/g, '/');

    for (const re of usedRes) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        const key = unescape(m[2], m[1]);
        if (!dictionary.has(key) && !missing.has(key)) {
          const line = text.slice(0, m.index).split('\n').length;
          missing.set(key, `${rel}:${line}`);
        }
      }
    }

    // `| t` kullanan şablonun bileşeni TranslatePipe'ı import etmeli (yoksa derleme hatası)
    if (file.endsWith('.html') && /\|\s*t\b/.test(text)) {
      const dir = path.dirname(file);
      const base = path.basename(file);
      const owner = fs.readdirSync(dir)
        .filter(f => f.endsWith('.ts') && !f.endsWith('.spec.ts'))
        .map(f => path.join(dir, f))
        .find(f => fs.readFileSync(f, 'utf8').includes(`'./${base}'`));
      if (owner && !/\bTranslatePipe\b/.test(fs.readFileSync(owner, 'utf8'))) {
        pipeMissing.push(path.relative(root, owner).replace(/\\/g, '/'));
      }
    }

    if (showUntranslated && file.endsWith('.html')) {
      text.split('\n').forEach((lineText, i) => {
        // Bağlanmamış (köşeli parantezsiz) öznitelikler
        for (const m of lineText.matchAll(/(?<![[\w-])(placeholder|title|aria-label|alt)="([^"{}]*)"/g)) {
          if (letter.test(m[2]) && turkishHint.test(m[2])) untranslated.push(`${rel}:${i + 1}  [${m[1]}] ${m[2].trim()}`);
        }
        // Metin düğümleri: etiketler, yorumlar ve {{ }} çıkarılınca kalan yazı
        const stripped = lineText
          .replace(/<!--.*?-->/g, ' ')
          .replace(/\{\{.*?\}\}/g, ' ')
          .replace(/<[^>]*>/g, ' ')
          .replace(/^[^<>]*>/, ' ')
          .replace(/<[^>]*$/, ' ')
          .replace(/@(if|for|else if|else|switch|case|default|empty|let)\b[^{]*\{?/g, ' ')
          .replace(/[{}]/g, ' ')
          .trim();
        if (stripped && letter.test(stripped) && turkishHint.test(stripped)) {
          untranslated.push(`${rel}:${i + 1}  ${stripped.slice(0, 100)}`);
        }
      });
    }
  }
}

if (asJson) {
  console.log(JSON.stringify({ missing: [...missing].map(([key, at]) => ({ key, at })), duplicates, pipeMissing, untranslated }, null, 2));
} else {
  console.log(`Sözlükte ${dictionary.size} metin.`);
  if (missing.size) {
    console.log(`\nİngilizcesi eksik ${missing.size} metin:`);
    for (const [key, at] of missing) console.log(`  ${at}  ${JSON.stringify(key)}`);
  }
  if (duplicates.length) {
    console.log(`\nİki dosyada birden ${duplicates.length} anahtar:`);
    for (const d of duplicates) console.log(`  ${JSON.stringify(d.key)}  ${d.files.join(', ')}`);
  }
  if (showUntranslated) {
    console.log(`\nÇevrilmemiş görünen ${untranslated.length} şablon metni:`);
    for (const u of untranslated) console.log(`  ${u}`);
  }
  if (!missing.size && !duplicates.length && !pipeMissing.length) console.log('Eksik çeviri yok.');
}
process.exit(missing.size || duplicates.length || pipeMissing.length ? 1 : 0);
