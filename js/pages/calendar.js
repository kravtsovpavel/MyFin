let calendarView={};let calendarRequest=0;let calendarTransactions=[];
async function renderCalendar() {
    const {year,month}=Utils.getCurrentYearMonth();
    calendarView={year,month,date:Utils.getTodayDateString()};
    document.getElementById('main-content').innerHTML=`${UI.pageHeader('Календарь')}<div class="calendar-page">
      <div class="calendar-header"><button id="prev-month-btn" class="calendar-nav-btn" aria-label="Предыдущий месяц">←</button><h2 class="calendar-title" id="calendar-title"></h2><button id="next-month-btn" class="calendar-nav-btn" aria-label="Следующий месяц">→</button><button id="calendar-today" class="btn btn-secondary">Сегодня</button></div>
      <p class="text-secondary text-sm mb-md">Суммы в ${Utils.escapeHtml(APP_CONFIG.CURRENCIES.find(c=>c.code===(Auth.getProfile()?.currency||'RUB'))?.symbol||'₽')}</p>
      <div class="calendar-layout"><section class="card calendar-card"><div class="calendar-grid" id="calendar-grid"></div></section><section class="card calendar-detail" id="calendar-day-detail" aria-live="polite"></section></div>
      <section class="summary-card summary-metrics mt-lg" id="calendar-totals"></section></div>`;
    const move=direction=>{
        const next=direction>0?Utils.getNextMonth(calendarView.year,calendarView.month):Utils.getPreviousMonth(calendarView.year,calendarView.month);
        const now=new Date();
        if(new Date(next.year,next.month-1,1)>now)return;
        calendarView={...next,date:Utils.getFirstDayOfMonth(next.year,next.month)};
        loadCalendarData();
    };
    document.getElementById('prev-month-btn').onclick=()=>move(-1);
    document.getElementById('next-month-btn').onclick=()=>move(1);
    document.getElementById('calendar-today').onclick=()=>{const now=Utils.getCurrentYearMonth();calendarView={...now,date:Utils.getTodayDateString()};loadCalendarData();};
    await loadCalendarData();
}

async function loadCalendarData() {
    const request=++calendarRequest;
    const {year,month}=calendarView, currency=Auth.getProfile()?.currency||'RUB';
    try {
        const transactions=await API.getTransactionsByPeriod(Auth.getUserId(),Utils.getFirstDayOfMonth(year,month),Utils.getLastDayOfMonth(year,month));
        if(request!==calendarRequest||!document.getElementById('calendar-grid'))return;
        calendarTransactions=transactions;
        document.getElementById('calendar-title').textContent=`${Utils.getMonthName(month)} ${year}`;
        const now=new Date();
        document.getElementById('next-month-btn').disabled=year===now.getFullYear()&&month===now.getMonth()+1;
        renderCalendarGrid(year,month,transactions,currency);
        const income=transactions.filter(t=>t.type==='income').reduce((s,t)=>s+Number(t.amount),0);
        const expense=transactions.filter(t=>t.type==='expense').reduce((s,t)=>s+Number(t.amount),0);
        document.getElementById('calendar-totals').innerHTML=`<div><div class="label">Доходы за месяц</div><div class="value income">${Utils.formatAmount(income,currency)}</div></div><div><div class="label">Расходы за месяц</div><div class="value expense">${Utils.formatAmount(expense,currency)}</div></div><div><div class="label">Баланс</div><div class="value ${income<expense?'expense':'income'}">${Utils.formatAmount(income-expense,currency)}</div></div>`;
        showDayModal(calendarView.date,transactions.filter(t=>t.transaction_date===calendarView.date),currency);
    }catch(error){console.error('Calendar load failed',error);App.showToast('Не удалось загрузить календарь','error');}
}

function compactCalendarAmount(amount) {
    if(amount>=1000000)return (amount/1000000).toLocaleString('ru-RU',{maximumFractionDigits:1})+'м';
    if(amount>=10000)return (amount/1000).toLocaleString('ru-RU',{maximumFractionDigits:1})+'к';
    return amount.toLocaleString('ru-RU',{maximumFractionDigits:0,useGrouping:false});
}

function renderCalendarGrid(year,month,transactions,currency) {
    const start=Auth.getProfile()?.week_start||'monday';
    const amounts={};
    for(const t of transactions){amounts[t.transaction_date]||={income:0,expense:0};amounts[t.transaction_date][t.type]+=Number(t.amount);}
    const grid=document.getElementById('calendar-grid');
    grid.innerHTML=Utils.getWeekDays(start).map(d=>`<div class="calendar-weekday">${d}</div>`).join('')+Utils.getCalendarDays(year,month,start).map(day=>{
      if(!day.day)return '<div class="calendar-day empty" aria-hidden="true"></div>';
      const amount=amounts[day.date]||{income:0,expense:0};
      return `<button type="button" class="calendar-day${day.isToday?' today':''}${day.date===calendarView.date?' selected':''}" data-date="${day.date}" aria-label="${Utils.formatDate(day.date)}, доходы ${Utils.formatAmount(amount.income,currency)}, расходы ${Utils.formatAmount(amount.expense,currency)}"><span class="calendar-day-number">${day.day}</span>${['income','expense'].map(key=>amount[key]>0?`<span class="calendar-day-${key}" title="${Utils.formatAmount(amount[key],currency)}">${key==='income'?'+':'−'}<span class="calendar-money-full">${amount[key].toLocaleString('ru-RU',{maximumFractionDigits:0})}</span><span class="calendar-money-short">${compactCalendarAmount(amount[key])}</span></span>`:'').join('')}</button>`;
    }).join('');
    grid.onclick=e=>{
        const button=e.target.closest('[data-date]');if(!button)return;
        calendarView.date=button.dataset.date;
        grid.querySelectorAll('[data-date]').forEach(el=>el.classList.toggle('selected',el.dataset.date===calendarView.date));
        showDayModal(calendarView.date,transactions.filter(t=>t.transaction_date===calendarView.date),currency);
    };
}

function showDayModal(date,transactions,currency) {
    const container=document.getElementById('calendar-day-detail');if(!container)return;
    const total=type=>transactions.filter(t=>t.type===type).reduce((s,t)=>s+Number(t.amount),0);
    container.innerHTML=`<h2 class="day-summary-title">${Utils.parseDate(date).toLocaleDateString('ru-RU',{day:'numeric',month:'long',weekday:'long'})}</h2><div class="day-totals"><div><small>Доходы</small><strong class="income">${Utils.formatAmount(total('income'),currency)}</strong></div><div><small>Расходы</small><strong class="expense">${Utils.formatAmount(total('expense'),currency)}</strong></div></div><div class="transaction-list">${transactions.length?transactions.map(t=>UI.transactionRow(t,currency)).join(''):'<p class="empty-state">Нет операций за этот день</p>'}</div><button id="day-add-operation" class="btn btn-primary">+ Операция</button>`;
    container.querySelector('#day-add-operation').onclick=()=>showTransactionModal('expense',null,date);
    container.querySelector('.transaction-list').onclick=e=>{const row=e.target.closest('[data-id]');const t=transactions.find(t=>t.id===row?.dataset.id);if(t)showTransactionModal(null,t);};
}
