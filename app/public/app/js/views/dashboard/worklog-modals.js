/**
 * Operacje na czasach pracy wywoływane z kalendarza i okien modalnych (przez JiraController / WorklogFormController).
 */
var Endpoints = {
    events: '/jira/events',
    createWorklog: '/jira/worklogs',
    worklog: function (issueKey, worklogId) {
        return '/jira/worklogs/' + encodeURIComponent(issueKey) + '/' + encodeURIComponent(worklogId);
    },
    formAdd: '/worklogs/form/add',
    formEdit: '/worklogs/form/edit',
    formShow: '/worklogs/form/show',
    reportForm: '/report/form',
};

function jiraIssueUrl(issueKey) {
    return String($('#calendar').data('jiraUrl')).replace(/\/$/, '') + '/browse/' + encodeURIComponent(issueKey);
}

function worklogQuery(event) {
    const props = event.extendedProps;

    return {
        issueKey: props.issue.key,
        summary: props.issue.fields.summary,
        worklogId: props.worklog.id,
        started: props.worklog.started,
        timeSpentSeconds: props.worklog.timeSpentSeconds,
        message: worklogMessage(props.worklog),
    };
}

function openEditForm(event) {
    AppForm.openModal('#editEventModal', Endpoints.formEdit, {data: worklogQuery(event)});
}

function openShowForm(event) {
    AppForm.openModal('#showEventModal', Endpoints.formShow, {data: worklogQuery(event)});
}

function openAddForm(startStr, endStr) {
    AppForm.openModal('#addEventModal', Endpoints.formAdd, {data: {start: startStr, end: endStr}});
}

function openReportForm(startDate, endDate) {
    AppForm.openModal('#reportGenerateModal', Endpoints.reportForm, {
        data: {
            startDate: startDate.toISOString().substring(0, 10),
            endDate: endDate.toISOString().substring(0, 10),
        },
    });
}

function createWorklog(data, onSuccess) {
    return $.ajax({url: Endpoints.createWorklog, type: 'POST', data: data})
        .done(onSuccess)
        .fail(function (xhr) {
            const errors = xhr.responseJSON && xhr.responseJSON.errors;
            const messages = errors ? [].concat.apply([], Object.values(errors)).join(' ') : null;
            appNotifyDanger('Wystąpił błąd!', messages || appErrorMessage(xhr, 'Nie udało się dodać czasu pracy.'));
        });
}

/**
 * Kopiuje czas pracy z przesunięciem o podaną liczbę dni.
 */
function copyWorklog(issueKey, start, timeSpent, message, days, onSuccess) {
    return createWorklog({
        worklog_add: {
            issueKey: issueKey,
            start: shiftLocalDateTime(start, days),
            timeSpent: timeSpent,
            message: message,
        },
    }, function () {
        appNotifySuccess('Czas pracy został skopiowany!', 'Utworzono analogiczny czas pracy (+' + days + 'd).');
        onSuccess();
    });
}

function deleteWorklog(issueKey, worklogId, onSuccess) {
    appConfirm('Czy chcesz usunąć czas pracy?', 'Operacja jest nieodwracalna!').then(function (confirmed) {
        if (!confirmed) {
            appNotifyInfo('Anulowano usunięcie czasu pracy!', 'Czas pracy nie został usunięty.');
            return;
        }

        $.ajax({url: Endpoints.worklog(issueKey, worklogId), type: 'DELETE'})
            .done(function () {
                appNotifySuccess('Pomyślnie usunięto czas pracy!', 'Czas pracy został usunięty.');
                onSuccess();
            })
            .fail(function (xhr) {
                appNotifyDanger('Wystąpił błąd!', appErrorMessage(xhr, 'Nie udało się usunąć czasu pracy.'));
            });
    });
}

function moveWorklog(info, successTitle, successMessage) {
    const props = info.event.extendedProps;

    $.ajax({
        url: Endpoints.worklog(props.issue.key, props.worklog.id) + '/move',
        type: 'POST',
        data: {
            worklog_move: {
                start: formatToWarsawTime(info.event.start),
                end: formatToWarsawTime(info.event.end),
            },
        },
    }).done(function () {
        appNotifySuccess(successTitle, successMessage);
        info.view.calendar.refetchEvents();
    }).fail(function (xhr) {
        info.revert();
        appNotifyDanger('Wystąpił błąd!', appErrorMessage(xhr, 'Nie udało się zmienić terminu czasu pracy.'));
    });
}
