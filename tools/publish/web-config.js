#!/usr/bin/env node
// Client sitesinin web.config'ini (src/app/web.config) terminalden destek sunucusuna yazar.
//   node tools/publish/web-config.js [--yes] [--dry-run]
// --yes: onay sorulmaz. --dry-run: sunucudaki dosyayla farkı gösterir, yazmaz.
//
// - client.js web.config'i göndermez, API de paketteki web.config'i yazmaz (sunucuya özel olabilir); kural değişince
//   bu komutla ayrıca gönderilir. Kaynak dist değil src/app/web.config'tir: build gerekmez.
// - Önce sunucudaki dosya okunur ve fark gösterilir: yalnız sunucuda olan satırlar yeni dosyada kaybolur.
// - API (Deploy/client-web-config) XML'i denetler, eski dosyayı API klasöründe _deploy altında yedekler.
// - Yazıldıktan sonra site açılmazsa (ör. IIS 500.19) eski web.config hemen geri yazılır.
'use strict';

const fs = require('fs');
const path = require('path');
const { ROOT, CONFIG, parseArgs, getApiBaseUrl, callDeploy, confirm, sleep, run } = require('./common');

const SOURCE = path.join(ROOT, 'src', 'app', 'web.config');

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const content = fs.readFileSync(SOURCE, 'utf8').replace(/^﻿/, '');

  console.log(`Hedef : ${CONFIG.clientUrl}  (API: ${getApiBaseUrl()})`);
  console.log(`Kaynak: ${path.relative(ROOT, SOURCE)}`);

  const current = await callDeploy('client-web-config', { method: 'GET' }, 'Sunucudaki web.config okunamadı');
  console.log(`Sunucu: ${current.filePath}${current.content == null ? ' (yok)' : ''}`);

  if (current.content != null && normalize(current.content) === normalize(content)) {
    console.log('\nSunucudaki web.config aynı, gönderilecek değişiklik yok.');
    return;
  }
  printDiff(current.content ?? '', content);

  if (options.dryRun) {
    console.log('\n--dry-run: web.config gönderilmedi.');
    return;
  }
  if (!options.yes && !(await confirm('\nweb.config yazılsın mı? (e/h): '))) {
    console.log('Vazgeçildi.');
    return;
  }

  const result = await send(content);
  console.log(`\n✓ web.config yazıldı: ${result.filePath}`);
  if (result.backupFilePath) console.log(`  Eski dosyanın yedeği: ${result.backupFilePath}`);

  if (await siteIsUp()) {
    console.log(`✓ ${CONFIG.clientUrl} açılıyor.`);
    return;
  }

  if (result.previousContent == null) {
    throw new Error(`${CONFIG.clientUrl} açılmıyor ve geri yazılacak eski web.config yok. Sunucuda IIS'e bakın.`);
  }
  console.warn(`! ${CONFIG.clientUrl} açılmıyor, eski web.config geri yazılıyor...`);
  await send(result.previousContent);
  throw new Error(
    (await siteIsUp())
      ? 'Yeni web.config siteyi açmadı; eskisi geri yazıldı, site açılıyor.'
      : 'Yeni web.config siteyi açmadı; eskisi geri yazıldı ama site hâlâ açılmıyor. Sunucuda IIS\'e bakın.'
  );
}

function send(content) {
  return callDeploy(
    'client-web-config',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
      signal: AbortSignal.timeout(60 * 1000),
    },
    'web.config yazılamadı'
  );
}

// IIS web.config değişince siteyi yeniden okur; ilk istek birkaç saniye gecikebilir
async function siteIsUp() {
  const url = new URL('index.html', CONFIG.clientUrl.replace(/\/*$/, '/'));
  for (let attempt = 1; attempt <= 3; attempt++) {
    url.searchParams.set('v', String(Date.now()));
    try {
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (response.ok && (await response.text()).includes('<app-root')) return true;
    } catch {
      // yeniden denenir
    }
    await sleep(2000);
  }
  return false;
}

// Satır bazında kaba fark: yalnız sunucuda olan (-) ve yalnız yenide olan (+) satırlar
function printDiff(serverContent, newContent) {
  const lines = (text) => normalize(text).split('\n').map((line) => line.trim()).filter(Boolean);
  const serverLines = lines(serverContent);
  const newLines = lines(newContent);
  const removed = serverLines.filter((line) => !newLines.includes(line));
  const added = newLines.filter((line) => !serverLines.includes(line));

  console.log('\nFark (satır bazında):');
  removed.forEach((line) => console.log(`  - ${line}`));
  added.forEach((line) => console.log(`  + ${line}`));
  if (removed.length > 0) {
    console.warn(`! Sunucudaki ${removed.length} satır yeni web.config'te yok; yazılırsa kaybolur.`);
  }
}

function normalize(text) {
  return text.replace(/^﻿/, '').replace(/\r\n/g, '\n').trim();
}

run(main);
