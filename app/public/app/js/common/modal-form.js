/**
 * Wspólna obsługa formularzy Symfony wyświetlanych w oknach modalnych.
 *
 * Formularz oznaczony atrybutem data-ajax-form jest wysyłany przez AJAX.
 * Przy błędach walidacji (HTTP 422, {errors: {pole: [komunikaty]}}) komunikaty są
 * wyświetlane przy polach. Po sukcesie wywoływane jest zdarzenie "app:form-success"
 * na elemencie formularza (argumenty: odpowiedź serwera).
 */
const AppForm = {
    clearErrors($form) {
        $form.find('.is-invalid').removeClass('is-invalid');
        $form.find('.invalid-feedback, .form-global-errors').remove();
    },

    showErrors($form, errors) {
        AppForm.clearErrors($form);

        $.each(errors || {}, function (field, messages) {
            const html = messages.map(function (m) {
                return $('<div>').text(m).html();
            }).join('<br>');

            if (field === '_form') {
                $form.prepend('<div class="alert alert-danger form-global-errors">' + html + '</div>');
                return;
            }

            const $field = $form.find('[name$="[' + field + ']"]').first();
            if ($field.length === 0) {
                $form.prepend('<div class="alert alert-danger form-global-errors">' + html + '</div>');
                return;
            }

            $field.addClass('is-invalid');
            const $anchor = $field.hasClass('select2-hidden-accessible') ? $field.next('.select2') : $field;
            const $holder = $anchor.parent().hasClass('input-group') ? $anchor.parent() : $anchor;
            $holder.after('<div class="invalid-feedback d-block">' + html + '</div>');
        });
    },

    /**
     * Pobiera HTML (formularz) do .modal-body i otwiera modal.
     */
    openModal(modalSelector, url, options = {}) {
        return $.ajax({
            url: url,
            type: options.method || 'GET',
            data: options.data || {},
        }).done(function (html) {
            const $modal = $(modalSelector);
            $modal.find('.modal-body').html(html);
            $modal.modal('show');
        }).fail(function (xhr) {
            appNotifyDanger('Wystąpił błąd!', appErrorMessage(xhr, 'Nie udało się otworzyć formularza.'));
        });
    },

    submit($form) {
        AppForm.clearErrors($form);

        return $.ajax({
            url: $form.attr('action'),
            type: 'POST',
            data: $form.serialize(),
        }).done(function (response) {
            $form.trigger('app:form-success', [response]);
        }).fail(function (xhr) {
            if (xhr.status === 422 && xhr.responseJSON) {
                AppForm.showErrors($form, xhr.responseJSON.errors);
                return;
            }
            appNotifyDanger('Wystąpił błąd!', appErrorMessage(xhr, 'Nie udało się zapisać formularza.'));
        });
    },
};

$(document).on('submit', 'form[data-ajax-form]', function (event) {
    event.preventDefault();
    AppForm.submit($(this));
});
