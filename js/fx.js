/* Effets de démo calculés en temps réel et avatars pixel art.
   Aucune image externe : tout est dessiné par le navigateur. */
(function () {
    'use strict';

    /* ---------- Effets ---------- */
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function pixels(c, ctx, fn) {
        var w = c.width, h = c.height, img = ctx.getImageData(0, 0, w, h), d = img.data, i = 0;
        for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
            var rgb = fn(x, y, w, h);
            d[i++] = rgb[0]; d[i++] = rgb[1]; d[i++] = rgb[2]; d[i++] = 255;
        }
        ctx.putImageData(img, 0, 0);
    }

    var fx = {
        plasma: function (c, ctx, t) {
            pixels(c, ctx, function (x, y) {
                var v = Math.sin(x / 16 + t) + Math.sin(y / 11 - t * 0.7)
                      + Math.sin((x + y) / 20 + t * 0.5) + Math.sin(Math.sqrt(x * x + y * y) / 12 - t);
                return [128 + 127 * Math.sin(v * Math.PI), 128 + 127 * Math.sin(v * Math.PI + 2.1), 128 + 127 * Math.sin(v * Math.PI + 4.2)];
            });
        },
        rasterbars: function (c, ctx, t) {
            var w = c.width, h = c.height, colors = ['#ff0040', '#ffaa00', '#00ff66', '#00c8ff', '#b000ff'];
            ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
            colors.forEach(function (col, k) {
                var y = h / 2 + Math.sin(t * 1.6 + k * 0.6) * (h / 2.6);
                var g = ctx.createLinearGradient(0, y - 7, 0, y + 7);
                g.addColorStop(0, '#000'); g.addColorStop(0.5, col); g.addColorStop(1, '#000');
                ctx.fillStyle = g; ctx.fillRect(0, y - 7, w, 14);
            });
            var txt = 'DEMOSCENE * GREETINGS TO ALL SCENERS * ';
            ctx.font = 'bold 14px monospace'; ctx.fillStyle = '#fff';
            var cw = 9, off = (t * 45) % (txt.length * cw);
            for (var i = 0; i < txt.length * 2; i++) {
                var x = i * cw - off;
                if (x < -cw || x > w) continue;
                ctx.fillText(txt[i % txt.length], x, h / 2 + 5 + Math.sin(x / 18 + t * 3) * 14);
            }
        },
        rotozoom: function (c, ctx, t) {
            var a = t * 0.6, z = 1.6 + Math.sin(t * 0.8) * 1.1, ca = Math.cos(a) * z, sa = Math.sin(a) * z;
            pixels(c, ctx, function (x, y, w, h) {
                var dx = x - w / 2, dy = y - h / 2;
                var u = (dx * ca - dy * sa) | 0, v = (dx * sa + dy * ca) | 0;
                return ((u >> 4) + (v >> 4)) & 1 ? [108, 94, 181] : [53, 40, 121];
            });
        },
        tunnel: function (c, ctx, t, s) {
            var w = c.width, h = c.height;
            if (!s.ang) {
                s.ang = new Float32Array(w * h); s.dist = new Float32Array(w * h);
                for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
                    var dx = x - w / 2, dy = y - h / 2;
                    s.ang[y * w + x] = Math.atan2(dy, dx) / Math.PI * 64;
                    s.dist[y * w + x] = 2400 / (Math.sqrt(dx * dx + dy * dy) + 1);
                }
            }
            var img = ctx.getImageData(0, 0, w, h), d = img.data, sh = t * 40, rot = t * 12;
            for (var i = 0, p = 0; i < w * h; i++) {
                var u = (s.dist[i] + sh) | 0, v = (s.ang[i] + rot) | 0;
                var on = ((u >> 3) ^ (v >> 3)) & 1, fade = Math.min(1, 40 / s.dist[i]);
                d[p++] = (on ? 0 : 20) * fade; d[p++] = (on ? 255 : 60) * fade; d[p++] = (on ? 120 : 40) * fade; d[p++] = 255;
            }
            ctx.putImageData(img, 0, 0);
        },
        stars: function (c, ctx, t, s) {
            var w = c.width, h = c.height;
            if (!s.list) {
                s.list = [];
                for (var i = 0; i < 300; i++) s.list.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() });
                s.last = t;
            }
            var dt = Math.min(t - s.last, 0.05); s.last = t;
            ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
            s.list.forEach(function (p) {
                p.z -= dt * 0.25;
                if (p.z <= 0.02) { p.z = 1; p.x = Math.random() * 2 - 1; p.y = Math.random() * 2 - 1; }
                var sx = w / 2 + (p.x / p.z) * w / 2, sy = h / 2 + (p.y / p.z) * h / 2;
                if (sx < 0 || sx > w || sy < 0 || sy > h) return;
                var b = 1 - p.z, r = b * 2 + 0.5;
                ctx.fillStyle = 'rgba(200,255,220,' + b + ')';
                ctx.fillRect(sx, sy, r, r);
            });
        }
    };

    /* Bouton pause (WCAG 2.2.2) : arrête tous les effets, choix mémorisé */
    var paused = false;
    try { paused = localStorage.getItem('fx-paused') === '1'; } catch (e) {}
    var restart = [];
    var pauseBtn = document.getElementById('fxPause');
    function syncPause() {
        if (!pauseBtn) return;
        pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
        pauseBtn.querySelector('i').className = 'fas ' + (paused ? 'fa-play' : 'fa-pause');
    }
    if (pauseBtn) {
        if (reduce) pauseBtn.hidden = true;
        syncPause();
        pauseBtn.addEventListener('click', function () {
            paused = !paused;
            try { localStorage.setItem('fx-paused', paused ? '1' : '0'); } catch (e) {}
            syncPause();
            if (!paused) restart.forEach(function (f) { f(); });
        });
    }

    document.querySelectorAll('canvas[data-fx]').forEach(function (c) {
        var ctx = c.getContext('2d'), draw = fx[c.dataset.fx], state = {}, visible = false;
        if (!draw) return;
        if (c.dataset.fit) {
            /* Le fond du hero suit la taille de son bloc, en basse résolution */
            var fit = function () {
                c.width = Math.max(160, Math.round(c.clientWidth / 3));
                c.height = Math.max(90, Math.round(c.clientHeight / 3));
                state = {};
                draw(c, ctx, 1.3, state);
            };
            fit();
            window.addEventListener('resize', fit);
        } else {
            draw(c, ctx, 1.3, state);
        }
        if (reduce) return;
        var running = false;
        function loop(ms) {
            if (!visible || paused) { running = false; return; }
            running = true;
            draw(c, ctx, ms / 1000, state);
            requestAnimationFrame(loop);
        }
        /* N'anime que les effets visibles à l'écran */
        new IntersectionObserver(function (entries) {
            var was = visible; visible = entries[0].isIntersecting;
            if (visible && !was && !running) requestAnimationFrame(loop);
        }).observe(c);
        restart.push(function () { if (visible && !running) requestAnimationFrame(loop); });
    });

    /* ---------- Avatars pixel art 12 x 12 ---------- */
    var sprites = {
        coder: { pal: { '#': '#00ff00', 'g': '#0a3d0a', 'w': '#00ff00' }, map: [
            '............',
            '.##########.',
            '.#gggggggg#.',
            '.#gwgggggg#.',
            '.#ggwggggg#.',
            '.#gwggwwwg#.',
            '.#gggggggg#.',
            '.##########.',
            '.....##.....',
            '...######...',
            '............',
            '............'] },
        music: { pal: { '#': '#2a9fd6' }, map: [
            '............',
            '....#######.',
            '....#######.',
            '....#.....#.',
            '....#.....#.',
            '....#.....#.',
            '....#.....#.',
            '..###...###.',
            '.####..####.',
            '.####..####.',
            '..##....##..',
            '............'] },
        artist: { pal: { '#': '#e0e0e0', 'r': '#ff0040', 'y': '#ffdd00', 'g': '#00ff66', 'b': '#00c8ff', 'p': '#b000ff' }, map: [
            '............',
            '...######...',
            '..#......#..',
            '.#.rr..yy.#.',
            '.#.rr..yy.#.',
            '.#........#.',
            '.#.gg...###.',
            '.#.gg..#....',
            '.#.....#.bb.',
            '..#.pp..#bb.',
            '...######...',
            '............'] }
    };
    document.querySelectorAll('canvas[data-sprite]').forEach(function (c) {
        var s = sprites[c.dataset.sprite], ctx = c.getContext('2d');
        if (!s) return;
        s.map.forEach(function (row, y) {
            row.split('').forEach(function (ch, x) {
                if (s.pal[ch]) { ctx.fillStyle = s.pal[ch]; ctx.fillRect(x, y, 1, 1); }
            });
        });
    });
})();
