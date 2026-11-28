let transactionsRequest=0;
// ========================================
// MyFin - Страница всех операций
// ========================================

let currentFilters = {
    page: 1,
    type: null,
    categoryId: null,
    dateFrom: null,
    dateTo: null
};
let currentPageTransactions = [];
let transactionsSummaryCache = null;
let transactionsDesktopMedia = null;

/**
 * Рендер страницы всех операций
 */
async function renderTransactions() {
    const mainContent = document.getElementById('main-content');
    const userId = Auth.getUserId();
    const profile = Auth.getProfile();
    const currency = profile?.currency || 'RUB';

    currentFilters.page = 1;
    transactionsSummaryCache = null;

    mainContent.innerHTML = `
        <div id="transactions-page" class="transactions-page">
${UI.pageHeader('Операции', '', `<button id="add-transaction-btn" class="btn btn-income">${UI.icon('plus')}Операция</button><div class="operations-desktop-exports"><button id="copy-report-tx-btn" class="btn btn-secondary operations-report-btn">${UI.icon('list')}Отчёт</button><button id="export-filters-btn" class="btn btn-secondary operations-export-btn">${UI.icon('download')}Excel</button></div>`)}
            <div class="operations-filterbar"><div class="operations-toolbar"><label class="search-field">${UI.icon('search')}<input type="search" id="transaction-search" class="form-input" placeholder="Поиск по комментарию" aria-label="Поиск по комментарию" maxlength="100"></label></div>
            <details class="card filters-disclosure" ${Utils.isMobile()?'':'open'}><summary>Фильтры</summary><div class="transactions-filters">
                <div class="filter-row">
                    <select id="filter-type" class="form-select" aria-label="Тип операции">
                        <option value="">Все типы</option>
                        <option value="income">Доходы</option>
                        <option value="expense">Расходы</option>
                    </select>
                    <select id="filter-category" class="form-select" aria-label="Категория">
                        <option value="">Все категории</option>
                    </select>
                </div>
                <div class="filter-row">
                    <div class="date-picker-wrapper">
                        <div class="date-input-display" id="filter-date-from-display" role="button" tabindex="0" aria-label="С даты">
                            <svg class="date-icon" viewBox="0 0 24 24" width="18" height="18">
                                <path fill="currentColor" d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/>
                            </svg>
                            <span class="date-text empty" id="filter-date-from-text">С даты</span>
                        </div>
                        <input type="hidden" id="filter-date-from">
                        <div class="date-picker-dropdown" id="filter-date-from-picker"></div>
                    </div>
                    <div class="date-picker-wrapper">
                        <div class="date-input-display" id="filter-date-to-display" role="button" tabindex="0" aria-label="По дату">
                            <svg class="date-icon" viewBox="0 0 24 24" width="18" height="18">
                                <path fill="currentColor" d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/>
                            </svg>
                            <span class="date-text empty" id="filter-date-to-text">По дату</span>
                        </div>
                        <input type="hidden" id="filter-date-to">
                        <div class="date-picker-dropdown" id="filter-date-to-picker"></div>
                    </div>
                </div>
                <div class="filter-actions flex gap-md">
                    <button id="apply-filters-btn" class="btn btn-primary flex-1">Применить</button>
                    <button id="reset-filters-btn" class="btn btn-secondary flex-1">Сбросить</button>
                </div>
                <div class="operations-mobile-exports"><button class="btn btn-secondary operations-report-btn">${UI.icon('list')}Отчёт</button><button class="btn btn-secondary operations-export-btn">${UI.icon('download')}Excel</button></div>
            </div>
            
            </details></div><section class="operations-summary card" aria-label="Итоги выбранных операций"><div class="operations-summary-context"><span id="operations-period" class="operations-period">Все даты</span><span id="operations-count" class="operations-count" aria-live="polite">Загрузка…</span></div><div><span class="label">Доходы</span><strong id="operations-income" class="value income">…</strong></div><div><span class="label">Расходы</span><strong id="operations-expense" class="value expense">…</strong></div></section>
            <!-- Список транзакций -->
            <section class="operations-results card"><div id="transactions-list" class="transaction-list">
                <div class="text-center text-secondary py-lg">Загрузка...</div>
            </div>
            
            <!-- Пагинация -->
            <nav id="pagination" class="pagination" aria-label="Страницы операций">
                <button id="prev-page-btn" class="pagination-btn" disabled>← Более новые</button>
                <span id="pagination-info" class="pagination-info">Стр. 1</span>
                <button id="next-page-btn" class="pagination-btn">Более старые →</button>
            </nav></section>
        </div>
    `;
    const root=document.getElementById('transactions-page');

    if(!transactionsDesktopMedia){
        transactionsDesktopMedia=window.matchMedia('(min-width:768px)');
        transactionsDesktopMedia.addEventListener('change',event=>{
            if(event.matches)document.querySelector('.transactions-page .filters-disclosure')?.setAttribute('open','');
        });
    }

    document.getElementById('add-transaction-btn').onclick=()=>showTransactionModal();
    document.getElementById('transaction-search').value=currentFilters.search||'';
    document.getElementById('transaction-search').oninput=Utils.debounce(e=>{
        if(document.getElementById('transactions-page')!==root)return;
        currentFilters.search=e.target.value.trim();currentFilters.page=1;
        loadTransactions(userId,currency);
    },300);
    // Загружаем категории для фильтра
    document.getElementById('filter-type').value=currentFilters.type||'';
    await loadCategoriesForFilter(userId,currentFilters.type);
    if(document.getElementById('transactions-page')!==root)return;
    document.getElementById('filter-category').value=currentFilters.categoryId||'';
    for(const [key,field] of [['dateFrom','from'],['dateTo','to']]){
        const value=currentFilters[key];
        document.getElementById(`filter-date-${field}`).value=value||'';
        if(value){const label=document.getElementById(`filter-date-${field}-text`);label.textContent=Utils.formatDate(value);label.classList.remove('empty');}
    }

    // При изменении типа фильтра обновляем список категорий
    document.getElementById('filter-type')?.addEventListener('change', (e) => {
        loadCategoriesForFilter(userId, e.target.value || null);
        // Сбрасываем выбранную категорию при смене типа
        document.getElementById('filter-category').value = '';
    });
    
    // Инициализация кастомных календарей для фильтров
    CustomDatePicker.init('filter-date-from-picker', currentFilters.dateFrom, (selectedDate) => {
        document.getElementById('filter-date-from').value = selectedDate;
        document.getElementById('filter-date-from-text').textContent = Utils.formatDate(selectedDate);
        document.getElementById('filter-date-from-text').classList.remove('empty');
    });

    CustomDatePicker.init('filter-date-to-picker', currentFilters.dateTo, (selectedDate) => {
        document.getElementById('filter-date-to').value = selectedDate;
        document.getElementById('filter-date-to-text').textContent = Utils.formatDate(selectedDate);
        document.getElementById('filter-date-to-text').classList.remove('empty');
    });

    // Единый делегированный обработчик для всех календарей
    setupDatePickerHandlers();
    for(const id of ['filter-date-from-display','filter-date-to-display'])document.getElementById(id).onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.currentTarget.click();}};

    // Загружаем транзакции
    await loadTransactions(userId, currency);

    // Обработчики
    if(document.getElementById('transactions-page')!==root)return;
    setupTransactionsHandlers(userId, currency);
}

