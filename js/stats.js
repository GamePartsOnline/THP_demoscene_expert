/* Statistiques du journal : barres SVG horizontales (sans style inline) + tableau accessible.
   Consomme les données déjà chargées par js/journal.js (pas de second fetch). */
(function () {
    'use strict';
    var NS = 'http://www.w3.org/2000/svg';
    var latestData = null;

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function svgEl(tag, attrs, text) {
        var e = document.createElementNS(NS, tag);
        Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, String(attrs[k])); });
        if (text != null) e.textContent = text;
        return e;
    }

    function countryName(cc) {
        if (cc === 'ONLINE') return SITE.t('En ligne', 'Online');
        try { return new Intl.DisplayNames([SITE.lang()], { type: 'region' }).of(cc); } catch (e) { return cc; }
    }

    function computeRows(events) {
        var counts = {};
        events.forEach(function (ev) {
            var key = ev.online && !ev.cc ? 'ONLINE' : (ev.cc || 'OTHER');
            counts[key] = (counts[key] || 0) + 1;
        });
        return Object.keys(counts)
            .filter(function (k) { return k !== 'OTHER'; })
            .map(function (k) { return { code: k, label: countryName(k), count: counts[k] }; })
            .sort(function (a, b) { return b.count - a.count; })
            .slice(0, 8);
    }

    function render(data) {
        var box = document.getElementById('stats-box');
        if (!box || !data || !Array.isArray(data.events)) return;
        latestData = data;
        var rows = computeRows(data.events);
        box.textContent = '';
        if (!rows.length) return;

        var max = rows[0].count || 1;
        var rowH = 28, padTop = 8, labelW = 140, barMaxW = 280;
        var h = padTop + rows.length * rowH + 8;

        var svg = svgEl('svg', { viewBox: '0 0 480 ' + h, width: '100%', 'aria-hidden': 'true', class: 'stats-svg mb-3' });
        rows.forEach(function (r, idx) {
            var y = padTop + idx * rowH;
            var w = Math.max(6, Math.round((r.count / max) * barMaxW));
            svg.appendChild(svgEl('text', { x: 0, y: y + 16, class: 'stat-label' }, r.label));
            svg.appendChild(svgEl('rect', { x: labelW, y: y + 4, width: w, height: 16, rx: 3, class: 'stat-bar' }));
            svg.appendChild(svgEl('text', { x: labelW + w + 8, y: y + 16, class: 'stat-val' }, String(r.count)));
        });
        box.appendChild(svg);

        var wrap = el('div', 'table-responsive');
        var table = el('table', 'table table-sm mb-2');
        table.appendChild(el('caption', 'small text-body-secondary',
            SITE.t('Répartition des parties par pays (top 8, source : demoparty.net)',
                'Parties by country (top 8, source: demoparty.net)')));
        var thead = el('thead'), trHead = el('tr');
        var th1 = el('th', null, SITE.t('Pays', 'Country')); th1.scope = 'col';
        var th2 = el('th', 'text-end', SITE.t('Parties', 'Parties')); th2.scope = 'col';
        trHead.appendChild(th1); trHead.appendChild(th2); thead.appendChild(trHead);
        table.appendChild(thead);
        var tbody = el('tbody');
        rows.forEach(function (r) {
            var tr = el('tr');
            var td = el('td', 'd-flex align-items-center gap-2');
            if (/^[A-Z]{2}$/.test(r.code)) {
                var fl = el('img', 'flag');
                fl.src = 'img/flags/' + r.code.toLowerCase() + '.svg';
                fl.alt = ''; fl.width = 18; fl.height = 18; fl.loading = 'lazy';
                fl.onerror = function () { this.remove(); };
                td.appendChild(fl);
            }
            td.appendChild(el('span', null, r.label));
            tr.appendChild(td);
            tr.appendChild(el('td', 'text-end font-monospace', String(r.count)));
            tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        wrap.appendChild(table);
        box.appendChild(wrap);
    }

    window.addEventListener('nexteffect:parties', function (e) { render(e.detail); });
    if (window.__PARTIES_DATA) render(window.__PARTIES_DATA);
    SITE.onLang(function () { if (latestData) render(latestData); });
})();
