// Make a standalone copy from the local modules. Run with node build.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { Script } from 'node:vm';

const read = file => readFileSync(new URL('./src/' + file, import.meta.url), 'utf8');
const parts = ['brush', 'story', 'motion', 'reactions', 'kitten', 'toy', 'recordings', 'sound', 'typesetter', 'play'];
const code = parts.map(name => {
  const input = read(name + '.js');
  // The modules use named exports and one-line imports without aliases.
  const body = input.replace(/^import .*? from .*?;\s*$/gm, '')
                    .replace(/^export /gm, '').trim();
  return '// ' + name + '.js\n' + body;
}).join('\n\n');
const script = "(() => {\n'use strict';\n" + code + '\n})();';
new Script(script, { filename: 'paws.js' });

const icon = 'data:image/svg+xml;base64,' + Buffer.from(read('paw.svg')).toString('base64');
const html = read('index.html')
  .replace('href="paw.svg"', () => 'href="' + icon + '"')
  .replace('<link rel="stylesheet" href="page.css">', () => '<style>\n' + read('page.css') + '</style>')
  .replace('<script type="module" src="play.js"></script>', () => '<script>\n' + script + '\n</script>');
if (/<script[^>]+src=|<link[^>]+href="(?!data:)/i.test(html)) {
  throw new Error('Some assets still need to be embedded.');
}
writeFileSync(new URL('./index.html', import.meta.url), html);
console.log('Built standalone index.html.');