/**
 * Загрузка категорий для фильтра
 * @param {string} userId - ID пользователя
 * @param {string} typeFilter - фильтр по типу ('income', 'expense', или null)
 */
async function loadCategoriesForFilter(userId, typeFilter = null) {
    const select = document.getElementById('filter-category');
    try {
        let categories = await API.getCategories(userId);

        if (select?.isConnected && categories) {
            // Фильтруем категории по типу
            if (typeFilter) {
                categories = categories.filter(c => c.type === typeFilter);
            }

            select.innerHTML = `
                <option value="">Все категории</option>
                ${categories.map(c => `
                    <option value="${c.id}">${Utils.escapeHtml(c.name)}</option>
                `).join('')}
            `;
        }
    } catch (error) {
        console.error('Error loading categories for filter:', error);
    }
}

/**
 * Единый делегированный обработчик для календарей
 * (предотвращает дублирование и конфликт событий)
 */
let _datePickerHandlerInstalled = false;

function setupDatePickerHandlers() {
    if (_datePickerHandlerInstalled) return;
    _datePickerHandlerInstalled = true;

    document.addEventListener('click', (e) => {
        // Открытие календаря по клику на поле
        const dateDisplay = e.target.closest('.date-input-display');
        if (dateDisplay) {
            const wrapper = dateDisplay.closest('.date-picker-wrapper');
            if (!wrapper) return;
            const dropdown = wrapper.querySelector('.date-picker-dropdown');
            if (!dropdown) return;
            const id = dropdown.id;
            if (!id) return;

            // Закрываем все остальные календари
            document.querySelectorAll('.date-picker-dropdown.open').forEach(el => {
                if (el.id !== id) {
                    el.classList.remove('open');
                }
            });

            CustomDatePicker.toggle(id);
            return;
        }

        // Закрытие при клике вне календаря
        const isInsideWrapper = e.target.closest('.date-picker-wrapper');
        if (!isInsideWrapper) {
            CustomDatePicker.hide('filter-date-from-picker');
            CustomDatePicker.hide('filter-date-to-picker');
        }
    }, { once: false });
}

