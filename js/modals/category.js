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
    let chosen=category?.emoji?.startsWith('icon:')&&UI.labels[category.emoji.slice(5)]?category.emoji.slice(5):UI.suggestIcon(category?.name);
    let manual=edit;
    const quick=['basket','car','home','briefcase','coins','gift','health','school','wifi','food','bus','tag'];
    App.showModal(`<div class="modal-header"><h2 class="modal-title">${edit?'Редактировать категорию':'Новая категория'}</h2><button class="modal-close" data-action="close-modal" aria-label="Закрыть">×</button></div>
      <div class="modal-body"><form id="category-form"><input type="hidden" id="category-id" value="${Utils.escapeHtml(category?.id||'')}"><input type="hidden" id="category-type" value="${type}">
      <div class="form-group"><label class="form-label">Тип категории</label>${edit?`<p class="${type}">${type==='income'?'Доход':'Расход'}</p>`:`<div class="transaction-type-toggle"><button type="button" class="type-toggle-btn income ${type==='income'?'active':''}" data-type="income">Доход</button><button type="button" class="type-toggle-btn expense ${type==='expense'?'active':''}" data-type="expense">Расход</button></div>`}</div>
      <div class="form-group"><label class="form-label" for="category-name">Название</label><input type="text" id="category-name" class="form-input" value="${Utils.escapeHtml(category?.name||'')}" placeholder="Например: Продукты" maxlength="50" required></div>
      <label class="form-label">Иконка</label><div class="icon-preview" id="category-icon-preview"></div><label class="form-label">Быстрый выбор</label><div class="icon-grid ${type}" id="quick-icons"></div>
      <button type="button" class="btn btn-secondary" id="all-icons-toggle" aria-expanded="false">Все иконки</button><p class="icon-source">Встроенный набор значков</p>
      <section class="icon-catalog" id="all-icons-panel" hidden><label class="form-label" for="icon-search">Найти иконку</label><input id="icon-search" type="search" class="form-input" placeholder="Продукты, авто, дом…"><div class="icon-grid ${type}" id="all-icons"></div></section></form></div>
      <div class="modal-footer">${edit?'<button id="delete-category-btn" class="btn btn-danger">Удалить</button>':''}<button class="btn btn-secondary" data-action="close-modal">Отмена</button><button id="save-category-btn" type="submit" form="category-form" class="btn btn-primary">${edit?'Сохранить':'Создать категорию'}</button></div>`);
    const draw=()=>{
        document.getElementById('category-icon-preview').innerHTML=`${UI.categoryIcon({type,emoji:'icon:'+chosen})}<p class="text-secondary text-sm">${manual?'Выбрана вами':'Подобрана по названию'}<br>${type==='income'?'Зеленоватый оттенок для доходов':'Красноватый оттенок для расходов'}</p>`;
        const render=(id,keys)=>{
            const grid=document.getElementById(id);
            grid.className='icon-grid '+type;
            grid.innerHTML=keys.map(key=>`<button type="button" class="icon-option ${key===chosen?'selected':''}" data-icon="${key}" aria-label="${UI.labels[key]}" aria-pressed="${key===chosen}">${UI.icon(key)}</button>`).join('')||'<p class="text-secondary text-sm">Нет совпадений</p>';
        };
        render('quick-icons',quick);
        const search=document.getElementById('icon-search').value.trim().toLowerCase();
        render('all-icons',Object.keys(UI.labels).filter(key=>UI.labels[key].toLowerCase().includes(search)));
    };
    draw();
    document.getElementById('category-name').oninput=e=>{if(!manual){chosen=UI.suggestIcon(e.target.value);draw();}};
    document.querySelectorAll('#category-form [data-type]').forEach(button=>button.onclick=()=>{
        type=button.dataset.type;document.getElementById('category-type').value=type;
        document.querySelectorAll('#category-form [data-type]').forEach(b=>b.classList.toggle('active',b.dataset.type===type));draw();
    });
    const choose=e=>{const button=e.target.closest('[data-icon]');if(button&&UI.labels[button.dataset.icon]){chosen=button.dataset.icon;manual=true;draw();}};
    document.getElementById('quick-icons').onclick=choose;
    document.getElementById('all-icons').onclick=choose;
    document.getElementById('icon-search').oninput=draw;
    document.getElementById('all-icons-toggle').onclick=e=>{
        const panel=document.getElementById('all-icons-panel');panel.hidden=!panel.hidden;
        e.currentTarget.setAttribute('aria-expanded',String(!panel.hidden));
        if(!panel.hidden)document.getElementById('icon-search').focus();
    };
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
