// ========================================
// MyFin - Страница настроек
// ========================================

/**
 * Рендер страницы настроек
 */
async function renderSettings() {
    const mainContent = document.getElementById('main-content');
    const userId = Auth.getUserId();
    const profile = Auth.getProfile();

    // Получаем актуальный профиль из API если нет в кэше
    let userProfile = profile;
    if (!userProfile) {
        try {
            userProfile = await API.getProfile(userId);
        } catch (error) {
            console.error('Error fetching profile:', error);
        }
    }

    const displayName = userProfile?.display_name || '';
    const email = Auth.getEmail();
    const currency = userProfile?.currency || 'RUB';
    const weekStart = userProfile?.week_start || 'monday';
    const monthlyBudget = userProfile?.monthly_budget;

    const profileName=displayName||email||'Пользователь';
    const currencySymbol=APP_CONFIG.CURRENCIES.find(c=>c.code===currency)?.symbol||currency;
    mainContent.innerHTML = `
<div id="settings-page" class="settings-route">${UI.pageHeader("Настройки")}<div class="settings-page">
  <section class="card settings-section profile-section"><h2 class="card-title">Профиль</h2>
    <div class="settings-profile-identity"><span id="settings-profile-avatar" class="settings-avatar" aria-hidden="true">${Utils.escapeHtml(Array.from(profileName)[0].toLocaleUpperCase('ru-RU'))}</span><div class="settings-profile-info"><strong id="settings-profile-name">${Utils.escapeHtml(profileName)}</strong><span class="settings-login-provider"><svg class="google-icon" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>Вход через Google</span><span class="settings-profile-email">${Utils.escapeHtml(email||'')}</span></div></div>
    <div class="settings-name-field"><label class="form-label" for="display-name-input">Имя</label><input type="text" id="display-name-input" class="form-input" value="${Utils.escapeHtml(displayName)}" placeholder="Введите ваше имя" maxlength="50" autocomplete="name"></div>
    <button id="save-name-btn" class="btn btn-income">Сохранить имя</button><div class="settings-signout"><button id="logout-btn-settings" class="btn btn-secondary">Выйти</button></div>
  </section>
  <section class="card settings-section settings-account"><h2 class="card-title">Учёт</h2><div class="settings-control-row"><label for="currency-select">Валюта</label><select id="currency-select" class="form-select">${APP_CONFIG.CURRENCIES.map(c=>`<option value="${c.code}" ${c.code===currency?'selected':''}>${Utils.escapeHtml(c.name)} · ${Utils.escapeHtml(c.symbol)}</option>`).join('')}</select></div><div class="settings-control-row"><label for="week-start-select">Первый день недели</label><select id="week-start-select" class="form-select"><option value="monday" ${weekStart==='monday'?'selected':''}>Понедельник</option><option value="sunday" ${weekStart==='sunday'?'selected':''}>Воскресенье</option></select></div></section>
  <section class="card settings-section settings-budget"><h2 class="card-title">Бюджет</h2><div class="settings-control-row"><label for="monthly-budget-input">Лимит расходов на месяц</label><div class="settings-budget-input"><input type="number" id="monthly-budget-input" class="form-input" placeholder="0" value="${Utils.escapeHtml(String(monthlyBudget??''))}" min="0" max="9999999999.99" step="0.01" inputmode="decimal" aria-describedby="settings-budget-hint"><span id="settings-budget-currency" aria-hidden="true">${Utils.escapeHtml(currencySymbol)}</span></div></div><p id="settings-budget-hint" class="settings-budget-hint"><span aria-hidden="true">ⓘ</span>Остаток и индикатор расходов отображаются на Главной.</p><button id="save-budget-btn" class="btn settings-budget-save">Сохранить бюджет</button></section>
  <a href="#/categories" class="card settings-section settings-category-link settings-link"><span class="settings-link-icon">${UI.icon('school')}</span><span class="settings-link-copy"><strong>Категории</strong><span>Доходы и расходы</span></span><span class="settings-link-arrow" aria-hidden="true">›</span></a>
  <section class="card settings-section settings-data"><h2 class="card-title">Данные</h2><button id="export-all-btn" class="settings-link"><span class="settings-link-icon settings-download-icon">${UI.icon('download')}</span><span class="settings-link-copy"><strong>Экспорт в Excel</strong><span>Все операции</span></span><span class="settings-link-arrow" aria-hidden="true">›</span></button></section>
  <section class="danger-zone"><div><h2 class="danger-zone-title">Удаление данных</h2><p>Все операции и категории. Потребуется подтверждение.</p></div><button id="delete-all-data-btn" class="btn btn-danger">Удалить данные</button></section>
</div></div>`;

    // Навешиваем обработчики
    setupSettingsHandlers(userId);
}

/**
 * Настройка обработчиков событий на странице настроек
 * @param {string} userId - ID пользователя
 */