/**
 * Загрузка транзакций
 * @param {string} userId - ID пользователя
 * @param {string} currency - валюта
 */
async function loadTransactions(userId, currency) {
    const list = document.getElementById('transactions-list');
    if (!list) return;
    
    const request=++transactionsRequest;
    const filters={...currentFilters};
    list.innerHTML = '<div class="text-center text-secondary py-lg">Загрузка...</div>';
    document.getElementById('operations-count').textContent='Загрузка…';
    document.getElementById('operations-income').textContent='…';
    document.getElementById('operations-expense').textContent='…';
    document.getElementById('prev-page-btn').disabled=true;
    document.getElementById('next-page-btn').disabled=true;
    
    try {
        const [result,summary] = await Promise.all([API.getTransactionsPaginated(userId,filters),getTransactionsSummary(userId,filters).catch(error=>{console.error('Operations summary failed',error);return null;})]);
        if(request!==transactionsRequest||!list.isConnected)return;
        const last=result.total%10,ending=result.total%100;
        const noun=ending>=11&&ending<=14?'операций':last===1?'операция':last>=2&&last<=4?'операции':'операций';
        document.getElementById('operations-count').textContent=`${result.total} ${noun}${summary?'':' · Итоги недоступны'}`;
        document.getElementById('operations-period').textContent=operationsPeriodLabel(filters);
        document.getElementById('operations-income').textContent=summary?Utils.formatAmount(summary.income,currency):'—';
        document.getElementById('operations-expense').textContent=summary?Utils.formatAmount(summary.expense,currency):'—';
        const transactions = result.data || [];
        currentPageTransactions = transactions;
        
        if (transactions.length === 0) {
            list.innerHTML = `
                <div class="text-center text-secondary py-lg">
                    ${currentFilters.page === 1 ? 'Нет транзакций' : 'Конец списка'}
                </div>
            `;
        } else {
            list.innerHTML = renderTransactionsList(transactions, currency);
        }
        
        updatePagination(result.total, currency);
    } catch (error) {
        console.error('Error loading transactions:', error);
        if(request!==transactionsRequest||!list.isConnected)return;
        list.innerHTML = '<div class="text-center text-secondary py-lg">Ошибка загрузки</div>';
        document.getElementById('operations-count').textContent='Не удалось загрузить операции';
        document.getElementById('operations-income').textContent='—';
        document.getElementById('operations-expense').textContent='—';
    }
}

/**
 * Рендер списка транзакций
 * @param {Array} transactions - транзакции
 * @param {string} currency - валюта
 * @returns {string}
 */
