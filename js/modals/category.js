// ========================================
// MyFin - Модальное окно категории
// ========================================

/**
 * Показать модальное окно добавления/редактирования категории
 * @param {string} userId - ID пользователя
 * @param {Object} category - категория для редактирования (опционально)
 */
function showCategoryModal(userId,category=null) {
    const edit=Boolean(category);
    let type=category?.type || TRANSACTION_TYPE.INCOME;
    const stored=category?.emoji?.replace(/^icon:/,'');
    // Preserve the rendered icon of legacy categories; new ones start with a neutral tag.
    let chosen=edit?(UI.labels[stored]?stored:UI.suggestIcon(category?.name)):'tag';
    App.showModal(`<div class="category-mobile-brand">${UI.logo()}<span>MyFin</span></div><div class="modal-header"><h2 class="modal-title">${edit?'Редактировать категорию':'Новая категория'}</h2><button class="modal-close" data-action="close-modal" aria-label="Закрыть"><span class="category-close-desktop" aria-hidden="true">×</span><span class="category-close-mobile" aria-hidden="true">←</span></button></div>
      <div class="category-modal-scroll"><div class="modal-body"><form id="category-form" data-type="${type}"><input type="hidden" id="category-id" value="${Utils.escapeHtml(category?.id||'')}"><input type="hidden" id="category-type" value="${type}">
      <div class="form-group category-type-group">${edit?`<p class="category-type-readonly ${type}">Тип категории: ${type==='income'?'Доход':'Расход'}</p>`:`<div class="transaction-type-toggle" role="group" aria-label="Тип категории"><button type="button" class="type-toggle-btn expense ${type==='expense'?'active':''}" data-type="expense" aria-pressed="${type==='expense'}">Расход</button><button type="button" class="type-toggle-btn income ${type==='income'?'active':''}" data-type="income" aria-pressed="${type==='income'}">Доход</button></div>`}</div>
      <div class="form-group"><label class="form-label" for="category-name">Название</label><input type="text" id="category-name" class="form-input" value="${Utils.escapeHtml(category?.name||'')}" placeholder="Например: Продукты" maxlength="50" required></div>
      <div class="category-icon-heading"><span class="form-label" id="category-icon-label">Иконка</span><span class="category-icon-count">${Object.keys(UI.labels).length} иконок</span></div><div class="icon-preview category-modal-preview" id="category-icon-preview" aria-live="polite"></div><div class="icon-grid category-icon-grid ${type}" id="category-icons" role="radiogroup" aria-labelledby="category-icon-label">${UI.iconOptions(chosen)}</div></form></div>
      <div class="modal-footer">${edit?'<button id="delete-category-btn" class="btn btn-danger">Удалить</button>':''}<button class="btn btn-secondary category-cancel" data-action="close-modal">Отмена</button><button id="save-category-btn" type="submit" form="category-form" class="btn btn-income">${edit?'Сохранить изменения':'Создать категорию'}</button></div></div>`);
    const grid=document.getElementById('category-icons');
    const draw=()=>{
        document.getElementById('category-icon-preview').innerHTML=`${UI.categoryIcon({type,emoji:'icon:'+chosen})}<div><strong>${UI.labels[chosen]}</strong><p>${type==='income'?'Зеленоватый оттенок для доходов':'Красноватый оттенок для расходов'}</p></div>`;
        document.getElementById('category-form').dataset.type=type;
        UI.updateIconOptions(grid,type,chosen);
    };
    draw();
    document.querySelectorAll('#category-form [data-type]').forEach(button=>button.onclick=()=>{
        type=button.dataset.type;document.getElementById('category-type').value=type;
        document.querySelectorAll('#category-form [data-type]').forEach(b=>{const active=b.dataset.type===type;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});draw();
    });
    UI.bindIconOptions(grid,key=>{chosen=key;draw();});
    document.getElementById('category-form').onsubmit=async e=>{
        e.preventDefault();
        const name=document.getElementById('category-name').value.trim();
        if(!name){App.showToast('Введите название категории','error');return;}
        const button=document.getElementById('save-category-btn');button.disabled=true;
        try{
            const emoji='icon:'+chosen;
            if(edit)await API.updateCategory(category.id,{name,emoji});
            else{
                const max=type==='income'?APP_CONFIG.MAX_INCOME_CATEGORIES:APP_CONFIG.MAX_EXPENSE_CATEGORIES;
                if(await API.getCategoryCount(userId,type)>=max)throw new Error(`Максимум ${max} категорий`);
                await API.createCategory(userId,name,emoji,type);
            }
            Storage.remove(APP_CONFIG.CACHE_CATEGORIES_KEY(userId));
            App.closeModal();App.showToast(edit?'Категория обновлена':'Категория создана');
            if(Router.currentRoute?.page==='categories')await renderCategories();
        }catch(error){
            App.showToast(error.code==='23505'?'Категория с таким названием уже существует':error.message||'Ошибка сохранения','error');
            button.disabled=false;
        }
    };
    if(edit)document.getElementById('delete-category-btn').onclick=()=>showDeleteCategoryConfirm(category,userId);
}

window.showDeleteCategoryConfirm = async function(category, userId) {
    // Проверяем наличие транзакций по этой категории
    let allTransactions;
    try { allTransactions = await API.getTransactions(userId); }
    catch { App.showToast('Не удалось проверить связанные операции','error'); return; }
    const relatedTransactions = allTransactions.filter(t => t.category_id === category.id);
    const hasTransactions = relatedTransactions.length > 0;

    const html = `
        <div class="modal-header">
            <h2 class="modal-title">Удалить категорию</h2>
            <button class="modal-close" data-action="close-modal">×</button>
        </div>
        <div class="modal-body">
            <p class="delete-confirm-text">Вы действительно хотите удалить категорию <strong>${Utils.escapeHtml(category.name)}</strong>?</p>
            ${hasTransactions ? `
                <div class="delete-warning-box">
                    <svg class="warning-icon" viewBox="0 0 24 24" width="20" height="20">
                        <path fill="#F57C00" d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
                    </svg>
                    <p>С этой категорией связано <strong>${relatedTransactions.length} опер.</strong>. После удаления они будут помечены как <strong>«Без категории»</strong>.</p>
                </div>
            ` : ''}
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" data-action="close-modal">Отмена</button>
            <button id="confirm-delete-btn" class="btn btn-danger">Удалить</button>
        </div>
    `;

    App.showModal(html, () => {
        if (Router.currentRoute?.page === 'categories') {
            renderCategories();
        }
    });

    document.getElementById('confirm-delete-btn')?.addEventListener('click', async () => {
        await deleteCategory(category.id, userId);
    });
}

/**
 * Удалить категорию
 * @param {string} categoryId - ID категории
 * @param {string} userId - ID пользователя
 */
async function deleteCategory(categoryId, userId) {
    try {
        await API.deleteCategory(categoryId);
        Storage.remove(APP_CONFIG.CACHE_CATEGORIES_KEY(userId));
        Storage.remove(APP_CONFIG.CACHE_TRANSACTIONS_KEY(userId));
        App.showToast('Категория удалена', 'success');
        App.closeModal();

        // Обновляем страницу категорий
        if (Router.currentRoute?.page === 'categories') {
            await renderCategories();
        }
    } catch (error) {
        console.error('Delete category error:', error);
        App.showToast('Ошибка удаления', 'error');
    }
}
