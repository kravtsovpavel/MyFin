async function showTransactionModal(type=null,transaction=null,preferredDate=null) {
    const userId=Auth.getUserId(),edit=Boolean(transaction),currency=Auth.getProfile()?.currency||'RUB';
    let all;
    try{all=await API.getCategories(userId);Storage.setCategoriesCache(userId,all);}catch(error){all=Storage.getCategoriesCache(userId)?.data;if(!all){App.showToast('Не удалось загрузить категории','error');return;}}
    let selectedType=transaction?.type||type||'expense',selectedCategoryId=transaction?.category_id||null,inlineCategoryIcon='tag';
    const date=transaction?.transaction_date||preferredDate||Utils.getTodayDateString();
    App.showModal(`<div class="transaction-mobile-brand">${UI.logo()}<span>MyFin</span></div><div class="modal-header"><h2 class="modal-title">${edit?'Редактировать операцию':'Новая операция'}</h2><button class="modal-close" data-action="close-modal" aria-label="Закрыть"><span class="transaction-close-desktop" aria-hidden="true">×</span><span class="transaction-close-mobile" aria-hidden="true">←</span></button></div>
      <div class="transaction-modal-scroll"><div class="modal-body"><form id="transaction-form" data-type="${selectedType}">
      <div class="form-group transaction-type-group"><div class="transaction-type-toggle" role="group" aria-label="Тип операции"><button type="button" class="type-toggle-btn expense ${selectedType==='expense'?'active':''}" data-type="expense" aria-pressed="${selectedType==='expense'}">Расход</button><button type="button" class="type-toggle-btn income ${selectedType==='income'?'active':''}" data-type="income" aria-pressed="${selectedType==='income'}">Доход</button></div></div>
      <div class="form-group transaction-amount-group"><label class="form-label" for="transaction-amount">Сумма, ${Utils.escapeHtml(APP_CONFIG.CURRENCIES.find(c=>c.code===currency)?.symbol||'₽')}</label><input type="number" class="form-input" id="transaction-amount" value="${Utils.escapeHtml(transaction?.amount??'')}" inputmode="decimal" placeholder="0" min="0.01" max="9999999999.99" step="0.01" required></div>
      <div class="form-group"><label class="form-label" for="transaction-category">Категория</label><div class="transaction-category-field"><span id="transaction-category-icon" class="transaction-selected-icon" hidden aria-hidden="true"></span><select id="transaction-category" class="form-select"></select></div></div>
      <section id="inline-category-panel" class="form-group" hidden><label class="form-label" for="inline-category-name">Название новой категории</label><input id="inline-category-name" type="text" maxlength="50" class="form-input" placeholder="Например: Продукты"><div><span id="inline-category-icon-label" class="form-label">Иконка</span><div id="inline-category-icons" class="icon-grid category-icon-grid ${selectedType}" role="radiogroup" aria-labelledby="inline-category-icon-label">${UI.iconOptions(inlineCategoryIcon)}</div></div><button type="button" id="inline-category-create" class="btn btn-secondary mt-sm">Создать категорию</button><p class="icon-source">Цвет иконки зависит от типа категории.</p></section>
      <div class="form-group"><label class="form-label" for="transaction-date">Дата</label><div class="transaction-date-field">${UI.icon('calendar')}<input type="date" id="transaction-date" class="form-input" value="${Utils.escapeHtml(date)}" max="${Utils.getTodayDateString()}" required></div></div>
      <div class="form-group transaction-comment-group"><label class="form-label" for="transaction-comment">Комментарий</label><div class="transaction-comment-field"><textarea id="transaction-comment" class="form-textarea" rows="3" maxlength="200" placeholder="Добавьте заметку">${Utils.escapeHtml(transaction?.comment||'')}</textarea><p id="comment-length">${transaction?.comment?.length||0}/200</p></div></div></form></div>
      <div class="modal-footer">${edit?'<button id="delete-transaction-btn" class="btn btn-danger">Удалить</button>':''}<button class="btn btn-secondary transaction-cancel" data-action="close-modal">Отмена</button><button type="submit" form="transaction-form" id="save-transaction-btn" class="btn btn-primary">Сохранить</button></div></div>`);
    const select=document.getElementById('transaction-category');
    const draw=()=>{
        const cats=all.filter(c=>c.type===selectedType);
        select.innerHTML=`<option value="">${edit&&!transaction.category_id?'Без категории':'Выберите категорию'}</option>`+cats.map(c=>`<option value="${Utils.escapeHtml(c.id)}">${Utils.escapeHtml(c.name)}</option>`).join('')+'<option value="__new">+ Новая категория</option>';
        select.value=cats.some(c=>c.id===selectedCategoryId)?selectedCategoryId:'';
        const category=cats.find(c=>c.id===selectedCategoryId),icon=document.getElementById('transaction-category-icon');
        icon.hidden=!category;icon.innerHTML=category?UI.categoryIcon(category,selectedType):'';
        document.getElementById('transaction-form').dataset.type=selectedType;
        document.getElementById('save-transaction-btn').textContent=edit?'Сохранить изменения':selectedType==='income'?'Сохранить доход':'Сохранить расход';
        UI.updateIconOptions(document.getElementById('inline-category-icons'),selectedType,inlineCategoryIcon);
    };
    window._setSelectedCategory=id=>{selectedCategoryId=id;};
    draw();
    UI.bindIconOptions(document.getElementById('inline-category-icons'),key=>{inlineCategoryIcon=key;UI.updateIconOptions(document.getElementById('inline-category-icons'),selectedType,key);});
    document.querySelectorAll('#transaction-form [data-type]').forEach(button=>button.onclick=()=>{
        selectedType=button.dataset.type;
        window._setSelectedCategory(null);
        document.querySelectorAll('#transaction-form [data-type]').forEach(b=>{const active=b.dataset.type===selectedType;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
        document.getElementById('inline-category-panel').hidden=true;
        draw();
    });
    select.onchange=()=>{
        const create=select.value==='__new';
        document.getElementById('inline-category-panel').hidden=!create;
        selectedCategoryId=create?null:select.value||null;
        if(create)document.getElementById('transaction-category-icon').hidden=true;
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
            const category=await API.createCategory(userId,name,'icon:'+inlineCategoryIcon,selectedType);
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
