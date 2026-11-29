// ========================================
// MyFin - Страница категорий
// ========================================

/**
 * Рендер страницы категорий
 */
async function renderCategories() {
    const mainContent = document.getElementById('main-content');
    const userId = Auth.getUserId();

    mainContent.innerHTML = `<div class="categories-route">
${UI.pageHeader("Категории")}

        <div class="categories-page">
            <div class="categories-toolbar">
                <a href="#/settings" class="btn btn-secondary categories-back">← Настройки</a>
                <button id="add-category-btn" class="btn btn-primary">${UI.icon('plus')}<span>Категория</span></button>
            </div>

            <div class="categories-columns"><!-- Доходы -->
            <section class="category-section">
                <h2 class="category-section-title">Доходы <span id="income-category-count" class="category-count"></span></h2>
                <div id="income-categories-list" class="categories-list">
                    <div class="text-center text-secondary py-lg">Загрузка...</div>
                </div>
            </section>

            <!-- Расходы -->
            <section class="category-section">
                <h2 class="category-section-title">Расходы <span id="expense-category-count" class="category-count"></span></h2>
                <div id="expense-categories-list" class="categories-list">
                    <div class="text-center text-secondary py-lg">Загрузка...</div>
                </div>
            </section></div>
        </div></div>
    `;

    // Загружаем категории
    await loadCategories(userId);

    // Обработчик добавления категории
    document.getElementById('add-category-btn')?.addEventListener('click', () => {
        showCategoryModal(userId);
    });
}

/**
 * Загрузка категорий
 * @param {string} userId - ID пользователя
 */
async function loadCategories(userId) {
    try {
        const categories = await API.getCategories(userId);

        // Сохраняем в кэш
        Storage.setCategoriesCache(userId, categories);

        // Разделяем по типам
        const expenseCategories = categories.filter(c => c.type === TRANSACTION_TYPE.EXPENSE);
        const incomeCategories = categories.filter(c => c.type === TRANSACTION_TYPE.INCOME);

        // Рендерим списки
        renderCategoryList('expense-categories-list', expenseCategories, userId);
        renderCategoryList('income-categories-list', incomeCategories, userId);
    } catch (error) {
        console.error('Error loading categories:', error);

        // Пробуем из кэша
        const cached = Storage.getCategoriesCache(userId);
        if (cached?.data) {
            const expenseCategories = cached.data.filter(c => c.type === TRANSACTION_TYPE.EXPENSE);
            const incomeCategories = cached.data.filter(c => c.type === TRANSACTION_TYPE.INCOME);
            renderCategoryList('expense-categories-list', expenseCategories, userId);
            renderCategoryList('income-categories-list', incomeCategories, userId);
        } else {
            document.getElementById('expense-categories-list').innerHTML =
                '<div class="text-center text-secondary py-lg">Ошибка загрузки</div>';
            document.getElementById('income-categories-list').innerHTML =
                '<div class="text-center text-secondary py-lg">Ошибка загрузки</div>';
        }
    }
}

/**
 * Рендер списка категорий
 * @param {string} containerId - ID контейнера
 * @param {Array} categories - категории
 * @param {string} userId - ID пользователя
 */
function renderCategoryList(containerId, categories, userId) {
    const container = document.getElementById(containerId);
    const type = containerId.startsWith('income') ? 'income':'expense';
    const counter=document.getElementById(type+'-category-count');
    if(counter)counter.textContent=`${categories?.length||0} из 30`;

    if (!categories || categories.length === 0) {
        container.innerHTML = `
            <div class="text-center text-secondary py-lg">
                Пока нет категорий. Нажмите «+ Категория».
            </div>
        `;
        return;
    }

    container.innerHTML = categories.map(cat => {
        const name = Utils.escapeHtml(cat.name);
        return `
        <article class="category-item">
            <div class="category-item-info">
                ${UI.categoryIcon(cat)}<span class="category-name">${name}</span>
            </div>
            <div class="category-item-actions">
                <button type="button" class="category-action-btn edit-category" data-id="${Utils.escapeHtml(cat.id)}" aria-label="Редактировать категорию «${name}»" title="Редактировать">${UI.icon('edit')}</button>
                <button type="button" class="category-action-btn delete-category" data-id="${Utils.escapeHtml(cat.id)}" aria-label="Удалить категорию «${name}»" title="Удалить">${UI.icon('trash')}</button>
            </div>
        </article>
    `;}).join('');

    // Обработчики
    container.querySelectorAll('.edit-category').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const categoryId = btn.dataset.id;
            const category = categories.find(c => c.id === categoryId);
            if (category) {
                showCategoryModal(userId, category);
            }
        });
    });

    container.querySelectorAll('.delete-category').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const categoryId = btn.dataset.id;
            const category = categories.find(c => c.id === categoryId);
            if (category) {
                await showDeleteCategoryConfirm(category, userId);
            }
        });
    });
}
