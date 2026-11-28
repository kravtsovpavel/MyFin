let analyticsLoadVersion=0;let analyticsYearRows=[];
let analyticsLineChart=null,analyticsExpensePieChart=null,analyticsIncomePieChart=null;
let currentPeriod='month',currentDate=new Date();
function getPeriodDates(period, date) {
    const d = new Date(date);
    let startDate, endDate, prevStartDate, prevEndDate;

    switch (period) {
        case 'week': {
            const dayOfWeek = d.getDay();
            const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
            const monday = new Date(d);
            monday.setDate(monday.getDate() + mondayOffset);

            const sunday = new Date(monday);
            sunday.setDate(sunday.getDate() + 6);

            startDate = Utils.formatDateForInput(monday);
            endDate = Utils.formatDateForInput(sunday);

            const prevMonday = new Date(monday);
            prevMonday.setDate(prevMonday.getDate() - 7);
            const prevSunday = new Date(sunday);
            prevSunday.setDate(prevSunday.getDate() - 7);

            prevStartDate = Utils.formatDateForInput(prevMonday);
            prevEndDate = Utils.formatDateForInput(prevSunday);
            break;
        }
        case 'month': {
            const year = d.getFullYear();
            const month = d.getMonth() + 1;
            startDate = Utils.getFirstDayOfMonth(year, month);
            endDate = Utils.getLastDayOfMonth(year, month);

            const { year: prevYear, month: prevMonth } = Utils.getPreviousMonth(year, month);
            prevStartDate = Utils.getFirstDayOfMonth(prevYear, prevMonth);
            prevEndDate = Utils.getLastDayOfMonth(prevYear, prevMonth);
            break;
        }
        case 'year': {
            const year = d.getFullYear();
            startDate = `${year}-01-01`;
            endDate = `${year}-12-31`;

            prevStartDate = `${year - 1}-01-01`;
            prevEndDate = `${year - 1}-12-31`;
            break;
        }
    }

    return { startDate, endDate, prevStartDate, prevEndDate };
}

/**
 * Получить заголовок периода
 */
function getPeriodTitle(period, date) {
    const d = new Date(date);

    switch (period) {
        case 'week': {
            const dayOfWeek = d.getDay();
            const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
            const monday = new Date(d);
            monday.setDate(monday.getDate() + mondayOffset);
            const sunday = new Date(monday);
            sunday.setDate(sunday.getDate() + 6);
            return `${Utils.formatDate(monday)} — ${Utils.formatDate(sunday)}`;
        }
        case 'month':
            return `${Utils.getMonthName(d.getMonth() + 1)} ${d.getFullYear()}`;
        case 'year':
            return `${d.getFullYear()}`;
    }
}

function calculateStats(transactions) {
    const stats = { income: 0, expense: 0, balance: 0, byCategory: {} };

    transactions.forEach(t => {
        const amount = Math.round(Number(t.amount)*100);
        if (t.type === 'income') {
            stats.income += amount;
        } else {
            stats.expense += amount;
        }

        // Группируем по категориям (включая "Без категории")
        // Для транзакций без категории создаём отдельную запись для каждого типа
        const categoryId = t.category_id || `no-category-${t.type}`;
        if (!stats.byCategory[categoryId]) {
            stats.byCategory[categoryId] = {
                id: categoryId,
                name: t.category?.name || 'Без категории',
                type: t.type,
                amount: 0
            };
        }
        stats.byCategory[categoryId].amount += amount;
    });

    stats.balance = (stats.income - stats.expense)/100;
    stats.income/=100;stats.expense/=100;
    Object.values(stats.byCategory).forEach(category=>category.amount/=100);
    return stats;
}

