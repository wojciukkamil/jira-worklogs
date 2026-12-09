function setLoading(isLoading) {
    const display = isLoading ? "block" : "none";
    document.getElementById("loading").style.display = display;
    document.querySelector(".loader-overlay").style.display = display;
}

// ----------------------
// DANE (GET /analise/data)
// ----------------------
let currentData = [];
let loadToken = 0;

// ----------------------
// ZAKRES (rok / miesiąc / tydzień / dzień / przedział)
// ----------------------
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) =>
    d.getUTCFullYear() +
    "-" +
    pad(d.getUTCMonth() + 1) +
    "-" +
    pad(d.getUTCDate());

function scopeYear() {
    return parseInt(document.getElementById("scopeYear").value, 10);
}

function scopeMonth() {
    return parseInt(document.getElementById("scopeMonth").value, 10);
}

// Tygodnie (pon-niedz) nachodzące na wybrany miesiąc, przycięte do jego granic
function fillWeeks() {
    const y = scopeYear(),
        m = scopeMonth();
    const select = document.getElementById("scopeWeek");
    select.innerHTML = "";
    if (!y) return;

    const first = new Date(Date.UTC(y, m - 1, 1));
    const last = new Date(Date.UTC(y, m, 0));
    const start = new Date(first);
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));

    for (let s = start; s <= last; s = new Date(s.getTime() + 7 * 86400000)) {
        const e = new Date(s.getTime() + 6 * 86400000);
        const from = s < first ? first : s;
        const to = e > last ? last : e;
        const opt = document.createElement("option");
        opt.value = iso(from) + "|" + iso(to);
        opt.textContent =
            periodKey(iso(s), "week") +
            " (" +
            iso(from) +
            " – " +
            iso(to) +
            ")";
        select.appendChild(opt);
    }
}

// Przedział dat domyślnie obejmuje bieżący miesiąc
function ensureRangeDefaults() {
    const from = document.getElementById("dateFrom");
    const to = document.getElementById("dateTo");
    if (from.value || to.value) return;

    const now = new Date();
    from.value = iso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1)));
    to.value = iso(new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 0)));
}

function toggleScopeFields() {
    const scope = document.getElementById("scope").value;
    document.querySelectorAll(".scope-field").forEach((el) => {
        el.style.display = el.dataset.scopes.split(" ").includes(scope)
            ? ""
            : "none";
    });
}

function scopeRange() {
    const scope = document.getElementById("scope").value;
    const y = scopeYear(),
        m = scopeMonth();

    switch (scope) {
        case "year":
            return y ? [y + "-01-01", y + "-12-31"] : [null, null];
        case "month":
            return y
                ? [
                      iso(new Date(Date.UTC(y, m - 1, 1))),
                      iso(new Date(Date.UTC(y, m, 0))),
                  ]
                : [null, null];
        case "week": {
            const v = document.getElementById("scopeWeek").value;
            return v ? v.split("|") : [null, null];
        }
        case "day": {
            const d = document.getElementById("scopeDay").value;
            return [d || null, d || null];
        }
        case "range":
            return [
                document.getElementById("dateFrom").value || null,
                document.getElementById("dateTo").value || null,
            ];
        default:
            return [null, null];
    }
}

// ----------------------
// POBIERANIE DANYCH
// ----------------------
const currentEnvironment = () => document.querySelector('input[name="environment"]:checked').value;

function updateEnvironmentBanner() {
    const env = currentEnvironment();
    const banner = document.getElementById("envBanner");
    const envClass = {staging: "bg-warning", production: "bg-danger"}[env] || "bg-info";
    banner.classList.remove("bg-info", "bg-warning", "bg-danger");
    banner.classList.add(envClass);
    document.getElementById("envName").textContent = env.toUpperCase();
    document.title = env.toUpperCase() + " – Analiza wznowień";
    const header = document.getElementById("statsHeader");
    header.classList.remove("bg-info", "bg-warning", "bg-danger");
    header.classList.add(envClass);
    updateStatsTitle();
}

