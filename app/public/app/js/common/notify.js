function appNotify(title, message, type = 'default', icon = 'none') {
    $.notify({title: title, message: message, icon: icon}, {
        type: type,
        placement: {from: 'top', align: 'right'},
        time: 300000,
    });
}

function appNotifySuccess(title, message) {
    appNotify(title, message, 'success', 'fa fa-bell');
}

function appNotifyDanger(title, message) {
    appNotify(title, message, 'danger', 'fa fa-bug');
}

function appNotifyInfo(title, message) {
    appNotify(title, message, 'info', 'fa fa-bell');
}

/**
 * Okno potwierdzenia; zwraca Promise<boolean>.
 */
function appConfirm(title, text, confirmText = 'Tak, usuwam') {
    return swal({
        title: title,
        text: text,
        type: 'warning',
        buttons: {
            cancel: {visible: true, text: 'Anuluj', className: 'btn btn-danger'},
            confirm: {text: confirmText, className: 'btn btn-success'},
        },
    });
}

function appErrorMessage(xhr, fallback) {
    return (xhr && xhr.responseJSON && xhr.responseJSON.error) || fallback;
}