// Monotone interpolation rounds the line without inventing peaks between values.
const ANALYTICS_SMOOTH_LINE={cubicInterpolationMode:'monotone',tension:.3,borderCapStyle:'round',borderJoinStyle:'round',spanGaps:false};
let analyticsSelectedMonth=-1;
function analyticsCategoryColors(count,type) {
    const palette=type==='income'?['#83d6ac','#69bdaa','#88c8df','#b7b0e7','#9ad7bf','#72aeb5']:['#f29a8b','#ecb98d','#ddc6a8','#bfc7cc','#9fbee6','#baa8e6','#a597d2','#c1b9d0','#b0b7c4','#9baac4','#c4b2c6','#b4a6de','#adb7d6','#8ea6b6'];
    return Array.from({length:count},(_,i)=>palette[i%palette.length]);
}
async function renderAnalytics() {
    for(const id of ['analytics-line-chart','analytics-income-pie-chart','analytics-expense-pie-chart'])Chart.getChart(id)?.destroy();
    document.getElementById('main-content').innerHTML=`<div id="analytics-page" class="analytics-page" data-period="${currentPeriod}">
      <header class="analytics-heading"><h1>Аналитика</h1><div class="period-buttons">${['week','month','year'].map((p,i)=>`<button class="period-btn ${p===currentPeriod?'active':''}" data-period="${p}" data-action="switch-period">${['Неделя','Месяц','Год'][i]}</button>`).join('')}</div>
      <div class="period-navigation"><button id="prev-period-btn" class="period-nav-btn" data-action="previous-period" aria-label="Предыдущий период">‹</button><div id="period-title" class="period-title"></div><button id="next-period-btn" class="period-nav-btn" data-action="next-period" aria-label="Следующий период">›</button></div><p id="analytics-period-note" class="period-note"></p></header>
      <div class="analytics-overview"><section id="analytics-totals" class="summary-card summary-metrics" aria-label="Итоги периода"></section><section id="analytics-context" class="card analytics-context"></section></div>
      <section class="chart-wrapper analytics-trend"><div class="analytics-card-heading"><h2 class="chart-title" id="trend-title">Динамика доходов и расходов</h2><div class="trend-legend" id="trend-legend" aria-label="Серии графика"><button type="button" data-series="0" aria-pressed="true"><i class="income-swatch"></i>Доходы</button><button type="button" data-series="1" aria-pressed="true"><i class="expense-swatch"></i>Расходы</button><button type="button" id="balance-legend" data-series="2" aria-pressed="true" hidden><i class="balance-swatch"></i>Баланс</button></div></div><div class="trend-canvas"><canvas id="analytics-line-chart" role="img" aria-label="Динамика доходов и расходов"></canvas></div></section>
      <section id="year-details" class="card year-details" hidden aria-live="polite"></section>
      <div class="analytics-content"><section id="year-table-panel" class="card annual-table-panel" hidden><div id="year-table-container"></div></section>
      <section class="analytics-structure"><h2 id="structure-heading" class="structure-heading" hidden>Структура за год</h2><div class="analytics-charts">
      <section class="chart-wrapper pie-chart-wrapper"><h2 class="chart-title">Доходы</h2><div class="pie-layout"><div class="chart-canvas-container"><canvas id="analytics-income-pie-chart" role="img" aria-label="Доходы по категориям"></canvas></div><div id="income-legend" class="chart-legend"></div></div></section>
      <section class="chart-wrapper pie-chart-wrapper"><h2 class="chart-title">Расходы</h2><div class="pie-layout"><div class="chart-canvas-container"><canvas id="analytics-expense-pie-chart" role="img" aria-label="Расходы по категориям"></canvas></div><div id="expense-legend" class="chart-legend"></div></div></section></div></section></div>
      <div class="analytics-lower"><section class="card analytics-comparison"><div class="analytics-card-heading"><h2 class="card-title" id="comparison-title">Сравнение периодов</h2></div><p id="comparison-note" class="period-note"></p><div id="comparison-table-container"></div></section>
      <section class="card analytics-report"><div class="analytics-card-heading"><h2 class="card-title">Отчёт</h2><button id="copy-report-btn" class="btn btn-primary"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>Копировать</button></div><div id="report-preview" tabindex="0" aria-label="Текст отчёта"></div></section></div></div>`;
    document.getElementById('trend-legend').onclick=event=>{
        const button=event.target.closest('[data-series]');
        if(!button||!analyticsLineChart)return;
        const index=Number(button.dataset.series),visible=!analyticsLineChart.isDatasetVisible(index);
        analyticsLineChart.setDatasetVisibility(index,visible);analyticsLineChart.update();
        button.setAttribute('aria-pressed',String(visible));
    };
    await loadAnalyticsData(Auth.getUserId(),Auth.getProfile()?.currency||'RUB');
}
async function loadAnalyticsData(userId,currency) {
    const version=++analyticsLoadVersion,period=currentPeriod,date=new Date(currentDate),dates=getPeriodDates(period,date);
    const root=document.getElementById('analytics-page');
    if(!root)return;
    root.dataset.period=period;
    document.getElementById('copy-report-btn').disabled=true;
    document.getElementById('period-title').textContent=getPeriodTitle(period,date);
    document.querySelectorAll('.period-btn').forEach(b=>{b.classList.toggle('active',b.dataset.period===period);b.setAttribute('aria-pressed',String(b.dataset.period===period));});
    for(const id of ['year-details','year-table-panel','structure-heading','balance-legend'])document.getElementById(id).hidden=period!=='year';
    try {
        const [transactions,previous,monthStats]=await Promise.all([
            API.getTransactionsByPeriod(userId,dates.startDate,dates.endDate),
            API.getTransactionsByPeriod(userId,dates.prevStartDate,dates.prevEndDate),
            period==='week'?API.getMonthlyStats(userId,date.getFullYear(),date.getMonth()+1):Promise.resolve(null)
        ]);
        if(version!==analyticsLoadVersion||document.getElementById('analytics-page')!==root)return;
        const stats=calculateStats(transactions),prevStats=calculateStats(previous),unfinished=dates.endDate>Utils.getTodayDateString();
        document.getElementById('analytics-period-note').textContent=unfinished?`По ${new Date().toLocaleDateString('ru-RU',{day:'numeric',month:'long'})} · ${period==='month'?'Месяц':period==='year'?'Год':'Неделя'} не завершён`:'Период завершён';
        document.getElementById('analytics-totals').innerHTML=['income','expense','balance'].map((key,i)=>`<div><div class="label">${['Доходы','Расходы',period==='year'?'Баланс за год':period==='month'?'Итог месяца':'Итог недели'][i]}</div><div class="value ${key==='balance'?(stats.balance<0?'expense':'income'):key}">${Utils.formatAmount(stats[key],currency)}</div></div>`).join('');
        renderAnalyticsContext(period,monthStats||stats,currency,date);
        const shifted=new Date(date);
        shifted.setDate(1);
        if(period==='year')shifted.setFullYear(shifted.getFullYear()+1);
        else if(period==='month')shifted.setMonth(shifted.getMonth()+1);
        else shifted.setTime(date.getTime()+7*86400000);
        document.getElementById('next-period-btn').disabled=getPeriodDates(period,shifted).startDate>Utils.getTodayDateString();
        await renderLineChart(userId,transactions);
        renderPieCharts(stats,currency);
        renderComparisonTable(stats,prevStats,currency);
        if(!previous.length)document.getElementById('comparison-note').textContent+=' За предыдущий период операций нет.';
        renderReportPreview(stats,currency);
        setupReportCopyHandler(stats,currency);
        document.getElementById('copy-report-btn').disabled=false;
    }catch(error){
        console.error('Analytics load failed',error);
        if(version===analyticsLoadVersion)App.showToast('Не удалось загрузить аналитику','error');
    }
}
function renderAnalyticsContext(period,stats,currency,date) {
    const container=document.getElementById('analytics-context');
    if(period==='year'){
        container.innerHTML=`<h2>Баланс месяца</h2><p>Доходы минус расходы конкретного месяца</p><div class="balance-explanation"><span class="income">+ Доходы</span><span class="expense">− Расходы</span></div>`;
        return;
    }
    const budget=Number(Auth.getProfile()?.monthly_budget)||0;
    container.innerHTML=`<div class="analytics-budget-title"><h2>Месячный бюджет</h2><span>${Utils.getMonthName(date.getMonth()+1)} ${date.getFullYear()}</span></div>`+
        (budget?`<div class="analytics-budget-lines"><div><span>Лимит</span><span>${Utils.formatAmount(budget,currency)}</span></div><div><span>Израсходовано</span><span>${Utils.formatAmount(stats.expense,currency)}</span></div><div><span>${stats.expense>budget?'Превышение':'Осталось'}</span><strong class="${stats.expense>budget?'expense':'income'}">${Utils.formatAmount(Math.abs(budget-stats.expense),currency)}</strong></div></div><div class="analytics-budget-meter"><div><span class="${stats.expense>=budget?'over-budget':''}" style="width:${Math.min(100,stats.expense/budget*100)}%"></span></div><span>${Math.round(stats.expense/budget*100)}%</span></div>`:`<p class="period-note">Бюджет не задан</p><a href="#/settings">Установить бюджет →</a>`);
}
async function renderLineChart(userId,transactions=null) {
    const canvas=document.getElementById('analytics-line-chart');
    if(!canvas)return;
    const {startDate,endDate}=getPeriodDates(currentPeriod,currentDate);
    transactions ||= await API.getTransactionsByPeriod(userId,startDate,endDate);
    const annual=currentPeriod==='year';
    canvas.setAttribute('aria-label',annual?'Доходы, расходы и баланс по всем 12 месяцам':'Динамика доходов и расходов по дням');
    const rows=annual?AnalyticsModel.months(transactions,Utils.parseDate(startDate).getFullYear()):AnalyticsModel.days(transactions,startDate,endDate);
    analyticsYearRows=annual?rows:[];
    const labels=rows.map(r=>annual?Utils.getMonthName(r.month,false):r.label);
    const datasets=['income','expense'].map((key,i)=>({
        type:annual?'bar':'line',label:i?'Расходы':'Доходы',data:rows.map(r=>r.future?null:r[key]),
        borderColor:i?'#f49384':'#86d8ad',backgroundColor:i?'#f49384':'#86d8ad',
        borderWidth:annual?0:2,borderRadius:annual?3:0,...ANALYTICS_SMOOTH_LINE,
        pointRadius:annual?0:2,pointHoverRadius:5,pointHitRadius:10,fill:false,order:2
    }));
    if(annual)datasets.push({type:'line',label:'Баланс',data:rows.map(r=>r.future?null:r.balance),borderColor:'#9aaaf4',backgroundColor:'#9aaaf4',pointBackgroundColor:'#eef1ff',pointBorderColor:'#9aaaf4',pointBorderWidth:2,borderWidth:2,pointRadius:3,pointHitRadius:10,...ANALYTICS_SMOOTH_LINE,order:1});
    Chart.getChart(canvas)?.destroy();
    analyticsSelectedMonth=-1;
    analyticsLineChart=new Chart(canvas,{
        type:annual?'bar':'line',data:{labels,datasets},
        plugins:annual?[{id:'selected-month-band',beforeDatasetsDraw(chart){
            if(analyticsSelectedMonth<0||!chart.chartArea)return;
            const x=chart.scales.x,center=x.getPixelForValue(analyticsSelectedMonth),other=x.getPixelForValue(analyticsSelectedMonth===11?10:analyticsSelectedMonth+1),width=Math.abs(other-center);
            const {top,bottom}=chart.chartArea;chart.ctx.save();chart.ctx.fillStyle='#8ea8e81c';chart.ctx.fillRect(center-width/2,top,width,bottom-top);chart.ctx.restore();
        }}]:[],
        options:{
            responsive:true,maintainAspectRatio:false,animation:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            interaction:{mode:'index',intersect:false},
            onClick:annual?event=>{if(event.y<analyticsLineChart.chartArea.top||event.y>analyticsLineChart.chartArea.bottom)return;const index=Math.round(analyticsLineChart.scales.x.getValueForPixel(event.x));if(index>=0&&index<12)selectYearMonth(index);}:undefined,
            plugins:{legend:{display:false},tooltip:{backgroundColor:'#202a33',titleColor:'#f3f4f7',bodyColor:'#f3f4f7',borderColor:'#566273',borderWidth:1,callbacks:{
                title:items=>annual?Utils.getMonthName(items[0]?.dataIndex+1):Utils.formatDate(rows[items[0]?.dataIndex]?.date),
                label:item=>`${item.dataset.label}: ${Utils.formatAmount(item.parsed.y,Auth.getProfile()?.currency||'RUB')}`
            }}},
            scales:{
                x:{grid:{display:false},ticks:{color:'#c2ccda',maxRotation:0,autoSkip:!annual,maxTicksLimit:currentPeriod==='week'?7:8,font:{family:'IBM Plex Sans',size:11},callback:function(value){const label=this.getLabelForValue(value);return annual&&window.innerWidth<768?label.slice(0,1):label;}}},
                y:{beginAtZero:true,grid:{color:'#64718066'},ticks:{color:'#c2ccda',maxTicksLimit:6,font:{family:'IBM Plex Sans',size:11},callback:value=>Math.abs(value)>=1000?`${Number((value/1000).toFixed(1)).toLocaleString('ru-RU')} тыс.`:value}}
            }
        }
    });
    document.querySelectorAll('#trend-legend [data-series]').forEach(button=>button.setAttribute('aria-pressed','true'));
    document.getElementById('trend-title').textContent=annual?'Доходы, расходы и баланс':'Динамика доходов и расходов';
    const table=document.getElementById('year-table-container');
    table.innerHTML='';
    if(annual){
        const symbol=APP_CONFIG.CURRENCIES.find(c=>c.code===(Auth.getProfile()?.currency||'RUB'))?.symbol||'₽';
        table.innerHTML=`<h2 class="year-table-title">По месяцам <small>суммы в ${Utils.escapeHtml(symbol)}</small></h2><table class="year-table"><thead><tr><th>Месяц</th><th>Доходы</th><th>Расходы</th><th>Баланс</th></tr></thead><tbody>${rows.map((row,index)=>`<tr data-month="${index}" tabindex="0" aria-label="${Utils.getMonthName(row.month)}"><td>${Utils.getMonthName(row.month,false)}</td>${['income','expense','balance'].map(key=>{
            const value=row[key],full=value.toLocaleString('ru-RU',{maximumFractionDigits:2}),compact=Math.abs(value)>=1000000?(value/1000000).toLocaleString('ru-RU',{maximumFractionDigits:1})+' млн':full;
            return `<td class="${key==='balance'?(value<0?'expense':'income'):key}" title="${row.future?'Нет данных':Utils.escapeHtml(Utils.formatAmount(value,Auth.getProfile()?.currency||'RUB'))}">${row.future?'—':`<span class="year-value-full">${full}</span><span class="year-value-compact">${compact}</span>`}</td>`;
        }).join('')}</tr>`).join('')}</tbody></table>`;
        table.querySelectorAll('[data-month]').forEach(row=>{
            row.onclick=()=>selectYearMonth(Number(row.dataset.month));
            row.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();row.click();}};
        });
        const now=new Date();
        selectYearMonth(Utils.parseDate(startDate).getFullYear()===now.getFullYear()?now.getMonth():0);
    }
}
function renderPieCharts(stats,currency) {
    for(const type of ['income','expense']){
        const categories=Object.values(stats.byCategory).filter(c=>c.type===type);
        renderPieChart(`analytics-${type}-pie-chart`,categories,currency,type);
        renderLegend(`${type}-legend`,categories,currency,type);
    }
}
function renderPieChart(canvasId,categories,currency,type) {
    const canvas=document.getElementById(canvasId);
    if(!canvas)return;
    const sorted=[...categories].sort((a,b)=>b.amount-a.amount),total=sorted.reduce((sum,c)=>sum+Math.round(c.amount*100),0)/100;
    const label=type==='income'?'Доходы':'Расходы',colors=analyticsCategoryColors(sorted.length,type);
    canvas.setAttribute('aria-label',`${label}: ${Utils.formatAmount(total,currency)}. Категорий: ${sorted.length}`);
    Chart.getChart(canvas)?.destroy();
    new Chart(canvas,{
        type:'doughnut',
        data:{labels:sorted.length?sorted.map(c=>c.name):['Нет данных'],datasets:[{data:sorted.length?sorted.map(c=>c.amount):[1],backgroundColor:sorted.length?colors:['#3b4854'],borderWidth:0,hoverOffset:3}]},
        plugins:[{id:'category-total',afterDraw(chart){
            const arc=chart.getDatasetMeta(0).data[0];if(!arc)return;
            const ctx=chart.ctx,text=Utils.formatAmount(total,currency),available=arc.innerRadius*1.75;
            let size=18;ctx.save();
            do{ctx.font=`600 ${size}px "IBM Plex Sans",sans-serif`;if(ctx.measureText(text).width<=available)break;size--;}while(size>8);
            ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f3f4f7';ctx.fillText(text,arc.x,arc.y-8);
            ctx.font='400 13px "IBM Plex Sans",sans-serif';ctx.fillStyle='#c2ccda';ctx.fillText(label,arc.x,arc.y+14);ctx.restore();
        }}],
        options:{responsive:true,maintainAspectRatio:false,cutout:'66%',animation:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            plugins:{legend:{display:false},tooltip:{enabled:!!sorted.length,backgroundColor:'#202a33',titleColor:'#f3f4f7',bodyColor:'#f3f4f7',borderColor:'#566273',borderWidth:1,callbacks:{label:item=>`${Utils.formatAmount(item.parsed,currency)} (${UI.percent(item.parsed,total)})`}}}
        }
    });
}
function renderLegend(containerId,categories,currency,type) {
    const container=document.getElementById(containerId);if(!container)return;
    if(!categories.length){container.innerHTML='<p class="analytics-empty">Нет данных за этот период</p>';return;}
    const sorted=[...categories].sort((a,b)=>b.amount-a.amount),total=sorted.reduce((sum,c)=>sum+Math.round(c.amount*100),0)/100,colors=analyticsCategoryColors(sorted.length,type);
    container.innerHTML=sorted.map((cat,index)=>`<div class="chart-legend-item"><span class="chart-legend-color" style="background:${colors[index]}"></span><span class="chart-legend-name">${Utils.escapeHtml(cat.name)}</span><strong class="chart-legend-amount">${Utils.formatAmount(cat.amount,currency)}</strong><span class="chart-legend-percent">${UI.percent(cat.amount,total)}</span></div>`).join('');
}
function comparisonPeriodLabels(period,date,today=new Date()) {
    const dates=getPeriodDates(period,date),unfinished=dates.endDate>Utils.formatDateForInput(today);
    return {previous:getPeriodTitle(period,Utils.parseDate(dates.prevStartDate))+' · полный',current:getPeriodTitle(period,date)+(unfinished?' · по '+today.toLocaleDateString('ru-RU',{day:'numeric',month:'short'}):''),note:unfinished?'Периоды разной длины: предыдущий показан целиком.':'Сравнение полных периодов.'};
}
function renderComparisonTable(current,previous,currency) {
    const container=document.getElementById('comparison-table-container');if(!container)return;
    const labels=comparisonPeriodLabels(currentPeriod,currentDate);
    document.getElementById('comparison-note').textContent=labels.note;
    container.innerHTML=`<table class="comparison-table"><thead><tr><th>Показатель</th><th>${Utils.escapeHtml(labels.previous)}</th><th>${Utils.escapeHtml(labels.current)}</th></tr></thead><tbody>${['income','expense','balance'].map((key,index)=>{
        const delta=Utils.calculateDelta(current[key],previous[key]);
        return `<tr><td>${['Доходы','Расходы','Итог периода'][index]}</td><td class="${key==='balance'?(previous[key]<0?'expense':'income'):''}">${Utils.formatAmount(previous[key],currency)}</td><td class="${key==='balance'?(current[key]<0?'expense':'income'):''}"><strong>${Utils.formatAmount(current[key],currency)}</strong><small class="comparison-delta">${renderComparisonDelta(delta,key!=='expense')}</small></td></tr>`;
    }).join('')}</tbody></table>`;
}
function selectYearMonth(index) {
    const row=analyticsYearRows[index],panel=document.getElementById('year-details');
    if(!row||!panel)return;
    analyticsSelectedMonth=index;
    const currency=Auth.getProfile()?.currency||'RUB';
    panel.innerHTML=`<h2>${Utils.getMonthName(row.month)}</h2><div class="year-detail-metrics">${['income','expense','balance'].map((key,i)=>`<div><small>${['Доходы','Расходы','Баланс'][i]}</small><strong class="${key==='balance'?(row.balance<0?'expense':'income'):key}">${row.future?'—':Utils.formatAmount(row[key],currency)}</strong></div>`).join('')}</div><p>Нажмите на месяц в графике или таблице</p>`;
    document.querySelectorAll('.year-table [data-month]').forEach(element=>{
        const selected=Number(element.dataset.month)===index;element.classList.toggle('selected',selected);
        if(selected)element.setAttribute('aria-current','true');else element.removeAttribute('aria-current');
    });
    analyticsLineChart?.update('none');
}

