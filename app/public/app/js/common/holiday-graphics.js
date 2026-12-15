/**
 * Mapuje polskie święta ustawowo wolne od pracy na tematyczne grafiki SVG.
 */
window.getHolidayGraphic = function (dateStr, name) {
    const basePath = '/app/images/holidays/';
    const monthDay = typeof dateStr === 'string' && dateStr.length >= 10 ? dateStr.substring(5, 10) : '';

    const fixedByDate = {
        '01-01': 'new-year.svg',
        '01-06': 'epiphany.svg',
        '05-01': 'labor-day.svg',
        '05-03': 'constitution-day.svg',
        '08-15': 'assumption.svg',
        '11-01': 'all-saints.svg',
        '11-11': 'independence-day.svg',
        '12-24': 'christmas-eve.svg',
        '12-25': 'christmas.svg',
        '12-26': 'boxing-day.svg',
    };

    if (fixedByDate[monthDay]) {
        return basePath + fixedByDate[monthDay];
    }

    const normalized = String(name || '').toLowerCase();

    if (normalized.includes('poniedziałek') || normalized.includes('easter monday') || normalized.includes('śmigus')) {
        return basePath + 'easter-monday.svg';
    }
    if (normalized.includes('wielkanoc') || normalized.includes('easter')) {
        return basePath + 'easter.svg';
    }
    if (
        normalized.includes('zielone')
        || normalized.includes('zesłanie')
        || normalized.includes('ducha')
        || normalized.includes('pentecost')
        || normalized.includes('whit')
    ) {
        return basePath + 'pentecost.svg';
    }
    if (normalized.includes('boże ciało') || normalized.includes('corpus christi')) {
        return basePath + 'corpus-christi.svg';
    }
    if (normalized.includes('wigilia') || normalized.includes('christmas eve')) {
        return basePath + 'christmas-eve.svg';
    }
    if (normalized.includes('drugi dzień') || normalized.includes('st. stephen') || normalized.includes('boxing')) {
        return basePath + 'boxing-day.svg';
    }
    if (normalized.includes('boże narodzenie') || normalized.includes('christmas')) {
        return basePath + 'christmas.svg';
    }

    return basePath + 'default-holiday.svg';
};
