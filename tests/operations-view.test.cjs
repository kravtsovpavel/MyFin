const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),ranges=[];
const rows=Array.from({length:2051},(_,i)=>({id:String(i),type:i%2?'expense':'income',amount:i%2?.2:.1,transaction_date:'2026-11-28',category_id:'category',category:{name:i===0?'<img src=x onerror=alert(1)>':'Категория'},comment:i%3?'':'needle'}));
function query(){let selected=rows;return {
 select(){return this},eq(key,value){if(key!=='user_id')selected=selected.filter(t=>t[key]===value);return this},
 gte(){return this},lte(){return this},order(){return this},ilike(key,value){selected=selected.filter(t=>(t[key]||'').includes(value.slice(1,-1)));return this},
 range(from,to){ranges.push([from,to]);return Promise.resolve({data:selected.slice(from,to+1),count:selected.length,error:null})}
};}
const nodes=new Map(['prev-page-btn','next-page-btn','pagination-info'].map(id=>[id,{}]));
const context=vm.createContext({console,window:{supabase:{createClient:()=>({from:query})}},document:{getElementById:id=>nodes.get(id)}});
for(const file of ['js/config.js','js/utils.js','js/ui.js','js/api.js','js/pages/transactions.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
const api=vm.runInContext('API',context);
async function main(){
 assert.equal(vm.runInContext('APP_CONFIG.TRANSACTIONS_PER_PAGE',context),20);
 const first=await api.getTransactionsPaginated('owner',{page:1}),second=await api.getTransactionsPaginated('owner',{page:2});
 assert.equal(first.data.length,20);assert.equal(second.data.length,20);assert.equal(first.total,2051);
 assert.equal(new Set([...first.data,...second.data].map(t=>t.id)).size,40,'adjacent pages must not overlap');
 assert.deepEqual(ranges,[[0,19],[20,39]]);ranges.length=0;
 const summary=await context.getTransactionsSummary('owner',{page:1});
 assert.equal(summary.income,102.6);assert.equal(summary.expense,205,'totals include every matching operation beyond the displayed page and the 1000-row server limit');
 assert.deepEqual(ranges,[[0,999],[1000,1999],[2000,2999]]);
 await context.getTransactionsSummary('owner',{page:2});assert.equal(ranges.length,3,'changing only the page reuses selection totals');
 const filtered=await context.getTransactionsSummary('owner',{page:1,search:'needle'}),matched=rows.filter(t=>t.comment==='needle');
 assert.equal(filtered.income,matched.filter(t=>t.type==='income').length/10);assert.equal(filtered.expense,matched.filter(t=>t.type==='expense').length/5);
 const html=context.renderTransactionsList(first.data,'RUB');
 assert.equal((html.match(/class="transaction-item/g)||[]).length,20);assert.equal((html.match(/class="transaction-day-heading"/g)||[]).length,1);
 assert.doesNotMatch(html,/<img/);assert.match(html,/&lt;img/);
 vm.runInContext('currentFilters.page=1',context);context.updatePagination(41);assert.equal(nodes.get('prev-page-btn').disabled,true);assert.equal(nodes.get('next-page-btn').disabled,false);
 vm.runInContext('currentFilters.page=3',context);context.updatePagination(41);assert.equal(nodes.get('next-page-btn').disabled,true);assert.equal(nodes.get('pagination-info').textContent,'Страница 3 из 3');
 const view={dataset:{}};
 context.document.querySelector=selector=>selector==='.transactions-page'?view:null;
 context.document.querySelectorAll=()=>[];
 for(const id of ['apply-filters-btn','reset-filters-btn','prev-page-btn','next-page-btn','transactions-list']){
  nodes.set(id,{listeners:[],addEventListener(type,handler){this.listeners.push({type,handler})}});
 }
 context.loads=0;
 vm.runInContext('currentFilters.page=1;loadTransactions=async()=>{loads++}',context);
 context.setupTransactionsHandlers('owner','RUB');context.setupTransactionsHandlers('owner','RUB');
 for(const listener of nodes.get('next-page-btn').listeners)if(listener.type==='click')listener.handler();
 assert.equal(vm.runInContext('currentFilters.page',context),2,'repeated view setup must advance exactly one page per click');assert.equal(context.loads,1,'one click must issue exactly one reload');
 console.log('Operations view tests passed: 20 per page, stable page boundaries, full filtered totals, cents, summary reuse and escaped date groups');
}
main().catch(error=>{console.error(error);process.exitCode=1});
