// ========================================
// MyFin - API для работы с Supabase
// ========================================

const API = {
    transactionPayload(data) {
        const amount=Number(data.amount);
        if(!Number.isFinite(amount)||amount<=0||amount>9999999999.99)throw new Error('Некорректная сумма');
        if(!['income','expense'].includes(data.type))throw new Error('Некорректный тип');
        const date=data.transaction_date||'';
        const parsed=new Date(`${date}T12:00:00Z`);
        if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date)throw new Error('Некорректная дата');
        if(data.comment && (typeof data.comment!=='string'||data.comment.length>200))throw new Error('Слишком длинный комментарий');
        return {amount,type:data.type,category_id:data.category_id||null,transaction_date:data.transaction_date,comment:data.comment||null};
    },

    async readTransactions(userId, filters = {}, limit = Infinity) {
    const rows=[];
    const batchSize=1000;
    for(let offset=0;offset<limit;offset+=batchSize){
        let query=db.from('transactions').select('*, category:categories(id,name,emoji,type)').eq('user_id',userId);
        if(filters.type)query=query.eq('type',filters.type);
        if(filters.categoryId)query=query.eq('category_id',filters.categoryId);
        if(filters.dateFrom)query=query.gte('transaction_date',filters.dateFrom);
        if(filters.dateTo)query=query.lte('transaction_date',filters.dateTo);
        if(filters.search)query=query.ilike('comment',`%${filters.search.replace(/[\\%_]/g, char=>'\\'+char)}%`);
        const take=Math.min(batchSize,limit-offset);
        const {data,error}=await query.order('transaction_date',{ascending:false}).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+take-1);
        if(error)throw error;
        rows.push(...(data||[]));
        if(!data||data.length<take)break;
    }
    return rows;
},

    /**
     * Получить текущую сессию
     */
    async getSession() {
        const { data: { session }, error } = await db.auth.getSession();
        if (error) throw error;
        return session;
    },

    /**
     * Войти через Google OAuth
     */
    async signInWithGoogle() {
        const { data, error } = await db.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.origin + window.location.pathname
            }
        });
        if (error) throw error;
        return data;
    },

    /**
     * Выйти из системы
     */
    async signOut() {
        const { error } = await db.auth.signOut();
        if (error) throw error;
    },

    /**
     * Получить профиль пользователя
     */
    async getProfile(userId) {
        const { data, error } = await db
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();
        
        if (error) throw error;
        return data;
    },

    /**
     * Получить профиль или создать его, если серверный триггер не сработал.
     * Это позволяет новым OAuth-пользователям начать работу без ручной
     * подготовки записи в profiles.
     */
    async getOrCreateProfile(user) {
        const { data: existingProfile, error: selectError } = await db
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();

        if (selectError) throw selectError;
        if (existingProfile) return existingProfile;

        const email = user.email || user.user_metadata?.email;
        if (!email) {
            throw new Error('Не удалось получить email пользователя');
        }

        const { data: createdProfile, error: insertError } = await db
            .from('profiles')
            .upsert({ id: user.id, email }, { onConflict: 'id' })
            .select()
            .single();

        if (insertError) throw insertError;
        return createdProfile;
    },

    /**
     * Обновить профиль пользователя
     */
    async updateProfile(userId, updates) {
        updates = Object.fromEntries(Object.entries(updates).filter(([key])=>['display_name','currency','week_start','monthly_budget'].includes(key)));
        if (updates.display_name && updates.display_name.length>50) throw new Error('Слишком длинное имя');
        if (updates.currency && !APP_CONFIG.CURRENCIES.some(c=>c.code===updates.currency)) throw new Error('Некорректная валюта');
        if (updates.week_start && !['monday','sunday'].includes(updates.week_start)) throw new Error('Некорректный день недели');
        if (updates.monthly_budget != null && (!Number.isFinite(updates.monthly_budget) || updates.monthly_budget < 0 || updates.monthly_budget>9999999999.99)) throw new Error('Некорректный бюджет');
        const { data, error } = await db
            .from('profiles')
            .update(updates)
            .eq('id', userId)
            .select()
            .single();
        
        if (error) throw error;
        return data;
    },

    /**
     * Получить все категории пользователя
     */
    async getCategories(userId) {
        const { data, error } = await db
            .from('categories')
            .select('*')
            .eq('user_id', userId)
            .order('name');
        
        if (error) throw error;
        return data || [];
    },

    /**
     * Получить категории по типу
     */
    async getCategoriesByType(userId, type) {
        const { data, error } = await db
            .from('categories')
            .select('*')
            .eq('user_id', userId)
            .eq('type', type)
            .order('name');
        
        if (error) throw error;
        return data || [];
    },

    /**
     * Создать категорию
     */
    async createCategory(userId, name, emoji, type) {
        if (!name?.trim() || name.length>50 || !['income','expense'].includes(type)) throw new Error('Некорректная категория');
        const { data, error } = await db
            .from('categories')
            .insert({
                user_id: userId,
                name,
                emoji: emoji || '📁',
                type
            })
            .select()
            .single();
        
        if (error) throw error;
        return data;
    },

    /**
     * Обновить категорию
     */
    async updateCategory(categoryId, updates) {
        updates = Object.fromEntries(Object.entries(updates).filter(([key])=>['name','emoji'].includes(key)));
        if (updates.name !== undefined && (!updates.name.trim() || updates.name.length>50)) throw new Error('Некорректное название');
        const { data, error } = await db
            .from('categories')
            .update(updates)
            .eq('id', categoryId)
            .select()
            .single();
        
        if (error) throw error;
        return data;
    },

    /**
     * Удалить категорию
     */
    async deleteCategory(categoryId) {
        const { error } = await db
            .from('categories')
            .delete()
            .eq('id', categoryId);
        
        if (error) throw error;
    },

    /**
     * Получить количество категорий по типу
     */
    async getCategoryCount(userId, type) {
        const { count, error } = await db
            .from('categories')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('type', type);
        
        if (error) throw error;
        return count || 0;
    },

    /**
     * Проверить, есть ли транзакции у категории
     * @param {string} userId - ID пользователя
     * @param {string} categoryId - ID категории
     * @returns {boolean}
     */
    async hasTransactionsForCategory(userId, categoryId) {
        
        const { count, error } = await db
            .from('transactions')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('category_id', categoryId);

        if (error) {
            console.error('Error checking transactions:', error);
            throw error;
        }

        return (count || 0) > 0;
    },

    /**
     * Получить все транзакции пользователя
     */
    async getTransactions(userId,limit=Infinity){return this.readTransactions(userId,{},limit);},

    /**
     * Получить транзакции с пагинацией и фильтрами
     */
    async getTransactionsPaginated(userId, options = {}) {
        const {
            page = 1,
            perPage = APP_CONFIG.TRANSACTIONS_PER_PAGE,
            type = null,
            categoryId = null,
            dateFrom = null,
            dateTo = null,
            search = null
        } = options;

        let query = db
            .from('transactions')
            .select(`
                *,
                category:categories (
                    id,
                    name,
                    emoji,
                    type
                )
            `, { count: 'exact' })
            .eq('user_id', userId);

        if (type) {
            query = query.eq('type', type);
        }

        if (categoryId) {
            query = query.eq('category_id', categoryId);
        }

        if (dateFrom) {
            query = query.gte('transaction_date', dateFrom);
        }

        if (dateTo) {
            query = query.lte('transaction_date', dateTo);
        }

        if(search)query=query.ilike('comment',`%${search.replace(/[\\%_]/g, char=>'\\'+char)}%`);
        const offset = (Math.max(1,page) - 1) * perPage;
        const { data, count, error } = await query
            .order('transaction_date', { ascending: false })
            .order('created_at', { ascending: false })
            .order('id', { ascending: false })
            .range(offset, offset + perPage - 1);

        if (error) throw error;
        return {
            data: data || [],
            total: count || 0
        };
    },

    /**
     * Получить транзакции за период
     */
    async getTransactionsByPeriod(userId,startDate,endDate){return this.readTransactions(userId,{dateFrom:startDate,dateTo:endDate});},

    /**
     * Получить транзакции по дням для графика
     */
    async getTransactionsByDay(userId, startDate, endDate) {
        const transactions = await this.getTransactionsByPeriod(userId, startDate, endDate);
        
        // Группировка по дням
        const byDay = {};
        transactions.forEach(t => {
            const date = t.transaction_date;
            if (!byDay[date]) {
                byDay[date] = { income: 0, expense: 0, transactions: [] };
            }
            if (t.type === TRANSACTION_TYPE.INCOME) {
                byDay[date].income += parseFloat(t.amount);
            } else {
                byDay[date].expense += parseFloat(t.amount);
            }
            byDay[date].transactions.push(t);
        });

        return byDay;
    },

    /**
     * Создать транзакцию
     */
    async createTransaction(userId, transactionData) {
        const { data, error } = await db
            .from('transactions')
            .insert({
                ...this.transactionPayload(transactionData),
                user_id: userId
            })
            .select(`
                *,
                category:categories (
                    id,
                    name,
                    emoji,
                    type
                )
            `)
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Обновить транзакцию
     */
    async updateTransaction(transactionId, updates) {
        updates = this.transactionPayload(updates);
        const { data, error } = await db
            .from('transactions')
            .update(updates)
            .eq('id', transactionId)
            .select(`
                *,
                category:categories (
                    id,
                    name,
                    emoji,
                    type
                )
            `)
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Удалить транзакцию
     */
    async deleteTransaction(transactionId) {
        const { error } = await db
            .from('transactions')
            .delete()
            .eq('id', transactionId);

        if (error) throw error;
    },

    /**
     * Получить статистику за месяц
     */
    async getMonthlyStats(userId, year, month) {
        const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
        const lastDay = new Date(year, month, 0).getDate();
        const endDate = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;

        const transactions = await this.getTransactionsByPeriod(userId, startDate, endDate);

        const stats = {
            income: 0,
            expense: 0,
            balance: 0,
            byCategory: {}
        };

        transactions.forEach(t => {
            const amount = Math.round(Number(t.amount)*100);
            if (t.type === TRANSACTION_TYPE.INCOME) {
                stats.income += amount;
            } else {
                stats.expense += amount;
            }

            // Группировка по категориям (включая "Без категории")
            // Для транзакций без категории создаём отдельную запись для каждого типа
            const categoryId = t.category_id || `no-category-${t.type}`;
            if (!stats.byCategory[categoryId]) {
                stats.byCategory[categoryId] = {
                    id: categoryId,
                    name: t.category?.name || 'Без категории',
                    emoji: t.category?.emoji || '📁',
                    type: t.type,
                    amount: 0
                };
            }
            stats.byCategory[categoryId].amount += amount;
        });

        stats.balance = (stats.income - stats.expense)/100;
        stats.income/=100;stats.expense/=100;
        Object.values(stats.byCategory).forEach(category=>category.amount/=100);

        return stats;
    },

    /**
     * Получить статистику за предыдущий месяц
     */
    async getPreviousMonthStats(userId, year, month) {
        let prevYear = year;
        let prevMonth = month - 1;

        if (prevMonth === 0) {
            prevMonth = 12;
            prevYear = year - 1;
        }

        return this.getMonthlyStats(userId, prevYear, prevMonth);
    },

    /**
     * Удалить все данные пользователя
     */
    async deleteAllUserData(userId) {
        // Удаляем все транзакции
        const { error: transactionsError } = await db
            .from('transactions')
            .delete()
            .eq('user_id', userId);

        if (transactionsError) throw transactionsError;

        // Удаляем все категории
        const { error: categoriesError } = await db
            .from('categories')
            .delete()
            .eq('user_id', userId);

        if (categoriesError) throw categoriesError;

        // Сбрасываем бюджет в профиле
        const { error: profileError } = await db
            .from('profiles')
            .update({ monthly_budget: null })
            .eq('id', userId);

        if (profileError) throw profileError;
    },

    /**
     * Экспорт всех транзакций пользователя
     */
    async exportAllTransactions(userId){return this.readTransactions(userId);},

    /**
     * Экспорт транзакций с фильтрами
     */
    async exportFilteredTransactions(userId,filters){return this.readTransactions(userId,filters);},

};
