const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const fixedTime=new Date('2026-11-28T12:00:00Z').getTime();
class FixedDate extends Date{constructor(...args){super(...(args.length?args:[fixedTime]))}static now(){return fixedTime}}
const nodes=new Map();
function element(id){
 const e={id,dataset:{},hidden:false,disabled:false,textContent:'',attributes:{},classList:{toggle(){}},setAttribute(key,value){this.attributes[key]=String(value)},removeAttribute(key){delete this.attributes[key]},querySelectorAll(){return []}};
 let html='';Object.defineProperty(e,'innerHTML',{get:()=>html,set:value=>{html=value;for(const match of value.matchAll(/\bid="([^"]+)"/g))if(!nodes.has(match[1]))nodes.set(match[1],element(match[1]));}});return e;
}
nodes.set('main-content',element('main-content'));
const document={getElementById:id=>nodes.get(id)||null,querySelectorAll:()=>[]};
const charts=new Map();
class Chart{
 constructor(canvas,config){this.canvas=canvas;this.config=config;this.data=config.data;this.hidden=new Set();this.updates=[];charts.set(canvas.id,this)}
 static getChart(id){return charts.get(typeof id==='string'?id:id.id)}
 destroy(){charts.delete(this.canvas.id)}
 update(mode){this.updates.push(mode)}
 isDatasetVisible(index){return !this.hidden.has(index)}
 setDatasetVisibility(index,visible){if(visible)this.hidden.delete(index);else this.hidden.add(index)}
}
const transaction=(amount,type,date,category_id,name)=>({amount,type,transaction_date:date,category_id,category:{name}});
const rows=[transaction(.1,'income','2026-01-01','salary','Зарплата'),transaction(.2,'income','2026-01-02','salary','Зарплата'),transaction(.05,'expense','2026-01-02','home','Дом'),transaction(10,'expense','2026-02-01','home','Дом'),transaction(100,'income','2026-11-24','salary','Зарплата'),transaction(20,'expense','2026-11-25','food','Продукты')];
let monthlyBudgetCalls=[];
const API={async getTransactionsByPeriod(user,from,to){return rows.filter(t=>t.transaction_date>=from&&t.transaction_date<=to)},async getMonthlyStats(user,year,month){monthlyBudgetCalls.push([year,month]);return {expense:135}}};
const ctx=vm.createContext({console,Date:FixedDate,document,Chart,API,APP_CONFIG:{CURRENCIES:[{code:'RUB',symbol:'₽'}]},Auth:{getUserId:()=> 'qa',getProfile:()=>({currency:'RUB',monthly_budget:1000})},App:{showToast(message){throw Error(message)}},window:{innerWidth:390,matchMedia:()=>({matches:true})}});
for(const file of ['js/utils.js','js/ui.js','js/analytics-model.js','js/pages/analytics.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
async function main(){
 await ctx.renderAnalytics();
 assert.equal(nodes.get('analytics-page').dataset.period,'month');
 assert.ok(nodes.get('analytics-context').innerHTML.includes('20 ₽'),'month budget uses that month, not week or annual expense');
 assert.equal(monthlyBudgetCalls.length,0,'monthly budget reuses monthly totals');
 let trend=charts.get('analytics-line-chart').config;
 assert.equal(trend.data.labels.length,30);
 for(const line of trend.data.datasets){assert.equal(line.cubicInterpolationMode,'monotone');assert.equal(line.spanGaps,false);assert.equal(line.fill,false)}
 const income=charts.get('analytics-income-pie-chart').config,expense=charts.get('analytics-expense-pie-chart').config;
 assert.deepEqual(Array.from(income.data.datasets[0].data),[100]);assert.deepEqual(Array.from(expense.data.datasets[0].data),[20]);
 assert.ok(nodes.get('analytics-income-pie-chart').attributes['aria-label'].includes('100 ₽'));
 const button={dataset:{series:'0'},setAttribute(name,value){this[name]=value}};
 nodes.get('trend-legend').onclick({target:{closest:()=>button}});assert.equal(charts.get('analytics-line-chart').isDatasetVisible(0),false);assert.equal(button['aria-pressed'],'false');
 vm.runInContext("currentPeriod='year';currentDate=new Date(2026,10,28)",ctx);await ctx.loadAnalyticsData('qa','RUB');
 trend=charts.get('analytics-line-chart').config;
 assert.equal(trend.data.labels.length,12);assert.equal(trend.data.datasets.length,3);assert.equal(trend.data.datasets[2].cubicInterpolationMode,'monotone');
 assert.equal(trend.data.datasets[2].data[0],.25);assert.equal(trend.data.datasets[2].data[1],-10,'balance is per month, not cumulative');assert.equal(trend.data.datasets[2].data[11],null,'future December is unavailable, not invented zero');
 assert.equal((nodes.get('year-table-container').innerHTML.match(/<tr data-month=/g)||[]).length,12);
 assert.equal(nodes.get('year-table-panel').hidden,false);assert.equal(nodes.get('year-details').hidden,false);
 assert.ok(nodes.get('comparison-table-container').innerHTML.includes('2025'));assert.ok(nodes.get('comparison-table-container').innerHTML.includes('2026'));
 assert.ok(nodes.get('report-preview').textContent.startsWith('Период: 2026\n'));assert.equal(nodes.get('copy-report-btn').disabled,false);assert.equal(typeof nodes.get('copy-report-btn').onclick,'function');
 ctx.selectYearMonth(1);assert.ok(nodes.get('year-details').innerHTML.includes('Февраль'));assert.ok(nodes.get('year-details').innerHTML.includes('-10 ₽'));
 vm.runInContext("currentPeriod='week';currentDate=new Date(2026,10,28)",ctx);await ctx.loadAnalyticsData('qa','RUB');
 assert.deepEqual(monthlyBudgetCalls,[[2026,11]],'weekly view retrieves actual month spending for monthly budget');assert.ok(nodes.get('analytics-context').innerHTML.includes('135 ₽'));
 assert.equal(nodes.get('year-table-panel').hidden,true);assert.equal(nodes.get('year-details').hidden,true);assert.equal(charts.get('analytics-line-chart').data.labels.length,7);
 const labels=ctx.comparisonPeriodLabels('year',new FixedDate(2026,10,28),new FixedDate(2026,10,28));assert.match(labels.previous,/2025/);assert.match(labels.note,/разной длины/);
 console.log('Analytics view tests passed: monthly budget, smooth unaltered series, legend toggles, all 12 months, monthly balances, annual report/comparison, week budget');
}
main().catch(error=>{console.error(error);process.exitCode=1});
