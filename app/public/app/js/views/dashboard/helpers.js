/**
 * Funkcje pomocnicze widoku kalendarza: formatowanie czasu, święta, podsumowania.
 */
var polishHolidays = {};
var holidaysRequestedYears = {};
var vacationDays = {};
var markHolidaysFrame = null;

function scheduleMarkPublicHolidays() {
    if (markHolidaysFrame !== null) {
        return;
    }
    markHolidaysFrame = window.requestAnimationFrame(function () {
        markHolidaysFrame = null;
        markPublicHolidays();
    });
}

/**
 * Konwertuje datę na format YYYY-MM-DDTHH:mm w strefie Europe/Warsaw.
 */
function formatToWarsawTime(date = new Date()) {
    const d = Object.fromEntries(
        new Intl.DateTimeFormat('pl-PL', {
            timeZone: 'Europe/Warsaw',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', hour12: false
        }).formatToParts(new Date(date)).map(p => [p.type, p.value])
    );

    return `${d.year}-${d.month}-${d.day}T${d.hour}:${d.minute}`;
}

/**
 * Przesuwa datę w formacie YYYY-MM-DDTHH:mm o podaną liczbę dni (bez zmiany godziny).
 */
function shiftLocalDateTime(value, days) {
    const date = new Date(value);
    date.setDate(date.getDate() + days);
    const pad = (n) => String(n).padStart(2, '0');

    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
        + 'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

/**
 * Zwraca tekst komentarza (ADF z Jiry) jako zwykły tekst.
 */
function worklogMessage(worklog) {
    const content = (worklog && worklog.comment && worklog.comment.content) || [];

    return content.map(function (paragraph) {
        return (paragraph.content || []).map(function (node) {
            return node.text || '';
        }).join('');
    }).join('\n');
}

function formatMinutesToHours(totalMinutes) {
    var hours = Math.floor(totalMinutes / 60);
    var mins = totalMinutes % 60;

    return hours + 'h' + (mins > 0 ? ' ' + mins + 'm' : '');
}

function loadPublicHolidaysForRange(calendar) {
    var rangeStart = calendar.view.activeStart;
    var rangeEnd = calendar.view.activeEnd;

    for (var year = rangeStart.getFullYear(); year <= rangeEnd.getFullYear(); year++) {
        if (holidaysRequestedYears[year]) {
            continue;
        }
        holidaysRequestedYears[year] = true;
        $.getJSON('https://date.nager.at/api/v3/PublicHolidays/' + year + '/PL')
            .done(function (data) {
                $.each(data, function (i, holiday) {
                    polishHolidays[holiday.date] = holiday.localName || holiday.name;
                });
                markPublicHolidays();
                updateWorklogSummary(calendar);
            });
    }
}

/**
 * Pobiera urlopy (dni wolne) dla widocznego zakresu kalendarza.
 */
function loadVacationsForRange(calendar) {
    var url = $('#calendar').data('vacations-url');
    if (!url) {
        return;
    }
    var pad = function (n) { return ('0' + n).slice(-2); };
    var fmt = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

    $.getJSON(url, {start: fmt(calendar.view.activeStart), end: fmt(calendar.view.activeEnd)})
        .done(function (data) {
            $.each(data.vacations || [], function (i, v) {
                vacationDays[v.date] = true;
            });
            $.each(data.holidays || {}, function (date, name) {
                if (!polishHolidays[date]) {
                    polishHolidays[date] = name;
                }
            });
            markPublicHolidays();
            updateWorklogSummary(calendar);
        });
}

function markPublicHolidays() {
    $('#calendar .fc-holiday, #calendar .fc-vacation').removeClass('fc-holiday fc-vacation').removeAttr('title');
    $('#calendar .holiday-name, #calendar .holiday-art-overlay, #calendar .holiday-daygrid-graphic, #calendar .holiday-inline-icon, #calendar .holiday-list-badge').remove();
    $('#calendar .header_summary_time.day-off-name').removeClass('day-off-name').text('---');

    var days = {};
    $.each(vacationDays, function (date) {
        days[date] = {name: 'Urlop', cssClass: 'fc-vacation', isHoliday: false};
    });
    $.each(polishHolidays, function (date, name) {
        days[date] = {name: name, cssClass: 'fc-holiday', isHoliday: true};
    });

    $.each(days, function (date, day) {
        var name = day.name;
        var escapedName = $('<div/>').text(name).html();
        var iconUrl = null;
        if (day.isHoliday && typeof window.getHolidayGraphic === 'function') {
            iconUrl = window.getHolidayGraphic(date, name);
        } else if (!day.isHoliday && typeof window.getVacationGraphic === 'function') {
            iconUrl = window.getVacationGraphic(date);
        }
        var inlineIconHtml = iconUrl
            ? '<img class="holiday-inline-icon" src="' + iconUrl + '" alt="" aria-hidden="true">'
            : '';

        var cells = $('#calendar [data-date="' + date + '"]');
        cells.addClass(day.cssClass).attr('title', name);

        cells.filter('.fc-day').each(function () {
            var frame = $(this).find('.fc-daygrid-day-frame');
            if (frame.length && frame.find('.holiday-name').length === 0) {
                if (iconUrl) {
                    frame.append(
                        '<div class="holiday-daygrid-graphic" aria-hidden="true">'
                        + '<img class="holiday-daygrid-img" src="' + iconUrl + '" alt="">'
                        + '</div>'
                    );
                }
                frame.append('<div class="holiday-name">' + escapedName + '</div>');
            }
        });

        if (iconUrl) {
            cells.filter('.fc-timegrid-col').each(function () {
                var frame = $(this).find('.fc-timegrid-col-frame');
                if (frame.length && frame.find('.holiday-art-overlay').length === 0) {
                    frame.append(
                        '<div class="holiday-art-overlay" aria-hidden="true">'
                        + '<div class="holiday-art-card">'
                        + '<img class="holiday-art-img" src="' + iconUrl + '" alt="">'
                        + '<span class="holiday-art-label">' + escapedName + '</span>'
                        + '</div>'
                        + '</div>'
                    );
                }
            });
        }

        cells.filter('.fc-col-header-cell').each(function () {
            var summary = $(this).find('.header_summary_time');
            if (summary.text().trim() === '---') {
                summary.html(inlineIconHtml + escapedName).addClass('day-off-name');
            }
        });

        cells.filter('.fc-list-day').each(function () {
            var cushion = $(this).find('.fc-list-day-cushion');
            if (cushion.length && cushion.find('.holiday-list-badge').length === 0) {
                cushion.append('<span class="holiday-list-badge">' + inlineIconHtml + escapedName + '</span>');
            }
        });
    });
}

function updateWorklogSummary(calendar) {
    var summaryEl = document.getElementById('worklog-summary');
    if (!summaryEl) {
        var toolbar = document.querySelector('#calendar .fc-header-toolbar');
        if (!toolbar) {
            return;
        }
        summaryEl = document.createElement('div');
        summaryEl.id = 'worklog-summary';
        toolbar.after(summaryEl);
    }

    var rangeStart = calendar.view.currentStart;
    var rangeEnd = calendar.view.currentEnd;

    var workingDays = 0;
    for (var d = new Date(rangeStart); d < rangeEnd; d.setDate(d.getDate() + 1)) {
        var day = d.getDay();
        var dateStr = d.getFullYear() + '-'
            + ('0' + (d.getMonth() + 1)).slice(-2) + '-'
            + ('0' + d.getDate()).slice(-2);
        if (day !== 0 && day !== 6 && !polishHolidays[dateStr] && !vacationDays[dateStr]) {
            workingDays++;
        }
    }
    var requiredMinutes = workingDays * 8 * 60;

    var workedMinutes = 0;
    $.each(calendar.getEvents(), function (key, event) {
        if (event.start && event.end && event.start >= rangeStart && event.start < rangeEnd) {
            workedMinutes += Math.round(Math.abs(event.end - event.start) / (1000 * 60));
        }
    });

    var matches = workedMinutes === requiredMinutes;
    summaryEl.className = matches ? 'worklog-summary-ok' : 'worklog-summary-bad';
    summaryEl.innerHTML = '<i class="fas ' + (matches ? 'fa-check-circle' : 'fa-exclamation-circle') + '"></i> '
        + 'Czas pracy: <b>' + formatMinutesToHours(workedMinutes) + '</b>'
        + ' / <b>' + formatMinutesToHours(requiredMinutes) + '</b>';
}
