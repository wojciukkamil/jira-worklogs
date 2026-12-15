$(function () {
    const el = document.getElementById('vacationCalendar');
    const $modal = $('#vacationModal');
    const urls = {data: el.dataset.dataUrl, add: el.dataset.newUrl, remove: el.dataset.deleteUrl};

    let vacations = {};
    let holidays = {};
    const selected = new Set();

    function markDays() {
        $('#vacationCalendar .fc-daygrid-day').each(function () {
            const $cell = $(this);
            const date = $cell.data('date');
            const frame = $cell.find('.fc-daygrid-day-frame');

            $cell.removeClass('fc-vacation fc-holiday fc-selected-day');
            frame.find('.holiday-name, .holiday-daygrid-graphic').remove();

            if (holidays[date]) {
                $cell.addClass('fc-holiday');
                if (typeof window.getHolidayGraphic === 'function') {
                    frame.append(
                        $('<div class="holiday-daygrid-graphic" aria-hidden="true">').append(
                            $('<img class="holiday-daygrid-img" alt="">').attr('src', window.getHolidayGraphic(date, holidays[date]))
                        )
                    );
                }
                frame.append($('<div class="holiday-name">').text(holidays[date]));
            } else if (vacations[date]) {
                $cell.addClass('fc-vacation');
                if (typeof window.getVacationGraphic === 'function') {
                    frame.append(
                        $('<div class="holiday-daygrid-graphic" aria-hidden="true">').append(
                            $('<img class="holiday-daygrid-img" alt="">').attr('src', window.getVacationGraphic(date))
                        )
                    );
                }
                frame.append($('<div class="holiday-name">').text('Urlop'));
            }
            if (selected.has(date)) {
                $cell.addClass('fc-selected-day');
            }
        });
    }

    function updateButtons() {
        const dates = Array.from(selected);
        const existing = dates.filter((d) => vacations[d]);
        $('#vacationAdd').prop('disabled', dates.length === 0 || existing.length === dates.length);
        $('#vacationEdit').prop('disabled', !(dates.length === 1 && existing.length === 1));
        $('#vacationDelete').prop('disabled', existing.length === 0);
        $('#vacationClear').prop('disabled', dates.length === 0);
    }

    function load() {
        const view = calendar.view;
        const pad = (n) => String(n).padStart(2, '0');
        const fmt = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
        $.getJSON(urls.data, {start: fmt(view.activeStart), end: fmt(view.activeEnd)}).done(function (response) {
            vacations = {};
            $.each(response.vacations, function (i, v) {
                vacations[v.date] = v;
            });
            holidays = response.holidays || {};
            markDays();
            updateButtons();
        }).fail(function () {
            appNotifyDanger('Wystąpił błąd!', 'Nie udało się pobrać urlopów.');
        });
    }

    const calendar = new FullCalendar.Calendar(el, {
        initialView: 'dayGridMonth',
        locale: 'pl',
        firstDay: 1,
        height: 'auto',
        headerToolbar: {left: 'prev,next today', center: 'title', right: ''},
        buttonText: {today: 'Dzisiaj'},
        dayCellDidMount: markDays,
        datesSet: load,
        dateClick: function (info) {
            if (selected.has(info.dateStr)) {
                selected.delete(info.dateStr);
            } else {
                selected.add(info.dateStr);
            }
            markDays();
            updateButtons();
        },
    });
    calendar.render();

    function selectedDates(onlyExisting) {
        return Array.from(selected).filter((d) => !onlyExisting || vacations[d]).sort();
    }

    $('#vacationAdd').on('click', function () {
        const dates = selectedDates(false).filter((d) => !vacations[d]);
        AppForm.openModal('#vacationModal', urls.add, {data: {dates: dates.join(',')}});
    });

    $('#vacationDelete').on('click', function () {
        AppForm.openModal('#vacationModal', urls.remove, {data: {dates: selectedDates(true).join(',')}});
    });

    $('#vacationEdit').on('click', function () {
        AppForm.openModal('#vacationModal', vacations[selectedDates(true)[0]].editUrl);
    });

    $('#vacationClear').on('click', function () {
        selected.clear();
        markDays();
        updateButtons();
    });

    $modal.on('app:form-success', 'form', function () {
        $modal.modal('hide');
        selected.clear();
        appNotifySuccess('Pomyślnie zapisano urlop!', 'Zmiany zostały zapisane.');
        load();
    });
});