function renderTransactionsList(transactions, currency) {
    let previousDate=null;
    return `<table class="operations-table"><thead><tr><th>Категория</th><th>Комментарий</th><th>Дата <span aria-hidden="true">▾</span></th><th>Сумма</th><th><span class="operations-visually-hidden">Действия</span></th></tr></thead><tbody>${transactions.map(t=>{
        const date=Utils.parseDate(t.transaction_date),name=t.category?.name||'Без категории',signed=(t.type==='income'?'+':'−')+Utils.formatAmount(t.amount,currency);
        const heading=previousDate!==t.transaction_date?`<tr class="transaction-day-heading"><th colspan="5">${date.toLocaleDateString('ru-RU',{day:'numeric',month:'long',...(date.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})})}</th></tr>`:'';
        previousDate=t.transaction_date;
        return `${heading}<tr class="transaction-item${t.comment?' has-comment':''}" data-id="${Utils.escapeHtml(t.id)}"><td class="operation-category">${UI.categoryIcon(t.category||{},t.type)}<button type="button" class="operation-open" aria-label="${Utils.escapeHtml(name+', '+signed+', '+Utils.formatDate(t.transaction_date))}">${Utils.escapeHtml(name)}</button></td><td class="operation-comment">${t.comment?Utils.escapeHtml(t.comment):'<span class="operation-no-comment">—</span>'}</td><td class="operation-date">${Utils.formatDate(t.transaction_date)}</td><td class="operation-amount ${t.type==='income'?'income':'expense'}">${signed}</td><td class="operation-actions"><button type="button" class="operation-menu" aria-label="Редактировать: ${Utils.escapeHtml(name+', '+signed)}">···</button></td></tr>`;
    }).join('')}</tbody></table>`;
}

function operationsPeriodLabel(filters) {
    if(filters.dateFrom&&filters.dateTo)return `${Utils.formatDate(filters.dateFrom)} — ${Utils.formatDate(filters.dateTo)}`;
    if(filters.dateFrom)return `С ${Utils.formatDate(filters.dateFrom)}`;
    if(filters.dateTo)return `По ${Utils.formatDate(filters.dateTo)}`;
    return 'Все даты';
}
function getTransactionsSummary(userId,filters) {
    const {page,perPage,...selection}=filters,key=JSON.stringify([userId,selection]);
    if(transactionsSummaryCache?.key===key)return transactionsSummaryCache.promise;
    const promise=API.exportFilteredTransactions(userId,selection).then(rows=>{
        const totals={income:0,expense:0};
        for(const row of rows)totals[row.type]+=Math.round(Number(row.amount)*100);
        return {income:totals.income/100,expense:totals.expense/100};
    }).catch(error=>{if(transactionsSummaryCache?.promise===promise)transactionsSummaryCache=null;throw error;});
    transactionsSummaryCache={key,promise};return promise;
}


function updatePagination(total) {
    const perPage = APP_CONFIG.TRANSACTIONS_PER_PAGE;
    const totalPages = Math.ceil(total / perPage);
    
    const prevBtn = document.getElementById('prev-page-btn');
    const nextBtn = document.getElementById('next-page-btn');
    const info = document.getElementById('pagination-info');
    
    if (prevBtn) {
        prevBtn.disabled = currentFilters.page <= 1;
    }
    
    if (nextBtn) {
        nextBtn.disabled = currentFilters.page >= totalPages;
    }
    
    if (info) {
        info.textContent = `Страница ${currentFilters.page} из ${totalPages || 1}`;
    }
}

/**
 * Настройка обработчиков операций
 * @param {string} userId - ID пользователя
 * @param {string} currency - валюта
 */
