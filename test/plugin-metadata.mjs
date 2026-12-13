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
// Listed one by one: the release check copies every "files" entry literally,
// so a glob here would break it (and npm still ships exactly these three).
for(const locale of ['en','ja','zh'])assert.ok(pkg.files.includes(`locale/${locale}.json`),'The locale files must be in the npm package');
assert.ok(pkg.exports['./locale/*.json'],'The locale files must be exported for the Plugin Manager');
// DSH loads the browser module by package name and reports "loaded without
// registering <name>" when the factory registers under any other id, so the
// registration must follow the scoped npm name rather than the display name.
const client=await readFile(new URL('../mcp/client.js',import.meta.url),'utf8');
const registered=[...client.matchAll(/__ModuleLoader__\.load\(\{\s*id:\s*["']([^"']+)["']/g)].map(match=>match[1]);
assert.deepEqual(registered,[pkg.name],'The client module must register under the package name DSH loads');
console.log(JSON.stringify({passed:true,title:'dsh-computer-use-win',locales:['en','ja','zh'],clientModuleId:pkg.name}));