function buildParams(extra = {}) {
    const [from, to] = scopeRange();
    const params = new URLSearchParams({
        source: document.getElementById("source").value,
        environment: currentEnvironment(),
    });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const policy = document.getElementById("policy").value;
    const version = document.getElementById("version").value;
    if (policy) params.set("policy", policy);
    if (version) params.set("version", version);
    const state = document.getElementById("state").value;
    if (state) params.set("state", state);
    Object.entries(extra).forEach(([k, v]) => params.set(k, v));

    return params;
}

async function fetchJson(path, extra = {}) {
    const response = await fetch(path + "?" + buildParams(extra));
    const body = await response.json();
    if (!response.ok) {
        throw new Error(body.error || "Błąd pobierania danych");
    }

    return body;
}

const loadData = () => fetchJson("/analise/data");

const escapeHtml = (s) =>
    s.replace(
        /[&<>"']/g,
        (c) =>
            ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;",
            })[c],
    );

function renderCounts(elementId, rows, dimension) {
    const el = document.getElementById(elementId);
    if (rows.length === 0) {
        el.textContent = "Brak danych.";
        return;
    }

    const total = rows.reduce((a, r) => a + r.count, 0);
    el.innerHTML =
        '<ul class="list-group list-group-flush">' +
        rows
            .map(
                (r) =>
                    '<li class="list-group-item list-group-item-action d-flex justify-content-between align-items-center px-2' +
                    (document.getElementById(dimension).value === r.name ? " fw-bold bg-light border-start border-primary border-3" : "") +
                    '" role="button" data-dimension="' +
                    dimension +
                    '" data-name="' +
                    escapeHtml(r.name) +
                    '">' +
                    escapeHtml(r.name) +
                    '<span class="badge bg-primary rounded-pill">' +
                    r.count +
                    "</span></li>",
            )
            .join("") +
        '<li class="list-group-item list-group-item-action d-flex justify-content-between px-2 fw-bold" role="button" title="Pokaż wszystkie rekordy" data-dimension="' +
        dimension +
        '" data-name="">Razem<span>' +
        total +
        "</span></li></ul>";
}

// Jedna lista: taryfy z wersjami jako podpunktami
function renderTariffs(rows) {
    const el = document.getElementById("countsTariff");
    if (rows.length === 0) {
        el.textContent = "Brak danych.";
        return;
    }

    const selPolicy = document.getElementById("policy").value;
    const selVersion = document.getElementById("version").value;
    const policies = new Map();
    rows.forEach((r) => {
        if (!policies.has(r.policy)) policies.set(r.policy, []);
        policies.get(r.policy).push(r);
    });

    const active = " fw-bold bg-light border-start border-primary border-3";
    let total = 0;
    let html = '<ul class="list-group list-group-flush">';
    policies.forEach((versions, policy) => {
        const sum = versions.reduce((a, r) => a + r.count, 0);
        total += sum;
        html +=
            '<li class="list-group-item list-group-item-action d-flex justify-content-between align-items-center px-2' +
            (selPolicy === policy && !selVersion ? active : "") +
            '" role="button" data-policy="' + escapeHtml(policy) + '">' +
            escapeHtml(policy) +
            '<span class="badge bg-primary rounded-pill">' + sum + "</span></li>";
        versions.forEach((r) => {
            html +=
                '<li class="list-group-item list-group-item-action d-flex justify-content-between align-items-center py-1 ps-4 pe-2 small' +
                (selPolicy === policy && selVersion === r.version ? active : "") +
                '" role="button" data-policy="' + escapeHtml(policy) + '" data-version="' + escapeHtml(r.version) + '">' +
                "&bull; " + escapeHtml(r.version) +
                '<span class="badge bg-secondary rounded-pill">' + r.count + "</span></li>";
        });
    });
    el.innerHTML =
        html +
        '<li class="list-group-item list-group-item-action d-flex justify-content-between px-2 fw-bold" role="button" title="Pokaż wszystkie rekordy" data-policy="">Razem<span>' +
        total +
        "</span></li></ul>";
}