function renderComparisonDelta(delta, positiveIsGood) {
    if (delta === null || delta === undefined) return '—';
    const icon = delta >= 0 ? '▲' : '▼';
    const isGood = (delta >= 0) === positiveIsGood;
    const className = isGood ? 'text-income' : 'text-expense';
    return `<span class="${className}">${icon} ${Math.abs(delta)}%</span>`;
}

/**
 * Сформировать текст отчёта (plain text для буфера обмена)
 */
function generateReportText(stats, currency) {
    const periodLabel = getPeriodTitle(currentPeriod, currentDate);
    const lines = [];

    lines.push(`Период: ${periodLabel}`);
    lines.push('');

    lines.push(`Доходы: ${Utils.formatAmount(stats.income, currency)}`);
    lines.push(`Расходы: ${Utils.formatAmount(stats.expense, currency)}`);
    lines.push(`Баланс: ${Utils.formatAmount(stats.balance, currency)}`);
    lines.push('');

    lines.push(`ДОХОДЫ: ${Utils.formatAmount(stats.income, currency)}`);
    const incomeCategories = Object.values(stats.byCategory).filter(c => c.type === 'income').sort((a, b) => b.amount - a.amount);
    if (incomeCategories.length > 0) {
        incomeCategories.forEach(cat => {
            lines.push(`  ${cat.name}: ${Utils.formatAmount(cat.amount, currency)}`);
        });
    } else {
        lines.push('  Нет данных');
    }
    lines.push('');

    lines.push(`РАСХОДЫ: ${Utils.formatAmount(stats.expense, currency)}`);
    const expenseCategories = Object.values(stats.byCategory).filter(c => c.type === 'expense').sort((a, b) => b.amount - a.amount);
    if (expenseCategories.length > 0) {
        expenseCategories.forEach(cat => {
            lines.push(`  ${cat.name}: ${Utils.formatAmount(cat.amount, currency)}`);
        });
    } else {
        lines.push('  Нет данных');
    }

    return lines.join('\n');
}

