/**
 * Kalendarz czasu pracy (FullCalendar) oraz menu kontekstowe i akcje w modalach.
 */
var selectedEvent = null;

function showCustomMenu(x, y, info) {
    if (selectedEvent) {
        selectedEvent.el.classList.remove('fc-event-context-active');
    }

    selectedEvent = info;
    selectedEvent.el.classList.add('fc-event-context-active');

    let menu = document.getElementById('event-context-menu');
    if (!menu) {
        menu = document.createElement('div');
        menu.id = 'event-context-menu';
        menu.innerHTML = `
            <ul class="dropdown-menu" role="menu">
                <li>
                    <div class="dropdown-item" data-action="edit"><i class="fas fa-edit"></i> Edytuj czas pracy</div>
                    <div class="dropdown-item" data-action="copy" data-days="1"><i class="fas fa-copy"></i> Powiel czas pracy (kolejny dzień [+1d])</div>
                    <div class="dropdown-item" data-action="copy" data-days="7"><i class="fas fa-copy"></i> Powiel czas pracy (kolejny tydzień [+7d])</div>
                    <div class="dropdown-item" data-action="delete"><i class="fas fa-trash-alt"></i> Usuń czas pracy</div>
                    <div class="dropdown-divider"></div>
                    <div class="dropdown-item" data-action="show"><i class="fas fa-search"></i> Wyświetl szczegóły czasu pracy</div>
                    <div class="dropdown-divider"></div>
                    <div class="dropdown-item" data-action="jira"><i class="fas fa-fast-forward"></i> Przejdź do zadania JIRA</div>
                </li>
            </ul>`;
        document.body.appendChild(menu);

        menu.addEventListener('click', function (e) {
            const item = e.target.closest('[data-action]');
            menu.style.display = 'none';
            if (!item || !selectedEvent) {
                return;
            }

            const event = selectedEvent.event;
            const props = event.extendedProps;
            const calendar = selectedEvent.view.calendar;

            switch (item.dataset.action) {
                case 'edit':
                    openEditForm(event);
                    break;
                case 'show':
                    openShowForm(event);
                    break;
                case 'copy':
                    copyWorklog(props.issue.key, formatToWarsawTime(event.start), props.worklog.timeSpent, worklogMessage(props.worklog), parseInt(item.dataset.days, 10), function () {
                        calendar.refetchEvents();
                    });
                    break;
                case 'delete':
                    deleteWorklog(props.issue.key, props.worklog.id, function () {
                        calendar.refetchEvents();
                    });
                    break;
                case 'jira':
                    window.open(jiraIssueUrl(props.issue.key), '_blank');
                    break;
            }
        });
    }

    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    menu.style.display = 'block';

    document.addEventListener('click', function hideMenu() {
        menu.style.display = 'none';
        if (selectedEvent) {
            selectedEvent.el.classList.remove('fc-event-context-active');
        }
    }, {once: true});
}

