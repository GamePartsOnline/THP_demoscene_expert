/* Annuaire : la liste complète est dans le HTML (classée de A à Z).
   Ce script filtre (rubrique, lettre, mot-clé) et pagine par 12. */
(function () {
    'use strict';
    var PER_PAGE = 12, page = 1;
    var $ = function (id) { return document.getElementById(id); };
    var items = Array.prototype.slice.call(document.querySelectorAll('#dir .dir-item'));
    var params = new URLSearchParams(location.search);

    function fillCats() {
        var sel = $('fCat'), keep = sel.value || params.get('cat') || '', seen = {}, lang = SITE.lang();
        sel.textContent = '';
        sel.appendChild(new Option(SITE.t('Toutes les rubriques', 'All sections'), ''));
        items.forEach(function (li) {
            var id = li.getAttribute('data-cat');
            if (!seen[id]) {
                seen[id] = true;
                sel.appendChild(new Option(li.getAttribute('data-cat-' + lang), id));
            }
        });
        sel.value = keep;
    }

    function fillLetters() {
        var sel = $('fLetter'), keep = sel.value, letters = [];
        items.forEach(function (li) {
            var l = li.getAttribute('data-letter');
            if (letters.indexOf(l) < 0) letters.push(l);
        });
        sel.textContent = '';
        sel.appendChild(new Option(SITE.t('Toutes les lettres', 'All letters'), ''));
        letters.forEach(function (l) { sel.appendChild(new Option(l, l)); });
        sel.value = keep;
    }

    function render() {
        var cat = $('fCat').value, letter = $('fLetter').value, q = $('fSearch').value.trim().toLowerCase();
        var hits = items.filter(function (li) {
            if (cat && li.getAttribute('data-cat') !== cat) return false;
            if (letter && li.getAttribute('data-letter') !== letter) return false;
            if (q && li.textContent.toLowerCase().indexOf(q) < 0) return false;
            return true;
        });
        var pages = Math.max(1, Math.ceil(hits.length / PER_PAGE));
        if (page > pages) page = pages;
        var shown = hits.slice((page - 1) * PER_PAGE, page * PER_PAGE);
        items.forEach(function (li) { li.hidden = shown.indexOf(li) < 0; });
        $('count').textContent = hits.length + ' ' + SITE.t(hits.length > 1 ? 'sites' : 'site', hits.length > 1 ? 'websites' : 'website');

        var nav = $('pager');
        nav.textContent = '';
        if (pages < 2) return;
        for (var i = 1; i <= pages; i++) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn ' + (i === page ? 'btn-accent' : 'btn-outline-secondary');
            b.textContent = String(i);
            b.setAttribute('aria-label', 'Page ' + i);
            if (i === page) b.setAttribute('aria-current', 'page');
            b.addEventListener('click', (function (n) { return function () {
                page = n; render(); var h = $('dir-title'); h.setAttribute('tabindex', '-1'); h.focus(); h.scrollIntoView();
            }; })(i));
            nav.appendChild(b);
        }
    }

    ['fCat', 'fLetter'].forEach(function (id) { $(id).addEventListener('change', function () { page = 1; render(); }); });
    $('fSearch').addEventListener('input', function () { page = 1; render(); });
    document.querySelectorAll('#cat-tiles .cat-tile').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-cat');
            $('fCat').value = $('fCat').value === id ? '' : id;
            page = 1;
            render();
        });
    });
    fillCats(); fillLetters(); render();
    SITE.onLang(function () { fillCats(); fillLetters(); render(); });
})();