/**
 * Сформировать HTML отчёта (для превью и копирования с форматированием)
 */
function generateReportHTML(stats, currency) {
    const periodLabel = getPeriodTitle(currentPeriod, currentDate);
    const fmt = (amount) => Utils.formatAmount(amount, currency);

    const incomeCategories = Object.values(stats.byCategory).filter(c => c.type === 'income').sort((a, b) => b.amount - a.amount);
    const expenseCategories = Object.values(stats.byCategory).filter(c => c.type === 'expense').sort((a, b) => b.amount - a.amount);

    let html = '';
    html += `<div style="margin-bottom:8px;">Период: ${periodLabel}</div>`;
    html += '<br>';
    html += `<div style="margin-bottom:4px;"><b>Доходы:</b> ${fmt(stats.income)}</div>`;
    html += `<div style="margin-bottom:4px;"><b>Расходы:</b> ${fmt(stats.expense)}</div>`;
    html += `<div style="margin-bottom:4px;"><b>Баланс:</b> ${fmt(stats.balance)}</div>`;
    html += '<br>';

    html += `<div style="margin-bottom:4px;"><b>ДОХОДЫ: ${fmt(stats.income)}</b></div>`;
    if (incomeCategories.length > 0) {
        incomeCategories.forEach(cat => {
            html += `<div style="margin-bottom:2px; padding-left:12px; font-weight:normal;">${Utils.escapeHtml(cat.name)}: ${fmt(cat.amount)}</div>`;
        });
    } else {
        html += '<div style="margin-bottom:2px; padding-left:12px; color:#999; font-weight:normal;">Нет данных</div>';
    }
    html += '<br>';

    html += `<div style="margin-bottom:4px;"><b>РАСХОДЫ: ${fmt(stats.expense)}</b></div>`;
    if (expenseCategories.length > 0) {
        expenseCategories.forEach(cat => {
            html += `<div style="margin-bottom:2px; padding-left:12px; font-weight:normal;">${Utils.escapeHtml(cat.name)}: ${fmt(cat.amount)}</div>`;
        });
    } else {
        html += '<div style="margin-bottom:2px; padding-left:12px; color:#999; font-weight:normal;">Нет данных</div>';
    }

    return html;
}