document.addEventListener('DOMContentLoaded', function () {
    var calendarEl = document.getElementById('calendar');
    var loadingEl = document.getElementById('loading');

    var calendar = new FullCalendar.Calendar(calendarEl, {
        initialView: 'timeGridWeek',
        allDaySlot: false,
        timeZone: 'local',
        locale: 'pl',
        themeSystem: 'bootstrap5',
        editable: true,
        droppable: true,
        selectable: true,
        headerToolbar: {
            left: 'prev,next today',
            center: 'title',
            right: 'timeGridWeek,timeGridDay,listMonth exportCsvBtn'
        },
        firstDay: 1,
        weekNumbers: true,
        dayMaxEvents: true,
        slotMinTime: '06:00:00',
        slotMaxTime: '23:50:00',
        contentHeight: 'auto',
        buttonText: {
            today: 'Dzisiaj',
            month: 'Miesiąc',
            day: 'Dzień',
            week: 'Tydzień'
        },
        customButtons: {
            exportCsvBtn: {
                text: 'Generuj raport',
                click: function () {
                    openReportForm(calendar.view.activeStart, calendar.view.activeEnd);
                }
            }
        },
        eventSources: [{
            url: Endpoints.events,
            method: 'POST',
            extraParams: {filters: JSON.stringify({})},
            failure: function (error) {
                appNotifyDanger('Wystąpił błąd!', 'Nie udało się pobrać czasów pracy z Jiry.');
            }
        }],
        loading: function (isLoading) {
            var overlay = document.querySelector('.loader-overlay');
            loadingEl.style.display = isLoading ? 'block' : 'none';
            if (overlay) {
                overlay.style.display = isLoading ? 'block' : 'none';
            }
        },
        dayHeaderDidMount: function (info) {
            const dateStr = formatToWarsawTime(info.date).substring(0, 10);
            info.el.innerHTML = '<div>' + info.text + '</div>'
                + '<div class="header_summary_time header_summary_time_' + dateStr + '">---</div>';
            scheduleMarkPublicHolidays();
        },
        dayCellDidMount: function () {
            scheduleMarkPublicHolidays();
        },
        eventsSet: function () {
            $('.header_summary_time').removeClass('day-off-name').html('---');
            let times = {};
            $.each(calendar.getEvents(), function (key, event) {
                if (event.start && event.end) {
                    const day = event.start.toISOString().substring(0, 10);
                    times[day] = (times[day] || 0) + Math.abs(event.end - event.start) / (1000 * 60);
                }
            });

            $.each(times, function (day, dayTime) {
                let hours = Math.floor(dayTime / 60);
                let mins = dayTime % 60;
                $('.header_summary_time_' + day).html(hours + 'h ' + (mins > 0 ? mins + 'm' : ''));
            });

            markPublicHolidays();
            scheduleMarkPublicHolidays();
            updateWorklogSummary(calendar);
        },
        datesSet: function () {
            loadPublicHolidaysForRange(calendar);
            loadVacationsForRange(calendar);
            markPublicHolidays();
            scheduleMarkPublicHolidays();
            updateWorklogSummary(calendar);
        },
        select: function (info) {
            openAddForm(info.startStr, info.endStr);
        },
        eventDrop: function (info) {
            moveWorklog(info, 'Pomyślnie przeniesiono event!', 'Event został przeniesiony.');
        },
        eventResize: function (info) {
            moveWorklog(info, 'Pomyślnie zaktualizowano czas pracy!', 'Czas pracy został zaktualizowany.');
        },
        eventContent: function (info) {
            const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
            }[c]));
            let title = esc(info.event.title);
            let icon = esc(info.event.extendedProps.icon);
            let desc = esc(info.event.extendedProps.description);
            let timeInterval = esc(info.event.extendedProps.timeInterval);
            if (info.view.type != 'dayGridMonth') {
                return {
                    html: `<div class="calendar-event" title="${title} - ${desc}"><img class="issue-item-avatar" src="${icon}"/><b>${title}</b> <span class="badge text-bg-secondary rounded-pill spent-time">${timeInterval}</span><br/><div class="event-desc">${desc}</div></div>`
                };
            }

            return {
                html: `<div title="${info.event.start} - ${info.event.end} ${title} - ${desc}"><b><img class="issue-item-avatar" src="${icon}"/>${title}</b> <span class="badge text-bg-secondary rounded-pill">${timeInterval}</span></div>`
            };
        },
        eventDidMount: function (info) {
            info.el.addEventListener('contextmenu', function (e) {
                e.preventDefault();
                showCustomMenu(e.pageX, e.pageY, info);
            });
        },
        eventClick: function (info) {
            openEditForm(info.event);
        },
    });

    calendar.render();

    // Po zapisie / dodaniu formularza w modalu odśwież kalendarz.
    $('#editEventModal').on('app:form-success', 'form', function () {
        $('#editEventModal').modal('hide');
        appNotifySuccess('Pomyślnie zapisano zmiany!', 'Czas pracy został zaktualizowany.');
        calendar.refetchEvents();
    });

    $('#addEventModal').on('app:form-success', 'form', function () {
        $('#addEventModal').modal('hide');
        appNotifySuccess('Pomyślnie dodano czas pracy!', 'Czas pracy został dodany!');
        calendar.refetchEvents();
    });

    $('#reportGenerateModal').on('app:form-success', 'form', function (event, response) {
        $('#reportGenerateModal').modal('hide');
        window.open(response.url, '_blank');
        appNotifySuccess('Pomyślnie wygenerowano raport!', 'Raport został wygenerowany!');
    });

    // Akcje w stopce modala edycji operują na wartościach z formularza.
    function editFormValue(field) {
        return $('#editEventModal form').find('[name="worklog_edit[' + field + ']"]').val();
    }

    $('#confirmDelete').on('click', function () {
        deleteWorklog(editFormValue('issueKey'), editFormValue('worklogId'), function () {
            $('#editEventModal').modal('hide');
            calendar.refetchEvents();
        });
    });

    $('#goToJiraIssue').on('click', function () {
        window.open(jiraIssueUrl(editFormValue('issueKey')), '_blank');
    });

    $('#copyToNextDay').on('click', function () {
        copyWorklog(editFormValue('issueKey'), editFormValue('start'), editFormValue('timeSpent'), editFormValue('message'), 1, function () {
            $('#editEventModal').modal('hide');
            calendar.refetchEvents();
        });
    });
});
