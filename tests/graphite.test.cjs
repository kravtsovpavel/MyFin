const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const config={CURRENCIES:[{code:'RUB',symbol:'₽'},{code:'USD',symbol:'$'},{code:'EUR',symbol:'€'}],TRANSACTIONS_PER_PAGE:25};
function load(extra={}) {
 const ctx=vm.createContext({console,APP_CONFIG:config,TRANSACTION_TYPE:{INCOME:'income',EXPENSE:'expense'},window:{},...extra});
 for(const file of ['js/utils.js','js/ui.js','js/analytics-model.js','js/api.js','js/pages/analytics.js'])vm.runInContext(read(file),ctx);
 vm.runInContext('globalThis.api=API;globalThis.ui=UI;globalThis.model=AnalyticsModel;globalThis.utils=Utils;',ctx);
 return ctx;
}
async function main(){
 const btn={},toasts=[];let copied;
 const document={getElementById:()=>btn,body:{appendChild(){},removeChild(){}},createElement:()=>({style:{},select(){}}),execCommand:()=>false};
 const ctx=load({document,Blob,ClipboardItem:class{constructor(data){this.data=data;}},navigator:{clipboard:{async write(items){copied=items[0].data;}}},App:{showToast:(...args)=>toasts.push(args)}});
 const fixtures=JSON.parse(read('tests/report-baseline.json'));
 for(const f of fixtures.cases){
  ctx.f=f;vm.runInContext('currentPeriod=f.period;currentDate=new Date(...f.date,12);',ctx);
  assert.equal(ctx.generateReportText(f.stats,f.currency),f.text,`${f.period}/${f.currency} plain report`);
  assert.equal(ctx.generateReportHTML(f.stats,f.currency),f.html,`${f.period}/${f.currency} HTML report`);
 }
 const f=fixtures.cases[0];ctx.f=f;vm.runInContext('currentPeriod=f.period;currentDate=new Date(...f.date,12)',ctx);
 ctx.setupReportCopyHandler(f.stats,f.currency);await btn.onclick();
 assert.equal(await copied['text/plain'].text(),f.text);assert.equal(await copied['text/html'].text(),f.html);
 ctx.navigator.clipboard.write=async()=>{throw Error('unsupported')};
 ctx.navigator.clipboard.writeText=async text=>{copied=text};await btn.onclick();assert.equal(copied,f.text);
 ctx.navigator.clipboard.writeText=async()=>{throw Error('denied')};await btn.onclick();assert.equal(toasts.at(-1)[1],'error','failed clipboard must not announce success');
 const hostile={income:1,expense:0,balance:1,byCategory:{a:{type:'income',amount:1,name:'<img src=x onerror="alert(1)">'}}};
 assert.doesNotMatch(ctx.generateReportHTML(hostile,'RUB'),/<img/);assert.equal(ctx.utils.escapeHtml('"\'<>'), '&quot;&#39;&lt;&gt;');
 const rows=[{amount:.1,type:'income',transaction_date:'2026-01-01'},{amount:.2,type:'income',transaction_date:'2026-01-02'},{amount:.05,type:'expense',transaction_date:'2026-01-02'},{amount:10,type:'expense',transaction_date:'2026-02-01'}];
 const months=ctx.model.months(rows,2026,new Date(2026,10,28));
 assert.equal(months.length,12);assert.equal(months[0].income,.3);assert.equal(months[0].balance,.25);assert.equal(months[1].balance,-10,'monthly balance must not be cumulative');assert.equal(months[11].future,true);
 assert.equal(ctx.calculateStats(rows).balance,-9.75);
 assert.equal(ctx.model.days(rows,'2026-01-01','2026-01-31',new Date(2026,0,2)).length,31);
 assert.equal(ctx.ui.percent(1,3),'33,3%');assert.equal(ctx.ui.percent(1,10000),'<0,1%');assert.equal(ctx.ui.percent(0,0),'0,0%');
 assert.equal(ctx.ui.suggestIcon('Продукты'),'basket');assert.equal(ctx.ui.suggestIcon('Несуществующее название'),'tag');
 assert.match(ctx.ui.categoryIcon({type:'income',name:'Авто',emoji:'icon:sport'}),/category-icon income/);
 assert.match(ctx.ui.categoryIcon({type:'expense',emoji:'<script>steal()</script>'}),/category-icon expense/);
 assert.doesNotMatch(ctx.ui.categoryIcon({emoji:'<script>steal()</script>'}),/script|steal/);
 assert.equal(Object.keys(ctx.ui.labels).length,48);
 for(const key of Object.keys(ctx.ui.labels))assert.ok(ctx.ui.paths[key],`Missing bundled icon: ${key}`);
 vm.runInContext("currentPeriod='month';currentDate=new Date(2026,0,31,12);navigatePeriod(-1)",ctx);assert.equal(vm.runInContext('currentDate.getMonth()',ctx),11);
 const calls=[],data=Array.from({length:2051},(_,i)=>({id:String(i)}));let payload;
 const builder={select(){return this},eq(){return this},gte(){return this},lte(){return this},order(...a){calls.push(['order',...a]);return this},ilike(...a){calls.push(['ilike',...a]);return this},range(from,to){calls.push(['range',from,to]);return Promise.resolve({data:data.slice(from,to+1),count:data.length,error:null})},insert(value){payload=value;return this},update(value){payload=value;return this},single(){return Promise.resolve({data:payload,error:null})}};
 const api=load({db:{from:()=>builder}}).api;
 assert.equal((await api.exportAllTransactions('owner')).length,2051,'exports may exceed Supabase default 1000 rows');
 assert.equal(calls.filter(c=>c[0]==='range').length,3);calls.length=0;
 assert.equal((await api.getTransactions('owner',5)).length,5);assert.deepEqual(calls.find(c=>c[0]==='range'),['range',0,4]);
 assert.deepEqual(calls.filter(c=>c[0]==='order').map(c=>c[1]),['transaction_date','created_at','id']);
 await api.getTransactionsPaginated('owner',{search:'50%_\\'});assert.equal(calls.find(c=>c[0]==='ilike')[2],'%50\\%\\_\\\\%');calls.length=0;
 await api.exportFilteredTransactions('owner',{search:'50%_\\'});assert.equal(calls.find(c=>c[0]==='ilike')[2],'%50\\%\\_\\\\%');
 const valid={amount:'1.23',type:'expense',category_id:'category',transaction_date:'2026-11-28',comment:'text',user_id:'attacker',id:'override',created_at:'override'};
 await api.createTransaction('owner',valid);assert.equal(payload.user_id,'owner');assert.equal(payload.amount,1.23);assert.equal(payload.id,undefined);assert.equal(payload.created_at,undefined);
 await api.updateTransaction('transaction',valid);assert.equal(payload.user_id,undefined);
 for(const bad of [{amount:Infinity},{amount:-1},{amount:0},{type:'admin'},{transaction_date:'2026-02-30'},{comment:'x'.repeat(201)}])assert.throws(()=>api.transactionPayload({...valid,...bad}));
 let releaseProfile,appShown=0,loginShown=0;
 const authContext=vm.createContext({console,setTimeout,API:{getOrCreateProfile:()=>new Promise(resolve=>{releaseProfile=resolve})},Storage:{setProfileCache(){},clearMyFinCache(){}},App:{showApp(){appShown++},showLogin(){loginShown++}}});
 vm.runInContext(read('js/auth.js')+'\n;globalThis.auth=Auth;',authContext);
 const pending=authContext.auth.handleAuthStateChange('SIGNED_IN',{user:{id:'one'}});
 await authContext.auth.handleAuthStateChange('SIGNED_OUT',null);releaseProfile({currency:'RUB'});await pending;
 assert.equal(appShown,0,'late profile response cannot reopen the app after sign-out');assert.equal(loginShown,1);
 authContext.auth.currentUser={id:'one',profile:{currency:'RUB'}};
 await authContext.auth.handleAuthStateChange('SIGNED_IN',{user:{id:'one'}});assert.equal(appShown,0,'repeated sign-in event must preserve the active form');
 console.log('Graphite tests passed: legacy reports, clipboard, cents, 12 months, icons, input safety, pagination, full exports and auth lifecycle');
}
main().catch(error=>{console.error(error);process.exitCode=1});
