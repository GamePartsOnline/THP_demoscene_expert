/* Accueil : remplit les 4 tuiles « En ce moment sur la scène » depuis data/parties.json et data/news.json.
   En cas d'échec ou sans JS, les liens statiques de repli restent en place. */
(function () {
    'use strict';
    var parties = null, news = null;
    var today = new Date().toLocaleDateString('sv');

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function safeHttps(u) {
        return typeof u === 'string' && /^https:\/\//.test(u) ? u : null;
    }

    function daysUntil(iso) {
        return Math.round((new Date(iso + 'T00:00:00Z') - new Date(today + 'T00:00:00Z')) / 86400000);
    }

    function fmtShort(iso) {
        return new Intl.DateTimeFormat(SITE.lang() === 'fr' ? 'fr-FR' : 'en-GB',
            { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(iso.slice(0, 10) + 'T00:00:00Z'));
    }

    function setTile(id, title, meta, href, linkLabel, flagCc, thumbUrl) {
        var box = document.getElementById(id);
        if (!box) return;
        box.textContent = '';
        if (thumbUrl && safeHttps(thumbUrl)) {
            var wrap = el('div', 'ratio ratio-16x9 mb-2 overflow-hidden rounded');
            var shot = el('img', 'w-100 h-100 object-fit-cover');
            shot.src = thumbUrl;
            shot.alt = title;
            shot.loading = 'lazy';
            shot.onerror = function () { wrap.remove(); };
            wrap.appendChild(shot);
            box.appendChild(wrap);
        }
        var top = el('p', 'fw-bold mb-1 d-flex align-items-center gap-2');
        if (flagCc && /^[A-Z]{2}$/.test(flagCc)) {
            var img = el('img', 'flag');
            img.src = 'img/flags/' + flagCc.toLowerCase() + '.svg';
            img.alt = ''; img.width = 24; img.height = 24; img.loading = 'lazy';
            img.onerror = function () { this.remove(); };
            top.appendChild(img);
        }
        top.appendChild(el('span', null, title));
        box.appendChild(top);
        if (meta) box.appendChild(el('p', 'small text-body-secondary mb-2', meta));
        var url = safeHttps(href);
        if (url) {
            var a = el('a', 'small d-inline-flex align-items-center', linkLabel);
            a.href = url; a.rel = 'noopener';
            box.appendChild(a);
        }
    }

    function render() {
        if (parties && Array.isArray(parties.events)) {
            var next = parties.events.filter(function (e) { return e.end >= today; })
                .sort(function (a, b) { return a.start < b.start ? -1 : 1; })[0];
            if (next) {
                var n = daysUntil(next.start);
                var when = n <= 0 ? SITE.t('En cours', 'Happening now')
                    : (n === 1 ? SITE.t('Demain', 'Tomorrow') : SITE.t('Dans ' + n + ' jours', 'In ' + n + ' days'));
                setTile('tile-party', next.name, when + ' · ' + fmtShort(next.start),
                    next.url, SITE.t('Source : demoparty.net', 'Source: demoparty.net'), next.cc);
            }
        }
        if (news && Array.isArray(news.items)) {
            var prod = news.items.find(function (i) { return i.kind === 'prod'; });
            if (prod) {
                setTile('tile-prod', prod.name || prod.title,
                    [prod.group || SITE.t('Groupe non indiqué', 'Group not listed'), prod.summary].filter(Boolean).join(' · '),
                    prod.url, SITE.t('Source : pouet.net', 'Source: pouet.net'), null, prod.screenshot);
            }
            var ann = news.items.find(function (i) { return i.kind === 'news'; });
            if (ann) {
                setTile('tile-news', ann.title, fmtShort(ann.date),
                    ann.url, SITE.t('Source : news.scene.org', 'Source: news.scene.org'));
            }
            var vid = news.items.find(function (i) { return i.kind === 'video'; });
            if (vid) {
                var thumb = vid.video && /^[A-Za-z0-9_-]{11}$/.test(vid.video)
                    ? 'https://i.ytimg.com/vi/' + vid.video + '/hqdefault.jpg' : null;
                setTile('tile-video', vid.title, (vid.channel || 'YouTube') + ' · ' + fmtShort(vid.date),
                    vid.url, SITE.t('Voir sur YouTube', 'Watch on YouTube'), null, thumb);
            }
        }
    }

    function loadJson(url, signal) {
        return fetch(url, { cache: 'no-cache', signal: signal }).then(function (r) {
            if (!r.ok) throw new Error(r.status);
            return r.json();
        });
    }

    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    if (ctrl) setTimeout(function () { ctrl.abort(); }, 8000);
    var sig = ctrl ? ctrl.signal : undefined;

    Promise.allSettled([loadJson('data/parties.json', sig), loadJson('data/news.json', sig)])
        .then(function (res) {
            if (res[0].status === 'fulfilled') parties = res[0].value;
            if (res[1].status === 'fulfilled') news = res[1].value;
            render();
        });

    SITE.onLang(render);
})();
