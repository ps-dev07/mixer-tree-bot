"use strict";
function getTodayUTC() {
    return new Date().toISOString().split('T')[0];
}
function getUTCMinuteKey(date = new Date()) {
    // YYYY-MM-DDTHH:MM (UTC) - stable across locale/timezone.
    return date.toISOString().slice(0, 16);
}
function isDateInCurrentUTCMonth(dateString) {
    const now = new Date();
    const [year, month] = dateString.split('-');
    const currentYear = now.getUTCFullYear().toString();
    const currentMonth = String(now.getUTCMonth() + 1).padStart(2, '0');
    return year === currentYear && month === currentMonth;
}

module.exports = {
    getTodayUTC,
    getUTCMinuteKey,
    isDateInCurrentUTCMonth,
};