async function applyTariffFilter(policy, version) {
    if (policy === "(brak)" || version === "(brak)") return;

    const policySelect = document.getElementById("policy");
    const versionSelect = document.getElementById("version");
    if (version === undefined) {
        // taryfa: ponowne kliknięcie czyści filtr
        const clear = policySelect.value === policy && !versionSelect.value;
        policySelect.value = clear ? "" : policy;
        versionSelect.value = "";
    } else if (policySelect.value === policy && versionSelect.value === version) {
        versionSelect.value = "";
    } else {
        policySelect.value = policy;
        await loadOptions();
        versionSelect.value = version;
    }

    setLoading(true);
    await loadOptions();
    await refresh();
}

const COUNT_GROUPS = {
    state: "countsState",
};

async function loadCounts(token) {
    const tariffs = (async () => {
        try {
            const rows = await fetchJson("/analise/tariffs");
            if (token === loadToken) renderTariffs(rows);
        } catch (e) {
            if (token === loadToken) document.getElementById("countsTariff").textContent = e.message;
        }
    })();
    await tariffs;
    await Promise.all(
        Object.entries(COUNT_GROUPS).map(async ([dimension, elementId]) => {
            try {
                const rows = await fetchJson("/analise/counts/" + dimension, { [dimension]: "" });
                if (token === loadToken) renderCounts(elementId, rows, dimension);
            } catch (e) {
                if (token === loadToken)
                    document.getElementById(elementId).textContent = e.message;
            }
        }),
    );
}

function fillSelect(id, values, placeholder) {
    const select = document.getElementById(id);
    const previous = select.value;
    select.innerHTML = "";
    select.add(new Option(placeholder, ""));
    values.forEach((v) => select.add(new Option(v, v)));
    select.value = values.includes(previous) ? previous : "";
}

// Lista polis i wersji (wersje zawężone do wybranej polisy)
async function loadOptions() {
    try {
        const options = await fetchJson("/analise/options", { version: "" });
        fillSelect("state", options.states, "Wszystkie");
        fillSelect("policy", options.policies, "Wszystkie");
        fillSelect("version", options.versions, "Wszystkie");
    } catch (e) {
        fillSelect("state", [], "Wszystkie");
        fillSelect("policy", [], "Wszystkie");
        fillSelect("version", [], "Wszystkie");
    }
}

// ----------------------
// STATYSTYKI
// ----------------------
function updateStats(data) {
    if (data.length === 0) {
        document.getElementById("stats").innerHTML = "Brak danych.";
        return;
    }

    const durations = data.map((r) => r.duration);
    const avg = mean(durations).toFixed(3);
    const med = median(durations).toFixed(3);
    const min = Math.min(...durations).toFixed(3);
    const max = Math.max(...durations).toFixed(3);

    const selected = document.getElementById("measure").value;
    const tile = (label, value, unit, color = "text-primary") => `
<div class="col-6 col-md">
  <div class="text-muted text-uppercase small">${label}</div>
  <div class="fw-bold ${color}" style="font-size: 1.8rem; line-height: 1.2;">${value}${unit ? ' <small class="fs-6">' + unit + "</small>" : ""}</div>
</div>`;

    document.getElementById("stats").innerHTML =
        '<div class="row text-center g-3">' +
        tile(countLabel(), data.length, "") +
        tile(currentMeasure().label, measureValue(durations).toFixed(3), "s") +
        (selected === "avg" ? "" : tile("Średnia", avg, "s")) +
        (selected === "median" ? "" : tile("Mediana", med, "s")) +
        tile("Min", min, "s", "text-success") +
        tile("Max", max, "s", "text-danger") +
        "</div>";
}

