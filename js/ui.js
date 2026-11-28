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
        calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18"/>',
        list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1"/>',
        settings: '<path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 3-1 3 1 4-2v-4l2-2-2-4-3-1-1-3H9Z"/><circle cx="12" cy="12" r="3"/>',
        search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/>',
        plus: '<path d="M12 4v16M4 12h16"/>',
        download: '<path d="M12 2v14m-5-5 5 5 5-5M3 16v6h18v-6"/>'
    },
    labels: { tag:'Бирка',basket:'Продукты',car:'Авто',home:'Дом',briefcase:'Работа',coins:'Сбережения',gift:'Подарки',health:'Здоровье',school:'Образование',wifi:'Связь',food:'Питание',bus:'Транспорт',fuel:'Топливо',shirt:'Одежда',plane:'Путешествия',pet:'Животные',sport:'Спорт',tools:'Ремонт',phone:'Телефон',film:'Развлечения',coffee:'Кофе',shield:'Налоги',heart:'Забота',wallet:'Кошелёк',refresh:'Кэшбэк',droplet:'Коммунальные услуги',leaf:'Природа',smoke:'Привычки',chart:'Проекты' },
    icon(name, className = '') {
        return `<svg class="ui-icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${this.paths[name] || this.paths.tag}</svg>`;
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
