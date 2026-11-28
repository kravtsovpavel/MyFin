const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.site');
// Only runtime assets are published. SQL, tests, docs, local config and tooling stay out.
const files=['index.html','manifest.webmanifest','js/config.js','js/auth.js','js/storage.js','js/api.js','js/utils.js','js/ui.js','js/analytics-model.js','js/datepicker.js','js/router.js','js/app.js'];
for(const dir of ['js/pages','js/modals','css','assets','vendor'])walk(dir);
function walk(dir){for(const item of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const relative=`${dir}/${item.name}`;if(item.isDirectory())walk(relative);else files.push(relative)}}
// Delete is confined to the literal, resolved build output inside this repository.
if(path.dirname(out)!==root||path.basename(out)!=='.site')throw Error('Unsafe build path');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const file of files){const dest=path.join(out,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest)}
fs.writeFileSync(path.join(out,'.nojekyll'),'');
console.log(`Built ${files.length} runtime files into .site/`);