// ----------------------
// GRUPOWANIE (dzień / tydzień / miesiąc / rok)
// ----------------------
// Ziarnistość wykresu: dla trybu automatycznego wynika z zakresu (7–60 słupków)
function effectiveView() {
    const chosen = document.getElementById("viewMode").value;
    if (chosen !== "auto") return chosen;

    switch (document.getElementById("scope").value) {
        case "day":
            return "hour";
        case "week":
        case "month":
            return "day";
        case "year":
            return "month";
    }

    let [from, to] = scopeRange();
    if (!from || !to) {
        const dates = currentData.map((r) => r.date).sort();
        if (dates.length === 0) return "day";
        from = from || dates[0];
        to = to || dates[dates.length - 1];
    }

    const days = (new Date(to + "T00:00:00Z") - new Date(from + "T00:00:00Z")) / 86400000 + 1;
    if (days <= 1) return "hour";
    if (days <= 45) return "day";
    if (days <= 180) return "week";
    if (days <= 1100) return "month";
    return "year";
}

function periodKey(dateStr, mode) {
    const d = new Date(dateStr + "T00:00:00Z");
    switch (mode) {
        case "year":
            return String(d.getUTCFullYear());
        case "month":
            return dateStr.slice(0, 7);
        case "week": {
            // numer tygodnia ISO 8601
            const t = new Date(d);
            t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
            const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
            const week = Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
            return t.getUTCFullYear() + "-W" + String(week).padStart(2, "0");
        }
        default:
            return dateStr;
    }
}