/**
 * Показать превью отчёта
 */
function renderReportPreview(stats, currency) {
    const container = document.getElementById('report-preview');
    if (container) {
        container.textContent = generateReportText(stats, currency);
    }
}

/**
 * Настройка обработчика копирования отчёта
 */
function setupReportCopyHandler(stats, currency) {
    const btn = document.getElementById('copy-report-btn');
    if (!btn) return;

    btn.onclick = async () => {
        const reportHTML = generateReportHTML(stats, currency);
        const reportText = generateReportText(stats, currency);

        try {
            // Копируем HTML для жирного шрифта в Google Sheets
            const blob = new ClipboardItem({
                'text/html': new Blob([reportHTML], { type: 'text/html' }),
                'text/plain': new Blob([reportText], { type: 'text/plain' })
            });
            await navigator.clipboard.write([blob]);
            App.showToast('Отчёт скопирован', 'success');
        } catch (err) {
            // Fallback: копируем plain text
            try {
                await navigator.clipboard.writeText(reportText);
                App.showToast('Отчёт скопирован', 'success');
            } catch (err2) {
                const textarea = document.createElement('textarea');
                textarea.value = reportText;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                let copied=false;
                try { copied=document.execCommand('copy'); } catch {}
                finally { document.body.removeChild(textarea); }
                App.showToast(copied?'Отчёт скопирован':'Браузер запретил копирование. Выделите текст отчёта вручную.', copied?'success':'error');
            }
        }
    };
}


