const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
function walk(dir){return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(item=>item.isDirectory()?walk(`${dir}/${item.name}`):[`${dir}/${item.name}`])}
for(const file of walk('js').filter(file=>file.endsWith('.js')))new vm.Script(read(file),{filename:file});
const html=read('index.html');
assert.doesNotMatch(html,/\son\w+\s*=/i,'executable HTML attributes violate CSP');
assert.match(html,/script-src 'self';/);assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)[^>]*>\s*\S/i);
for(const match of html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)){
 const file=match[1].split('?')[0];assert.doesNotMatch(file,/^(https?:|\/\/)/,'runtime must not depend on public CDNs');assert.ok(fs.existsSync(path.join(root,file)),`Missing ${file}`);
}
for(const item of JSON.parse(read('vendor/manifest.json'))){assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'vendor',item.file))).digest('hex'),item.sha256,`Vendor hash changed: ${item.name}`)}
assert.doesNotMatch(read('js/config.js'),/sb_secret_|service_role|BEGIN .*PRIVATE KEY/,'private credentials cannot be shipped');
if(fs.existsSync(path.join(root,'.site'))){const files=walk('.site');assert.ok(files.length>20);assert.ok(!files.some(f=>/\.sql$|\.git|tests\/|config\.local|\.env|__fixture|preview\.html/.test(f)),'Non-runtime/private files in production build')}
console.log('Checks passed: JavaScript syntax, local assets, CSP, vendor hashes and publication allowlist');
