let calendarView={};let calendarRequest=0;let calendarTransactions=[];
async function renderCalendar() {
    const {year,month}=Utils.getCurrentYearMonth();
    calendarView={year,month,date:Utils.getTodayDateString()};
    document.getElementById('main-content').innerHTML=`<div id="calendar-page" class="calendar-page" style="--calendar-weeks:6">
      <header class="calendar-header"><h1 class="calendar-title" id="calendar-title"></h1><div class="calendar-controls"><button id="prev-month-btn" class="calendar-nav-btn" aria-label="Предыдущий месяц">‹</button><button id="calendar-today" class="btn btn-secondary">Сегодня</button><button id="next-month-btn" class="calendar-nav-btn" aria-label="Следующий месяц">›</button></div></header>
      <div class="calendar-layout"><section class="card calendar-card"><div class="calendar-grid" id="calendar-grid"></div></section><section class="card calendar-detail" id="calendar-day-detail" aria-live="polite"></section></div>
      <section class="summary-card calendar-month-summary" id="calendar-totals" aria-label="Итог за месяц"></section></div>`;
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
    const {year,month}=calendarView, currency=Auth.getProfile()?.currency||'RUB',root=document.getElementById('calendar-page');
    try {
        const transactions=await API.getTransactionsByPeriod(Auth.getUserId(),Utils.getFirstDayOfMonth(year,month),Utils.getLastDayOfMonth(year,month));
        if(request!==calendarRequest||document.getElementById('calendar-page')!==root||!root)return;
        calendarTransactions=transactions;
        document.getElementById('calendar-title').textContent=`${Utils.getMonthName(month)} ${year}`;
        const now=new Date();
        document.getElementById('next-month-btn').disabled=year===now.getFullYear()&&month===now.getMonth()+1;
        renderCalendarGrid(year,month,transactions,currency);
        const income=transactions.filter(t=>t.type==='income').reduce((s,t)=>s+Number(t.amount),0);
        const expense=transactions.filter(t=>t.type==='expense').reduce((s,t)=>s+Number(t.amount),0);
        const current=year===now.getFullYear()&&month===now.getMonth()+1;
        document.getElementById('calendar-totals').innerHTML=`<div class="calendar-summary-heading"><h2>Итог за месяц</h2><p>${current?now.toLocaleDateString('ru-RU',{day:'numeric',month:'long'}):'За весь месяц'}</p></div><div><div class="label">Доходы</div><div class="value income">${Utils.formatAmount(income,currency)}</div></div><div><div class="label">Расходы</div><div class="value expense">${Utils.formatAmount(expense,currency)}</div></div><div><div class="label">Баланс</div><div class="value ${income<expense?'expense':'income'}">${Utils.formatAmount(income-expense,currency)}</div></div>`;
        showDayModal(calendarView.date,transactions.filter(t=>t.transaction_date===calendarView.date),currency);
    }catch(error){console.error('Calendar load failed',error);App.showToast('Не удалось загрузить календарь','error');}
}

function compactCalendarAmount(amount) {
    if(amount>=1000000)return (amount/1000000).toLocaleString('ru-RU',{maximumFractionDigits:1})+'м';
    if(amount>=10000)return (amount/1000).toLocaleString('ru-RU',{maximumFractionDigits:1})+'к';
    return amount.toLocaleString('ru-RU',{maximumFractionDigits:0});
}

function renderCalendarGrid(year,month,transactions,currency) {
    const start=Auth.getProfile()?.week_start||'monday';
    const amounts={};
    for(const t of transactions){amounts[t.transaction_date]||={income:0,expense:0};amounts[t.transaction_date][t.type]+=Number(t.amount);}
    const grid=document.getElementById('calendar-grid');
    const days=Utils.getCalendarDays(year,month,start),leading=days.findIndex(day=>day.day===1),previousLast=new Date(year,month-1,0).getDate();
    while(days.length%7)days.push({day:null});
    document.getElementById('calendar-page').style.setProperty('--calendar-weeks',days.length/7);
    grid.innerHTML=Utils.getWeekDays(start).map(d=>`<div class="calendar-weekday">${d}</div>`).join('')+days.map((day,index)=>{
      if(!day.day)return `<div class="calendar-day empty" aria-hidden="true">${index<leading?`<span class="calendar-day-number">${previousLast-leading+index+1}</span>`:''}</div>`;
      const amount=amounts[day.date]||{income:0,expense:0};
      return `<button type="button" class="calendar-day${day.isToday?' today':''}${day.date===calendarView.date?' selected':''}" data-date="${day.date}" aria-pressed="${day.date===calendarView.date}" ${day.isToday?'aria-current="date"':''} aria-label="${Utils.formatDate(day.date)}, доходы ${Utils.formatAmount(amount.income,currency)}, расходы ${Utils.formatAmount(amount.expense,currency)}"><span class="calendar-day-number">${day.day}</span>${['income','expense'].map(key=>amount[key]>0?`<span class="calendar-day-${key}" title="${Utils.formatAmount(amount[key],currency)}">${key==='income'?'+':'−'}<span class="calendar-money-full">${Utils.formatAmount(amount[key],currency)}</span><span class="calendar-money-short">${compactCalendarAmount(amount[key])}</span></span>`:'').join('')}</button>`;
    }).join('');
    grid.onclick=e=>{
        const button=e.target.closest('[data-date]');if(!button)return;
        calendarView.date=button.dataset.date;
        grid.querySelectorAll('[data-date]').forEach(el=>{const selected=el.dataset.date===calendarView.date;el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',String(selected));});
        showDayModal(calendarView.date,transactions.filter(t=>t.transaction_date===calendarView.date),currency);
    };
}

function showDayModal(date,transactions,currency) {
    const container=document.getElementById('calendar-day-detail');if(!container)return;
    const total=type=>transactions.filter(t=>t.type===type).reduce((s,t)=>s+Number(t.amount),0);
    const selectedDate=Utils.parseDate(date);
    container.innerHTML=`<h2 class="day-summary-title">${selectedDate.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}, ${selectedDate.toLocaleDateString('ru-RU',{weekday:'long'})}</h2><div class="day-totals"><div><small>Доходы</small><strong class="income">${Utils.formatAmount(total('income'),currency)}</strong></div><div><small>Расходы</small><strong class="expense">${Utils.formatAmount(total('expense'),currency)}</strong></div></div><h3 class="calendar-operations-heading">Операции (${transactions.length})</h3><div class="transaction-list" tabindex="0" aria-label="Операции за выбранный день">${transactions.length?transactions.map(t=>UI.transactionRow(t,currency)).join(''):'<p class="empty-state">Нет операций за этот день</p>'}</div><button id="day-add-operation" class="btn btn-income">${UI.icon('plus')}Операция</button>`;
    container.querySelector('#day-add-operation').onclick=()=>showTransactionModal('expense',null,date);
    container.querySelector('.transaction-list').onclick=e=>{const row=e.target.closest('[data-id]');const t=transactions.find(t=>t.id===row?.dataset.id);if(t)showTransactionModal(null,t);};
}