function setupTransactionsHandlers(userId, currency) {
    const root=document.querySelector('.transactions-page');
    if(!root||root.dataset.handlersBound==='true')return;
    root.dataset.handlersBound='true';
    // Применение фильтров
    document.getElementById('apply-filters-btn')?.addEventListener('click', () => {
        const typeSelect = document.getElementById('filter-type');
        const categorySelect = document.getElementById('filter-category');
        const dateFromInput = document.getElementById('filter-date-from');
        const dateToInput = document.getElementById('filter-date-to');
        
        const nextFilters = {
            page: 1,
            type: typeSelect?.value || null,
            categoryId: categorySelect?.value || null,
            dateFrom: dateFromInput?.value || null,
            dateTo: dateToInput?.value || null,
            search: document.getElementById('transaction-search')?.value.trim() || null
        };
        
        if(nextFilters.dateFrom&&nextFilters.dateTo&&nextFilters.dateFrom>nextFilters.dateTo){App.showToast('Дата начала позже даты окончания','error');return;}
        currentFilters=nextFilters;
        loadTransactions(userId, currency);
    });
    // Сброс фильтров
    document.getElementById('reset-filters-btn')?.addEventListener('click', () => {
        currentFilters = {
            page: 1,
            type: null,
            categoryId: null,
            dateFrom: null,
            dateTo: null
        };

        document.getElementById('transaction-search').value = '';
        document.getElementById('filter-type').value = '';
        document.getElementById('filter-category').value = '';
        document.getElementById('filter-date-from').value = '';
        document.getElementById('filter-date-to').value = '';

        const dateFromText = document.getElementById('filter-date-from-text');
        const dateToText = document.getElementById('filter-date-to-text');
        if (dateFromText) {
            dateFromText.textContent = 'С даты';
            dateFromText.classList.add('empty');
        }
        if (dateToText) {
            dateToText.textContent = 'По дату';
            dateToText.classList.add('empty');
        }

        // Сбрасываем состояния календарей
        CustomDatePicker.destroy('filter-date-from-picker');
        CustomDatePicker.destroy('filter-date-to-picker');
        for(const key of ['from','to'])CustomDatePicker.init('filter-date-'+key+'-picker',null,date=>{
            document.getElementById('filter-date-'+key).value=date;
            document.getElementById('filter-date-'+key+'-text').textContent=Utils.formatDate(date);
            document.getElementById('filter-date-'+key+'-text').classList.remove('empty');
        });

        // Загружаем все категории
        loadCategoriesForFilter(userId, null);

        loadTransactions(userId, currency);
    });
    
    // Экспорт
    document.querySelectorAll('.operations-export-btn').forEach(button=>button.addEventListener('click', async () => {
        const buttons=[...document.querySelectorAll('.operations-export-btn')],labels=buttons.map(btn=>btn.innerHTML);
        try {
            buttons.forEach(btn=>{btn.disabled=true;btn.textContent='Экспорт…';});
            
            const transactions = await API.exportFilteredTransactions(userId, currentFilters);
            exportToExcel(transactions, 'myfin-transactions');
            
            App.showToast('Данные экспортированы', 'success');
        } catch (error) {
            console.error('Export error:', error);
            App.showToast('Ошибка экспорта', 'error');
        } finally {
            buttons.forEach((btn,index)=>{btn.disabled=false;btn.innerHTML=labels[index];});
        }
    }));

    // Копирование отчёта
    document.querySelectorAll('.operations-report-btn').forEach(button=>button.onclick = async () => {
        await copyTransactionsReport(userId, currency);
    });
    
    // Пагинация
    document.getElementById('prev-page-btn')?.addEventListener('click', () => {
        if (currentFilters.page > 1) {
            currentFilters.page--;
            loadTransactions(userId, currency);
        }
    });
    
    document.getElementById('next-page-btn')?.addEventListener('click', () => {
        currentFilters.page++;
        loadTransactions(userId, currency);
    });
    
    // Клик по транзакции
    document.getElementById('transactions-list')?.addEventListener('click', (e) => {
        const item = e.target.closest('.transaction-item');
        if (item) {
            const transactionId = item.dataset.id;
            const transaction = currentPageTransactions.find(t => t.id === transactionId);
            
            if (transaction) {
                showTransactionModal(null, transaction);
            }
        }
    });
}

/**
 * Сформировать и скопировать отчёт со страницы операций
 */
