// The Plugin Manager reads meta.title and meta.description from the exported
// locale JSON. The npm package is scoped, but the plugin row keeps the product
// name, matching the other bundles in the profile.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
for(const locale of ['en','ja','zh']){
  const meta=JSON.parse(await readFile(new URL(`../locale/${locale}.json`,import.meta.url),'utf8')).meta;
  assert.equal(meta.title,'dsh-computer-use-win',`${locale} plugin title`);
  assert.ok(meta.description?.trim(),`${locale} plugin description`);
}
assert.ok(pkg.files.includes('locale/*.json'),'The locale files must be in the npm package');
assert.ok(pkg.exports['./locale/*.json'],'The locale files must be exported for the Plugin Manager');
console.log(JSON.stringify({passed:true,title:'dsh-computer-use-win',locales:['en','ja','zh']}));
