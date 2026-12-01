// Claude köprüsü: bu bilgisayardaki Claude Code'u (abonelikle) çalıştırır.
//   node tools/claude-worker                 Destek Alanı'na bağlanır (Claude Oturumları ekranı)
//   node tools/claude-worker --api=<adres>   başka bir API'ye bağlanır (örn. http://localhost:8990/api)
//   node tools/claude-worker --local         API'siz yerel deneme sayfası (http://localhost:4317)
'use strict';

const { ensureClaudeInstalled } = require('./engine');

const args = process.argv.slice(2);
const api = args.find((arg) => arg.startsWith('--api='))?.slice('--api='.length);
const unknown = args.filter((arg) => arg !== '--local' && !arg.startsWith('--api='));
if (unknown.length) {
  console.error(`Bilinmeyen seçenek: ${unknown.join(' ')}  (seçenekler: --local, --api=<adres>)`);
  process.exit(1);
}

ensureClaudeInstalled();
try {
  if (args.includes('--local')) require('./local').start();
  else require('./remote').start(api);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