async function copyTransactionsReport(userId, currency) {
    try {
        const transactions = await API.exportFilteredTransactions(userId, currentFilters);

        // Рассчитываем статистику
        let totalIncome = 0;
        let totalExpense = 0;
        const byCategory = {};

        transactions.forEach(t => {
            const amount = parseFloat(t.amount);
            if (t.type === 'income') {
                totalIncome += amount;
            } else {
                totalExpense += amount;
            }

            const categoryId = t.category_id || `no-category-${t.type}`;
            if (!byCategory[categoryId]) {
                byCategory[categoryId] = {
                    id: categoryId,
                    name: t.category?.name || 'Без категории',
                    type: t.type,
                    amount: 0
                };
            }
            byCategory[categoryId].amount += amount;
        });

        const totalBalance = totalIncome - totalExpense;

        // Формируем период
        let periodLabel = 'Все операции';
        if (currentFilters.dateFrom && currentFilters.dateTo) {
            periodLabel = `${Utils.formatDate(currentFilters.dateFrom)} — ${Utils.formatDate(currentFilters.dateTo)}`;
        } else if (currentFilters.dateFrom) {
            periodLabel = `С ${Utils.formatDate(currentFilters.dateFrom)}`;
        } else if (currentFilters.dateTo) {
            periodLabel = `По ${Utils.formatDate(currentFilters.dateTo)}`;
        }

        if (currentFilters.type) {
            const typeLabel = currentFilters.type === 'income' ? ' (доходы)' : ' (расходы)';
            periodLabel += typeLabel;
        }

        if (currentFilters.categoryId) {
            const catSelect = document.getElementById('filter-category');
            const catName = catSelect?.options[catSelect.selectedIndex]?.text || '';
            if (catName && catName !== 'Все категории') {
                periodLabel += ` — ${catName}`;
            }
        }

        // Формируем HTML отчёта
        const incomeCategories = Object.values(byCategory).filter(c => c.type === 'income').sort((a, b) => b.amount - a.amount);
        const expenseCategories = Object.values(byCategory).filter(c => c.type === 'expense').sort((a, b) => b.amount - a.amount);
        const fmt = (amount) => Utils.formatAmount(amount, currency);

        const html = `
            <div style="margin-bottom:8px;">Период: ${Utils.escapeHtml(periodLabel)}</div>
            <br>
            <div style="margin-bottom:4px;"><b>Доходы:</b> ${fmt(totalIncome)}</div>
            <div style="margin-bottom:4px;"><b>Расходы:</b> ${fmt(totalExpense)}</div>
            <div style="margin-bottom:4px;"><b>Баланс:</b> ${fmt(totalBalance)}</div>
            <br>
            <div style="margin-bottom:4px;"><b>ДОХОДЫ: ${fmt(totalIncome)}</b></div>
            ${incomeCategories.length > 0 ? incomeCategories.map(cat =>
                `<div style="margin-bottom:2px; padding-left:12px; font-weight:normal;">${Utils.escapeHtml(cat.name)}: ${fmt(cat.amount)}</div>`
            ).join('') : '<div style="margin-bottom:2px; padding-left:12px; color:#999; font-weight:normal;">Нет данных</div>'}
            <br>
            <div style="margin-bottom:4px;"><b>РАСХОДЫ: ${fmt(totalExpense)}</b></div>
            ${expenseCategories.length > 0 ? expenseCategories.map(cat =>
                `<div style="margin-bottom:2px; padding-left:12px; font-weight:normal;">${Utils.escapeHtml(cat.name)}: ${fmt(cat.amount)}</div>`
            ).join('') : '<div style="margin-bottom:2px; padding-left:12px; color:#999; font-weight:normal;">Нет данных</div>'}
        `;

        const text = `Период: ${periodLabel}

Доходы: ${fmt(totalIncome)}
Расходы: ${fmt(totalExpense)}
Баланс: ${fmt(totalBalance)}

ДОХОДЫ: ${fmt(totalIncome)}
${incomeCategories.length > 0 ? incomeCategories.map(cat => `  ${cat.name}: ${fmt(cat.amount)}`).join('\n') : '  Нет данных'}

РАСХОДЫ: ${fmt(totalExpense)}
${expenseCategories.length > 0 ? expenseCategories.map(cat => `  ${cat.name}: ${fmt(cat.amount)}`).join('\n') : '  Нет данных'}`;

        try {
            const blob = new ClipboardItem({
                'text/html': new Blob([html], { type: 'text/html' }),
                'text/plain': new Blob([text], { type: 'text/plain' })
            });
            await navigator.clipboard.write([blob]);
        } catch (err) {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            let copied=false;
            try { copied=document.execCommand('copy'); }
            finally { document.body.removeChild(textarea); }
            if(!copied){App.showToast('Браузер запретил копирование','error');return;}
        }

        App.showToast('Отчёт скопирован', 'success');
    } catch (error) {
        console.error('Copy report error:', error);
        App.showToast('Ошибка формирования отчёта', 'error');
    }
}