function median(values) {
    const s = [...values].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function mean(values) {
    return values.reduce((a, b) => a + b, 0) / values.length;
}

// Średnie geometryczna i harmoniczna wymagają wartości > 0, więc pomijają zera.
const MEASURES = {
    avg: { label: "Średnia arytmetyczna", fn: mean },
    median: { label: "Mediana", fn: median },
    weighted: {
        label: "Średnia ważona (wagą jest czas trwania)",
        fn: (v) => {
            const sum = v.reduce((a, b) => a + b, 0);
            return sum > 0 ? v.reduce((a, b) => a + b * b, 0) / sum : 0;
        },
    },
    geometric: {
        label: "Średnia geometryczna",
        fn: (v) => {
            const p = v.filter((x) => x > 0);
            return p.length ? Math.exp(p.reduce((a, b) => a + Math.log(b), 0) / p.length) : 0;
        },
    },
    harmonic: {
        label: "Średnia harmoniczna",
        fn: (v) => {
            const p = v.filter((x) => x > 0);
            return p.length ? p.length / p.reduce((a, b) => a + 1 / b, 0) : 0;
        },
    },
    rms: {
        label: "Średnia kwadratowa (RMS)",
        fn: (v) => Math.sqrt(v.reduce((a, b) => a + b * b, 0) / v.length),
    },
};

const currentMeasure = () => MEASURES[document.getElementById("measure").value] || MEASURES.avg;

function measureValue(values) {
    return currentMeasure().fn(values);
}

const recordKey = (r, mode) =>
    mode === "policy" ? r.number : mode === "hour" ? pad(r.hour) + ":00" : periodKey(r.date, mode);

function groupData(data, mode) {
    const groups = {};
    data.forEach((r) => {
        const key = recordKey(r, mode);
        (groups[key] = groups[key] || []).push(r.duration);
    });

    return Object.keys(groups)
        .sort()
        .map((key) => ({
            label: key,
            count: groups[key].length,
            value: measureValue(groups[key]),
        }));
}

// ----------------------
// WYKRES
// ----------------------
let chart = null;
let chartGroups = [];

function updateChart(data) {
    const ctx = document.getElementById("chart").getContext("2d");

    const grouped = groupData(data, effectiveView());
    chartGroups = grouped;
    const perPolicy = effectiveView() === "policy";
    const labels = grouped.map((g) => (perPolicy ? g.label : g.label + " (" + g.count + ")"));
    const values = grouped.map((g) => Math.round(g.value * 1000) / 1000);
    const measureLabel = currentMeasure().label;

    if (chart) chart.destroy();

    const chartType = document.getElementById("chartType").value;

    // Przy wielu rekordach powiększ wykres (wysokość dla poziomego, szerokość dla pozostałych), aby etykiety się nie zlewały
    const box = document.getElementById("chartBox");
    if (chartType === "horizontalBar") {
        box.style.width = "";
        box.style.height = Math.max(320, grouped.length * 24 + 60) + "px";
    } else {
        box.style.height = "320px";
        const wide = grouped.length * 70 + 80;
        box.style.width = wide > 0 ? "max(100%, " + wide + "px)" : "";
    }
    const isLine = chartType === "line";
    const valueAxis = [{ ticks: { beginAtZero: true } }];

    chart = new Chart(ctx, {
        type: chartType,
        data: {
            labels: labels,
            datasets: [
                {
                    label: measureLabel + " czas trwania (s)",
                    data: values,
                    borderColor: "#177dff",
                    backgroundColor: isLine
                        ? "rgba(23, 125, 255, 0.14)"
                        : "rgba(23, 125, 255, 0.6)",
                    borderWidth: 2,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            elements: { point: { radius: 4, hitRadius: 12, hoverRadius: 6 } },
            onHover: (evt, active) => {
                evt.target.style.cursor = active.length ? "pointer" : "default";
            },
            onClick: (evt) => {
                const hit = chart.getElementAtEvent(evt)[0];
                if (hit) openChartList(chartGroups[hit._index]);
            },
            scales:
                chartType === "horizontalBar"
                    ? { xAxes: valueAxis }
                    : { yAxes: valueAxis },
        },
    });
}

// ----------------------
// LISTING (DataTables, server-side)
// ----------------------
let listDrill = null;
let listTable = null;
let refreshing = false;
let durationThresholds = { low: 0, high: 0 };

// Zakres dat słupka/punktu wykresu na podstawie klucza okresu
function periodRange(key, mode) {
    const d = (y, m, day) => iso(new Date(Date.UTC(y, m, day)));
    switch (mode) {
        case "year":
            return [key + "-01-01", key + "-12-31"];
        case "month": {
            const [y, m] = key.split("-").map(Number);
            return [d(y, m - 1, 1), d(y, m, 0)];
        }
        case "week": {
            const [y, w] = key.split("-W").map(Number);
            const jan4 = new Date(Date.UTC(y, 0, 4));
            const monday = new Date(jan4);
            monday.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() || 7) - 1) + (w - 1) * 7);
            const sunday = new Date(monday);
            sunday.setUTCDate(monday.getUTCDate() + 6);
            return [iso(monday), iso(sunday)];
        }
        default:
            return [key, key];
    }
}

function openChartList(group) {
    const mode = effectiveView();
    const [scopeFrom, scopeTo] = scopeRange();

    if (mode === "policy") {
        if (listTable) listTable.search(group.label === "(brak)" ? "" : group.label);
        openList("Numer: " + group.label, {});
        return;
    }

    if (mode === "hour") {
        const params = { hour: parseInt(group.label, 10) };
        if (scopeFrom) params.from = scopeFrom;
        if (scopeTo) params.to = scopeTo;
        openList("Godzina: " + group.label, params);
        return;
    }

    let [from, to] = periodRange(group.label, mode);
    if (scopeFrom && scopeFrom > from) from = scopeFrom;
    if (scopeTo && scopeTo < to) to = scopeTo;

    // Kliknięcie dnia przełącza wykres na widok godzinowy tego dnia
    if (mode === "day") {
        showDayByHour(group.label);
        return;
    }

    openList("Okres: " + group.label, { from: from, to: to });
}

async function showDayByHour(day) {
    document.getElementById("scope").value = "day";
    document.getElementById("scopeDay").value = day;
    document.getElementById("viewMode").value = "auto";
    toggleScopeFields();
    await refresh();
    openList("Dzień: " + day, { from: day, to: day });
}

