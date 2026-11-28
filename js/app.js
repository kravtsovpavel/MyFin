// ========================================
// MyFin - Главное приложение
// ========================================

const App = {
    _modalCloseHandler: null,
    _modalEscHandler: null,
    _modalOnClose: null,

    /**
     * Инициализация приложения
     */
    async init() {
        console.log('MyFin initializing...');
        // Explicit actions keep HTML free of executable event attributes (CSP).
        document.addEventListener('click', (event) => {
            const target = event.target.closest('[data-action]');
            if (!target) return;
            const action = target.dataset.action;
            if (action === 'close-modal') this.closeModal();
            if (action === 'retry-route') Router.handleRoute();
            if (action === 'categories') { this.closeModal(); Router.navigate('categories'); }
            if (action === 'switch-period' && ['week','month','year'].includes(target.dataset.period)) window.switchPeriod(target.dataset.period);
            if (action === 'previous-period') window.navigatePeriodAndLoad(-1);
            if (action === 'next-period') window.navigatePeriodAndLoad(1);
        });
        document.addEventListener('keydown', event => {
            if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-action][role="link"]')) {
                event.preventDefault(); event.target.click();
            }
        });

        // Инициализация роутера
        Router.init();

        // Инициализация авторизации
        await Auth.init();
        
        // Инициализация страницы входа
        if (window.initLogin) {
            window.initLogin();
        }

        console.log('MyFin initialized');
    },

    /**
     * Показать экран входа
     */
    showLogin() {
        for (const canvas of document.querySelectorAll('canvas')) Chart.getChart(canvas)?.destroy();
        document.getElementById('main-content').replaceChildren();
        this.closeModal();
        Storage.clearMyFinCache();
        document.getElementById('login-screen').style.display = 'flex';
        document.getElementById('app').style.display = 'none';
        
        // Очищаем хэш
        window.location.hash = '';
    },

    /**
     * Показать приложение
     */
    showApp() {
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('app').style.display = 'flex';
        
        // Показываем имя или email пользователя
        const displayName = Auth.getDisplayName();
        const email = Auth.getEmail();
        const displayText = displayName || email || '';
        const userEmailEl = document.getElementById('user-email');
        if (userEmailEl) {
            userEmailEl.textContent = displayText;
        }

        // Если хэш пустой, перенаправляем на дашборд
        if (!window.location.hash) {
            window.location.hash = 'dashboard';
        } else {
            // Обрабатываем текущий маршрут
            Router.handleRoute();
        }
    },

    /**
     * Показать модальное окно
     * @param {string} content - HTML содержимое
     * @param {Function} onClose - callback при закрытии
     */
    showModal(content, onClose = null) {
        const overlay = document.getElementById('modal-overlay');
        const container = document.getElementById('modal-container');

        // Удаляем обработчики предыдущего модального окна, если оно было
        // закрыто кнопкой, а не кликом по фону или клавишей Escape.
        this._removeModalHandlers();
        this._modalOnClose = onClose;
        
        container.innerHTML = content;
        overlay.style.display = 'flex';
        document.getElementById('app').inert = true;
        document.body.classList.add('modal-open');
        this._previousFocus = document.activeElement;
        container.setAttribute('role', 'dialog');
        container.setAttribute('aria-modal', 'true');
        const heading = container.querySelector('.modal-title');
        if (heading) { heading.id = 'active-modal-title'; container.setAttribute('aria-labelledby', heading.id); }
        queueMicrotask(() => container.querySelector('input:not([type="hidden"]), button, select')?.focus());
        
        // Обработчик закрытия по клику на overlay
        const closeHandler = (e) => {
            if (e.target === overlay) {
                this.closeModal(true);
            }
        };

        this._modalCloseHandler = closeHandler;
        overlay.addEventListener('click', closeHandler);
        
        // Закрытие по ESC
        const escHandler = (e) => {
            if (e.key === 'Escape') {
                this.closeModal(true);
            }
            if (e.key === 'Tab') {
                const controls = [...container.querySelectorAll('button:not(:disabled),input:not([type="hidden"]):not(:disabled),select,textarea,a[href],[tabindex="0"]')].filter(el=>el.getClientRects().length);
                const first=controls[0], last=controls[controls.length-1];
                if (e.shiftKey && document.activeElement===first) {e.preventDefault();last?.focus();}
                else if (!e.shiftKey && document.activeElement===last) {e.preventDefault();first?.focus();}
            }
        };
        this._modalEscHandler = escHandler;
        document.addEventListener('keydown', escHandler);
    },

    _removeModalHandlers() {
        const overlay = document.getElementById('modal-overlay');
        if (this._modalCloseHandler && overlay) {
            overlay.removeEventListener('click', this._modalCloseHandler);
        }
        if (this._modalEscHandler) {
            document.removeEventListener('keydown', this._modalEscHandler);
        }
        this._modalCloseHandler = null;
        this._modalEscHandler = null;
    },

    /**
     * Закрыть модальное окно
     */
    closeModal(invokeCallback = false) {
        const overlay = document.getElementById('modal-overlay');
        const container = document.getElementById('modal-container');

        const onClose = invokeCallback ? this._modalOnClose : null;
        this._removeModalHandlers();
        this._modalOnClose = null;

        // Очищаем состояния всех календарей в модалке
        CustomDatePicker.destroy('transaction-date-picker');

        overlay.style.display = 'none';
        document.getElementById('app').inert = false;
        container.innerHTML = '';
        document.body.classList.remove('modal-open');
        this._previousFocus?.focus?.();

        if (onClose) onClose();
    },

    /**
     * Показать тост уведомление
     * @param {string} message - сообщение
     * @param {string} type - тип (success, error, warning)
     * @param {number} duration - длительность в мс
     */
    showToast(message, type = 'success', duration = 3000) {
        const container = document.getElementById('toast-container');
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        container.appendChild(toast);
        
        // Удаляем через указанное время
        setTimeout(() => {
            toast.style.animation = 'toast-in 0.3s ease-out reverse';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    /**
     * Показать уведомление о превышении бюджета
     * @param {number} percent - процент использования
     */
    showBudgetWarning(percent) {
        if (percent >= 100) {
            this.showToast(`⚠️ Бюджет превышен! Вы потратили ${Math.round(percent)}%`, 'error', 5000);
        } else if (percent >= 90) {
            this.showToast(`⚠️ Внимание! Вы потратили ${Math.round(percent)}% бюджета`, 'warning', 5000);
        }
    }
};

// Запуск приложения после загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
