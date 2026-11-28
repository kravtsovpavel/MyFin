let analyticsLoadVersion=0;let analyticsYearRows=[];
// ========================================
// MyFin - Страница аналитики
// ========================================

let analyticsLineChart = null;
let analyticsExpensePieChart = null;
let analyticsIncomePieChart = null;

// Текущий период и дата
let currentPeriod = 'month'; // 'day', 'week', 'month', 'year'
let currentDate = new Date();

/**
 * Рендер страницы аналитики
 */
async function renderAnalytics() {
    for (const id of ['analytics-line-chart','analytics-income-pie-chart','analytics-expense-pie-chart']) Chart.getChart(id)?.destroy();
    document.getElementById('main-content').innerHTML = `${UI.pageHeader('Аналитика')}<div class="analytics-page">
      <div class="analytics-toolbar"><div class="period-buttons">${['week','month','year'].map((p,i)=>`<button class="period-btn ${p===currentPeriod?'active':''}" data-period="${p}" data-action="switch-period">${['Неделя','Месяц','Год'][i]}</button>`).join('')}</div>
      <div class="period-navigation"><button id="prev-period-btn" class="period-nav-btn" data-action="previous-period" aria-label="Предыдущий период">←</button><div id="period-title" class="period-title"></div><button id="next-period-btn" class="period-nav-btn" data-action="next-period" aria-label="Следующий период">→</button></div></div>
      <p id="analytics-period-note" class="period-note"></p><section id="analytics-totals" class="summary-card summary-metrics mb-lg" aria-label="Итоги периода"></section>
      <section class="chart-wrapper mb-lg"><h2 class="chart-title" id="trend-title">Динамика доходов и расходов</h2><div class="trend-canvas"><canvas id="analytics-line-chart" role="img" aria-label="Динамика доходов и расходов"></canvas></div><div id="year-details" class="year-details" hidden></div><div id="year-table-container"></div></section>
      <div class="analytics-charts"><section class="chart-wrapper pie-chart-wrapper"><h2 class="chart-title">Доходы</h2><div class="chart-canvas-container"><canvas id="analytics-income-pie-chart" role="img" aria-label="Доходы по категориям"></canvas></div><div id="income-legend" class="chart-legend"></div></section>
      <section class="chart-wrapper pie-chart-wrapper"><h2 class="chart-title">Расходы</h2><div class="chart-canvas-container"><canvas id="analytics-expense-pie-chart" role="img" aria-label="Расходы по категориям"></canvas></div><div id="expense-legend" class="chart-legend"></div></section></div>
      <div class="analytics-lower"><section class="card analytics-comparison"><h2 class="card-title" id="comparison-title">Сравнение</h2><p id="comparison-note" class="period-note"></p><div id="comparison-table-container"></div></section>
      <section class="card analytics-report"><div class="flex justify-between items-center"><h2 class="card-title" style="margin-bottom:0">Отчёт</h2><button id="copy-report-btn" class="btn btn-secondary">Копировать</button></div><div id="report-preview" style="margin-top:16px;white-space:pre-line;max-height:340px;overflow-y:auto;font-size:13px"></div></section></div></div>`;
    await loadAnalyticsData(Auth.getUserId(), Auth.getProfile()?.currency || 'RUB');
}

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

/**
 * Получить заголовок сравнения
 */
function getComparisonTitle(period) {
    switch (period) {
        case 'week': return 'Сравнение с предыдущей неделей';
        case 'month': return 'Сравнение с прошлым месяцем';
        case 'year': return 'Сравнение с прошлым годом';
    }
}

/**
 * Загрузка данных аналитики
 */