// Kliknięcie w kartę ustawia odpowiedni filtr (ponowne kliknięcie go czyści),
// więc wykres, statystyki, karty, lista i eksport pracują na tym samym zakresie.
async function applyCountsFilter(dimension, name) {
    if (name === "(brak)") return;

    const select = document.getElementById(dimension);
    select.value = select.value === name ? "" : name;
    if (dimension === "policy") document.getElementById("version").value = "";

    setLoading(true);
    await loadOptions();
    await refresh();
}

function openList(title, params) {
    listDrill = params;
    document.getElementById("listTitle").textContent =
        title + " (" + document.getElementById("source").value + ", " + currentEnvironment() + ")";

    if (listTable) {
        listTable.ajax.reload();
    } else {
        initListTable();
    }
    document.getElementById("listCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// Lista jest zawsze widoczna: po zmianie filtrów pokazuje całość bieżącego zakresu
function resetList() {
    listDrill = {};
    if (listTable) listTable.search("");
    document.getElementById("listTitle").textContent =
        "Lista rekordów (" + document.getElementById("source").value + ", " + currentEnvironment() + ")";
    if (listTable) {
        listTable.ajax.reload();
    } else {
        initListTable();
    }
}

function initListTable() {
    const fields = ["contract_id", "car_id", "print_number", "policy", "version", "state", "start", "stop", "duration"];
    listTable = $("#listTable").DataTable({
        serverSide: true,
        searchDelay: 400,
        pageLength: 25,
        lengthMenu: [10, 25, 50, 100],
        ordering: true,
        orderMulti: false,
        order: [[1, "desc"]],
        columns: fields.map((f) => ({ data: f, defaultContent: "" })),
        columnDefs: [
            { targets: "_all", orderable: true },
            {
                targets: 8,
                className: "text-end",
                render: (value, type) => {
                    if (type !== "display" || value === null || value === "") return value;
                    const { low, high } = durationThresholds;
                    // dolna trzecia rekordów = zielony, górna = czerwony, środek = niebieski
                    const color = value <= low ? "text-success" : value >= high ? "text-danger" : "text-primary";
                    return '<span class="fw-bold fs-6 ' + color + '">' + Number(value).toFixed(3) + "</span>";
                },
            },
        ],
        language: {
            processing: "Ładowanie...",
            search: "Szukaj:",
            lengthMenu: "Pokaż _MENU_ rekordów",
            info: "Rekordy _START_–_END_ z _TOTAL_",
            infoEmpty: "Brak rekordów",
            infoFiltered: "(z _MAX_ wszystkich)",
            zeroRecords: "Brak pasujących rekordów",
            emptyTable: "Brak danych",
            paginate: { first: "«", previous: "‹", next: "›", last: "»" },
        },
        ajax: async (data, callback) => {
            setLoading(true);
            try {
                const extra = Object.assign({}, listDrill, {
                    draw: data.draw,
                    start: data.start,
                    length: data.length,
                    "search[value]": data.search.value,
                });
                if (data.order.length) {
                    extra["order[0][column]"] = data.order[0].column;
                    extra["order[0][dir]"] = data.order[0].dir;
                }
                const result = await fetchJson("/analise/list", extra);
                durationThresholds = { low: result.durationLow ?? 0, high: result.durationHigh ?? 0 };
                callback(result);
            } catch (e) {
                callback({ draw: data.draw, recordsTotal: 0, recordsFiltered: 0, data: [], error: e.message });
                document.getElementById("listTitle").textContent = "Błąd: " + e.message;
            } finally {
                if (!refreshing) setLoading(false);
            }
        },
    });
}

document.getElementById("countsState").addEventListener("click", (e) => {
    const item = e.target.closest("[data-dimension]");
    if (item) applyCountsFilter(item.dataset.dimension, item.dataset.name);
});
document.getElementById("countsTariff").addEventListener("click", (e) => {
    const item = e.target.closest("[data-policy]");
    if (item) applyTariffFilter(item.dataset.policy, item.dataset.version);
});

// ----------------------
// OBSŁUGA FILTRA
// ----------------------
// Etykieta liczby rekordów zależna od źródła
function countLabel() {
    return document.getElementById("source").value === "ofertowanie" ? "Liczba ofert" : "Liczba polis";
}

function updateChartTitle() {
    const source = document.getElementById("source").value;
    const views = { hour: "godzinowy", day: "dzienny", week: "tygodniowy", month: "miesięczny", year: "roczny"};
    document.getElementById("chartTitle").textContent =
        (source === "ofertowanie"
            ? "Wykres czasu ofertowania"
            : "Wykres czasu polisowania") + " (widok " + views[effectiveView()] + ")";
}

function updateStatsTitle() {
    const [from, to] = scopeRange();
    const names = { year: "rok", month: "miesiąc", week: "tydzień", day: "dzień", range: "przedział dat" };
    const scope = document.getElementById("scope").value;
    let suffix = "";

    if (names[scope] && (from || to)) {
        const value =
            scope === "year" ? String(scopeYear())
            : scope === "month" ? from.slice(0, 7)
            : from === to ? from
            : (from || "…") + " – " + (to || "…");
        suffix = " za " + names[scope] + ": " + value;
    }
    document.getElementById("statsTitle").textContent = "Statystyki" + suffix + " [" + currentEnvironment().toUpperCase() + "]";
}

function render() {
    updateChartTitle();
    updateStatsTitle();
    updateStats(currentData);
    updateChart(currentData);
}

function finishRefresh() {
    refreshing = false;
    setLoading(false);
}

async function refresh() {
    const token = ++loadToken;
    refreshing = true;
    resetList();
    setLoading(true);
    const counts = loadCounts(token);
    try {
        const data = await loadData();
        if (token !== loadToken) return;
        currentData = data;
    } catch (e) {
        if (token !== loadToken) return;
        currentData = [];
        document.getElementById("stats").textContent = e.message;
        updateChart([]);
        await counts;
        if (token === loadToken) finishRefresh();
        return;
    }
    render();
    await counts;
    if (token === loadToken) finishRefresh();
}

function downloadBlob(blob, name) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
}

const VIEW_LABELS = { hour: "godzinowy", day: "dzienny", week: "tygodniowy", month: "miesięczny", year: "roczny"};

// Eksport wykresu: wartości uśrednione dla bieżącego widoku (godzinowy/dzienny/tygodniowy/miesięczny/roczny)
function exportChartCsv() {
    const mode = effectiveView();
    const quote = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const row = (cells) => cells.map(quote).join(";");
    const fmt = (v) => v.toFixed(3);

    const groups = {};
    currentData.forEach((r) => {
        const key = recordKey(r, mode);
        (groups[key] = groups[key] || []).push(r.duration);
    });

    const measureKeys = Object.keys(MEASURES);
    const selected = document.getElementById("measure").value;
    const orderedKeys = [selected, ...measureKeys.filter((k) => k !== selected)];

    const lines = [
        row([mode === "policy" ? "Numer" : "Okres", countLabel(), ...orderedKeys.map((k) => MEASURES[k].label + " [s]"), "Min [s]", "Max [s]"]),
        ...Object.keys(groups)
            .sort()
            .map((key) => {
                const v = groups[key];
                return row([
                    key,
                    v.length,
                    ...orderedKeys.map((k) => fmt(MEASURES[k].fn(v))),
                    fmt(Math.min(...v)),
                    fmt(Math.max(...v)),
                ]);
            }),
        "",
        row(["PODSUMOWANIE"]),
        row(["Środowisko", currentEnvironment()]),
        row(["Źródło", document.getElementById("source").value]),
        row(["Widok", VIEW_LABELS[mode]]),
        row(["Wybrana miara", MEASURES[selected].label]),
        row(["Zakres od", scopeRange()[0] || ""]),
        row(["Zakres do", scopeRange()[1] || ""]),
        row(["Status", document.getElementById("state").value]),
        row(["Taryfa", document.getElementById("policy").value]),
        row(["Wersja", document.getElementById("version").value]),
        row([countLabel(), currentData.length]),
    ];

    const name =
        ["wykres", currentEnvironment(), document.getElementById("source").value, VIEW_LABELS[mode], scopeRange()[0] || "all", scopeRange()[1] || "all"]
            .join("_")
            .replace(/[^\w.-]+/g, "-") + ".csv";
    downloadBlob(new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }), name);
}

