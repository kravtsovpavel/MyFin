async function renderDashboard() {
    const root = document.getElementById('main-content');
    const currency = Auth.getProfile()?.currency || 'RUB';
    const { year, month } = Utils.getCurrentYearMonth();
    const asOf = new Date().toLocaleDateString('ru-RU', {day:'numeric',month:'long'});
    root.innerHTML = `<div class="dashboard-page"><header class="home-heading"><div class="home-period"><h1>${Utils.getMonthName(month)} ${year}</h1><p>По ${asOf}</p></div><div class="page-actions"><button id="add-income-btn" class="btn btn-income"><span aria-hidden="true">+</span> Доход</button><button id="add-expense-btn" class="btn btn-expense"><span aria-hidden="true">−</span> Расход</button></div></header>
        <div class="dashboard-summary"><section class="summary-card home-metrics" aria-label="Итоги месяца"><div class="home-totals">
          <div><div class="label">Доходы</div><div id="income-amount" class="value income">—</div></div>
          <div><div class="label">Расходы</div><div id="expense-amount" class="value expense">—</div></div>
          <div class="home-balance"><div class="label">Итог месяца</div><div id="balance-amount" class="value">—</div></div></div><div class="home-comparison" id="home-comparison" aria-hidden="true"></div></section>
          <section id="budget-section" class="budget-card" aria-label="Месячный бюджет"></section></div>
        <h2 class="home-detail-title">Детализация за ${Utils.getMonthName(month).toLowerCase()}</h2>
        <div class="dashboard-details"><div class="dashboard-left"><section id="income-breakdown" class="card detail-panel dashboard-income"></section>
          <section class="transactions-section dashboard-recent"><div class="transactions-header"><h2 class="transactions-title">Последние операции</h2><a href="#/transactions">Все операции →</a></div><div id="recent-transactions" class="transaction-list"></div></section></div>
          <section id="expense-breakdown" class="card detail-panel dashboard-expense"></section></div></div>`;
    document.getElementById('add-income-btn').onclick = () => showTransactionModal('income');
    document.getElementById('add-expense-btn').onclick = () => showTransactionModal('expense');
    try {
        const [stats, recent] = await Promise.all([API.getMonthlyStats(Auth.getUserId(), year, month), API.getTransactions(Auth.getUserId(), 5)]);
        if (!root.querySelector('.dashboard-page')) return;
        for (const type of ['income','expense']) document.getElementById(`${type}-amount`).textContent = Utils.formatAmount(stats[type], currency);
        const balance = document.getElementById('balance-amount');
        balance.textContent = Utils.formatAmount(stats.balance, currency);
        balance.classList.add(stats.balance < 0 ? 'expense' : 'income');
        const maximum = Math.max(stats.income,stats.expense,1);
        document.getElementById('home-comparison').innerHTML=['income','expense'].map((type,index)=>`<div class="home-comparison-item"><div>${index?'Расходы':'Доходы'}: ${Utils.formatAmount(stats[type],currency)}</div><div class="home-comparison-track"><span class="${type}" style="width:${stats[type]/maximum*100}%"></span></div></div>`).join('');
        renderBudgetSection(stats, currency);
        renderCategoryBreakdown(stats, currency);
        renderRecentTransactions(recent, currency);
    } catch (error) {
        console.error('Dashboard load failed', error);
        App.showToast('Не удалось загрузить данные. Обновите страницу.', 'error');
    }
}

function renderBudgetSection(stats, currency) {
    const budget = Number(Auth.getProfile()?.monthly_budget) || 0;
    const container = document.getElementById('budget-section');
    if (!budget) {
        container.innerHTML = '<div class="budget-title"><h2>Месячный бюджет</h2></div><p class="text-secondary">Задайте лимит, чтобы отслеживать расходы.</p><button id="edit-budget-btn" class="btn btn-secondary mt-md">Установить бюджет</button>';
    } else {
        const percent = stats.expense / budget * 100;
        container.innerHTML = `<div class="budget-title"><h2>Месячный бюджет</h2><button id="edit-budget-btn">Изменить</button></div>
            <div class="budget-line"><span>Лимит</span><span>${Utils.formatAmount(budget,currency)}</span></div>
            <div class="budget-line"><span>Израсходовано</span><span>${Utils.formatAmount(stats.expense,currency)}</span></div>
            <div class="budget-line"><span>${stats.expense > budget ? 'Превышение' : 'Осталось'}</span><strong class="${stats.expense > budget ? 'expense':'income'}">${Utils.formatAmount(Math.abs(budget-stats.expense),currency)}</strong></div>
            <div class="home-budget-meter"><div class="budget-progress" role="progressbar" aria-label="Использовано бюджета" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100,Math.round(percent))}"><div class="budget-progress-bar ${percent >= 100 ? 'danger':''}" style="width:${Math.min(100,percent)}%"></div></div><span>${Math.round(percent)}%</span></div>`;
    }
    document.getElementById('edit-budget-btn').onclick = () => Router.navigate('settings');
}

function renderCategoryBreakdown(stats, currency) {
    for (const type of ['income','expense']) {
        const categories = Object.values(stats.byCategory).filter(c=>c.type===type).sort((a,b)=>b.amount-a.amount);
        document.getElementById(`${type}-breakdown`).innerHTML = `<div class="detail-panel-heading"><span>${type==='income'?'Доходы':'Расходы'}</span><span class="${type}">${Utils.formatAmount(stats[type],currency)}</span></div>` +
            (categories.length ? categories.map(c=>`<div class="detail-row">${UI.categoryIcon(c)}<div class="detail-row-title">${Utils.escapeHtml(c.name)}</div><div class="detail-values"><span>${Utils.formatAmount(c.amount,currency)}</span><span class="detail-percent">${UI.percent(c.amount,stats[type])}</span></div><div class="detail-progress ${type}"><span style="width:${stats[type] ? c.amount/stats[type]*100 : 0}%"></span></div></div>`).join('') : '<p class="empty-state">Пока нет операций за этот месяц</p>');
    }
}

function renderRecentTransactions(transactions, currency) {
    const list = document.getElementById('recent-transactions');
    list.innerHTML = transactions.length ? transactions.slice(0,5).map(t=>UI.transactionRow(t,currency)).join('') : '<p class="empty-state">Добавьте первую операцию</p>';
    list.querySelectorAll('.transaction-date').forEach((element,index)=>{
        element.textContent=Utils.parseDate(transactions[index].transaction_date).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
    });
    list.onclick = e => {
        const row = e.target.closest('.transaction-item');
        const transaction = transactions.find(t=>t.id===row?.dataset.id);
        if (transaction) showTransactionModal(null,transaction);
    };
}
