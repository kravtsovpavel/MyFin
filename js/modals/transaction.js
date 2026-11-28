async function showTransactionModal(type=null,transaction=null,preferredDate=null) {
    const userId=Auth.getUserId(),edit=Boolean(transaction),currency=Auth.getProfile()?.currency||'RUB';
    let all,recent=[];
    try{all=await API.getCategories(userId);Storage.setCategoriesCache(userId,all);}catch(error){all=Storage.getCategoriesCache(userId)?.data;if(!all){App.showToast('Не удалось загрузить категории','error');return;}}
    try{recent=await API.getTransactions(userId,20);}catch{}
    let selectedType=transaction?.type||type||'expense',selectedCategoryId=transaction?.category_id||null;
    const date=transaction?.transaction_date||preferredDate||Utils.getTodayDateString();
    App.showModal(`<div class="modal-header"><h2 class="modal-title">${edit?'Редактировать операцию':'Новая операция'}</h2><button class="modal-close" data-action="close-modal" aria-label="Закрыть">×</button></div>
      <div class="modal-body"><form id="transaction-form">
      <div class="form-group"><label class="form-label">Тип операции</label><div class="transaction-type-toggle"><button type="button" class="type-toggle-btn expense ${selectedType==='expense'?'active':''}" data-type="expense">Расход</button><button type="button" class="type-toggle-btn income ${selectedType==='income'?'active':''}" data-type="income">Доход</button></div></div>
      <div class="form-group"><label class="form-label" for="transaction-amount">Сумма, ${Utils.escapeHtml(APP_CONFIG.CURRENCIES.find(c=>c.code===currency)?.symbol||'₽')}</label><input type="number" class="form-input" id="transaction-amount" value="${Utils.escapeHtml(transaction?.amount??'')}" inputmode="decimal" placeholder="0" min="0.01" max="9999999999.99" step="0.01" required></div>
      <div class="form-group"><label class="form-label" for="transaction-category">Категория</label><select id="transaction-category" class="form-select"></select><div class="recent-category-chips" id="recent-category-chips" aria-label="Недавние категории"></div></div>
      <section id="inline-category-panel" class="form-group" hidden><label class="form-label" for="inline-category-name">Название новой категории</label><input id="inline-category-name" type="text" maxlength="50" class="form-input" placeholder="Например: Продукты"><button type="button" id="inline-category-create" class="btn btn-secondary mt-sm">Создать категорию</button><p class="icon-source">Иконка подбирается по названию. Изменить её можно в настройках категорий.</p></section>
      <div class="form-group"><label class="form-label" for="transaction-date">Дата</label><input type="date" id="transaction-date" class="form-input" value="${Utils.escapeHtml(date)}" max="${Utils.getTodayDateString()}" required></div>
      <div class="form-group"><label class="form-label" for="transaction-comment">Комментарий</label><textarea id="transaction-comment" class="form-textarea" rows="3" maxlength="200" placeholder="Добавьте заметку">${Utils.escapeHtml(transaction?.comment||'')}</textarea><p class="text-secondary text-xs mt-sm" id="comment-length">${transaction?.comment?.length||0}/200</p></div></form></div>
      <div class="modal-footer">${edit?'<button id="delete-transaction-btn" class="btn btn-danger">Удалить</button>':''}<button class="btn btn-secondary" data-action="close-modal">Отмена</button><button type="submit" form="transaction-form" id="save-transaction-btn" class="btn btn-primary">Сохранить</button></div>`);
    const select=document.getElementById('transaction-category');
    const draw=()=>{
        const cats=all.filter(c=>c.type===selectedType);
        select.innerHTML=`<option value="">${edit&&!transaction.category_id?'Без категории':'Выберите категорию'}</option>`+cats.map(c=>`<option value="${Utils.escapeHtml(c.id)}">${Utils.escapeHtml(c.name)}</option>`).join('')+'<option value="__new">+ Новая категория</option>';
        select.value=cats.some(c=>c.id===selectedCategoryId)?selectedCategoryId:'';
        const ids=[...new Set(recent.filter(t=>t.type===selectedType&&t.category_id).map(t=>t.category_id))].slice(0,3);
        const chips=cats.filter(c=>ids.includes(c.id));
        const box=document.getElementById('recent-category-chips');
        box.innerHTML=chips.map(c=>`<button type="button" data-category="${Utils.escapeHtml(c.id)}" class="${selectedCategoryId===c.id?'selected':''}">${UI.categoryIcon(c)}${Utils.escapeHtml(c.name)}</button>`).join('');
        box.onclick=e=>{const chip=e.target.closest('[data-category]');if(chip){selectedCategoryId=chip.dataset.category;draw();}};
    };
    window._setSelectedCategory=id=>{selectedCategoryId=id;};
    draw();
    document.querySelectorAll('#transaction-form [data-type]').forEach(button=>button.onclick=()=>{
        selectedType=button.dataset.type;
        window._setSelectedCategory(null);
        document.querySelectorAll('#transaction-form [data-type]').forEach(b=>b.classList.toggle('active',b.dataset.type===selectedType));
        document.getElementById('inline-category-panel').hidden=true;
        draw();
    });
    select.onchange=()=>{
        const create=select.value==='__new';
        document.getElementById('inline-category-panel').hidden=!create;
        selectedCategoryId=create?null:select.value||null;
        if(create)document.getElementById('inline-category-name').focus();
        else draw();
    };
    document.getElementById('inline-category-create').onclick=async()=>{
        const name=document.getElementById('inline-category-name').value.trim();
        if(!name){App.showToast('Введите название категории','error');return;}
        const button=document.getElementById('inline-category-create');button.disabled=true;
        try{
            const max=selectedType==='income'?APP_CONFIG.MAX_INCOME_CATEGORIES:APP_CONFIG.MAX_EXPENSE_CATEGORIES;
            if(await API.getCategoryCount(userId,selectedType)>=max)throw new Error(`Максимум ${max} категорий`);
            const category=await API.createCategory(userId,name,'icon:'+UI.suggestIcon(name),selectedType);
            all.push(category);Storage.setCategoriesCache(userId,all);selectedCategoryId=category.id;
            document.getElementById('inline-category-panel').hidden=true;draw();App.showToast('Категория создана');
        }catch(error){App.showToast(error.code==='23505'?'Категория уже существует':error.message,'error');}finally{button.disabled=false;}
    };
    document.getElementById('inline-category-name').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();document.getElementById('inline-category-create').click();}};
    document.getElementById('transaction-comment').oninput=e=>{document.getElementById('comment-length').textContent=`${e.target.value.length}/200`;};
    document.getElementById('transaction-form').onsubmit=async e=>{
        e.preventDefault();
        if(!selectedCategoryId&&!(edit&&!transaction.category_id)){App.showToast('Выберите категорию','error');return;}
        const button=document.getElementById('save-transaction-btn');button.disabled=true;
        try{
            const data={amount:Number(document.getElementById('transaction-amount').value),type:selectedType,category_id:selectedCategoryId,transaction_date:document.getElementById('transaction-date').value,comment:document.getElementById('transaction-comment').value.trim()||null};
            if(edit)await API.updateTransaction(transaction.id,data);else await API.createTransaction(userId,data);
            Storage.remove(APP_CONFIG.CACHE_TRANSACTIONS_KEY(userId));
            App.closeModal();App.showToast(edit?'Операция обновлена':'Операция добавлена');
            if(Router.currentRoute)await Router.renderPage(Router.currentRoute.page);
        }catch(error){console.error('Save operation failed',error);App.showToast('Не удалось сохранить операцию','error');button.disabled=false;}
    };
    if(edit)document.getElementById('delete-transaction-btn').onclick=async()=>{
        if(!confirm('Удалить операцию?'))return;
        const button=document.getElementById('delete-transaction-btn');button.disabled=true;
        try{await API.deleteTransaction(transaction.id);Storage.remove(APP_CONFIG.CACHE_TRANSACTIONS_KEY(userId));App.closeModal();App.showToast('Операция удалена');if(Router.currentRoute)await Router.renderPage(Router.currentRoute.page);}
        catch(error){console.error('Delete operation failed',error);App.showToast('Не удалось удалить операцию','error');button.disabled=false;}
    };
}
