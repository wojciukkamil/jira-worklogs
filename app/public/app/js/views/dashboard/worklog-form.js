/**
 * Zachowanie formularzy czasu pracy w modalach: lista szablonów opisów i wyszukiwanie zadań (select2).
 */
$(function () {
    function initCommentPicker($picker) {
        const $button = $picker.find('.comment-template-button');
        const $message = $picker.find('textarea');
        let selectedMessage = $picker.attr('data-selected') || null;

        // Przy edycji rozpoznaje szablon zgodny z aktualnym opisem.
        if (selectedMessage === null) {
            const current = $message.val();
            $picker.find('.dropdown-item').filter(function () {
                return $(this).data('key') && $(this).data('message') === current;
            }).first().each(function () {
                selectedMessage = current;
                $button.text($(this).data('key'));
            });
        }

        $picker.find('.comment-template-menu').on('click', '.dropdown-item', function (event) {
            event.preventDefault();
            const key = $(this).data('key');
            const text = $(this).data('message');
            selectedMessage = key ? text : null;
            $button.text(key || '...');
            $message.val(text);
        });

        $message.on('input', function () {
            if (selectedMessage !== null && $message.val() !== selectedMessage) {
                selectedMessage = null;
                $button.text('...');
            }
        });
    }

    function polishWord(count, singular, few, many) {
        if (count === 1) {
            return singular;
        }
        const mod10 = count % 10;
        const mod100 = count % 100;
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
            return few;
        }
        return many;
    }

    const select2PolishLanguage = {
        errorLoading: function () {
            return 'Nie można załadować wyników.';
        },
        inputTooLong: function (args) {
            const over = args.input.length - args.maximum;
            return 'Usuń ' + over + ' ' + polishWord(over, 'znak', 'znaki', 'znaków');
        },
        inputTooShort: function (args) {
            const remaining = args.minimum - args.input.length;
            const prefix = args.input.length === 0 ? 'Wpisz co najmniej ' : 'Wpisz jeszcze ';
            return prefix + remaining + ' ' + polishWord(remaining, 'znak', 'znaki', 'znaków');
        },
        loadingMore: function () {
            return 'Ładowanie kolejnych wyników…';
        },
        maximumSelected: function (args) {
            return 'Możesz wybrać maksymalnie ' + args.maximum + ' ' + polishWord(args.maximum, 'element', 'elementy', 'elementów');
        },
        noResults: function () {
            return 'Brak wyników';
        },
        searching: function () {
            return 'Wyszukiwanie…';
        },
        removeAllItems: function () {
            return 'Usuń wszystkie elementy';
        }
    };

    function initIssueSelect($select, $modal) {
        $select.select2({
            dropdownParent: $modal,
            allowClear: true,
            theme: 'bootstrap-5',
            language: select2PolishLanguage,
            placeholder: 'Wpisz szukaną frazę',
            templateSelection: function (item) {
                const jiraUrl = $select.data('jira-url');
                if (!item.id || !jiraUrl) {
                    return item.text;
                }
                // mousedown nie może dotrzeć do select2, inaczej kliknięcie otworzy listę zamiast odnośnika
                return $('<a target="_blank" rel="noopener"></a>')
                    .attr('href', jiraUrl + '/browse/' + encodeURIComponent(item.id))
                    .text(item.text)
                    .on('mousedown', function (e) {
                        e.stopPropagation();
                    });
            },
            minimumInputLength: 2,
            ajax: {
                url: '/jira/issues',
                dataType: 'json',
                delay: 250,
                data: function (params) {
                    return {search: params.term};
                },
                processResults: function (data) {
                    return {
                        results: $.map(data, function (item) {
                            return {text: item.name, id: item.key};
                        })
                    };
                },
                cache: true
            }
        });
    }

    $(document).on('shown.bs.modal', '.modal', function () {
        const $modal = $(this);
        $modal.find('.js-comment-picker').each(function () {
            initCommentPicker($(this));
        });
        $modal.find('.js-issue-select').each(function () {
            initIssueSelect($(this), $modal);
        });
    });
});