async function loadAnalyticsData(userId,currency) {
    const version = ++analyticsLoadVersion;
    const period = currentPeriod;
    const dates = getPeriodDates(period,currentDate);
    try {
        const [transactions,previous] = await Promise.all([API.getTransactionsByPeriod(userId,dates.startDate,dates.endDate),API.getTransactionsByPeriod(userId,dates.prevStartDate,dates.prevEndDate)]);
        if(version!==analyticsLoadVersion || !document.getElementById('analytics-line-chart')) return;
        const stats=calculateStats(transactions), prevStats=calculateStats(previous);
        document.getElementById('period-title').textContent=getPeriodTitle(period,currentDate);
        document.getElementById('comparison-title').textContent=getComparisonTitle(period);
        document.querySelectorAll('.period-btn').forEach(b=>b.classList.toggle('active',b.dataset.period===period));
        const unfinished=dates.endDate>Utils.getTodayDateString();
        document.getElementById('analytics-period-note').textContent=unfinished ? `По ${Utils.formatDate(new Date())} · Период не завершён` : 'Завершённый период';
        document.getElementById('comparison-note').textContent=unfinished?'Предыдущий период показан целиком; текущий ещё не завершён.':'Сравнение полных периодов.';
        document.getElementById('analytics-totals').innerHTML=['income','expense','balance'].map((key,i)=>`<div><div class="label">${['Доходы','Расходы','Баланс'][i]}</div><div class="value ${key==='balance'?(stats.balance<0?'expense':'income'):key}">${Utils.formatAmount(stats[key],currency)}</div></div>`).join('');
        const next=document.getElementById('next-period-btn');
        const shifted=new Date(currentDate);
        shifted.setDate(1);
        if(period==='year') shifted.setFullYear(shifted.getFullYear()+1);
        else if(period==='month') shifted.setMonth(shifted.getMonth()+1);
        else shifted.setTime(currentDate.getTime()+7*86400000);
        next.disabled=getPeriodDates(period,shifted).startDate>Utils.getTodayDateString();
        await renderLineChart(userId,transactions);
        renderPieCharts(stats,currency);
        renderComparisonTable(stats,prevStats,currency);
        renderReportPreview(stats,currency);
        setupReportCopyHandler(stats,currency);
    } catch(error) {
        console.error('Analytics load failed',error);
        if(version===analyticsLoadVersion) App.showToast('Не удалось загрузить аналитику','error');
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

/**
 * Рендер линейного графика
 */
async function renderLineChart(userId,transactions=null) {
    const canvas=document.getElementById('analytics-line-chart');
    if(!canvas) return;
    const {startDate,endDate}=getPeriodDates(currentPeriod,currentDate);
    transactions ||= await API.getTransactionsByPeriod(userId,startDate,endDate);
    const annual=currentPeriod==='year';
    const rows=annual?AnalyticsModel.months(transactions,Utils.parseDate(startDate).getFullYear()):AnalyticsModel.days(transactions,startDate,endDate);
    analyticsYearRows=annual?rows:[];
    const labels=rows.map(r=>annual?Utils.getMonthName(r.month,false):r.label);
    const datasets=['income','expense'].map((key,i)=>({
        type:annual?'bar':'line',label:i?'Расходы':'Доходы',data:rows.map(r=>r.future?null:r[key]),
        borderColor:i?'#e99a8d':'#86c6aa',backgroundColor:annual?(i?'#e99a8d':'#86c6aa'):(i?'#e99a8d12':'#86c6aa12'),
        borderWidth:annual?0:2,borderRadius:annual?3:0,tension:0,pointRadius:annual?0:2,fill:!annual,order:2
    }));
    if(annual) datasets.push({type:'line',label:'Баланс',data:rows.map(r=>r.future?null:r.balance),borderColor:'#8ea8e8',backgroundColor:'#8ea8e8',borderWidth:2,pointRadius:3,tension:0,order:1});
    Chart.getChart(canvas)?.destroy();
    analyticsLineChart=new Chart(canvas,{
      type:annual?'bar':'line',data:{labels,datasets},options:{
        responsive:true,maintainAspectRatio:false,animation:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        interaction:{mode:'index',intersect:false},
        onClick:annual?(event)=>{const index=Math.round(analyticsLineChart.scales.x.getValueForPixel(event.x));if(index>=0&&index<12)selectYearMonth(index);}:undefined,
        plugins:{legend:{labels:{color:'#a7b3c2',boxWidth:12,boxHeight:12,font:{family:'IBM Plex Sans',size:12}}},
          tooltip:{backgroundColor:'#20252c',titleColor:'#f2f3f5',bodyColor:'#f2f3f5',borderColor:'#566273',borderWidth:1,callbacks:{
            title:items=>annual?Utils.getMonthName(items[0]?.dataIndex+1):items[0]?.label,
            label:item=>`${item.dataset.label}: ${Utils.formatAmount(item.parsed.y,Auth.getProfile()?.currency||'RUB')}`
          }}},
        scales:{x:{grid:{display:false},ticks:{color:'#a7b3c2',maxRotation:0,autoSkip:!annual,maxTicksLimit:currentPeriod==='week'?7:10,font:{size:10},callback:function(value){const label=this.getLabelForValue(value);return annual&&window.innerWidth<768?label.slice(0,1):label;}}},
          y:{beginAtZero:true,grid:{color:'#414c5a80'},ticks:{color:'#a7b3c2',maxTicksLimit:5,font:{size:10},callback:value=>Math.abs(value)>=1000?`${Number((value/1000).toFixed(1)).toLocaleString('ru-RU')} тыс.`:value}}}
      }
    });
    document.getElementById('trend-title').textContent=annual?'Доходы, расходы и баланс':'Динамика доходов и расходов';
    document.getElementById('year-details').hidden=!annual;
    const table=document.getElementById('year-table-container');
    table.innerHTML='';
    if(annual) {
        const symbol=APP_CONFIG.CURRENCIES.find(c=>c.code===(Auth.getProfile()?.currency||'RUB'))?.symbol||'₽';
        table.innerHTML=`<h3 class="year-table-title">По месяцам <small class="text-secondary">· суммы в ${Utils.escapeHtml(symbol)}</small></h3><table class="year-table"><thead><tr><th>Месяц</th><th>Доходы</th><th>Расходы</th><th>Баланс</th></tr></thead><tbody>${rows.map((row,index)=>`<tr data-month="${index}" tabindex="0" aria-label="${Utils.getMonthName(row.month)}"><td>${Utils.getMonthName(row.month,false)}</td>${['income','expense','balance'].map(key=>`<td class="${key==='balance'?(row.balance<0?'expense':'income'):key}">${row.future?'—':row[key].toLocaleString('ru-RU',{maximumFractionDigits:2})}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
        table.querySelectorAll('[data-month]').forEach(row=>{
            row.onclick=()=>selectYearMonth(Number(row.dataset.month));
            row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();row.click();}};
        });
        const now=new Date();
        selectYearMonth(Utils.parseDate(startDate).getFullYear()===now.getFullYear()?now.getMonth():0);
    }
}

function renderPieCharts(stats, currency) {
    const expenseCategories = Object.values(stats.byCategory).filter(c => c.type === 'expense');
    const incomeCategories = Object.values(stats.byCategory).filter(c => c.type === 'income');

    renderPieChart('analytics-income-pie-chart', incomeCategories, currency, 'income');
    renderPieChart('analytics-expense-pie-chart', expenseCategories, currency, 'expense');

    renderLegend('income-legend', incomeCategories, currency, 'income');
    renderLegend('expense-legend', expenseCategories, currency, 'expense');
}

/**
 * Рендер круговой диаграммы
 */
function renderPieChart(canvasId, categories, currency, type) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    if (categories.length === 0) {
        const chart = Chart.getChart(canvasId);
        if (chart) chart.destroy();
        return;
    }

    // Сортируем по убыванию суммы — порядок должен совпадать с легендой
    const sorted = [...categories].sort((a, b) => b.amount - a.amount);

    const labels = sorted.map(c => c.name);
    const data = sorted.map(c => c.amount);
    const { backgroundColors, borderColors } = Utils.getChartColors(sorted.length, type);

    const existingChart = Chart.getChart(canvasId);
    if (existingChart) existingChart.destroy();

    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: backgroundColors,
                borderColor: borderColors,
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#20252c',
                    titleColor: '#f2f3f5',
                    bodyColor: '#f2f3f5',
                    borderColor: '#414c5a',
                    borderWidth: 1,
                    callbacks: {
                        label: (context) => {
                            const value = context.parsed;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percent = UI.percent(value, total);
                            return `${Utils.formatAmount(value, currency)} (${percent})`;
                        }
                    }
                }
            }
        }
    });
}

/**
 * Рендер легенды
 */
function renderLegend(containerId, categories, currency, type) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (categories.length === 0) {
        container.innerHTML = '<p class="text-secondary text-center">Нет данных</p>';
        return;
    }

    const total = categories.reduce((sum, c) => sum + c.amount, 0);
    // Сортируем ДО генерации цветов — порядок должен совпадать с диаграммой
    const sortedCategories = [...categories].sort((a, b) => b.amount - a.amount);
    const colors = Utils.getChartColors(sortedCategories.length, type);

    const totalLabel = type === 'income' ? 'Итого доходов' : 'Итого расходов';

    const html = `
        <div class="chart-legend-total">
            <span class="chart-legend-total-label">${totalLabel}</span>
            <span class="chart-legend-total-amount ${type}">${Utils.formatAmount(total, currency)}</span>
        </div>
    ` + sortedCategories.map((cat, index) => {
        const percent = UI.percent(cat.amount, total);
        const color = colors.backgroundColors[index] || '#BBDEFB';

        return `
            <div class="chart-legend-item" style="cursor: pointer;" data-category-id="${cat.id}">
                <div class="chart-legend-info">
                    <div class="chart-legend-color" style="background-color: ${color};"></div>
                    <span class="chart-legend-name">${Utils.escapeHtml(cat.name)}</span>
                </div>
                <div class="chart-legend-values">
                    <div class="chart-legend-amount">${Utils.formatAmount(cat.amount, currency)}</div>
                    <div class="chart-legend-percent">${percent}</div>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = html;
}

/**
 * Рендер таблицы сравнения
 */
function renderComparisonTable(current, previous, currency) {
    const container = document.getElementById('comparison-table-container');
    if (!container) return;

    const incomeDelta = Utils.calculateDelta(current.income, previous.income);
    const expenseDelta = Utils.calculateDelta(current.expense, previous.expense);
    const balanceDelta = Utils.calculateDelta(current.balance, previous.balance);

    container.innerHTML = `
        <table class="comparison-table">
            <thead>
                <tr>
                    <th>Показатель</th>
                    <th>Предыдущий</th>
                    <th>Текущий</th>
                    <th>Изменение</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Доходы</td>
                    <td>${Utils.formatAmount(previous.income, currency)}</td>
                    <td>${Utils.formatAmount(current.income, currency)}</td>
                    <td>${renderComparisonDelta(incomeDelta, true)}</td>
                </tr>
                <tr>
                    <td>Расходы</td>
                    <td>${Utils.formatAmount(previous.expense, currency)}</td>
                    <td>${Utils.formatAmount(current.expense, currency)}</td>
                    <td>${renderComparisonDelta(expenseDelta, false)}</td>
                </tr>
                <tr>
                    <td>Баланс</td>
                    <td>${Utils.formatAmount(previous.balance, currency)}</td>
                    <td>${Utils.formatAmount(current.balance, currency)}</td>
                    <td>${renderComparisonDelta(balanceDelta, true)}</td>
                </tr>
            </tbody>
        </table>
    `;
}

/**
 * Рендер дельты в таблице сравнения
 */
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
        container.innerHTML = generateReportHTML(stats, currency);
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


function selectYearMonth(index) {
    const row=analyticsYearRows[index];
    if(!row)return;
    const currency=Auth.getProfile()?.currency||'RUB';
    document.getElementById('year-details').innerHTML=`<strong>${Utils.getMonthName(row.month)}</strong><div class="year-detail-metrics">${['income','expense','balance'].map((key,i)=>`<div><small>${['Доходы','Расходы','Баланс'][i]}</small><strong class="${key==='balance'?(row.balance<0?'expense':'income'):key}">${row.future?'—':Utils.formatAmount(row[key],currency)}</strong></div>`).join('')}</div><p class="text-secondary text-sm mt-sm">Нажмите на месяц в графике или таблице</p>`;
    document.querySelectorAll('.year-table [data-month]').forEach(el=>el.classList.toggle('selected',Number(el.dataset.month)===index));
}
