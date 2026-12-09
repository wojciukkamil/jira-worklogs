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

        dt.columns().every(function (i) {
            $('thead tr.filters th', dt.table().container()).eq(i).find('input').on('keyup change clear', (e) => {
                if (this.search() !== e.target.value) this.search(e.target.value).draw();
            });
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