// Eksport listingu: bieżące filtry (+ wybrany okres/status/taryfa/wersja z listy, wyszukiwanie i sortowanie tabeli)
async function exportCsv() {
    const [from, to] = scopeRange();
    const source = document.getElementById("source").value;
    const policy = document.getElementById("policy").value;
    const version = document.getElementById("version").value;
    const state = document.getElementById("state").value;

    const extra = Object.assign({}, listDrill);
    if (listTable) {
        extra.search = listTable.search();
        const order = listTable.order();
        if (order.length) {
            extra.orderColumn = order[0][0];
            extra.orderDir = order[0][1];
        }
    }

    setLoading(true);
    try {
        const response = await fetch("/analise/export?" + buildParams(extra));
        if (!response.ok) {
            throw new Error((await response.json()).error || "Błąd eksportu");
        }

        downloadBlob(
            await response.blob(),
            ["listing", currentEnvironment(), source, from || "all", to || "all", state, policy, version]
                .filter(Boolean)
                .join("_")
                .replace(/[^\w.-]+/g, "-") + ".csv",
        );
    } catch (e) {
        alert(e.message);
    } finally {
        setLoading(false);
    }
}

document.getElementById("exportCsv").addEventListener("click", exportCsv);
document.getElementById("exportChartCsv").addEventListener("click", exportChartCsv);
document.querySelectorAll('input[name="environment"]').forEach((el) =>
    el.addEventListener("change", async () => {
        setLoading(true);
        updateEnvironmentBanner();
        ["state", "policy", "version"].forEach((id) => (document.getElementById(id).value = ""));
        await loadOptions();
        refresh();
    })
);
updateEnvironmentBanner();
// Zmiana filtra odświeża też listy stanów, polis i wersji
const refreshWithOptions = async () => {
    setLoading(true);
    await loadOptions();
    refresh();
};
document.getElementById("applyFilter").addEventListener("click", refreshWithOptions);
document.getElementById("source").addEventListener("change", async () => {
    setLoading(true);
    updateChartTitle();
    ["state", "policy", "version"].forEach((id) => (document.getElementById(id).value = ""));
    await loadOptions();
    refresh();
});
document.getElementById("policy").addEventListener("change", async () => {
    setLoading(true);
    await loadOptions();
    refresh();
});
document.getElementById("version").addEventListener("change", refreshWithOptions);
document.getElementById("state").addEventListener("change", refreshWithOptions);
document.getElementById("viewMode").addEventListener("change", render);
document.getElementById("measure").addEventListener("change", render);
document.getElementById("chartType").addEventListener("change", render);

["scopeYear", "scopeMonth"].forEach((id) =>
    document.getElementById(id).addEventListener("change", () => {
        fillWeeks();
        refreshWithOptions();
    }),
);
["scope", "scopeWeek", "scopeDay", "dateFrom", "dateTo"].forEach((id) =>
    document.getElementById(id).addEventListener("change", () => {
        if (id === "scope" && document.getElementById("scope").value === "range") ensureRangeDefaults();
        toggleScopeFields();
        refreshWithOptions();
    }),
);

// Inicjalizacja
const now = new Date();
document.getElementById("scope").value = "month";
document.getElementById("scopeYear").value = now.getFullYear();
document.getElementById("scopeMonth").value = now.getMonth() + 1;
document.getElementById("scopeDay").value = iso(
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())),
);
fillWeeks();
ensureRangeDefaults();
toggleScopeFields();
loadOptions();
refresh();
