const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),nodes=new Map(),created=[],updated=[];let typeButtons=[],focused=null;
function button(key){return {dataset:{icon:key},attributes:{},tabIndex:-1,classList:{toggle(){}},setAttribute(name,value){this.attributes[name]=value},closest(){return this},focus(){focused=key}};}
function element(id){
 const node={id,value:'',dataset:{},classList:{toggle(){}},querySelectorAll:()=>node.buttons||[],querySelector:selector=>(node.buttons||[]).find(b=>selector===`[data-icon="${b.dataset.icon}"]`)};
 let html='';Object.defineProperty(node,'innerHTML',{get:()=>html,set:value=>{html=value;node.buttons=[...value.matchAll(/data-icon="([^"]+)"/g)].map(match=>button(match[1]));}});return node;
}
const document={getElementById:id=>nodes.get(id),querySelectorAll:()=>typeButtons};
const ctx=vm.createContext({console,document,window:{},TRANSACTION_TYPE:{INCOME:'income',EXPENSE:'expense'},APP_CONFIG:{MAX_INCOME_CATEGORIES:30,MAX_EXPENSE_CATEGORIES:30,CACHE_CATEGORIES_KEY:id=>'categories_'+id},
 API:{async getCategoryCount(){return 0},async createCategory(user,name,emoji,type){created.push({user,name,emoji,type})},async updateCategory(id,data){updated.push({id,...data})}},Storage:{remove(){}},Router:{currentRoute:null},
 App:{showModal(html){nodes.clear();for(const match of html.matchAll(/\bid="([^"]+)"/g))nodes.set(match[1],element(match[1]));nodes.get('category-icons').innerHTML=html.match(/id="category-icons"[^>]*>([\s\S]*?)<\/div>/)[1];typeButtons=[...html.matchAll(/<button[^>]*data-type="([^"]+)"/g)].map(match=>({...button(''),dataset:{type:match[1]}}));},closeModal(){},showToast(){}}
});
for(const file of ['js/utils.js','js/ui.js','js/modals/category.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
async function submit(name){nodes.get('category-name').value=name;await nodes.get('category-form').onsubmit({preventDefault(){}});}
async function main(){
 ctx.showCategoryModal('owner');
 assert.equal(nodes.get('category-icons').buttons.length,48,'the full 48-icon catalog is immediately rendered');
 assert.equal(nodes.has('quick-icons'),false);assert.equal(nodes.has('all-icons-toggle'),false);
 assert.equal(nodes.get('category-name').oninput,undefined,'typing a category name must not choose an icon');
 await submit('Продукты');assert.equal(created.at(-1).emoji,'icon:tag','new category keeps the neutral icon despite a recognizable name');
 ctx.showCategoryModal('owner');
 let grid=nodes.get('category-icons');grid.onclick({target:grid.buttons.find(b=>b.dataset.icon==='star')});
 typeButtons.find(b=>b.dataset.type==='expense').onclick();await submit('Авто');
 assert.deepEqual(created.at(-1),{user:'owner',name:'Авто',emoji:'icon:star',type:'expense'},'manual icon survives naming and type changes');
 assert.equal(grid.buttons.filter(b=>b.attributes['aria-checked']==='true').length,1);
 assert.equal(grid.buttons.filter(b=>b.tabIndex===0).length,1);
 ctx.showCategoryModal('owner');grid=nodes.get('category-icons');
 grid.onkeydown({target:grid.buttons.find(b=>b.dataset.icon==='tag'),key:'ArrowDown',preventDefault(){}});
 assert.equal(focused,'tools','down arrow moves to the same column in the next six-icon row');
 grid.onkeydown({target:grid.buttons.find(b=>b.dataset.icon==='tools'),key:'End',preventDefault(){}});assert.equal(focused,'puzzle');
 grid.onkeydown({target:grid.buttons.find(b=>b.dataset.icon==='puzzle'),key:'Home',preventDefault(){}});assert.equal(focused,'basket');
 ctx.showCategoryModal('owner',{id:'existing',name:'Прочее',type:'expense',emoji:'icon:diamond'});await submit('Продукты');
 assert.deepEqual(updated.at(-1),{id:'existing',name:'Продукты',emoji:'icon:diamond'},'renaming preserves the stored icon and category type');
 console.log('Category icon tests passed: full 48-icon catalog, neutral default, manual selection, six-column keyboard navigation and preserved saved icons');
}
main().catch(error=>{console.error(error);process.exitCode=1});