function setupSettingsHandlers(userId) {
    // Сохранение имени
    document.getElementById('save-name-btn')?.addEventListener('click', async () => {
        const nameInput = document.getElementById('display-name-input');
        const displayName = nameInput?.value?.trim() || null;
        
        try {
            await Auth.updateProfile({ display_name: displayName });
            App.showToast('Имя сохранено', 'success');
            updateHeaderDisplayName(displayName);
        } catch (error) {
            console.error('Error saving name:', error);
            App.showToast('Ошибка сохранения', 'error');
        }
    });

    // Выход
    document.getElementById('logout-btn-settings')?.addEventListener('click', async () => {
        await Auth.signOut();
    });

    // Смена валюты
    document.getElementById('currency-select')?.addEventListener('change', async (e) => {
        try {
            await Auth.updateProfile({ currency: e.target.value });
            const symbol=document.getElementById('settings-budget-currency');
            if(symbol)symbol.textContent=APP_CONFIG.CURRENCIES.find(c=>c.code===e.target.value)?.symbol||e.target.value;
            App.showToast('Валюта сохранена', 'success');
        } catch (error) {
            console.error('Error saving currency:', error);
            App.showToast('Ошибка сохранения', 'error');
        }
    });

    // Смена первого дня недели
    document.getElementById('week-start-select')?.addEventListener('change', async (e) => {
        try {
            await Auth.updateProfile({ week_start: e.target.value });
            App.showToast('Настройка сохранена', 'success');
        } catch (error) {
            console.error('Error saving week start:', error);
            App.showToast('Ошибка сохранения', 'error');
        }
    });

    // Сохранение бюджета
    document.getElementById('save-budget-btn')?.addEventListener('click', async () => {
        const budgetInput = document.getElementById('monthly-budget-input');
        const budgetValue = budgetInput?.value;
        
        try {
            const budget = budgetValue ? Number(budgetValue) : null;
            if (budget !== null && (!Number.isFinite(budget) || budget < 0 || budget > 9999999999.99)) throw new Error('Некорректный бюджет');
            await Auth.updateProfile({ monthly_budget: budget });
            App.showToast('Бюджет сохранён', 'success');
        } catch (error) {
            console.error('Error saving budget:', error);
            App.showToast('Ошибка сохранения', 'error');
        }
    });

    // Экспорт всех данных
    document.getElementById('export-all-btn')?.addEventListener('click', async () => {
        const btn = document.getElementById('export-all-btn'),label=btn.innerHTML;
        try {
            btn.disabled = true;
            btn.textContent = 'Экспорт...';

            const transactions = await API.exportAllTransactions(userId);
            exportToExcel(transactions, 'myfin-all-transactions');
            
            App.showToast('Данные экспортированы', 'success');
        } catch (error) {
            console.error('Export error:', error);
            App.showToast('Ошибка экспорта', 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = label;
        }
    });

    // Удаление всех данных
    document.getElementById('delete-all-data-btn')?.addEventListener('click', async () => {
        await showDeleteAllDataConfirm(userId);
    });
}

/**
 * Показать модальное окно подтверждения удаления всех данных
 * @param {string} userId - ID пользователя
 */
async function showDeleteAllDataConfirm(userId) {
    const html = `
        <div class="modal-header">
            <h2 class="modal-title">Удалить все данные</h2>
            <button class="modal-close" data-action="close-modal">×</button>
        </div>
        <div class="modal-body">
            <div class="delete-warning-box">
                <svg class="warning-icon" viewBox="0 0 24 24" width="20" height="20">
                    <path fill="#F44336" d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
                </svg>
                <p>Это действие <strong>необратимо</strong> удалит все транзакции и категории. Данные нельзя будет восстановить.</p>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" data-action="close-modal">Отмена</button>
            <button id="confirm-delete-all-btn" class="btn btn-danger">Удалить всё</button>
        </div>
    `;

    App.showModal(html);

    document.getElementById('confirm-delete-all-btn')?.addEventListener('click', async () => {
        App.closeModal();
        await deleteAllUserData(userId);
    });
}

/**
 * Удалить все данные пользователя
 * @param {string} userId - ID пользователя
 */
async function deleteAllUserData(userId) {
    try {
        const btn = document.getElementById('delete-all-data-btn');
        btn.disabled = true;
        btn.textContent = 'Удаление...';

        await API.deleteAllUserData(userId);

        // Очищаем кэш
        Storage.remove(APP_CONFIG.CACHE_TRANSACTIONS_KEY(userId));
        Storage.remove(APP_CONFIG.CACHE_CATEGORIES_KEY(userId));

        App.showToast('Все данные удалены', 'success');

        // Перезагружаем страницу
        setTimeout(() => {
            window.location.reload();
        }, 1000);
    } catch (error) {
        console.error('Delete all data error:', error);
        App.showToast('Ошибка удаления', 'error');
        const btn = document.getElementById('delete-all-data-btn');
        btn.disabled = false;
        btn.textContent = 'Удалить все данные';
    }
}

/**
 * Обновить отображение имени в хедере
 */
function updateHeaderDisplayName(displayName) {
    // Обновляем в auth
    if (Auth.currentUser) {
        Auth.currentUser.profile = Auth.currentUser.profile || {};
        Auth.currentUser.profile.display_name = displayName;
    }
    
    // Обновляем в верхнем хедере десктопа
    const userEmailEl = document.getElementById('user-email');
    if (userEmailEl) {
        userEmailEl.textContent = displayName || Auth.getEmail() || '';
    }
    const name=displayName||Auth.getEmail()||'Пользователь';
    const profileName=document.getElementById('settings-profile-name'),avatar=document.getElementById('settings-profile-avatar');
    if(profileName)profileName.textContent=name;
    if(avatar)avatar.textContent=Array.from(name)[0].toLocaleUpperCase('ru-RU');
}

/**
 * Экспорт в Excel
 * @param {Array} data - данные
 * @param {string} filename - имя файла
 */
function exportToExcel(data, filename) {
    // Преобразуем данные для экспорта
    const exportData = data.map(t => ({
        'Дата': Utils.formatDate(t.transaction_date),
        'Тип': t.type === 'income' ? 'Доход' : 'Расход',
        'Категория': t.category?.name || 'Без категории',
        'Сумма': t.amount,
        'Комментарий': t.comment || ''
    }));

    // Создаём workbook
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportData);

    // Добавляем worksheet
    XLSX.utils.book_append_sheet(wb, ws, 'Транзакции');

    // Сохраняем файл
    XLSX.writeFile(wb, `${filename}.xlsx`);
}
