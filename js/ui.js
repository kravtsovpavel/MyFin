// All marks are bundled with the app. Category input never becomes SVG markup.
const UI = {
    paths: {
        tag: '<path d="M20 13 13 20a2 2 0 0 1-3 0L3 13V4h9l8 7a2 2 0 0 1 0 2Z"/><circle cx="7.5" cy="8" r=".8"/>',
        basket: '<path d="m3 9 2 11h14l2-11H3Zm4 0 4-6m6 6-4-6M9 13v3m6-3v3"/>',
        car: '<path d="m5 5-3 7v7h3v-3h14v3h3v-7l-3-7H5Zm-2 7h18M7 12V8h10v4M6 14h1m10 0h1"/>',
        home: '<path d="m3 10 9-8 9 8v11h-7v-7h-4v7H3Z"/>',
        briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V3h8v4M3 12c6 3 12 3 18 0m-9 0v4"/>',
        coins: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v5c0 4 16 4 16 0V5M4 10v5c0 4 16 4 16 0v-5M4 15v4c0 4 16 4 16 0v-4"/>',
        gift: '<path d="M3 10h18v11H3V10Zm9-3v14M2 7h20v4H2Z"/><path d="M12 7C1 8 6-4 12 7Zm0 0c11 1 6-11 0 0Z"/>',
        health: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>',
        school: '<path d="m2 8 10-5 10 5-10 5L2 8Zm4 3v7c4 3 8 3 12 0v-7m4-3v10"/>',
        wifi: '<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0"/><circle cx="12" cy="20" r="1"/>',
        food: '<path d="M4 3v6c0 4 6 4 6 0V3M7 3v18m13 0V3c-7 2-7 12 0 12"/>',
        bus: '<rect x="4" y="3" width="16" height="17" rx="3"/><path d="M4 12h16M7 3v9m10-9v9M7 20v2m10-2v2M7 16h1m8 0h1"/>',
        fuel: '<path d="M3 21V4h11v17M2 21h14M5 7h7v5H5m9 1h2v5c0 4 5 4 5 0V8l-4-4m2 2-2 3 4 3"/>',
        shirt: '<path d="m8 3-6 5 4 5 2-2v10h8V11l2 2 4-5-6-5c0 5-8 5-8 0Z"/>',
        plane: '<path d="m2 13 8-3V3l2-1 2 8 8 3v2l-8-1v5l3 2H7l3-2v-5l-8 1Z"/>',
        pet: '<ellipse cx="12" cy="16" rx="6" ry="5"/><ellipse cx="5" cy="7" rx="2" ry="3"/><ellipse cx="11" cy="5" rx="2" ry="3"/><ellipse cx="18" cy="7" rx="2" ry="3"/>',
        sport: '<path d="m3 6 3-3 15 15-3 3L3 6Zm-1 6 10-10m0 20 10-10"/>',
        tools: '<path d="M14 3a6 6 0 0 0-7 8l-5 7 4 4 7-7a6 6 0 0 0 8-7l-5 3-3-3 3-5Z"/>',
        phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 5h4m-3 14h2"/>',
        film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4m-4 8h4m10-8h4m-4 8h4"/>',
        coffee: '<path d="M3 8h13v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8Zm13 1h3c5 0 4 8-3 7M6 2v3m5-3v3"/>',
        shield: '<path d="m12 2 9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6l9-4Zm-4 9 3 3 5-6"/>',
        heart: '<path d="M12 21C-8 8 7-3 12 7 17-3 32 8 12 21Z"/>',
        wallet: '<path d="M3 7V4h15v3M3 7h18v14H3V7Zm18 5h-6v5h6m-3-3h.1"/>',
        refresh: '<path d="M20 7a9 9 0 0 0-15-2L2 8m0-6v6h6m-4 9a9 9 0 0 0 15 2l3-3m0 6v-6h-6"/>',
        droplet: '<path d="M12 2C6 10 3 13 5 18c3 7 14 4 14-3 0-4-4-9-7-13Z"/>',
        leaf: '<path d="M20 3C2 1 0 17 9 20c9 3 14-5 11-17ZM4 22 16 8"/>',
        smoke: '<path d="M2 15h20v6H2v-6Zm14 0v6M8 3c-4 5 7 3 3 9m3-10c-4 5 7 3 3 9"/>',
        chart: '<path d="M4 20V12m8 8V4m8 16V8"/>',
        star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1L12 2Z"/>',
        circle: '<circle cx="12" cy="12" r="9"/>',
        square: '<rect x="3" y="3" width="18" height="18" rx="3"/>',
        diamond: '<path d="m12 2 10 10-10 10L2 12 12 2Z"/>',
        grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
        layers: '<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
        flag: '<path d="M4 22V3m0 0c6-5 10 5 16 0v11c-6 5-10-5-16 0"/>',
        puzzle: '<path d="M9 3H3v6c5-3 5 9 0 6v6h6c-3-5 9-5 6 0h6v-6c-5 3-5-9 0-6V3h-6c3 5-9 5-6 0Z"/>',
        globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6h14M5 18h14"/>',
        lightbulb: '<path d="M8 16c0-3-3-4-3-8a7 7 0 0 1 14 0c0 4-3 5-3 8H8Zm1 3h6m-5 3h4m-2-6V9m-3 0 3 3 3-3"/>',
        bag: '<path d="M4 7h16l1 14H3L4 7Zm4 0V5a4 4 0 0 1 8 0v2"/>',
        bed: '<path d="M3 21V5m18 16v-9H3m0 6h18M7 8h4v4H7V8Zm6-3h5a3 3 0 0 1 3 3v4h-8V5Z"/>',
        monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 22h8m-4-5v5"/>',
        bank: '<path d="m2 8 10-6 10 6H2Zm1 12h18M2 23h20M5 11v6m7-6v6m7-6v6"/>',
        receipt: '<path d="m4 2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2v20l-2-2-2 2-2-2-2 2-2-2-2 2-2-2-2 2V2Zm4 6h8m-8 4h8m-8 4h5"/>',
        percent: '<path d="m4 20 16-16"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/>',
        book: '<path d="M12 5C9 2 5 2 2 3v17c4-1 7-1 10 2 3-3 6-3 10-2V3c-3-1-7-1-10 2Zm0 0v17M5 7h4m6 0h4M5 11h4m6 0h4"/>',
        music: '<path d="M9 18V5l12-3v13M9 8l12-3"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="18" cy="15" rx="3" ry="3"/>',
        baby: '<circle cx="12" cy="13" r="9"/><path d="M12 4c-4-4 5-4 3 1M8 15c2 3 6 3 8 0"/><circle cx="8" cy="11" r=".6"/><circle cx="16" cy="11" r=".6"/>',
        calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18"/>',
        list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1"/>',
        settings: '<path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 3-1 3 1 4-2v-4l2-2-2-4-3-1-1-3H9Z"/><circle cx="12" cy="12" r="3"/>',
        search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/>',
        plus: '<path d="M12 4v16M4 12h16"/>',
        edit: '<path d="m4 16-1 5 5-1L19 9l-4-4L4 16Zm10-10 4 4"/>',
        trash: '<path d="M4 7h16m-10 4v6m4-6v6M9 7V4h6v3m-9 0 1 14h10l1-14"/>',
        download: '<path d="M12 2v14m-5-5 5 5 5-5M3 16v6h18v-6"/>'
    },
    labels: { basket:'Продукты',car:'Авто',home:'Дом',briefcase:'Работа',coins:'Сбережения',gift:'Подарки',health:'Здоровье',school:'Образование',wifi:'Связь',food:'Питание',bus:'Транспорт',tag:'Бирка',fuel:'Топливо',shirt:'Одежда',plane:'Путешествия',pet:'Животные',sport:'Спорт',tools:'Ремонт',phone:'Телефон',film:'Развлечения',coffee:'Кофе',shield:'Налоги',heart:'Забота',wallet:'Кошелёк',refresh:'Кэшбэк',droplet:'Коммунальные услуги',leaf:'Природа',smoke:'Привычки',chart:'Проекты',bag:'Покупки',bed:'Жильё и отели',monitor:'Техника',bank:'Банк',receipt:'Счета и чеки',percent:'Проценты',book:'Книги',music:'Музыка',baby:'Дети',globe:'Мир',lightbulb:'Идеи',layers:'Слои',grid:'Разделы',star:'Звезда',circle:'Круг',square:'Квадрат',diamond:'Ромб',flag:'Флаг',puzzle:'Пазл' },
    icon(name, className = '') {
        return `<svg class="ui-icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${this.paths[name] || this.paths.tag}</svg>`;
    },
    iconOptions(chosen='tag') {
        return Object.keys(this.labels).map(key=>`<button type="button" role="radio" class="icon-option ${key===chosen?'selected':''}" data-icon="${key}" aria-label="${this.labels[key]}" title="${this.labels[key]}" aria-checked="${key===chosen}" tabindex="${key===chosen?0:-1}">${this.icon(key)}</button>`).join('');
    },
    updateIconOptions(grid,type,chosen) {
        grid.className='icon-grid category-icon-grid '+type;
        grid.querySelectorAll('[data-icon]').forEach(button=>{
            const selected=button.dataset.icon===chosen;
            button.classList.toggle('selected',selected);button.setAttribute('aria-checked',String(selected));button.tabIndex=selected?0:-1;
        });
    },
    bindIconOptions(grid,onChoose) {
        const choose=key=>{if(!this.labels[key])return;onChoose(key);grid.querySelector(`[data-icon="${key}"]`)?.focus();};
        grid.onclick=event=>{const button=event.target.closest('[data-icon]');if(button)choose(button.dataset.icon);};
        grid.onkeydown=event=>{
            const button=event.target.closest('[data-icon]');if(!button)return;
            const keys=Object.keys(this.labels),index=keys.indexOf(button.dataset.icon),moves={ArrowLeft:-1,ArrowRight:1,ArrowUp:-6,ArrowDown:6};
            if(!(event.key in moves)&&event.key!=='Home'&&event.key!=='End')return;
            event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?keys.length-1:(index+moves[event.key]+keys.length)%keys.length;
            choose(keys[next]);
        };
    },
    logo() {
        return '<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true"><g fill="currentColor" transform="rotate(28 20 20)"><rect x="8" y="5" width="9" height="30" rx="4.5"/><rect x="23" y="5" width="9" height="30" rx="4.5"/></g></svg>';
    },
    suggestIcon(name) {
        const rules = [ [/продукт|магазин|покупк/i,'basket'],[/топлив|бензин/i,'fuel'],[/авто|машин/i,'car'],[/такси|транспорт/i,'bus'],[/коммун|вода|электри/i,'droplet'],[/дом|квартир|аренд/i,'home'],[/зарплат|работ/i,'briefcase'],[/процент|вклад|сбереж|инвест/i,'coins'],[/кэшб|кешб/i,'refresh'],[/подар/i,'gift'],[/здоров|врач|аптек|лечен/i,'health'],[/школ|образов|учеб/i,'school'],[/интернет|связ|(^|[^\p{L}])тв($|[^\p{L}])/iu,'wifi'],[/напит|закуск|еда|питан|ресторан/i,'food'],[/одеж|обув/i,'shirt'],[/отдых|развлеч/i,'film'],[/путеше|отпуск/i,'plane'],[/спорт/i,'sport'],[/живот|питом/i,'pet'],[/ремонт/i,'tools'],[/налог|штраф|пошлин/i,'shield'],[/привыч|сигар/i,'smoke'],[/проект|бизнес/i,'chart'] ];
        return rules.find(([pattern]) => pattern.test(name || ''))?.[1] || 'tag';
    },
    categoryIcon(category = {}, type = category.type) {
        const stored = (category.emoji || '').replace(/^icon:/, '');
        const key = this.labels[stored] ? stored : this.suggestIcon(category.name);
        return `<span class="category-icon ${type === 'income' ? 'income' : 'expense'}">${this.icon(key)}</span>`;
    },
    pageHeader(title, subtitle = '', actions = '') {
        return `<header class="page-heading"><div><h1>${Utils.escapeHtml(title)}</h1>${subtitle ? `<p>${Utils.escapeHtml(subtitle)}</p>` : ''}</div>${actions ? `<div class="page-actions">${actions}</div>` : ''}</header>`;
    },
    percent(value, total) {
        if (!(total > 0)) return '0,0%';
        const percent = value / total * 100;
        return percent > 0 && percent < .1 ? '<0,1%' : percent.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
    },
    transactionRow(t, currency) {
        const income = t.type === 'income';
        return `<button type="button" class="transaction-item" data-id="${Utils.escapeHtml(t.id)}" aria-label="${Utils.escapeHtml(t.category?.name || 'Без категории')}, ${Utils.escapeHtml(Utils.formatAmount(t.amount, currency))}">
            ${this.categoryIcon(t.category || {}, t.type)}<span class="transaction-category">${Utils.escapeHtml(t.category?.name || 'Без категории')}</span>
            <span class="transaction-amount ${income ? 'income' : 'expense'}">${income ? '+' : '−'}${Utils.formatAmount(t.amount, currency)}</span>
            <span class="transaction-date">${Utils.formatDate(t.transaction_date)}</span>${t.comment ? `<span class="transaction-comment">${Utils.escapeHtml(t.comment)}</span>` : ''}</button>`;
    }
};
