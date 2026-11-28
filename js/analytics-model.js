// Pure aggregation shared by the annual chart and the twelve-month table.
const AnalyticsModel = {
    months(transactions, year, today = new Date()) {
        const rows = Array.from({ length:12 }, (_,index)=>({ month:index+1,income:0,expense:0,count:0 }));
        for (const t of transactions) {
            if (!String(t.transaction_date).startsWith(`${year}-`)) continue;
            const row = rows[Number(t.transaction_date.slice(5,7))-1];
            if (!row || !['income','expense'].includes(t.type)) continue;
            row[t.type] += Math.round(Number(t.amount)*100);
            row.count++;
        }
        return rows.map(row=>({ ...row,
            income:row.income/100, expense:row.expense/100, balance:(row.income-row.expense)/100,
            future:new Date(year,row.month-1,1) > today && !row.count
        }));
    },
    days(transactions, startDate, endDate, today = new Date()) {
        const values = new Map();
        for (const t of transactions) {
            const value = values.get(t.transaction_date) || {income:0,expense:0};
            if (['income','expense'].includes(t.type)) value[t.type] += Math.round(Number(t.amount)*100);
            values.set(t.transaction_date,value);
        }
        const rows = [];
        for (let d=Utils.parseDate(startDate), end=Utils.parseDate(endDate); d<=end; d.setDate(d.getDate()+1)) {
            const key = Utils.formatDateForInput(d), value=values.get(key);
            rows.push({ date:key, label:String(d.getDate()), income:value ? value.income/100:0, expense:value ? value.expense/100:0, future:key>Utils.formatDateForInput(today)&&!value });
        }
        return rows;
    }
};