// Глобальные функции для inline onclick
window.switchPeriod = function(period) {
    document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.period-btn[data-period="${period}"]`)?.classList.add('active');
    currentPeriod = period;
    currentDate = new Date();
    if (window.analyticsState) {
        window.analyticsState.period = period;
        window.analyticsState.date = currentDate;
    }
    loadAnalyticsData(Auth.getUserId(), Auth.getProfile()?.currency || 'RUB');
};

window.navigatePeriodAndLoad = function(direction) {
    navigatePeriod(direction);
    // Сохраняем состояние после навигации
    if (window.analyticsState) {
        window.analyticsState.period = currentPeriod;
        window.analyticsState.date = currentDate;
    }
    loadAnalyticsData(Auth.getUserId(), Auth.getProfile()?.currency || 'RUB');
};

// Восстанавливаем состояние при повторном входе на страницу
window.analyticsState = window.analyticsState || { period: 'month', date: new Date() };
currentPeriod = window.analyticsState.period;
currentDate = window.analyticsState.date;

/**
 * Навигация по периодам
 */
function navigatePeriod(direction) {
    const d=new Date(currentDate);
    if(currentPeriod==='month'){d.setDate(1);d.setMonth(d.getMonth()+direction);}
    else if(currentPeriod==='year'){d.setMonth(0,1);d.setFullYear(d.getFullYear()+direction);}
    else d.setDate(d.getDate()+direction*7);
    currentDate=d>new Date()?new Date():d;
    window.analyticsState={period:currentPeriod,date:currentDate};
}
