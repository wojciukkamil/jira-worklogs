$(function () {
    const $table = $('#commentTemplateTable');
    const $modal = $('#commentTemplateModal');

    let dt;

    function initDataTable() {
        dt = $('#commentTemplateDataTable').DataTable({
            serverSide: true,
            processing: true,
            searchDelay: 400,
            ajax: $table.data('table-url'),
            pageLength: 10,
            lengthMenu: [10, 25, 50, 100],
            order: [[0, 'asc']],
            orderCellsTop: true,
            dom: "<'row align-items-center mb-2'<'col-sm-6'l><'col-sm-6 d-flex justify-content-end'f>>" +
                "<'row'<'col-12'tr>>" +
                "<'row align-items-center'<'col-sm-5'i><'col-sm-7 d-flex justify-content-end'p>>",
            initComplete: function () {
                const $wrapper = $(this.api().table().container());
                $wrapper.find('.dataTables_length select')
                    .removeClass('custom-select custom-select-sm')
                    .addClass('form-select form-select-sm d-inline-block mx-1')
                    .css({ width: '90px', paddingRight: '2.25rem', backgroundPosition: 'right .75rem center' });
                $wrapper.find('.dataTables_filter label').addClass('d-flex align-items-center mb-0');
                $wrapper.find('.dataTables_filter input')
                    .removeClass('form-control-sm')
                    .addClass('form-control form-control-sm ms-2 w-auto');
            },
            columns: [
                { data: 'key', render: (v) => $('<b>').text(v).prop('outerHTML') },
                { data: 'message', render: $.fn.dataTable.render.text() },
                { data: 'createdAt' },
                { data: 'updatedAt' },
                {
                    data: 'editUrl',
                    orderable: false,
                    searchable: false,
                    className: 'text-end',
                    render: (url) => $('<button type="button" class="btn btn-primary btn-sm comment-template-edit">Edytuj</button>').attr('data-url', url).prop('outerHTML'),
                },
            ],
            language: {
                search: 'Szukaj:',
                lengthMenu: 'Pokaż _MENU_ wpisów',
                info: 'Wpisy _START_–_END_ z _TOTAL_',
                infoEmpty: 'Brak wpisów',
                infoFiltered: '(z _MAX_ wszystkich)',
                zeroRecords: 'Brak pasujących szablonów',
                emptyTable: 'Brak szablonów',
                paginate: { first: '«', previous: '‹', next: '›', last: '»' },
            },
        });

        let timer;
        $('[data-filter-column]').on('input', function () {
            const input = this;
            clearTimeout(timer);
            timer = setTimeout(() => {
                const column = dt.column($(input).data('filter-column'));
                if (column.search() !== input.value) column.search(input.value).draw();
            }, 400);
        });

        $('#commentTemplateFiltersClear').on('click', function () {
            $('[data-filter-column]').val('');
            dt.columns().search('').draw();
        });
    }

    initDataTable();

    $table.on('click', '.comment-template-edit', function () {
        AppForm.openModal('#commentTemplateModal', $(this).data('url'));
    });

    $modal.on('app:form-success', 'form', function () {
        $modal.modal('hide');
        appNotifySuccess('Pomyślnie zapisano szablon!', 'Szablon został zapisany.');
        dt.ajax.reload(null, false);
    });
});
