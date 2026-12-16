/**
 * Realistyczny silnik świątecznych animacji dla motywu bożonarodzeniowego:
 * 1. Atmosferyczne opady śniegu z głębią ostrości (bokeh), wiatrem i 3D obrotem kryształków.
 * 2. Płynny silnik fizyczny 60 FPS na canvasie z realistycznymi ilustracjami 3D i cieniowanymi grafikami:
 *    - św. Mikołaj w saniach z losowo dobranym zaprzęgiem 2/4/6/8 reniferów (dynamiczne lejce, blask Rudolfa)
 *      oraz realistyczną fizyką wyrzucanych prezentów (grawitacja, bezwładność, otwierające się spadochrony),
 *    - Grinch w saniach z prezentami i psem Maxem,
 *    - Shrek w czapce św. Mikołaja w świątecznych saniach,
 *    - Kevin uciekający przed 2 bandytami (Harrym i Marvem) z realistycznymi pułapkami i fizyką trafień,
 *    - Elfy biegnące nieregularnie u dołu ekranu z cieniami kontaktowymi i drobnym pyłem śnieżnym.
 */
(function () {
    'use strict';

    const ASSET_BASE = '/app/images/christmas/';
    const ASSET_VER = '20261216p';
    const GRINCH_GIPHY_ID = 'fegdIGzWxXhe4jnkxT';
    const SANTA_GREETINGS = ['Ho, ho, ho!', 'Merry Christmas!', 'Wesołych świąt!'];

    function getEffectsConfig() {
        const userCfg = window.CHRISTMAS_EFFECTS_CONFIG || {};
        const userVisitors = userCfg.visitors || {};
        return {
            snow: {
                enabled: !userCfg.snow || userCfg.snow.enabled !== false,
            },
            elves: {
                enabled: !userCfg.elves || userCfg.elves.enabled !== false,
            },
            visitors: {
                santa: userVisitors.santa !== false,
                grinch: userVisitors.grinch === true,
                shrek: userVisitors.shrek === true,
                kevin: userVisitors.kevin === true,
            },
        };
    }

    function initChristmasEffects() {
        const theme = document.body ? document.body.getAttribute('data-theme') : '';
        if (theme !== 'christmas' && theme !== 'winter') {
            return;
        }

        const reducedMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
        if (reducedMotionQuery && reducedMotionQuery.matches) {
            return;
        }

        const config = getEffectsConfig();
        if (config.snow.enabled) {
            startRealisticSnowfall();
        }
        if (theme === 'christmas') {
            startRealisticStage(config);
        }
    }

    /* ======================================================================
       1. REALISTYCZNE OPADY ŚNIEGU — WYŁĄCZNIE KRYSZTAŁKI ŚNIEŻYNEK (z-index: 1)
       ====================================================================== */

    function createRealisticSnowSprites() {
        const sprites = [];
        const size = 96;
        const half = size / 2;

        function makeSnowflakeSprite(variant) {
            const c = document.createElement('canvas');
            c.width = size;
            c.height = size;
            const ctx = c.getContext('2d');
            if (!ctx) {
                return null;
            }

            ctx.translate(half, half);
            ctx.scale(1.5, 1.5);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            function strokeCrystal(color, widthScale) {
                ctx.strokeStyle = color;
                for (let i = 0; i < 6; i++) {
                    ctx.save();
                    ctx.rotate((Math.PI / 3) * i);

                    // Główna igła ramienia
                    ctx.lineWidth = 2.0 * widthScale;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(0, -25);
                    ctx.stroke();

                    // Boczne rozgałęzienia zależne od wariantu kryształka
                    ctx.lineWidth = 1.45 * widthScale;
                    ctx.beginPath();
                    if (variant === 0) {
                        // Klasyczny dendryt gwiazdkowy (2 piętra gałązek)
                        ctx.moveTo(0, -9);
                        ctx.lineTo(-5.8, -14.2);
                        ctx.moveTo(0, -9);
                        ctx.lineTo(5.8, -14.2);
                        ctx.moveTo(0, -16.5);
                        ctx.lineTo(-4.8, -21.2);
                        ctx.moveTo(0, -16.5);
                        ctx.lineTo(4.8, -21.2);
                    } else if (variant === 1) {
                        // Kryształek paprociowy (3 gęste piętra + romb na końcu)
                        ctx.moveTo(0, -7);
                        ctx.lineTo(-4.5, -11);
                        ctx.moveTo(0, -7);
                        ctx.lineTo(4.5, -11);
                        ctx.moveTo(0, -13);
                        ctx.lineTo(-6.2, -18.2);
                        ctx.moveTo(0, -13);
                        ctx.lineTo(6.2, -18.2);
                        ctx.moveTo(0, -19.5);
                        ctx.lineTo(-3.4, -23);
                        ctx.moveTo(0, -19.5);
                        ctx.lineTo(3.4, -23);
                    } else if (variant === 2) {
                        // Gwiazdka z wewnętrznym sześciokątem kryształowym
                        ctx.moveTo(-4.5, -7.8);
                        ctx.lineTo(4.5, -7.8);
                        ctx.moveTo(0, -13.5);
                        ctx.lineTo(-5.6, -18.6);
                        ctx.moveTo(0, -13.5);
                        ctx.lineTo(5.6, -18.6);
                        ctx.moveTo(0, -20.5);
                        ctx.lineTo(-2.8, -23.5);
                        ctx.moveTo(0, -20.5);
                        ctx.lineTo(2.8, -23.5);
                    } else if (variant === 3) {
                        // Filigranowa śnieżynka z rozwidleniem na końcówkach i rombem
                        ctx.moveTo(0, -10.5);
                        ctx.lineTo(-4.2, -14.2);
                        ctx.lineTo(0, -17.8);
                        ctx.lineTo(4.2, -14.2);
                        ctx.closePath();
                        ctx.moveTo(0, -20.5);
                        ctx.lineTo(-4.2, -24.5);
                        ctx.moveTo(0, -20.5);
                        ctx.lineTo(4.2, -24.5);
                    } else {
                        // Smukły kryształek igiełkowy z delikatnymi bocznymi promieniami
                        ctx.moveTo(0, -8.5);
                        ctx.lineTo(-4.2, -12.5);
                        ctx.moveTo(0, -8.5);
                        ctx.lineTo(4.2, -12.5);
                        ctx.moveTo(0, -15.5);
                        ctx.lineTo(-5.2, -20.5);
                        ctx.moveTo(0, -15.5);
                        ctx.lineTo(5.2, -20.5);
                        // Krótki promień pośredni między ramionami
                        ctx.save();
                        ctx.rotate(Math.PI / 6);
                        ctx.moveTo(0, 0);
                        ctx.lineTo(0, -11.5);
                        ctx.restore();
                    }
                    ctx.stroke();
                    ctx.restore();
                }
            }

            // Czysta, wyrazista biel śnieżynki z delikatnym miękkim cieniem odcinającym od tła
            ctx.save();
            ctx.shadowColor = 'rgba(65, 102, 134, 0.45)';
            ctx.shadowBlur = 3.5;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0.8;
            strokeCrystal('#ffffff', 1.38);
            ctx.restore();

            // Druga warstwa czystej bieli dla pełnej jasności i ostrości kryształka
            strokeCrystal('#ffffff', 1.12);

            // Mały krystaliczny biały sześciokąt w samym środku
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (Math.PI / 3) * i;
                const px = Math.cos(a) * 3.4;
                const py = Math.sin(a) * 3.4;
                if (i === 0) {
                    ctx.moveTo(px, py);
                } else {
                    ctx.lineTo(px, py);
                }
            }
            ctx.closePath();
            ctx.fill();

            return { canvas: c, isCrystal: true };
        }

        for (let v = 0; v < 5; v++) {
            const sp = makeSnowflakeSprite(v);
            if (sp) {
                sprites.push(sp);
            }
        }

        return sprites;
    }

    function startRealisticSnowfall() {
        const canvas = document.createElement('canvas');
        canvas.className = 'christmas-snow-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(canvas, document.body.firstChild);

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }

        const sprites = createRealisticSnowSprites();
        if (sprites.length === 0) {
            return;
        }

        let width = window.innerWidth;
        let height = window.innerHeight;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);
        let flakes = [];
        let rafId = null;
        let lastTime = 0;

        function createFlake(randomY) {
            const depth = Math.random(); // 0 = daleko, 1 = blisko
            const sprite = sprites[Math.floor(Math.random() * sprites.length)];

            let size;
            let speedY;
            let opacity;
            let windFactor;

            if (depth < 0.38) {
                size = 20 + Math.random() * 10;
                speedY = 24 + Math.random() * 20;
                opacity = 0.78 + Math.random() * 0.18;
                windFactor = 0.58;
            } else if (depth < 0.80) {
                size = 32 + Math.random() * 16;
                speedY = 42 + Math.random() * 32;
                opacity = 0.88 + Math.random() * 0.12;
                windFactor = 0.96;
            } else {
                size = 50 + Math.random() * 24;
                speedY = 64 + Math.random() * 36;
                opacity = 0.90 + Math.random() * 0.10;
                windFactor = 1.28;
            }

            return {
                x: Math.random() * width,
                y: randomY ? Math.random() * height : -size - Math.random() * 60,
                size: size,
                speedY: speedY,
                windFactor: windFactor,
                swayAmp: 6 + Math.random() * 16,
                swaySpeed: 0.4 + Math.random() * 0.85,
                swayPhase: Math.random() * Math.PI * 2,
                tumblePhase: Math.random() * Math.PI * 2,
                tumbleSpeed: 0.7 + Math.random() * 1.4,
                angle: Math.random() * Math.PI * 2,
                spin: (-0.5 + Math.random() * 1.0),
                opacity: opacity,
                sprite: sprite,
            };
        }

        function targetCount() {
            return Math.min(200, Math.max(95, Math.floor(width / 8)));
        }

        function resize() {
            width = window.innerWidth;
            height = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 2);

            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = width + 'px';
            canvas.style.height = height + 'px';

            const desired = targetCount();
            while (flakes.length < desired) {
                flakes.push(createFlake(true));
            }
            if (flakes.length > desired) {
                flakes.length = desired;
            }
        }

        function tick(ts) {
            if (!lastTime) {
                lastTime = ts;
            }
            const dt = Math.min((ts - lastTime) / 1000, 0.05);
            lastTime = ts;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, width, height);

            const t = ts / 1000;
            // Spójne podmuchy zimowego wiatru dla wszystkich płatków
            const gustX = 14 + Math.sin(t * 0.32) * 16 + Math.sin(t * 0.11 + 1.4) * 12;

            for (let i = 0; i < flakes.length; i++) {
                const f = flakes[i];
                const localSway = Math.sin(t * f.swaySpeed + f.swayPhase) * f.swayAmp;
                f.y += f.speedY * dt;
                f.x += (gustX * f.windFactor + localSway) * dt;
                f.angle += f.spin * dt;
                f.tumblePhase += f.tumbleSpeed * dt;

                if (f.y > height + f.size) {
                    flakes[i] = createFlake(false);
                    continue;
                }
                if (f.x < -f.size * 2) {
                    f.x = width + f.size;
                } else if (f.x > width + f.size * 2) {
                    f.x = -f.size;
                }

                const scaleX = f.sprite.isCrystal ? (0.58 + 0.42 * Math.abs(Math.cos(f.tumblePhase))) : 1;

                ctx.save();
                ctx.globalAlpha = f.opacity;
                ctx.translate(f.x, f.y);
                ctx.rotate(f.angle);
                ctx.scale(scaleX, 1);
                ctx.drawImage(f.sprite.canvas, -f.size / 2, -f.size / 2, f.size, f.size);
                ctx.restore();
            }

            rafId = window.requestAnimationFrame(tick);
        }

        function start() {
            if (rafId === null) {
                lastTime = 0;
                rafId = window.requestAnimationFrame(tick);
            }
        }

        function stop() {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
        }

        resize();
        window.addEventListener('resize', resize, { passive: true });
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) {
                stop();
            } else {
                start();
            }
        });
        start();
    }

    /* ======================================================================
       2. CHROMA-KEY CUTOUT + CIENIOWANE GRAFIKI FALLBACKOWE
       ====================================================================== */

    /**
     * Usuwa jednolite tło magenta (#FF00FF) z wygenerowanych ilustracji 3D z miękkim
     * antyaliasingiem krawędzi i tłumieniem poświaty (de-spill), zwracając pełny canvas bez przycinania.
     */
    function extractChromaCanvas(img, maxDim) {
        const limit = maxDim || 600;
        const scale = Math.min(1, limit / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));

        const src = document.createElement('canvas');
        src.width = w;
        src.height = h;
        const sctx = src.getContext('2d', { willReadFrequently: true });
        if (!sctx) {
            return null;
        }
        sctx.drawImage(img, 0, 0, w, h);

        const imgData = sctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const total = w * h;
        const bgMask = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        function magentaScore(idx) {
            const p = idx * 4;
            return Math.min(data[p], data[p + 2]) - data[p + 1];
        }

        function isBorderMagenta(idx) {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            return Math.min(r, b) - g > 72 && r > 115 && b > 115;
        }

        function isStrongInteriorMagenta(idx) {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            return Math.min(r, b) - g > 135 && r > 175 && b > 175 && g < 72;
        }

        function enqueue(idx) {
            if (!bgMask[idx]) {
                bgMask[idx] = 1;
                queue[tail++] = idx;
            }
        }

        for (let x = 0; x < w; x++) {
            if (isBorderMagenta(x)) {
                enqueue(x);
            }
            const bot = (h - 1) * w + x;
            if (isBorderMagenta(bot)) {
                enqueue(bot);
            }
        }
        for (let y = 1; y < h - 1; y++) {
            const left = y * w;
            if (isBorderMagenta(left)) {
                enqueue(left);
            }
            const right = y * w + (w - 1);
            if (isBorderMagenta(right)) {
                enqueue(right);
            }
        }
        for (let idx = 0; idx < total; idx++) {
            if (!bgMask[idx] && isStrongInteriorMagenta(idx)) {
                enqueue(idx);
            }
        }

        while (head < tail) {
            const idx = queue[head++];
            const x = idx % w;
            const y = (idx - x) / w;

            if (x > 0 && !bgMask[idx - 1] && isBorderMagenta(idx - 1)) {
                enqueue(idx - 1);
            }
            if (x < w - 1 && !bgMask[idx + 1] && isBorderMagenta(idx + 1)) {
                enqueue(idx + 1);
            }
            if (y > 0 && !bgMask[idx - w] && isBorderMagenta(idx - w)) {
                enqueue(idx - w);
            }
            if (y < h - 1 && !bgMask[idx + w] && isBorderMagenta(idx + w)) {
                enqueue(idx + w);
            }
        }

        const nearBg = new Uint8Array(total);
        for (let idx = 0; idx < total; idx++) {
            if (!bgMask[idx]) {
                continue;
            }
            data[idx * 4 + 3] = 0;
            const x = idx % w;
            const y = (idx - x) / w;
            for (let dy = -2; dy <= 2; dy++) {
                const ny = y + dy;
                if (ny < 0 || ny >= h) {
                    continue;
                }
                for (let dx = -2; dx <= 2; dx++) {
                    const nx = x + dx;
                    if (nx < 0 || nx >= w) {
                        continue;
                    }
                    const nIdx = ny * w + nx;
                    if (!bgMask[nIdx]) {
                        nearBg[nIdx] = 1;
                    }
                }
            }
        }

        for (let idx = 0; idx < total; idx++) {
            if (bgMask[idx] || !nearBg[idx]) {
                continue;
            }
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const m = magentaScore(idx);
            if (m > 18) {
                data[p + 3] = Math.round(Math.max(0, Math.min(1, (105 - m) / 87)) * 255);
            }
            const spill = Math.min(r, b) - g;
            if (spill > 0) {
                data[p] = Math.max(0, Math.round(r - spill * 0.72));
                data[p + 2] = Math.max(0, Math.round(b - spill * 0.88));
            }
        }

        sctx.putImageData(imgData, 0, 0);
        return src;
    }

    function cropCanvas(srcCanvas, padPx) {
        const w = srcCanvas.width;
        const h = srcCanvas.height;
        const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
        if (!sctx) {
            return null;
        }
        const data = sctx.getImageData(0, 0, w, h).data;
        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;

        for (let y = 0; y < h; y++) {
            const row = y * w;
            for (let x = 0; x < w; x++) {
                if (data[(row + x) * 4 + 3] > 12) {
                    if (x < minX) { minX = x; }
                    if (x > maxX) { maxX = x; }
                    if (y < minY) { minY = y; }
                    if (y > maxY) { maxY = y; }
                }
            }
        }
        if (maxX <= minX || maxY <= minY) {
            return null;
        }

        const pad = padPx !== undefined ? padPx : 2;
        minX = Math.max(0, minX - pad);
        minY = Math.max(0, minY - pad);
        maxX = Math.min(w - 1, maxX + pad);
        maxY = Math.min(h - 1, maxY + pad);

        const cw = maxX - minX + 1;
        const ch = maxY - minY + 1;
        const out = document.createElement('canvas');
        out.width = cw;
        out.height = ch;
        const octx = out.getContext('2d');
        if (!octx) {
            return null;
        }
        octx.drawImage(srcCanvas, minX, minY, cw, ch, 0, 0, cw, ch);

        return {
            canvas: out,
            ox: minX,
            oy: minY,
            width: cw,
            height: ch,
        };
    }

    function processChromaCutout(img) {
        const src = extractChromaCanvas(img, 580);
        if (!src) {
            return null;
        }
        const cropped = cropCanvas(src, 2);
        if (!cropped) {
            return null;
        }
        const w = src.width;
        const h = src.height;
        return {
            canvas: cropped.canvas,
            width: cropped.width,
            height: cropped.height,
            aspect: cropped.width / cropped.height,
            isRaster: true,
            mapU: function (origU) { return (origU * w - cropped.ox) / cropped.width; },
            mapV: function (origV) { return (origV * h - cropped.oy) / cropped.height; },
        };
    }

    function traceNormPoly(ctx, poly, w, h) {
        ctx.beginPath();
        for (let i = 0; i < poly.length; i++) {
            const x = poly[i][0] * w;
            const y = poly[i][1] * h;
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
    }

    function sampleLimbJointColor(canvas, px, py, radius) {
        const w = canvas.width;
        const h = canvas.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
            return null;
        }
        const sx = Math.max(0, Math.round(px - radius * 1.4));
        const sy = Math.max(0, Math.round(py - radius * 0.4));
        const sw = Math.min(w - sx, Math.max(1, Math.round(radius * 2.8)));
        const sh = Math.min(h - sy, Math.max(1, Math.round(radius * 2.4)));
        const data = ctx.getImageData(sx, sy, sw, sh).data;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] > 180) {
                rSum += data[i];
                gSum += data[i + 1];
                bSum += data[i + 2];
                count++;
            }
        }
        if (count < 8) {
            return null;
        }
        return {
            r: Math.round(rSum / count),
            g: Math.round(gSum / count),
            b: Math.round(bSum / count),
        };
    }

    /**
     * Dzieli wyciętą ilustrację 3D na artykułowaną kukiełkę 2D (tułów + osobno obracające się nogi
     * z miękkim wtapianiem krawędzi i automatycznym wypełnieniem stawu biodrowego/barkowego).
     */
    function buildPuppetFromCanvas(cutCanvas, rigSpec) {
        const w = cutCanvas.width;
        const h = cutCanvas.height;

        const charCanvas = document.createElement('canvas');
        charCanvas.width = w;
        charCanvas.height = h;
        const cctx = charCanvas.getContext('2d');
        if (!cctx) {
            return null;
        }
        if (rigSpec.regionPoly) {
            cctx.save();
            traceNormPoly(cctx, rigSpec.regionPoly, w, h);
            cctx.clip();
            cctx.drawImage(cutCanvas, 0, 0);
            cctx.restore();
        } else {
            cctx.drawImage(cutCanvas, 0, 0);
        }

        const charBounds = cropCanvas(charCanvas, 1);
        if (!charBounds) {
            return null;
        }
        const cx = charBounds.ox + charBounds.width * 0.5;
        const cy = charBounds.oy + charBounds.height * 0.5;

        // 1. Tułów (oryginał minus strefy ruchomych nóg z miękkim przejściem)
        const torsoFull = document.createElement('canvas');
        torsoFull.width = w;
        torsoFull.height = h;
        const tctx = torsoFull.getContext('2d');
        tctx.drawImage(charCanvas, 0, 0);

        if (rigSpec.torsoErasePolys && rigSpec.torsoErasePolys.length > 0) {
            const eraseMask = document.createElement('canvas');
            eraseMask.width = w;
            eraseMask.height = h;
            const ectx = eraseMask.getContext('2d');
            if (rigSpec.torsoFeather) {
                ectx.filter = 'blur(' + rigSpec.torsoFeather + 'px)';
            }
            ectx.fillStyle = '#ffffff';
            for (let i = 0; i < rigSpec.torsoErasePolys.length; i++) {
                traceNormPoly(ectx, rigSpec.torsoErasePolys[i], w, h);
                ectx.fill();
            }
            tctx.globalCompositeOperation = 'destination-out';
            tctx.drawImage(eraseMask, 0, 0);
            tctx.globalCompositeOperation = 'source-over';
        }
        const torsoCropped = cropCanvas(torsoFull, 2);
        if (!torsoCropped) {
            return null;
        }

        // 2. Poszczególne ruchome nogi (wycięte osobno wokół anatomicznych punktów obrotu)
        const backLimbs = [];
        const frontLimbs = [];

        for (let i = 0; i < rigSpec.parts.length; i++) {
            const part = rigSpec.parts[i];
            const px = part.pivot[0] * w;
            const py = part.pivot[1] * h;

            const limbMask = document.createElement('canvas');
            limbMask.width = w;
            limbMask.height = h;
            const mctx = limbMask.getContext('2d');
            if (part.feather) {
                mctx.filter = 'blur(' + part.feather + 'px)';
            }
            mctx.fillStyle = '#ffffff';
            traceNormPoly(mctx, part.poly, w, h);
            mctx.fill();

            const limbFull = document.createElement('canvas');
            limbFull.width = w;
            limbFull.height = h;
            const lctx = limbFull.getContext('2d');
            lctx.drawImage(charCanvas, 0, 0);
            lctx.globalCompositeOperation = 'destination-in';
            lctx.drawImage(limbMask, 0, 0);
            lctx.globalCompositeOperation = 'source-over';

            // Miękki mostek stawowy w kolorze nogi pod spodem — zero szczelin przy dużym wymachu
            if (part.capRadius) {
                const capR = part.capRadius * Math.min(w, h);
                const col = sampleLimbJointColor(limbFull, px, py, capR);
                if (col) {
                    lctx.save();
                    lctx.globalCompositeOperation = 'destination-over';
                    const grad = lctx.createRadialGradient(px, py, capR * 0.15, px, py, capR);
                    grad.addColorStop(0, 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',0.98)');
                    grad.addColorStop(0.65, 'rgba(' + Math.round(col.r * 0.86) + ',' + Math.round(col.g * 0.86) + ',' + Math.round(col.b * 0.86) + ',0.92)');
                    grad.addColorStop(1, 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',0)');
                    lctx.fillStyle = grad;
                    lctx.beginPath();
                    lctx.arc(px, py, capR, 0, Math.PI * 2);
                    lctx.fill();
                    lctx.restore();
                }
            }

            const limbCropped = cropCanvas(limbFull, 2);
            if (!limbCropped) {
                continue;
            }
            const limbObj = {
                name: part.name,
                canvas: limbCropped.canvas,
                ox: limbCropped.ox,
                oy: limbCropped.oy,
                w: limbCropped.width,
                h: limbCropped.height,
                px: px,
                py: py,
            };
            if (part.layer === 'front') {
                frontLimbs.push(limbObj);
            } else {
                backLimbs.push(limbObj);
            }
        }

        return {
            isPuppet: true,
            isRaster: true,
            origW: w,
            origH: h,
            cx: cx,
            cy: cy,
            cw: charBounds.width,
            ch: charBounds.height,
            aspect: charBounds.width / charBounds.height,
            torso: {
                canvas: torsoCropped.canvas,
                ox: torsoCropped.ox,
                oy: torsoCropped.oy,
                w: torsoCropped.width,
                h: torsoCropped.height,
            },
            backLimbs: backLimbs,
            frontLimbs: frontLimbs,
        };
    }

    function svgToCanvas(svgMarkup, width, height) {
        return new Promise(function (resolve) {
            const img = new Image();
            img.onload = function () {
                const c = document.createElement('canvas');
                c.width = width;
                c.height = height;
                const ctx = c.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0, width, height);
                }
                resolve(c);
            };
            img.onerror = function () { resolve(null); };
            img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgMarkup);
        });
    }

    function svgToSprite(svgMarkup, width, height) {
        return svgToCanvas(svgMarkup, width, height).then(function (c) {
            if (!c) {
                return null;
            }
            return {
                canvas: c,
                width: width,
                height: height,
                aspect: width / height,
                isRaster: false,
                mapU: function (u) { return u; },
                mapV: function (v) { return v; },
            };
        });
    }

    function buildSvgPuppet(config) {
        const promises = [svgToCanvas(config.torsoSvg, config.w, config.h)];
        for (let i = 0; i < config.limbs.length; i++) {
            promises.push(svgToCanvas(config.limbs[i].svg, config.w, config.h));
        }
        return Promise.all(promises).then(function (canvases) {
            const torsoC = canvases[0];
            if (!torsoC) {
                return null;
            }
            const backLimbs = [];
            const frontLimbs = [];
            for (let i = 0; i < config.limbs.length; i++) {
                const lc = canvases[i + 1];
                if (!lc) {
                    continue;
                }
                const spec = config.limbs[i];
                const obj = {
                    name: spec.name,
                    canvas: lc,
                    ox: 0,
                    oy: 0,
                    w: config.w,
                    h: config.h,
                    px: spec.pivot[0] * config.w,
                    py: spec.pivot[1] * config.h,
                };
                if (spec.layer === 'front') {
                    frontLimbs.push(obj);
                } else {
                    backLimbs.push(obj);
                }
            }
            return {
                isPuppet: true,
                isRaster: false,
                origW: config.w,
                origH: config.h,
                cx: config.w * 0.5,
                cy: config.h * 0.5,
                cw: config.w,
                ch: config.h,
                aspect: config.w / config.h,
                torso: { canvas: torsoC, ox: 0, oy: 0, w: config.w, h: config.h },
                backLimbs: backLimbs,
                frontLimbs: frontLimbs,
            };
        });
    }

    /**
     * Ładuje ilustrację 3D z /app/images/christmas/, wycina tło chroma-key;
     * jeśli pliku jeszcze nie skopiowano, płynnie używa bogato cieniowanego wariantu wektorowego.
     */
    function buildSantaFrontHeadSvg() {
        return (
            '<svg viewBox="0 0 150 175" xmlns="http://www.w3.org/2000/svg">'
            + '<defs>'
            + '  <radialGradient id="sfSkin" cx="46%" cy="38%" r="60%">'
            + '    <stop offset="0%" stop-color="#ffe1c6"/><stop offset="58%" stop-color="#f4b792"/><stop offset="100%" stop-color="#d48966"/>'
            + '  </radialGradient>'
            + '  <radialGradient id="sfCheek" cx="50%" cy="50%" r="50%">'
            + '    <stop offset="0%" stop-color="#ef4444" stop-opacity="0.46"/><stop offset="100%" stop-color="#ef4444" stop-opacity="0"/>'
            + '  </radialGradient>'
            + '  <linearGradient id="sfHat" x1="0.2" y1="0" x2="0.8" y2="1">'
            + '    <stop offset="0%" stop-color="#dc2626"/><stop offset="48%" stop-color="#9f1215"/><stop offset="100%" stop-color="#610a0d"/>'
            + '  </linearGradient>'
            + '  <radialGradient id="sfBeard" cx="48%" cy="32%" r="68%">'
            + '    <stop offset="0%" stop-color="#ffffff"/><stop offset="68%" stop-color="#f1ede6"/><stop offset="100%" stop-color="#d5cec3"/>'
            + '  </radialGradient>'
            + '  <linearGradient id="sfFur" x1="0" y1="0" x2="0" y2="1">'
            + '    <stop offset="0%" stop-color="#ffffff"/><stop offset="65%" stop-color="#f4f0e8"/><stop offset="100%" stop-color="#cfc7ba"/>'
            + '  </linearGradient>'
            + '</defs>'
            // Opadająca część czapki z pomponem po lewej stronie
            + '<path d="M 46 34 C 24 44, 16 68, 18 92 C 30 88, 38 72, 46 58 Z" fill="url(#sfHat)"/>'
            + '<circle cx="17" cy="96" r="12.5" fill="url(#sfFur)"/>'
            + '<circle cx="14" cy="92" r="4.5" fill="#ffffff" opacity="0.72"/>'
            // Puszyste siwe włosy po bokach
            + '<ellipse cx="44" cy="84" rx="14" ry="18" fill="url(#sfBeard)"/>'
            + '<ellipse cx="108" cy="84" rx="14" ry="18" fill="url(#sfBeard)"/>'
            // Obfita, kręcona biała broda (wielowarstwowa 3D)
            + '<path d="M 38 92 C 34 128, 52 162, 76 167 C 102 162, 118 128, 114 92 C 102 82, 50 82, 38 92 Z" fill="url(#sfBeard)"/>'
            + '<path d="M 46 116 C 52 145, 68 158, 76 160 C 86 158, 102 144, 106 116" fill="none" stroke="rgba(168, 160, 148, 0.42)" stroke-width="2.4" stroke-linecap="round"/>'
            + '<path d="M 56 126 Q 76 144 96 126" fill="none" stroke="rgba(168, 160, 148, 0.36)" stroke-width="2" stroke-linecap="round"/>'
            // Twarz Mikołaja zwrócona przodem do ekranu
            + '<ellipse cx="76" cy="76" rx="31" ry="30" fill="url(#sfSkin)"/>'
            // Ciepłe rumieńce
            + '<ellipse cx="56" cy="83" rx="10" ry="7.5" fill="url(#sfCheek)"/>'
            + '<ellipse cx="96" cy="83" rx="10" ry="7.5" fill="url(#sfCheek)"/>'
            // Krzaczaste białe brwi
            + '<path d="M 54 63 Q 63 57 70 62" fill="none" stroke="#ffffff" stroke-width="5.2" stroke-linecap="round"/>'
            + '<path d="M 82 62 Q 90 57 98 63" fill="none" stroke="#ffffff" stroke-width="5.2" stroke-linecap="round"/>'
            // Życzliwe, błyszczące oczy patrzące prosto na użytkownika
            + '<ellipse cx="63.5" cy="72" rx="5.2" ry="4.4" fill="#ffffff"/>'
            + '<ellipse cx="88.5" cy="72" rx="5.2" ry="4.4" fill="#ffffff"/>'
            + '<circle cx="64" cy="72.3" r="3" fill="#2563eb"/><circle cx="88.8" cy="72.3" r="3" fill="#2563eb"/>'
            + '<circle cx="64.2" cy="72.3" r="1.6" fill="#0f172a"/><circle cx="89" cy="72.3" r="1.6" fill="#0f172a"/>'
            + '<circle cx="62.7" cy="70.8" r="1.2" fill="#ffffff"/><circle cx="87.5" cy="70.8" r="1.2" fill="#ffffff"/>'
            // Radosne zmarszczki śmiechu pod oczami
            + '<path d="M 55 77 Q 63 74.5 70 77 M 82 77 Q 89 74.5 97 77" fill="none" stroke="#c87d5b" stroke-width="1.4" stroke-linecap="round"/>'
            // Okrągły, rumiany nos Mikołaja
            + '<ellipse cx="76" cy="81.5" rx="7.6" ry="5.8" fill="#ea8f72"/>'
            + '<ellipse cx="74" cy="79.5" rx="3.4" ry="2.1" fill="#ffd8c2" opacity="0.72"/>'
            // Puszyste wąsy pod nosem (usta są animowane w locie pod wąsami)
            + '<path d="M 76 86 C 65 82, 48 86, 42 96 C 54 100, 68 96, 76 91 C 84 96, 98 100, 110 96 C 104 86, 87 82, 76 86 Z" fill="url(#sfFur)"/>'
            // Aksamitna czapka św. Mikołaja z grubym białym futerkiem
            + '<path d="M 41 52 C 46 14, 102 10, 112 52 Z" fill="url(#sfHat)"/>'
            + '<path d="M 58 24 Q 76 18 96 42" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="4.5" stroke-linecap="round"/>'
            + '<path d="M 38 48 C 56 38, 96 38, 115 48 C 120 55, 116 64, 108 62 C 90 54, 62 54, 44 62 C 36 64, 33 55, 38 48 Z" fill="url(#sfFur)"/>'
            + '</svg>'
        );
    }

    function buildSantaWavingArmSvg() {
        return (
            '<svg viewBox="0 0 130 150" xmlns="http://www.w3.org/2000/svg">'
            + '<defs>'
            + '  <linearGradient id="saSleeve" x1="0" y1="0" x2="1" y2="1">'
            + '    <stop offset="0%" stop-color="#c81e22"/><stop offset="52%" stop-color="#961114"/><stop offset="100%" stop-color="#5d090c"/>'
            + '  </linearGradient>'
            + '  <linearGradient id="saFur" x1="0" y1="0" x2="0" y2="1">'
            + '    <stop offset="0%" stop-color="#ffffff"/><stop offset="70%" stop-color="#efeae0"/><stop offset="100%" stop-color="#cbc2b4"/>'
            + '  </linearGradient>'
            + '  <radialGradient id="saGlove" cx="40%" cy="35%" r="65%">'
            + '    <stop offset="0%" stop-color="#9c6238"/><stop offset="55%" stop-color="#6e3e1e"/><stop offset="100%" stop-color="#3d200d"/>'
            + '  </radialGradient>'
            + '</defs>'
            // Rękaw aksamitny unoszący się od ramienia (punkt obrotu: 34, 118) ku górze
            + '<path d="M 28 122 C 22 100, 38 78, 56 64 L 84 74 C 72 96, 60 116, 44 130 C 35 135, 29 130, 28 122 Z" fill="url(#saSleeve)"/>'
            + '<path d="M 38 112 Q 52 92 66 76" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="4" stroke-linecap="round"/>'
            // Puszysty biały mankiet futerkowy
            + '<path d="M 52 59 C 64 51, 82 54, 92 65 C 95 72, 88 80, 80 79 C 70 72, 58 70, 50 72 C 45 70, 47 62, 52 59 Z" fill="url(#saFur)"/>'
            // Otwarta, machająca brązowa rękawica skórzana zwrócona do ekranu!
            + '<g transform="translate(76, 40) rotate(10)">'
            + '  <ellipse cx="0" cy="8" rx="13.5" ry="15" fill="url(#saGlove)"/>'
            // Kciuk i palce dłoni w geście pozdrowienia
            + '  <path d="M -11 8 C -21 2, -23 -8, -16 -10 C -11 -11, -7 -3, -6 4 Z" fill="url(#saGlove)"/>'
            + '  <rect x="-11" y="-17" width="6.5" height="19" rx="3.2" transform="rotate(-12 -8 -8)" fill="url(#saGlove)"/>'
            + '  <rect x="-4" y="-21" width="6.5" height="22" rx="3.2" transform="rotate(-3 -1 -10)" fill="url(#saGlove)"/>'
            + '  <rect x="3" y="-19" width="6.3" height="20" rx="3.1" transform="rotate(6 6 -9)" fill="url(#saGlove)"/>'
            + '  <rect x="9" y="-14" width="5.6" height="16" rx="2.8" transform="rotate(15 12 -6)" fill="url(#saGlove)"/>'
            + '  <path d="M -6 8 Q 0 13 6 8" fill="none" stroke="rgba(255, 224, 190, 0.25)" stroke-width="1.8" stroke-linecap="round"/>'
            + '</g>'
            + '</svg>'
        );
    }

    function loadSantaSleighBundle() {
        return new Promise(function (resolve) {
            const img = new Image();
            img.onload = function () {
                try {
                    const cut = extractChromaCanvas(img, 620);
                    if (cut) {
                        const normalCrop = cropCanvas(cut, 2);
                        if (normalCrop) {
                            const w = cut.width;
                            const h = cut.height;
                            const normal = {
                                canvas: normalCrop.canvas,
                                width: normalCrop.width,
                                height: normalCrop.height,
                                aspect: normalCrop.width / normalCrop.height,
                                isRaster: true,
                                mapU: function (origU) { return (origU * w - normalCrop.ox) / normalCrop.width; },
                                mapV: function (origV) { return (origV * h - normalCrop.oy) / normalCrop.height; },
                            };

                            // Wariant bez wysuniętej przedniej rękawicy (używany gdy Mikołaj unosi rękę i macha!)
                            const waveCut = document.createElement('canvas');
                            waveCut.width = w;
                            waveCut.height = h;
                            const wctx = waveCut.getContext('2d');
                            wctx.drawImage(cut, 0, 0);

                            const eraseMask = document.createElement('canvas');
                            eraseMask.width = w;
                            eraseMask.height = h;
                            const ectx = eraseMask.getContext('2d');
                            ectx.filter = 'blur(2px)';
                            ectx.fillStyle = '#ffffff';
                            traceNormPoly(ectx, [
                                [0.522, 0.370], [0.598, 0.370], [0.598, 0.448], [0.516, 0.448],
                            ], w, h);
                            ectx.fill();
                            wctx.globalCompositeOperation = 'destination-out';
                            wctx.drawImage(eraseMask, 0, 0);
                            wctx.globalCompositeOperation = 'source-over';

                            const waveOut = document.createElement('canvas');
                            waveOut.width = normalCrop.width;
                            waveOut.height = normalCrop.height;
                            const woctx = waveOut.getContext('2d');
                            woctx.drawImage(
                                waveCut,
                                normalCrop.ox,
                                normalCrop.oy,
                                normalCrop.width,
                                normalCrop.height,
                                0,
                                0,
                                normalCrop.width,
                                normalCrop.height
                            );

                            const waving = {
                                canvas: waveOut,
                                width: normalCrop.width,
                                height: normalCrop.height,
                                aspect: normalCrop.width / normalCrop.height,
                                isRaster: true,
                                mapU: normal.mapU,
                                mapV: normal.mapV,
                            };

                            resolve({ normal: normal, waving: waving });
                            return;
                        }
                    }
                } catch (e) {
                    // fallback poniżej
                }
                svgToSprite(buildFallbackSantaSvg(), 260, 160).then(function (s) {
                    resolve({ normal: s, waving: s });
                });
            };
            img.onerror = function () {
                svgToSprite(buildFallbackSantaSvg(), 260, 160).then(function (s) {
                    resolve({ normal: s, waving: s });
                });
            };
            img.src = ASSET_BASE + 'santa-sleigh.jpg?v=' + ASSET_VER;
        });
    }

    function loadSpriteAsset(filename, fallbackSvg, fallbackW, fallbackH) {
        return new Promise(function (resolve) {
            const img = new Image();
            img.onload = function () {
                try {
                    const sprite = processChromaCutout(img);
                    if (sprite) {
                        resolve(sprite);
                        return;
                    }
                } catch (e) {
                    // fallback poniżej
                }
                svgToSprite(fallbackSvg, fallbackW, fallbackH).then(resolve);
            };
            img.onerror = function () {
                svgToSprite(fallbackSvg, fallbackW, fallbackH).then(resolve);
            };
            img.src = ASSET_BASE + filename + '?v=' + ASSET_VER;
        });
    }

    function rgbToHsv(r, g, b) {
        const rn = r / 255;
        const gn = g / 255;
        const bn = b / 255;
        const max = Math.max(rn, gn, bn);
        const min = Math.min(rn, gn, bn);
        const d = max - min;
        let h = 0;
        if (d > 0.0001) {
            if (max === rn) {
                h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
            } else if (max === gn) {
                h = ((bn - rn) / d + 2) * 60;
            } else {
                h = ((rn - gn) / d + 4) * 60;
            }
        }
        return [h, max === 0 ? 0 : d / max, max];
    }

    function hsvToRgb(h, s, v) {
        const hh = ((h % 360) + 360) % 360;
        const c = v * s;
        const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
        const m = v - c;
        let r = 0;
        let g = 0;
        let b = 0;
        if (hh < 60) { r = c; g = x; b = 0; }
        else if (hh < 120) { r = x; g = c; b = 0; }
        else if (hh < 180) { r = 0; g = c; b = x; }
        else if (hh < 240) { r = 0; g = x; b = c; }
        else if (hh < 300) { r = x; g = 0; b = c; }
        else { r = c; g = 0; b = x; }
        return [
            Math.round((r + m) * 255),
            Math.round((g + m) * 255),
            Math.round((b + m) * 255),
        ];
    }

    /**
     * Selektywnie przefarbowuje stroje, czapki, rajstopy i prezenty elfów 3D,
     * zachowując naturalny odcień skóry, włosów, białego futerka i brązowych butów.
     */
    function recolorElfCanvas(srcCanvas, variant) {
        if (!variant || (!variant.greenShift && !variant.redShift)) {
            return srcCanvas;
        }
        const w = srcCanvas.width;
        const h = srcCanvas.height;
        const out = document.createElement('canvas');
        out.width = w;
        out.height = h;
        const ctx = out.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
            return srcCanvas;
        }
        ctx.drawImage(srcCanvas, 0, 0);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] < 16) {
                continue;
            }
            const hsv = rgbToHsv(data[i], data[i + 1], data[i + 2]);
            let hue = hsv[0];
            let sat = hsv[1];
            let val = hsv[2];
            let changed = false;

            if (variant.greenShift && hue >= 70 && hue <= 174 && sat > 0.24) {
                hue += variant.greenShift;
                sat = Math.min(1, sat * (variant.greenSat || 1));
                val = Math.min(1, val * (variant.greenVal || 1));
                changed = true;
            } else if (variant.redShift && (hue <= 14 || hue >= 338) && sat > 0.46) {
                hue += variant.redShift;
                sat = Math.min(1, sat * (variant.redSat || 1));
                val = Math.min(1, val * (variant.redVal || 1));
                changed = true;
            }

            if (changed) {
                const rgb = hsvToRgb(hue, sat, val);
                data[i] = rgb[0];
                data[i + 1] = rgb[1];
                data[i + 2] = rgb[2];
            }
        }

        ctx.putImageData(imgData, 0, 0);
        return out;
    }

    const ELF_COLOR_VARIANTS = [
        // 1. Klasyczny szmaragd + czerwień
        { greenShift: 0, redShift: 0, tunic: '#15803d', tights: '#b91c1c', gift: '#dc2626', ribbon: '#facc15' },
        // 2. Królewski granat + głębokie bordo
        { greenShift: 96, greenSat: 0.95, greenVal: 1.04, redShift: -22, redSat: 0.92, redVal: 0.92, tunic: '#1d4ed8', tights: '#9f1239', gift: '#be123c', ribbon: '#fef08a' },
        // 3. Zimowy turkus + purpurowy prezent
        { greenShift: 52, greenSat: 0.98, greenVal: 1.05, redShift: -68, redSat: 0.88, redVal: 0.96, tunic: '#0f766e', tights: '#7e22ce', gift: '#9333ea', ribbon: '#fde047' },
        // 4. Śliwkowy fiolet + leśny szmaragd
        { greenShift: 156, greenSat: 0.86, greenVal: 1.02, redShift: 126, redSat: 0.88, redVal: 0.92, tunic: '#6d28d9', tights: '#15803d', gift: '#059669', ribbon: '#fef08a' },
        // 5. Szafir + malinowy rubin
        { greenShift: 82, greenSat: 0.92, greenVal: 1.08, redShift: -8, redSat: 1.02, redVal: 1.02, tunic: '#0369a1', tights: '#e11d48', gift: '#db2777', ribbon: '#fef9c3' },
        // 6. Ciemny świerk + złocisty bursztyn
        { greenShift: 16, greenSat: 0.96, greenVal: 0.96, redShift: 34, redSat: 0.92, redVal: 1.04, tunic: '#166534', tights: '#d97706', gift: '#ea580c', ribbon: '#fef08a' },
    ];

    function loadElfVariantPuppets(filename, rigSpec, variants) {
        return new Promise(function (resolve) {
            const img = new Image();
            img.onload = function () {
                try {
                    const cut = extractChromaCanvas(img, 580);
                    if (cut) {
                        const list = [];
                        for (let i = 0; i < variants.length; i++) {
                            const colored = recolorElfCanvas(cut, variants[i]);
                            const puppet = buildPuppetFromCanvas(colored, rigSpec);
                            if (puppet) {
                                list.push(puppet);
                            }
                        }
                        if (list.length > 0) {
                            resolve(list);
                            return;
                        }
                    }
                } catch (e) {
                    // fallback poniżej
                }
                Promise.all(variants.map(function (v) {
                    return buildFallbackElfPuppet(v);
                })).then(resolve);
            };
            img.onerror = function () {
                Promise.all(variants.map(function (v) {
                    return buildFallbackElfPuppet(v);
                })).then(resolve);
            };
            img.src = ASSET_BASE + filename + '?v=' + ASSET_VER;
        });
    }

    function loadPuppetAsset(filename, rigSpec, fallbackBuilder) {
        return new Promise(function (resolve) {
            const img = new Image();
            img.onload = function () {
                try {
                    const cut = extractChromaCanvas(img, 640);
                    if (cut) {
                        const puppet = buildPuppetFromCanvas(cut, rigSpec);
                        if (puppet) {
                            resolve(puppet);
                            return;
                        }
                    }
                } catch (e) {
                    // fallback poniżej
                }
                fallbackBuilder().then(resolve);
            };
            img.onerror = function () {
                fallbackBuilder().then(resolve);
            };
            img.src = ASSET_BASE + filename + '?v=' + ASSET_VER;
        });
    }

    function loadDualPuppetAsset(filename, specA, specB, fallbackA, fallbackB) {
        return new Promise(function (resolve) {
            const img = new Image();
            img.onload = function () {
                try {
                    const cut = extractChromaCanvas(img, 760);
                    if (cut) {
                        const pA = buildPuppetFromCanvas(cut, specA);
                        const pB = buildPuppetFromCanvas(cut, specB);
                        if (pA && pB) {
                            resolve([pA, pB]);
                            return;
                        }
                    }
                } catch (e) {
                    // fallback poniżej
                }
                Promise.all([fallbackA(), fallbackB()]).then(resolve);
            };
            img.onerror = function () {
                Promise.all([fallbackA(), fallbackB()]).then(resolve);
            };
            img.src = ASSET_BASE + filename + '?v=' + ASSET_VER;
        });
    }

    /* ======================================================================
       2B. KONFIGURACJA STAWÓW I KOŃCZYN DLA ILUSTRACJI 3D
       ====================================================================== */

    const REINDEER_RIG = {
        torsoFeather: 6,
        torsoErasePolys: [
            [
                [0.06, 0.64], [0.275, 0.645], [0.345, 0.69], [0.395, 0.69],
                [0.43, 0.735], [0.555, 0.73], [0.585, 0.705], [0.645, 0.69],
                [0.715, 0.655], [0.92, 0.655], [0.92, 0.98], [0.06, 0.98],
            ],
        ],
        parts: [
            {
                name: 'hindFar',
                layer: 'back',
                pivot: [0.32, 0.635],
                feather: 5,
                capRadius: 0.032,
                poly: [[0.08, 0.62], [0.27, 0.595], [0.35, 0.635], [0.34, 0.69], [0.25, 0.71], [0.185, 0.845], [0.16, 0.90], [0.08, 0.90]],
            },
            {
                name: 'hindNear',
                layer: 'front',
                pivot: [0.36, 0.655],
                feather: 6,
                capRadius: 0.036,
                poly: [[0.335, 0.635], [0.415, 0.65], [0.405, 0.73], [0.295, 0.80], [0.255, 0.94], [0.165, 0.94], [0.185, 0.845], [0.25, 0.71], [0.33, 0.69]],
            },
            {
                name: 'frontFar',
                layer: 'back',
                pivot: [0.64, 0.645],
                feather: 5,
                capRadius: 0.03,
                poly: [[0.61, 0.60], [0.71, 0.615], [0.87, 0.77], [0.86, 0.86], [0.79, 0.85], [0.75, 0.775], [0.70, 0.71], [0.645, 0.685]],
            },
            {
                name: 'frontNear',
                layer: 'front',
                pivot: [0.595, 0.66],
                feather: 6,
                capRadius: 0.036,
                poly: [[0.545, 0.64], [0.65, 0.655], [0.70, 0.71], [0.76, 0.79], [0.81, 0.875], [0.79, 0.93], [0.70, 0.93], [0.625, 0.795], [0.545, 0.735]],
            },
        ],
    };

    const KEVIN_RIG = {
        torsoFeather: 2,
        torsoErasePolys: [
            [[0.16, 0.595], [0.415, 0.598], [0.48, 0.614], [0.548, 0.632], [0.79, 0.74], [0.79, 0.98], [0.16, 0.98]],
        ],
        parts: [
            {
                name: 'backLeg',
                layer: 'back',
                pivot: [0.455, 0.635],
                feather: 3,
                capRadius: 0.044,
                poly: [[0.18, 0.61], [0.455, 0.61], [0.485, 0.695], [0.445, 0.81], [0.18, 0.85]],
            },
            {
                name: 'frontLeg',
                layer: 'back',
                pivot: [0.475, 0.63],
                feather: 3,
                capRadius: 0.046,
                poly: [[0.415, 0.595], [0.55, 0.625], [0.78, 0.78], [0.78, 0.96], [0.57, 0.96], [0.51, 0.73], [0.48, 0.692], [0.425, 0.65]],
            },
        ],
    };

    const MARV_RIG = {
        regionPoly: [[0.0, 0.0], [0.60, 0.0], [0.60, 0.34], [0.536, 0.43], [0.50, 0.64], [0.502, 1.0], [0.0, 1.0]],
        torsoFeather: 2,
        torsoErasePolys: [
            [[0.06, 0.59], [0.155, 0.595], [0.175, 0.636], [0.235, 0.628], [0.285, 0.575], [0.375, 0.575], [0.495, 0.72], [0.50, 0.98], [0.06, 0.98]],
        ],
        parts: [
            {
                name: 'backLeg',
                layer: 'back',
                pivot: [0.285, 0.59],
                feather: 3,
                capRadius: 0.036,
                poly: [[0.06, 0.59], [0.295, 0.575], [0.285, 0.74], [0.235, 0.795], [0.06, 0.83]],
            },
            {
                name: 'frontLeg',
                layer: 'back',
                pivot: [0.315, 0.575],
                feather: 3,
                capRadius: 0.036,
                poly: [[0.285, 0.555], [0.375, 0.565], [0.495, 0.76], [0.50, 0.96], [0.39, 0.96], [0.34, 0.71], [0.28, 0.635]],
            },
        ],
    };

    const HARRY_RIG = {
        regionPoly: [[0.60, 0.0], [1.0, 0.0], [1.0, 1.0], [0.502, 1.0], [0.50, 0.64], [0.536, 0.43], [0.60, 0.34]],
        torsoFeather: 2,
        torsoErasePolys: [
            [[0.495, 0.665], [0.585, 0.672], [0.65, 0.688], [0.725, 0.678], [0.84, 0.74], [0.84, 0.98], [0.495, 0.98]],
        ],
        parts: [
            {
                name: 'backLeg',
                layer: 'back',
                pivot: [0.645, 0.675],
                feather: 3,
                capRadius: 0.038,
                poly: [[0.495, 0.655], [0.665, 0.66], [0.662, 0.785], [0.62, 0.84], [0.495, 0.86]],
            },
            {
                name: 'frontLeg',
                layer: 'back',
                pivot: [0.685, 0.67],
                feather: 3,
                capRadius: 0.04,
                poly: [[0.65, 0.655], [0.755, 0.655], [0.83, 0.78], [0.83, 0.96], [0.68, 0.96], [0.66, 0.77], [0.642, 0.715]],
            },
        ],
    };

    const ELF1_RIG = {
        torsoFeather: 2,
        torsoErasePolys: [
            [[0.10, 0.635], [0.295, 0.635], [0.315, 0.68], [0.365, 0.72], [0.47, 0.738], [0.56, 0.668], [0.625, 0.668], [0.84, 0.74], [0.84, 0.98], [0.10, 0.98]],
        ],
        parts: [
            {
                name: 'backLeg',
                layer: 'back',
                pivot: [0.435, 0.68],
                feather: 3,
                capRadius: 0.042,
                poly: [[0.12, 0.64], [0.468, 0.655], [0.468, 0.76], [0.39, 0.83], [0.12, 0.86]],
            },
            {
                name: 'frontLeg',
                layer: 'back',
                pivot: [0.505, 0.66],
                feather: 3,
                capRadius: 0.042,
                poly: [[0.468, 0.635], [0.60, 0.635], [0.80, 0.76], [0.80, 0.96], [0.58, 0.96], [0.468, 0.755]],
            },
        ],
    };

    const ELF2_RIG = {
        torsoFeather: 2,
        torsoErasePolys: [
            [[0.10, 0.635], [0.29, 0.635], [0.34, 0.695], [0.46, 0.725], [0.515, 0.68], [0.61, 0.67], [0.82, 0.74], [0.82, 0.98], [0.10, 0.98]],
        ],
        parts: [
            {
                name: 'backLeg',
                layer: 'back',
                pivot: [0.425, 0.67],
                feather: 3,
                capRadius: 0.042,
                poly: [[0.12, 0.64], [0.47, 0.65], [0.47, 0.76], [0.39, 0.83], [0.12, 0.85]],
            },
            {
                name: 'frontLeg',
                layer: 'back',
                pivot: [0.52, 0.66],
                feather: 3,
                capRadius: 0.042,
                poly: [[0.47, 0.635], [0.62, 0.645], [0.80, 0.76], [0.80, 0.96], [0.56, 0.96], [0.47, 0.75]],
            },
        ],
    };

    /* ======================================================================
       3. BOGATO CIENIOWANE ILUSTRACJE PAINTERLY (Grinch, Shrek + fallbacki)
       ====================================================================== */

    function buildPainterlyGrinchSvg() {
        return (
            '<svg viewBox="0 0 420 185" xmlns="http://www.w3.org/2000/svg">'
            + '<defs>'
            + '  <linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1">'
            + '    <stop offset="0%" stop-color="#1e6b3a"/><stop offset="55%" stop-color="#14532d"/><stop offset="100%" stop-color="#0a2e1a"/>'
            + '  </linearGradient>'
            + '  <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1">'
            + '    <stop offset="0%" stop-color="#fef08a"/><stop offset="45%" stop-color="#eab308"/><stop offset="100%" stop-color="#92400e"/>'
            + '  </linearGradient>'
            + '  <radialGradient id="gFur" cx="42%" cy="35%" r="65%">'
            + '    <stop offset="0%" stop-color="#a3e635"/><stop offset="55%" stop-color="#65a30d"/><stop offset="100%" stop-color="#365314"/>'
            + '  </radialGradient>'
            + '  <linearGradient id="gCoat" x1="0" y1="0" x2="1" y2="1">'
            + '    <stop offset="0%" stop-color="#ef4444"/><stop offset="55%" stop-color="#b91c1c"/><stop offset="100%" stop-color="#7f1d1d"/>'
            + '  </linearGradient>'
            + '  <radialGradient id="gSack" cx="35%" cy="30%" r="70%">'
            + '    <stop offset="0%" stop-color="#dc2626"/><stop offset="60%" stop-color="#991b1b"/><stop offset="100%" stop-color="#450a0a"/>'
            + '  </radialGradient>'
            + '  <radialGradient id="gDog" cx="40%" cy="30%" r="65%">'
            + '    <stop offset="0%" stop-color="#d69e66"/><stop offset="60%" stop-color="#9a6131"/><stop offset="100%" stop-color="#5c3515"/>'
            + '  </radialGradient>'
            + '  <linearGradient id="gWhiteFur" x1="0" y1="0" x2="0" y2="1">'
            + '    <stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#d6d3d1"/>'
            + '  </linearGradient>'
            + '</defs>'
            // Lejce skórzane
            + '<path d="M 218 86 Q 280 112 346 105" fill="none" stroke="#991b1b" stroke-width="2.4" stroke-linecap="round"/>'
            + '<path d="M 240 110 Q 288 124 334 114" fill="none" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>'
            // Pies Max w skoku z przywiązanym rogiem
            + '<g transform="translate(338, 114)">'
            + '  <path d="M -14 6 L -26 22 L -36 28" fill="none" stroke="#6b3e1a" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>'
            + '  <path d="M 14 4 L 28 16 L 38 25" fill="none" stroke="#6b3e1a" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>'
            + '  <path d="M -22 -4 Q -38 -18 -30 -24 Q -22 -20 -18 -4 Z" fill="url(#gDog)"/>'
            + '  <ellipse cx="0" cy="0" rx="25" ry="12" fill="url(#gDog)"/>'
            + '  <path d="M -16 8 L -28 24 L -39 30" fill="none" stroke="#a66c38" stroke-width="5.8" stroke-linecap="round" stroke-linejoin="round"/>'
            + '  <path d="M 16 4 L 32 13 L 42 22" fill="none" stroke="#a66c38" stroke-width="5.8" stroke-linecap="round" stroke-linejoin="round"/>'
            + '  <path d="M 15 -5 Q 24 -13 27 -24 L 35 -21 Q 31 -7 22 4 Z" fill="url(#gDog)"/>'
            // Róg renifera przywiązany czerwoną wstążką
            + '  <path d="M 28 -28 Q 31 -46 39 -56 M 33 -42 L 24 -49 M 34 -48 L 45 -51" fill="none" stroke="#5c2d0c" stroke-width="3.2" stroke-linecap="round"/>'
            + '  <ellipse cx="34" cy="-21" rx="13" ry="9" transform="rotate(8 34 -21)" fill="url(#gDog)"/>'
            + '  <path d="M 23 -28 Q 26 -11 36 -25" fill="none" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round"/>'
            + '  <ellipse cx="25" cy="-18" rx="5.5" ry="10" transform="rotate(14 25 -18)" fill="#6b3e1a"/>'
            + '  <circle cx="38" cy="-23.5" r="2.2" fill="#1c1917"/><circle cx="38.8" cy="-24.2" r="0.7" fill="#ffffff"/>'
            + '  <ellipse cx="46.5" cy="-20.5" rx="3.4" ry="2.5" fill="#1c1917"/>'
            + '  <path d="M 16 -6 Q 24 -3 30 -11" fill="none" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/>'
            + '  <circle cx="24" cy="-5" r="2.8" fill="url(#gGold)"/>'
            + '</g>'
            // Płozy sań
            + '<path d="M 68 158 L 75 138 M 204 158 L 212 136" fill="none" stroke="url(#gGold)" stroke-width="5.2" stroke-linecap="round"/>'
            + '<path d="M 24 160 C 16 160, 15 151, 22 148 M 24 160 L 236 160 C 258 160, 270 146, 265 130 C 262 122, 253 124, 251 131" fill="none" stroke="url(#gGold)" stroke-width="6.5" stroke-linecap="round"/>'
            // Worek prezentów i choinka z tyłu sań
            + '<g transform="translate(52, 54) rotate(-20)">'
            + '  <polygon points="0,-38 -20,16 20,16" fill="#15803d"/>'
            + '  <polygon points="0,-18 -25,34 25,34" fill="#166534"/>'
            + '  <circle cx="-6" cy="4" r="3.4" fill="#ef4444"/><circle cx="8" cy="14" r="3.4" fill="#facc15"/><circle cx="-10" cy="22" r="3.2" fill="#38bdf8"/>'
            + '  <path d="M 0 -46 L 2.5 -40 L 9 -39 L 4 -35 L 5.5 -29 L 0 -32.5 L -5.5 -29 L -4 -35 L -9 -39 L -2.5 -40 Z" fill="url(#gGold)"/>'
            + '</g>'
            + '<rect x="92" y="34" width="26" height="24" rx="3" transform="rotate(10 105 46)" fill="#1d4ed8"/>'
            + '<path d="M 105 33 L 102 59 M 92 45 L 118 48" stroke="#facc15" stroke-width="3.2"/>'
            + '<rect x="116" y="48" width="22" height="21" rx="3" transform="rotate(-9 127 58)" fill="#d97706"/>'
            + '<path d="M 127 47 L 128 69 M 116 58 L 138 57" stroke="#dc2626" stroke-width="3"/>'
            + '<path d="M 46 124 C 34 86, 54 52, 96 56 C 132 60, 148 84, 146 124 Z" fill="url(#gSack)"/>'
            // Grinch (realistyczne futrzaste cieniowanie + aksamitny płaszcz)
            + '<g>'
            + '  <path d="M 148 122 C 146 90, 162 76, 184 76 C 204 76, 214 92, 212 122 Z" fill="url(#gCoat)"/>'
            + '  <path d="M 184 78 L 184 120" stroke="url(#gWhiteFur)" stroke-width="6.5" stroke-linecap="round"/>'
            + '  <path d="M 150 104 Q 182 108 211 104" fill="none" stroke="#1c1917" stroke-width="5.5"/>'
            + '  <rect x="178" y="99.5" width="11" height="9.5" rx="1.5" fill="none" stroke="url(#gGold)" stroke-width="2.6"/>'
            + '  <path d="M 197 90 Q 212 88 221 85" fill="none" stroke="url(#gCoat)" stroke-width="8.5" stroke-linecap="round"/>'
            + '  <circle cx="216" cy="86.5" r="4.8" fill="url(#gWhiteFur)"/>'
            + '  <ellipse cx="224" cy="85" rx="5.5" ry="4.5" fill="url(#gFur)"/>'
            + '  <ellipse cx="182" cy="77" rx="19" ry="6.5" fill="url(#gWhiteFur)"/>'
            // Futrzasta głowa Grincha
            + '  <path d="M 167 44 C 167 33, 198 33, 199 45 L 204 53 L 210 56 L 204 60 L 207 66 C 199 74, 190 77, 182 77 C 172 77, 162 72, 158 65 L 162 60 L 156 56 L 163 51 Z" fill="url(#gFur)"/>'
            + '  <ellipse cx="179" cy="52.5" rx="4.5" ry="3.4" fill="#facc15" stroke="#365314" stroke-width="1"/>'
            + '  <ellipse cx="193" cy="52.5" rx="4.5" ry="3.4" fill="#facc15" stroke="#365314" stroke-width="1"/>'
            + '  <circle cx="180.5" cy="52.6" r="1.8" fill="#1c1917"/><circle cx="194.5" cy="52.6" r="1.8" fill="#1c1917"/>'
            + '  <path d="M 171 45 L 185 51 M 201 45 L 187 51" fill="none" stroke="#2c4410" stroke-width="3.4" stroke-linecap="round"/>'
            + '  <ellipse cx="187" cy="58.5" rx="3" ry="1.9" fill="#3f6212"/>'
            + '  <path d="M 165 62.5 Q 184 74 203 61" fill="none" stroke="#1a2e05" stroke-width="2.6" stroke-linecap="round"/>'
            // Czapka Mikołaja
            + '  <path d="M 172 34 C 157 28, 146 35, 142 46 C 151 46, 160 41, 169 41 Z" fill="url(#gCoat)"/>'
            + '  <path d="M 165 42 C 168 21, 196 21, 200 42 Z" fill="url(#gCoat)"/>'
            + '  <rect x="162" y="38.5" width="42" height="8" rx="4" fill="url(#gWhiteFur)"/>'
            + '  <circle cx="141" cy="47" r="5.5" fill="url(#gWhiteFur)"/>'
            + '</g>'
            // Korpus sań Grincha
            + '<path d="M 30 94 C 45 91, 60 103, 80 110 C 120 120, 182 120, 226 105 C 240 99, 250 88, 259 85 C 266 88, 260 108, 245 128 C 228 144, 202 146, 172 146 L 64 146 C 42 146, 30 128, 28 105 C 26 98, 27 94, 30 94 Z" fill="url(#gWood)"/>'
            + '<path d="M 30 94 C 45 91, 60 103, 80 110 C 120 120, 182 120, 226 105 C 240 99, 250 88, 259 85" fill="none" stroke="url(#gGold)" stroke-width="4.8" stroke-linecap="round"/>'
            + '<path d="M 60 132 Q 104 121 148 132 T 222 128" fill="none" stroke="url(#gGold)" stroke-width="2.4" stroke-linecap="round" opacity="0.88"/>'
            + '</svg>'
        );
    }

    function buildPainterlyShrekPuppet() {
        return buildSvgPuppet({
            w: 220,
            h: 250,
            torsoSvg: '<svg viewBox="0 0 220 250" xmlns="http://www.w3.org/2000/svg">'
                + '<defs>'
                + '  <radialGradient id="shSkin" cx="38%" cy="30%" r="68%">'
                + '    <stop offset="0%" stop-color="#c3df66"/><stop offset="48%" stop-color="#8ab030"/><stop offset="85%" stop-color="#5d7c1b"/><stop offset="100%" stop-color="#3e5510"/>'
                + '  </radialGradient>'
                + '  <radialGradient id="shCheek" cx="50%" cy="50%" r="50%">'
                + '    <stop offset="0%" stop-color="#d4e157" stop-opacity="0.45"/><stop offset="100%" stop-color="#8ab030" stop-opacity="0"/>'
                + '  </radialGradient>'
                + '  <linearGradient id="shTunic" x1="0" y1="0" x2="1" y2="1">'
                + '    <stop offset="0%" stop-color="#fcf8ee"/><stop offset="55%" stop-color="#e7dec8"/><stop offset="100%" stop-color="#bfb296"/>'
                + '  </linearGradient>'
                + '  <linearGradient id="shVest" x1="0" y1="0" x2="1" y2="1">'
                + '    <stop offset="0%" stop-color="#7c4e2c"/><stop offset="50%" stop-color="#523018"/><stop offset="100%" stop-color="#2e180a"/>'
                + '  </linearGradient>'
                + '  <linearGradient id="shBelt" x1="0" y1="0" x2="0" y2="1">'
                + '    <stop offset="0%" stop-color="#3d2312"/><stop offset="55%" stop-color="#221208"/><stop offset="100%" stop-color="#120904"/>'
                + '  </linearGradient>'
                + '  <linearGradient id="shBrass" x1="0" y1="0" x2="1" y2="1">'
                + '    <stop offset="0%" stop-color="#fef08a"/><stop offset="45%" stop-color="#d97706"/><stop offset="100%" stop-color="#78350f"/>'
                + '  </linearGradient>'
                + '  <linearGradient id="shHatRed" x1="0.2" y1="0" x2="0.8" y2="1">'
                + '    <stop offset="0%" stop-color="#f87171"/><stop offset="35%" stop-color="#dc2626"/><stop offset="78%" stop-color="#991b1b"/><stop offset="100%" stop-color="#5c0f0f"/>'
                + '  </linearGradient>'
                + '  <linearGradient id="shFur" x1="0" y1="0" x2="0" y2="1">'
                + '    <stop offset="0%" stop-color="#ffffff"/><stop offset="65%" stop-color="#f1ede6"/><stop offset="100%" stop-color="#cfc8bc"/>'
                + '  </linearGradient>'
                + '</defs>'
                // Szeroka tunika i masywny brzuch ogra w lekkim pochyleniu biegu
                + '<path d="M 64 104 C 60 128, 56 154, 54 172 C 74 182, 128 184, 152 170 C 156 146, 158 122, 148 100 C 134 90, 82 90, 64 104 Z" fill="url(#shTunic)"/>'
                // Cień fałd pod paskiem
                + '<path d="M 56 164 Q 104 176 150 163 Q 148 171 144 174 Q 102 183 58 172 Z" fill="rgba(78, 62, 40, 0.25)"/>'
                // Sznurowana skórzana kamizelka ogra
                + '<path d="M 67 100 C 62 122, 62 146, 66 158 L 104 162 L 106 116 C 102 104, 88 96, 67 100 Z" fill="url(#shVest)"/>'
                + '<path d="M 145 98 C 154 116, 154 142, 148 156 L 122 160 L 122 116 C 125 104, 134 98, 145 98 Z" fill="url(#shVest)"/>'
                // Sznurowanie kamizelki
                + '<path d="M 104 120 L 123 128 M 123 120 L 104 128 M 104 132 L 123 140 M 123 132 L 104 140 M 104 144 L 122 151 M 122 144 L 104 151" stroke="#b47b40" stroke-width="2.4" stroke-linecap="round"/>'
                // Szeroki pas skórzany i mosiężna klamra
                + '<path d="M 59 152 Q 108 164 153 151 L 152 165 Q 108 177 57 164 Z" fill="url(#shBelt)"/>'
                + '<rect x="108" y="152" width="18" height="15" rx="3" fill="none" stroke="url(#shBrass)" stroke-width="3.6"/>'
                + '<line x1="117" y1="154" x2="117" y2="165" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>'
                // Kołnierzyk koszuli i masywna szyja
                + '<path d="M 88 97 Q 112 108 138 96" fill="none" stroke="#d8cdb6" stroke-width="5" stroke-linecap="round"/>'
                + '<path d="M 94 84 L 132 84 L 135 102 Q 114 110 92 101 Z" fill="#6f9222"/>'
                // Tylne trąbkowate ucho
                + '<path d="M 94 60 Q 72 48 64 33 C 60 27, 67 22, 74 28 Q 84 41 99 49 Z" fill="url(#shSkin)"/>'
                + '<ellipse cx="67.5" cy="30.5" rx="5.2" ry="3.2" transform="rotate(-38 67.5 30.5)" fill="#364c0d"/>'
                // Rzeźbiona głowa Shreka (profil 3/4 w biegu w prawo)
                + '<path d="M 90 62 C 88 38, 138 35, 146 56 C 151 70, 147 86, 134 94 C 118 100, 96 94, 91 80 C 88 73, 89 67, 90 62 Z" fill="url(#shSkin)"/>'
                + '<ellipse cx="122" cy="74" rx="16" ry="12" fill="url(#shCheek)"/>'
                // Przednie trąbkowate ucho
                + '<path d="M 103 63 Q 88 60 76 50 C 71 45, 76 39, 82 43 Q 94 52 106 54 Z" fill="url(#shSkin)"/>'
                + '<ellipse cx="77" cy="46.5" rx="4.4" ry="2.8" transform="rotate(-30 77 46.5)" fill="#364c0d"/>'
                // Łuk brwiowy i głębokie realistyczne oczy z blikami
                + '<path d="M 110 53 Q 119 48 128 53 M 133 53 Q 140 49 146 54" fill="none" stroke="#455f13" stroke-width="3.6" stroke-linecap="round"/>'
                + '<ellipse cx="120" cy="60.5" rx="5.6" ry="4.5" fill="#fffdf7"/>'
                + '<ellipse cx="139" cy="60" rx="5.1" ry="4.3" fill="#fffdf7"/>'
                + '<circle cx="121.6" cy="60.8" r="3.1" fill="#6b3c1c"/><circle cx="140.4" cy="60.3" r="2.9" fill="#6b3c1c"/>'
                + '<circle cx="122.2" cy="60.8" r="1.6" fill="#1c1917"/><circle cx="140.9" cy="60.3" r="1.5" fill="#1c1917"/>'
                + '<circle cx="120.5" cy="59.1" r="1.1" fill="#ffffff"/><circle cx="139.3" cy="58.7" r="1.0" fill="#ffffff"/>'
                // Bulwiasty nos ogra z cieniami nozdrzy
                + '<ellipse cx="133" cy="70.5" rx="9.5" ry="6.2" fill="#7da327"/>'
                + '<ellipse cx="135" cy="68.5" rx="5" ry="2.8" fill="#b4d556" opacity="0.55"/>'
                + '<ellipse cx="130" cy="72.4" rx="2.3" ry="1.6" fill="#3a500e"/>'
                + '<ellipse cx="137.5" cy="72.2" rx="2.2" ry="1.5" fill="#3a500e"/>'
                // Szeroki, żywiołowy uśmiech w biegu
                + '<path d="M 111 79 Q 130 93 144 79 Q 129 83 111 79 Z" fill="#5c1d18"/>'
                + '<path d="M 114 80 Q 129 85 142 80 Q 129 83.5 114 80 Z" fill="#fefce8"/>'
                + '<path d="M 110 78.5 Q 130 92 144.5 78.5" fill="none" stroke="#3f5711" stroke-width="1.8" stroke-linecap="round"/>'
                // Aksamitna czapka św. Mikołaja powiewająca do tyłu w biegu!
                + '<path d="M 102 32 C 80 18, 62 22, 48 36 C 63 36, 78 39, 94 46 Z" fill="url(#shHatRed)"/>'
                + '<path d="M 88 47 C 96 15, 138 14, 148 44 Z" fill="url(#shHatRed)"/>'
                + '<path d="M 106 23 Q 124 22 138 38" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="4" stroke-linecap="round"/>'
                + '<path d="M 84 43 C 102 36, 134 36, 151 43 C 154 48, 151 54, 146 53 C 128 47, 102 48, 86 54 C 81 54, 80 47, 84 43 Z" fill="url(#shFur)"/>'
                + '<circle cx="45" cy="37" r="9.5" fill="url(#shFur)"/>'
                + '<circle cx="43" cy="34" r="3.5" fill="#ffffff" opacity="0.7"/>'
                + '</svg>',
            limbs: [
                {
                    name: 'backArm',
                    layer: 'back',
                    pivot: [0.62, 0.44],
                    svg: '<svg viewBox="0 0 220 250" xmlns="http://www.w3.org/2000/svg">'
                        + '<defs><linearGradient id="shBArm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8ab030"/><stop offset="100%" stop-color="#476113"/></linearGradient></defs>'
                        + '<path d="M 136 110 Q 158 118 170 105" fill="none" stroke="#ddd3bc" stroke-width="22" stroke-linecap="round"/>'
                        + '<path d="M 158 113 Q 175 106 184 91" fill="none" stroke="url(#shBArm)" stroke-width="18" stroke-linecap="round"/>'
                        + '<circle cx="187" cy="87" r="11" fill="url(#shBArm)"/>'
                        + '</svg>',
                },
                {
                    name: 'backLeg',
                    layer: 'back',
                    pivot: [0.43, 0.67],
                    svg: '<svg viewBox="0 0 220 250" xmlns="http://www.w3.org/2000/svg">'
                        + '<defs><linearGradient id="shBootB" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#5c361c"/><stop offset="100%" stop-color="#271409"/></linearGradient></defs>'
                        // Udo + zgięte kolano w brązowej kracie
                        + '<path d="M 95 167 L 76 198 L 46 192" fill="none" stroke="#4f3722" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>'
                        + '<path d="M 92 170 L 75 196" fill="none" stroke="#6b4c30" stroke-width="4" stroke-dasharray="5 5" opacity="0.55"/>'
                        // Ciężki skórzany but ogra
                        + '<path d="M 55 182 L 32 186 C 24 188, 22 204, 34 210 L 58 206 Z" fill="url(#shBootB)"/>'
                        + '<path d="M 56 179 L 64 205" stroke="#3b2110" stroke-width="6" stroke-linecap="round"/>'
                        + '</svg>',
                },
                {
                    name: 'frontLeg',
                    layer: 'back',
                    pivot: [0.55, 0.67],
                    svg: '<svg viewBox="0 0 220 250" xmlns="http://www.w3.org/2000/svg">'
                        + '<defs><linearGradient id="shBootF" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#784725"/><stop offset="55%" stop-color="#4e2c15"/><stop offset="100%" stop-color="#261308"/></linearGradient></defs>'
                        // Przednia noga w wykroku
                        + '<path d="M 121 167 L 146 195 L 160 226" fill="none" stroke="#5f4228" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/>'
                        + '<path d="M 124 170 L 146 195" fill="none" stroke="#85603e" stroke-width="4.5" stroke-dasharray="5 5" opacity="0.5"/>'
                        // Ciężki skórzany but z wywiniętą cholewką
                        + '<path d="M 146 208 L 168 204 L 176 226 C 188 228, 194 238, 184 242 L 154 242 C 148 242, 146 234, 148 226 Z" fill="url(#shBootF)"/>'
                        + '<path d="M 144 209 Q 158 214 171 205" fill="none" stroke="#8c5832" stroke-width="5.5" stroke-linecap="round"/>'
                        + '</svg>',
                },
                {
                    name: 'frontArm',
                    layer: 'front',
                    pivot: [0.40, 0.45],
                    svg: '<svg viewBox="0 0 220 250" xmlns="http://www.w3.org/2000/svg">'
                        + '<defs><radialGradient id="shFArm" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#b4d555"/><stop offset="60%" stop-color="#7fa528"/><stop offset="100%" stop-color="#476113"/></radialGradient></defs>'
                        + '<path d="M 88 112 L 66 138" fill="none" stroke="#efe7d4" stroke-width="24" stroke-linecap="round"/>'
                        + '<path d="M 66 138 L 96 150" fill="none" stroke="url(#shFArm)" stroke-width="19" stroke-linecap="round"/>'
                        + '<circle cx="101" cy="151" r="11.5" fill="url(#shFArm)"/>'
                        + '<path d="M 96 146 Q 104 145 108 150" fill="none" stroke="#4d6815" stroke-width="2" stroke-linecap="round"/>'
                        + '</svg>',
                },
            ],
        });
    }

    function buildPainterlyDonkeyPuppet() {
        return buildSvgPuppet({
            w: 240,
            h: 185,
            torsoSvg: '<svg viewBox="0 0 240 185" xmlns="http://www.w3.org/2000/svg">'
                + '<defs>'
                + '  <radialGradient id="dkFur" cx="42%" cy="30%" r="68%">'
                + '    <stop offset="0%" stop-color="#b5afa9"/><stop offset="52%" stop-color="#7c756f"/><stop offset="100%" stop-color="#47423e"/>'
                + '  </radialGradient>'
                + '  <linearGradient id="dkBelly" x1="0" y1="0" x2="0" y2="1">'
                + '    <stop offset="0%" stop-color="#d6d1cb"/><stop offset="100%" stop-color="#a8a29e"/>'
                + '  </linearGradient>'
                + '  <radialGradient id="dkMuzzle" cx="45%" cy="40%" r="62%">'
                + '    <stop offset="0%" stop-color="#faf8f5"/><stop offset="65%" stop-color="#e2ddd6"/><stop offset="100%" stop-color="#b4aca3"/>'
                + '  </radialGradient>'
                + '  <linearGradient id="dkScarf" x1="0" y1="0" x2="1" y2="1">'
                + '    <stop offset="0%" stop-color="#ef4444"/><stop offset="55%" stop-color="#b91c1c"/><stop offset="100%" stop-color="#7f1d1d"/>'
                + '  </linearGradient>'
                + '</defs>'
                // Ogon z czarnym pędzelkiem powiewający w biegu
                + '<path d="M 65 92 Q 40 84 26 96" fill="none" stroke="#57534e" stroke-width="5.5" stroke-linecap="round"/>'
                + '<path d="M 28 94 C 14 92, 10 105, 19 109 C 28 111, 33 102, 28 94 Z" fill="#1c1917"/>'
                // Grzywa stercząca wzdłuż szyi
                + '<path d="M 134 78 L 130 62 L 142 66 L 140 48 L 153 55 L 154 38 L 165 49 L 156 80 Z" fill="#1c1917"/>'
                // Atletyczny szary tułów osła w galopie
                + '<path d="M 64 94 C 66 76, 108 74, 146 78 C 160 81, 168 94, 164 108 C 158 122, 126 125, 86 121 C 66 118, 60 106, 64 94 Z" fill="url(#dkFur)"/>'
                // Jasny brzuszek
                + '<path d="M 84 114 Q 118 123 150 112 Q 124 126 84 119 Z" fill="url(#dkBelly)"/>'
                // Szyja osła
                + '<path d="M 136 86 Q 154 66 164 46 L 182 54 Q 172 82 158 104 Z" fill="url(#dkFur)"/>'
                // Świąteczny czerwony szalik powiewający na szyi osła
                + '<path d="M 138 78 Q 116 74 98 83 L 104 92 Q 124 86 144 90 Z" fill="url(#dkScarf)"/>'
                + '<path d="M 142 84 Q 160 92 174 80 L 172 91 Q 158 102 140 94 Z" fill="url(#dkScarf)"/>'
                + '<path d="M 146 89 L 154 91 M 160 88 L 168 85" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>'
                // Długie uszy osła (tylne i przednie z różowym wnętrzem)
                + '<path d="M 164 40 Q 146 14 148 4 C 154 2, 166 14, 174 36 Z" fill="url(#dkFur)"/>'
                + '<path d="M 164 34 Q 152 16 152 9 C 156 10, 163 18, 169 32 Z" fill="#d4a39a"/>'
                + '<path d="M 173 39 Q 178 10 190 4 C 195 7, 192 22, 182 42 Z" fill="url(#dkFur)"/>'
                + '<path d="M 176 35 Q 180 16 188 10 C 189 15, 185 25, 180 37 Z" fill="#d4a39a"/>'
                // Rzeźbiona głowa osła z jasnym pyskiem i wielkim uśmiechem
                + '<path d="M 159 46 C 166 34, 188 35, 196 47 L 218 58 C 226 63, 224 77, 214 82 L 188 81 C 172 80, 158 66, 159 46 Z" fill="url(#dkFur)"/>'
                + '<path d="M 192 50 C 204 49, 222 57, 224 66 C 226 76, 216 84, 202 82 C 192 80, 186 70, 188 58 Z" fill="url(#dkMuzzle)"/>'
                // Wielki rozgadany uśmiech Osła z zębami!
                + '<path d="M 192 68 Q 208 82 220 71 Q 208 75 192 68 Z" fill="#6b1d1b"/>'
                + '<path d="M 195 69 Q 207 75 218 71 L 216 74 Q 206 77 196 72 Z" fill="#ffffff"/>'
                + '<ellipse cx="215" cy="61.5" rx="3.2" ry="2.1" transform="rotate(-12 215 61.5)" fill="#292524"/>'
                // Duże ekspresyjne oczy z blikiem
                + '<ellipse cx="184" cy="52" rx="6.2" ry="6.8" fill="#ffffff"/>'
                + '<circle cx="186" cy="52.4" r="3.6" fill="#5c3a1e"/>'
                + '<circle cx="186.8" cy="52.4" r="1.9" fill="#1c1917"/>'
                + '<circle cx="185" cy="50.4" r="1.3" fill="#ffffff"/>'
                + '<path d="M 176 44 Q 184 40 192 44" fill="none" stroke="#3f3a36" stroke-width="2.4" stroke-linecap="round"/>'
                + '</svg>',
            limbs: [
                {
                    name: 'hindFar',
                    layer: 'back',
                    pivot: [0.33, 0.59],
                    svg: '<svg viewBox="0 0 240 185" xmlns="http://www.w3.org/2000/svg">'
                        + '<path d="M 80 109 L 58 134 L 38 156" fill="none" stroke="#57514c" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>'
                        + '<path d="M 38 154 L 30 163 L 39 166 L 44 157 Z" fill="#1c1917"/>'
                        + '</svg>',
                },
                {
                    name: 'hindNear',
                    layer: 'front',
                    pivot: [0.38, 0.61],
                    svg: '<svg viewBox="0 0 240 185" xmlns="http://www.w3.org/2000/svg">'
                        + '<path d="M 91 113 L 72 140 L 56 164" fill="none" stroke="#7d7670" stroke-width="11.5" stroke-linecap="round" stroke-linejoin="round"/>'
                        + '<path d="M 56 162 L 48 171 L 58 174 L 62 165 Z" fill="#1c1917"/>'
                        + '</svg>',
                },
                {
                    name: 'frontFar',
                    layer: 'back',
                    pivot: [0.64, 0.58],
                    svg: '<svg viewBox="0 0 240 185" xmlns="http://www.w3.org/2000/svg">'
                        + '<path d="M 154 107 L 178 128 L 198 152" fill="none" stroke="#57514c" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round"/>'
                        + '<path d="M 196 150 L 204 159 L 196 163 L 191 154 Z" fill="#1c1917"/>'
                        + '</svg>',
                },
                {
                    name: 'frontNear',
                    layer: 'front',
                    pivot: [0.60, 0.60],
                    svg: '<svg viewBox="0 0 240 185" xmlns="http://www.w3.org/2000/svg">'
                        + '<path d="M 144 111 L 166 135 L 184 162" fill="none" stroke="#857e77" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>'
                        + '<path d="M 182 160 L 191 169 L 182 173 L 177 164 Z" fill="#1c1917"/>'
                        + '</svg>',
                },
            ],
        });
    }

    function buildFallbackSantaSvg() {
        return (
            '<svg viewBox="0 0 260 160" xmlns="http://www.w3.org/2000/svg">'
            + '<defs>'
            + '  <linearGradient id="fRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient>'
            + '  <linearGradient id="fGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#eab308"/><stop offset="100%" stop-color="#92400e"/></linearGradient>'
            + '</defs>'
            + '<path d="M 55 144 L 62 126 M 182 144 L 190 124" stroke="url(#fGold)" stroke-width="5" stroke-linecap="round"/>'
            + '<path d="M 22 146 L 208 146 C 232 146, 244 132, 240 116 C 237 109, 228 110, 226 118" fill="none" stroke="url(#fGold)" stroke-width="6" stroke-linecap="round"/>'
            + '<path d="M 42 112 C 34 80, 52 56, 84 60 C 110 64, 122 84, 118 112 Z" fill="#92400e"/>'
            + '<path d="M 116 112 C 114 82, 130 68, 150 68 C 170 68, 178 84, 176 112 Z" fill="url(#fRed)"/>'
            + '<circle cx="152" cy="54" r="14" fill="#fed7aa"/>'
            + '<path d="M 140 57 C 138 72, 150 78, 160 75 C 168 72, 170 62, 165 57 Z" fill="#ffffff"/>'
            + '<path d="M 138 46 C 142 26, 164 28, 166 46 Z" fill="url(#fRed)"/>'
            + '<rect x="135" y="42" width="34" height="7" rx="3.5" fill="#ffffff"/>'
            + '<path d="M 28 84 C 42 82, 54 96, 72 102 C 108 112, 160 112, 200 100 C 216 94, 226 84, 234 80 C 240 84, 234 106, 220 124 C 204 136, 180 138, 150 138 L 62 138 C 40 138, 28 122, 26 98 Z" fill="url(#fRed)"/>'
            + '<path d="M 28 84 C 42 82, 54 96, 72 102 C 108 112, 160 112, 200 100 C 216 94, 226 84, 234 80" fill="none" stroke="url(#fGold)" stroke-width="4.5" stroke-linecap="round"/>'
            + '</svg>'
        );
    }

    function buildFallbackReindeerPuppet() {
        return buildSvgPuppet({
            w: 180,
            h: 120,
            torsoSvg: '<svg viewBox="0 0 180 120" xmlns="http://www.w3.org/2000/svg">'
                + '<defs><radialGradient id="fDeer" cx="42%" cy="32%" r="68%"><stop offset="0%" stop-color="#c27a43"/><stop offset="60%" stop-color="#85481c"/><stop offset="100%" stop-color="#4d260b"/></radialGradient></defs>'
                + '<g transform="translate(86, 66)">'
                + '  <ellipse cx="0" cy="0" rx="34" ry="16" fill="url(#fDeer)"/>'
                + '  <path d="M 20 -6 Q 32 -18 36 -34 L 46 -30 Q 42 -10 30 4 Z" fill="url(#fDeer)"/>'
                + '  <path d="M 38 -38 Q 34 -56 26 -64 M 34 -50 L 42 -60 M 42 -38 Q 46 -56 56 -64" fill="none" stroke="#5c2d0c" stroke-width="3" stroke-linecap="round"/>'
                + '  <ellipse cx="46" cy="-32" rx="14" ry="9" transform="rotate(10 46 -32)" fill="url(#fDeer)"/>'
                + '  <path d="M 25 -10 Q 35 -6 41 -16" fill="none" stroke="#b91c1c" stroke-width="5.5" stroke-linecap="round"/>'
                + '  <circle cx="33" cy="-9" r="3" fill="#facc15"/>'
                + '</g></svg>',
            limbs: [
                {
                    name: 'hindFar',
                    layer: 'back',
                    pivot: [0.35, 0.62],
                    svg: '<svg viewBox="0 0 180 120" xmlns="http://www.w3.org/2000/svg"><path d="M 63 74 L 44 94 L 26 104" fill="none" stroke="#6b3814" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
                {
                    name: 'hindNear',
                    layer: 'front',
                    pivot: [0.38, 0.64],
                    svg: '<svg viewBox="0 0 180 120" xmlns="http://www.w3.org/2000/svg"><path d="M 68 77 L 50 98 L 36 108" fill="none" stroke="#8c4d1f" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
                {
                    name: 'frontFar',
                    layer: 'back',
                    pivot: [0.62, 0.61],
                    svg: '<svg viewBox="0 0 180 120" xmlns="http://www.w3.org/2000/svg"><path d="M 112 73 L 136 84 L 152 96" fill="none" stroke="#6b3814" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
                {
                    name: 'frontNear',
                    layer: 'front',
                    pivot: [0.59, 0.63],
                    svg: '<svg viewBox="0 0 180 120" xmlns="http://www.w3.org/2000/svg"><path d="M 106 76 L 128 90 L 144 104" fill="none" stroke="#8c4d1f" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
            ],
        });
    }

    function buildFallbackKevinPuppet() {
        return buildSvgPuppet({
            w: 120,
            h: 140,
            torsoSvg: '<svg viewBox="0 0 120 140" xmlns="http://www.w3.org/2000/svg"><g transform="translate(60, 74)">'
                + '<path d="M -15 -14 L 15 -14 L 18 24 L -16 24 Z" fill="#b91c1c"/>'
                + '<circle cx="2" cy="-30" r="14" fill="#fed7aa"/>'
                + '<path d="M -12 -33 C -12 -48, 16 -48, 16 -33 Z" fill="#eab308"/>'
                + '</g></svg>',
            limbs: [
                {
                    name: 'backLeg',
                    layer: 'back',
                    pivot: [0.47, 0.67],
                    svg: '<svg viewBox="0 0 120 140" xmlns="http://www.w3.org/2000/svg"><path d="M 56 94 L 42 114 L 26 106" fill="none" stroke="#1e40af" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
                {
                    name: 'frontLeg',
                    layer: 'back',
                    pivot: [0.53, 0.67],
                    svg: '<svg viewBox="0 0 120 140" xmlns="http://www.w3.org/2000/svg"><path d="M 64 94 L 78 112 L 88 128" fill="none" stroke="#1d4ed8" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
            ],
        });
    }

    function buildFallbackMarvPuppet() {
        return buildSvgPuppet({
            w: 120,
            h: 160,
            torsoSvg: '<svg viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg"><g transform="translate(60, 72)">'
                + '<path d="M -18 -16 L 18 -16 L 24 38 L -22 38 Z" fill="#57534e"/>'
                + '<ellipse cx="2" cy="-34" rx="13" ry="15" fill="#fed7aa"/>'
                + '</g></svg>',
            limbs: [
                {
                    name: 'backLeg',
                    layer: 'back',
                    pivot: [0.46, 0.64],
                    svg: '<svg viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg"><path d="M 55 102 L 40 126 L 24 120" fill="none" stroke="#1f2937" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
                {
                    name: 'frontLeg',
                    layer: 'back',
                    pivot: [0.54, 0.64],
                    svg: '<svg viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg"><path d="M 65 102 L 78 124 L 88 144" fill="none" stroke="#374151" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
            ],
        });
    }

    function buildFallbackHarryPuppet() {
        return buildSvgPuppet({
            w: 120,
            h: 145,
            torsoSvg: '<svg viewBox="0 0 120 145" xmlns="http://www.w3.org/2000/svg"><g transform="translate(60, 74)">'
                + '<path d="M -20 -12 L 20 -12 L 22 30 L -22 30 Z" fill="#1e293b"/>'
                + '<circle cx="2" cy="-28" r="13" fill="#fdba74"/>'
                + '<path d="M -11 -32 C -10 -46, 14 -46, 15 -32 Z" fill="#0f172a"/>'
                + '</g></svg>',
            limbs: [
                {
                    name: 'backLeg',
                    layer: 'back',
                    pivot: [0.46, 0.68],
                    svg: '<svg viewBox="0 0 120 145" xmlns="http://www.w3.org/2000/svg"><path d="M 55 98 L 42 118 L 28 112" fill="none" stroke="#0f172a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
                {
                    name: 'frontLeg',
                    layer: 'back',
                    pivot: [0.54, 0.68],
                    svg: '<svg viewBox="0 0 120 145" xmlns="http://www.w3.org/2000/svg"><path d="M 65 98 L 78 116 L 86 132" fill="none" stroke="#1e293b" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
            ],
        });
    }

    function buildFallbackElfPuppet(variant) {
        const v = (variant && typeof variant === 'object')
            ? variant
            : { tunic: variant ? '#b91c1c' : '#15803d', tights: variant ? '#15803d' : '#b91c1c', gift: '#dc2626', ribbon: '#facc15' };
        return buildSvgPuppet({
            w: 120,
            h: 120,
            torsoSvg: '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><g transform="translate(52, 62)">'
                + '<path d="M -14 -10 L 14 -10 L 18 22 L -18 22 Z" fill="' + v.tunic + '"/>'
                + '<circle cx="0" cy="-24" r="12" fill="#fed7aa"/>'
                + '<path d="M -12 -28 C -8 -44, 12 -44, 14 -28 Z" fill="' + v.tunic + '"/>'
                + '<rect x="14" y="-12" width="28" height="26" rx="3" fill="' + v.gift + '"/>'
                + '<path d="M 28 -12 L 28 14 M 14 1 L 42 1" stroke="' + v.ribbon + '" stroke-width="3"/>'
                + '</g></svg>',
            limbs: [
                {
                    name: 'backLeg',
                    layer: 'back',
                    pivot: [0.41, 0.68],
                    svg: '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><path d="M 49 82 L 36 98 L 22 92" fill="none" stroke="' + v.tights + '" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
                {
                    name: 'frontLeg',
                    layer: 'back',
                    pivot: [0.48, 0.68],
                    svg: '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><path d="M 58 82 L 70 98 L 78 110" fill="none" stroke="' + v.tights + '" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                },
            ],
        });
    }

    /* ======================================================================
       4. REALISTYCZNA SCENA 60 FPS (Mikołaj, Grinch, Shrek, Kevin, Elfy, Fizyka)
       ====================================================================== */

    function roundedRectPath(ctx, x, y, w, h, r) {
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, w, h, r);
            return;
        }
        const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
    }

    function spriteAnchor(sprite, cx, cy, drawW, drawH, angle, dir, origU, origV) {
        let lx;
        let ly;
        if (sprite && sprite.isPuppet) {
            const scale = drawH / sprite.ch;
            lx = (origU * sprite.origW - sprite.cx) * scale * dir;
            ly = (origV * sprite.origH - sprite.cy) * scale;
        } else {
            const u = (sprite && sprite.mapU) ? sprite.mapU(origU) : origU;
            const v = (sprite && sprite.mapV) ? sprite.mapV(origV) : origV;
            lx = (u - 0.5) * drawW * dir;
            ly = (v - 0.5) * drawH;
        }
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return {
            x: cx + lx * cos - ly * sin,
            y: cy + lx * sin + ly * cos,
        };
    }

    function computeBipedPose(phase, stumble) {
        const s = 0.5 - 0.5 * Math.cos(phase);
        let backAngle = 0.16 - s * 1.32;
        let frontAngle = -0.16 + s * 1.28;
        const backScaleY = 1 - 0.11 * Math.max(0, Math.sin(phase));
        const frontScaleY = 1 - 0.11 * Math.max(0, -Math.sin(phase));
        const backArmAngle = -0.52 + s * 1.05;
        const frontArmAngle = 0.52 - s * 1.05;

        if (stumble > 0.02) {
            const flail = Math.sin(phase * 2.5) * 0.65 * stumble;
            backAngle = -0.55 + flail;
            frontAngle = 0.45 - flail;
        }

        return {
            angles: {
                backLeg: backAngle,
                frontLeg: frontAngle,
                backArm: backArmAngle,
                frontArm: frontArmAngle,
            },
            scaleY: { backLeg: backScaleY, frontLeg: frontScaleY },
        };
    }

    function computeReindeerGallopPose(phase) {
        const hf = Math.cos(phase);
        const hn = Math.cos(phase - 0.44);
        const ff = Math.cos(phase - 0.68);
        const fn = Math.cos(phase - 1.12);
        return {
            angles: {
                hindFar: -0.34 + 0.44 * hf,
                hindNear: -0.34 + 0.44 * hn,
                frontFar: 0.34 - 0.43 * ff,
                frontNear: 0.34 - 0.43 * fn,
            },
            scaleY: {
                hindFar: 0.96 + 0.04 * hf,
                hindNear: 0.96 + 0.04 * hn,
                frontFar: 0.96 + 0.04 * ff,
                frontNear: 0.96 + 0.04 * fn,
            },
        };
    }

    function drawArticulatedPuppet(ctx, rig, cx, cy, drawH, bodyAngle, dir, pose, alpha, shadowBlur) {
        if (!rig || !rig.isPuppet || !rig.torso) {
            return;
        }
        const scale = drawH / rig.ch;
        const angles = (pose && pose.angles) || {};
        const scaleYMap = (pose && pose.scaleY) || {};

        function drawLimbList(limbs) {
            for (let i = 0; i < limbs.length; i++) {
                const limb = limbs[i];
                const ang = angles[limb.name] || 0;
                const sy = scaleYMap[limb.name] || 1;
                ctx.save();
                ctx.translate((limb.px - rig.cx) * scale, (limb.py - rig.cy) * scale);
                ctx.rotate(ang);
                if (sy !== 1) {
                    ctx.scale(1, sy);
                }
                ctx.drawImage(
                    limb.canvas,
                    (limb.ox - limb.px) * scale,
                    (limb.oy - limb.py) * scale,
                    limb.w * scale,
                    limb.h * scale
                );
                ctx.restore();
            }
        }

        ctx.save();
        if (alpha !== undefined && alpha < 1) {
            ctx.globalAlpha = alpha;
        }
        ctx.translate(cx, cy);
        if (bodyAngle) {
            ctx.rotate(bodyAngle);
        }
        if (dir < 0) {
            ctx.scale(-1, 1);
        }
        if (shadowBlur) {
            ctx.shadowColor = 'rgba(15, 23, 42, 0.26)';
            ctx.shadowBlur = shadowBlur;
            ctx.shadowOffsetY = 5;
        }

        drawLimbList(rig.backLimbs);

        ctx.drawImage(
            rig.torso.canvas,
            (rig.torso.ox - rig.cx) * scale,
            (rig.torso.oy - rig.cy) * scale,
            rig.torso.w * scale,
            rig.torso.h * scale
        );

        // Bez sztucznego cienia na łączeniu przednich nóg z tułowiem (np. sierść renifera)
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        drawLimbList(rig.frontLimbs);
        ctx.restore();
    }

    function drawOrientedSprite(ctx, sprite, cx, cy, drawW, drawH, angle, dir, alpha, shadowBlur) {
        if (!sprite || !sprite.canvas) {
            return;
        }
        ctx.save();
        if (alpha !== undefined && alpha < 1) {
            ctx.globalAlpha = alpha;
        }
        ctx.translate(cx, cy);
        if (angle) {
            ctx.rotate(angle);
        }
        if (dir < 0) {
            ctx.scale(-1, 1);
        }
        if (shadowBlur) {
            ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
            ctx.shadowBlur = shadowBlur;
            ctx.shadowOffsetY = 6;
        }
        ctx.drawImage(sprite.canvas, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
    }

    function drawGroundShadow(ctx, cx, groundY, radiusX, radiusY, opacity) {
        ctx.save();
        const g = ctx.createRadialGradient(cx, groundY, 1, cx, groundY, radiusX);
        g.addColorStop(0, 'rgba(15, 23, 42, ' + opacity.toFixed(3) + ')');
        g.addColorStop(0.6, 'rgba(15, 23, 42, ' + (opacity * 0.45).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, groundY, radiusX, radiusY, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawWrappingPaperPattern(ctx, g, x, y, w, h) {
        ctx.save();
        ctx.beginPath();
        roundedRectPath(ctx, x, y, w, h, 2.5);
        ctx.clip();

        if (g.pattern === 'stripes') {
            ctx.strokeStyle = g.patternColor;
            ctx.lineWidth = Math.max(2.6, w * 0.085);
            const step = Math.max(7, w * 0.21);
            for (let d = -h - w; d < w + h; d += step) {
                ctx.beginPath();
                ctx.moveTo(x + d, y - 4);
                ctx.lineTo(x + d - h * 0.85, y + h + 4);
                ctx.stroke();
            }
            ctx.strokeStyle = g.patternAccent;
            ctx.lineWidth = 1;
            for (let d = -h - w + step * 0.5; d < w + h; d += step) {
                ctx.beginPath();
                ctx.moveTo(x + d, y - 4);
                ctx.lineTo(x + d - h * 0.85, y + h + 4);
                ctx.stroke();
            }
        } else if (g.pattern === 'dots') {
            const step = Math.max(8, w * 0.23);
            const r = Math.max(1.6, w * 0.048);
            let rowIdx = 0;
            for (let py = y + step * 0.35; py < y + h; py += step * 0.82) {
                const offset = (rowIdx % 2) * (step * 0.5);
                for (let px = x + offset + step * 0.25; px < x + w; px += step) {
                    ctx.fillStyle = ((rowIdx + Math.round(px)) % 3 === 0) ? g.patternAccent : g.patternColor;
                    ctx.beginPath();
                    ctx.arc(px, py, r, 0, Math.PI * 2);
                    ctx.fill();
                }
                rowIdx++;
            }
        } else if (g.pattern === 'plaid') {
            const step = Math.max(10, w * 0.28);
            ctx.fillStyle = g.patternColor;
            for (let px = x + step * 0.2; px < x + w; px += step) {
                ctx.fillRect(px, y, step * 0.32, h);
            }
            for (let py = y + step * 0.2; py < y + h; py += step) {
                ctx.fillRect(x, py, w, step * 0.32);
            }
            ctx.strokeStyle = g.patternAccent;
            ctx.lineWidth = 1;
            for (let px = x + step * 0.72; px < x + w; px += step) {
                ctx.beginPath();
                ctx.moveTo(px, y);
                ctx.lineTo(px, y + h);
                ctx.stroke();
            }
            for (let py = y + step * 0.72; py < y + h; py += step) {
                ctx.beginPath();
                ctx.moveTo(x, py);
                ctx.lineTo(x + w, py);
                ctx.stroke();
            }
        } else if (g.pattern === 'snowflakes') {
            const step = Math.max(11, w * 0.30);
            const r = Math.max(3, w * 0.085);
            ctx.strokeStyle = g.patternColor;
            ctx.lineWidth = 1.1;
            ctx.lineCap = 'round';
            let row = 0;
            for (let py = y + step * 0.45; py < y + h; py += step * 0.86) {
                const off = (row % 2) * (step * 0.5);
                for (let px = x + off + step * 0.35; px < x + w; px += step) {
                    for (let a = 0; a < 3; a++) {
                        const ang = (Math.PI / 3) * a;
                        ctx.beginPath();
                        ctx.moveTo(px - Math.cos(ang) * r, py - Math.sin(ang) * r);
                        ctx.lineTo(px + Math.cos(ang) * r, py + Math.sin(ang) * r);
                        ctx.stroke();
                    }
                }
                row++;
            }
            ctx.fillStyle = g.patternAccent;
            for (let py = y + step * 0.15; py < y + h; py += step * 0.86) {
                for (let px = x + step * 0.75; px < x + w; px += step) {
                    ctx.beginPath();
                    ctx.arc(px, py, 1.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        } else if (g.pattern === 'chevron') {
            const stepX = Math.max(9, w * 0.24);
            const stepY = Math.max(7.5, h * 0.22);
            ctx.strokeStyle = g.patternColor;
            ctx.lineWidth = 1.8;
            ctx.lineJoin = 'miter';
            for (let py = y + 3; py < y + h + stepY; py += stepY) {
                ctx.beginPath();
                let up = true;
                for (let px = x - stepX; px <= x + w + stepX; px += stepX * 0.5) {
                    const cy = up ? py - 3.2 : py + 3.2;
                    if (px === x - stepX) {
                        ctx.moveTo(px, cy);
                    } else {
                        ctx.lineTo(px, cy);
                    }
                    up = !up;
                }
                ctx.stroke();
            }
        } else {
            // Świąteczny wzór w romby (argyle) ze złotymi akcentami
            const step = Math.max(10, w * 0.28);
            ctx.fillStyle = g.patternColor;
            for (let py = y; py < y + h + step; py += step) {
                for (let px = x; px < x + w + step; px += step) {
                    ctx.beginPath();
                    ctx.moveTo(px, py - step * 0.44);
                    ctx.lineTo(px + step * 0.34, py);
                    ctx.lineTo(px, py + step * 0.44);
                    ctx.lineTo(px - step * 0.34, py);
                    ctx.closePath();
                    ctx.fill();
                }
            }
            ctx.strokeStyle = g.patternAccent;
            ctx.lineWidth = 0.85;
            for (let d = -h; d < w + h; d += step) {
                ctx.beginPath();
                ctx.moveTo(x + d, y);
                ctx.lineTo(x + d + h, y + h);
                ctx.moveTo(x + d, y);
                ctx.lineTo(x + d - h, y + h);
                ctx.stroke();
            }
        }

        // Realistyczny połysk papieru prezentowego (skośny refleks + zagięcie na krawędziach)
        const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
        sheen.addColorStop(0.28, 'rgba(255, 255, 255, 0.05)');
        sheen.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
        sheen.addColorStop(1, 'rgba(15, 23, 42, 0.24)');
        ctx.fillStyle = sheen;
        ctx.fillRect(x, y, w, h);

        // Delikatny szew zagiętego papieru przy bocznej krawędzi pudełka
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 1);
        ctx.lineTo(x + 2, y + h - 1);
        ctx.stroke();
        ctx.restore();
    }

    function drawRealisticGiftBox(ctx, g) {
        const w = g.size;
        const h = g.size * g.ratio;

        // Opcjonalny realistyczny spadochron z cieniowanego płótna
        if (g.parachute && g.chuteOpen > 0.02) {
            const pScale = g.chuteOpen;
            const canopyW = w * 1.95 * pScale;
            const canopyH = w * 0.92 * pScale;
            const canopyY = -h * 0.5 - w * 1.15 * pScale;

            ctx.strokeStyle = 'rgba(120, 82, 42, 0.85)';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-canopyW * 0.45, canopyY + canopyH * 0.15);
            ctx.lineTo(-w * 0.28, -h * 0.46);
            ctx.moveTo(0, canopyY + canopyH * 0.05);
            ctx.lineTo(0, -h * 0.48);
            ctx.moveTo(canopyW * 0.45, canopyY + canopyH * 0.15);
            ctx.lineTo(w * 0.28, -h * 0.46);
            ctx.stroke();

            ctx.save();
            ctx.beginPath();
            ctx.ellipse(0, canopyY + canopyH * 0.2, canopyW * 0.5, canopyH, 0, Math.PI, 0, false);
            ctx.closePath();
            const cg = ctx.createLinearGradient(-canopyW * 0.5, canopyY - canopyH, canopyW * 0.5, canopyY);
            cg.addColorStop(0, g.chutePrimary);
            cg.addColorStop(0.5, g.chuteHighlight);
            cg.addColorStop(1, g.chuteShadow);
            ctx.fillStyle = cg;
            ctx.fill();
            ctx.clip();

            ctx.fillStyle = 'rgba(255, 251, 235, 0.88)';
            ctx.beginPath();
            ctx.ellipse(0, canopyY + canopyH * 0.2, canopyW * 0.22, canopyH, 0, Math.PI, 0, false);
            ctx.fill();
            ctx.restore();

            ctx.strokeStyle = 'rgba(30, 20, 10, 0.35)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(0, canopyY + canopyH * 0.2, canopyW * 0.5, canopyH, 0, Math.PI, 0, false);
            ctx.closePath();
            ctx.stroke();
        }

        // 1. Korpus pudełka owinięty wzorzystym papierem prezentowym
        const bodyX = -w / 2;
        const bodyY = -h / 2 + h * 0.18;
        const bodyH = h * 0.82;
        const boxGrad = ctx.createLinearGradient(bodyX, bodyY, bodyX + w, bodyY + bodyH);
        boxGrad.addColorStop(0, g.boxLight);
        boxGrad.addColorStop(0.55, g.boxMain);
        boxGrad.addColorStop(1, g.boxDark);

        ctx.fillStyle = boxGrad;
        ctx.beginPath();
        roundedRectPath(ctx, bodyX, bodyY, w, bodyH, 2.5);
        ctx.fill();
        drawWrappingPaperPattern(ctx, g, bodyX, bodyY, w, bodyH);

        // Cień pod zakładką owiniętej pokrywki
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.fillRect(bodyX, bodyY + h * 0.08, w, 3.2);

        // 2. Osobno owinięta pokrywka (lekko szersza, z takim samym papierem prezentowym)
        const lidX = -w * 0.535;
        const lidY = -h / 2 + h * 0.04;
        const lidW = w * 1.07;
        const lidH = h * 0.22;
        const lidGrad = ctx.createLinearGradient(lidX, lidY, lidX + lidW, lidY + lidH);
        lidGrad.addColorStop(0, g.boxLight);
        lidGrad.addColorStop(0.65, g.boxMain);
        lidGrad.addColorStop(1, g.boxDark);
        ctx.fillStyle = lidGrad;
        ctx.beginPath();
        roundedRectPath(ctx, lidX, lidY, lidW, lidH, 2.2);
        ctx.fill();
        drawWrappingPaperPattern(ctx, g, lidX, lidY, lidW, lidH);

        // 3. Szeroka satynowa wstążka z metalicznym brzegiem i blaskiem
        const ribW = w * 0.20;
        const ribH = h * 0.17;
        const ribVGrad = ctx.createLinearGradient(-ribW * 0.5, 0, ribW * 0.5, 0);
        ribVGrad.addColorStop(0, g.ribbonDark);
        ribVGrad.addColorStop(0.32, g.ribbonLight);
        ribVGrad.addColorStop(0.65, g.ribbonMain);
        ribVGrad.addColorStop(1, g.ribbonDark);

        const ribHGrad = ctx.createLinearGradient(0, h * 0.01, 0, h * 0.01 + ribH);
        ribHGrad.addColorStop(0, g.ribbonDark);
        ribHGrad.addColorStop(0.32, g.ribbonLight);
        ribHGrad.addColorStop(0.65, g.ribbonMain);
        ribHGrad.addColorStop(1, g.ribbonDark);

        ctx.fillStyle = ribHGrad;
        ctx.fillRect(bodyX, h * 0.02, w, ribH);
        ctx.fillStyle = ribVGrad;
        ctx.fillRect(-ribW * 0.5, lidY, ribW, h * 0.96);

        // Złote obszycie na brzegach wstążki
        ctx.strokeStyle = 'rgba(255, 251, 235, 0.55)';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(-ribW * 0.36, lidY + 1);
        ctx.lineTo(-ribW * 0.36, lidY + h * 0.95);
        ctx.moveTo(ribW * 0.36, lidY + 1);
        ctx.lineTo(ribW * 0.36, lidY + h * 0.95);
        ctx.stroke();

        // 4. Wielowarstwowa 3D kokarda z powiewającymi ogonkami wstążki
        ctx.strokeStyle = g.ribbonDark;
        ctx.lineWidth = Math.max(2.2, w * 0.065);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, -h * 0.44);
        ctx.quadraticCurveTo(-w * 0.16, -h * 0.32, -w * 0.24, -h * 0.22);
        ctx.moveTo(2, -h * 0.44);
        ctx.quadraticCurveTo(w * 0.17, -h * 0.32, w * 0.24, -h * 0.22);
        ctx.stroke();

        // Tylne pętle kokardy
        ctx.fillStyle = g.ribbonDark;
        ctx.beginPath();
        ctx.ellipse(-w * 0.22, -h * 0.50, w * 0.20, h * 0.12, -0.45, 0, Math.PI * 2);
        ctx.ellipse(w * 0.22, -h * 0.50, w * 0.20, h * 0.12, 0.45, 0, Math.PI * 2);
        ctx.fill();

        // Przednie jasne pętle kokardy
        ctx.fillStyle = g.ribbonMain;
        ctx.beginPath();
        ctx.ellipse(-w * 0.18, -h * 0.48, w * 0.17, h * 0.10, -0.28, 0, Math.PI * 2);
        ctx.ellipse(w * 0.18, -h * 0.48, w * 0.17, h * 0.10, 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = g.ribbonLight;
        ctx.beginPath();
        ctx.ellipse(-w * 0.16, -h * 0.50, w * 0.08, h * 0.04, -0.25, 0, Math.PI * 2);
        ctx.ellipse(w * 0.16, -h * 0.50, w * 0.08, h * 0.04, 0.25, 0, Math.PI * 2);
        ctx.fill();

        // Węzeł kokardy
        ctx.fillStyle = g.ribbonLight;
        ctx.beginPath();
        ctx.arc(0, -h * 0.46, w * 0.095, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = g.ribbonDark;
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // 5. Mała kremowa etykietka prezentowa na złotym sznureczku
        ctx.save();
        ctx.translate(w * 0.16, -h * 0.30);
        ctx.rotate(0.28);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-w * 0.10, -h * 0.14);
        ctx.lineTo(0, 0);
        ctx.stroke();
        ctx.fillStyle = '#fffbeb';
        ctx.strokeStyle = 'rgba(146, 64, 14, 0.48)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        roundedRectPath(ctx, -2, 0, w * 0.22, h * 0.14, 1.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(w * 0.05, h * 0.07, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Subtelne kontury zagięć pudełka i pokrywki
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        roundedRectPath(ctx, bodyX, bodyY, w, bodyH, 2.5);
        ctx.stroke();
        ctx.beginPath();
        roundedRectPath(ctx, lidX, lidY, lidW, lidH, 2.2);
        ctx.stroke();
    }

    function drawRealisticTrap(ctx, trap) {
        ctx.save();
        ctx.globalAlpha = trap.alpha;
        ctx.translate(trap.x, trap.y);

        if (trap.kind === 'paint') {
            // Realistyczna puszka z farbą na linie huśtająca się jak wahadło
            const pivotY = -115;
            ctx.translate(0, pivotY);
            ctx.rotate(trap.swingAngle);
            ctx.strokeStyle = '#92704b';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, 96);
            ctx.stroke();

            // Metaliczna puszka z farbą
            const canGrad = ctx.createLinearGradient(-16, 94, 16, 94);
            canGrad.addColorStop(0, '#64748b');
            canGrad.addColorStop(0.35, '#e2e8f0');
            canGrad.addColorStop(0.7, '#94a3b8');
            canGrad.addColorStop(1, '#475569');
            ctx.fillStyle = canGrad;
            ctx.beginPath();
            roundedRectPath(ctx, -16, 94, 32, 38, 3);
            ctx.fill();
            ctx.fillStyle = trap.paintColor;
            ctx.fillRect(-15, 105, 30, 14);
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.ellipse(0, 94, 16, 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
        } else if (trap.kind === 'iron') {
            // Spadające klasyczne metalowe żelazko na czarnym kablu
            const dropY = trap.dropOffset;
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(0, -140);
            ctx.quadraticCurveTo(-8, -70 + dropY * 0.5, 0, dropY - 12);
            ctx.stroke();

            ctx.translate(0, dropY);
            ctx.rotate(trap.tilt);
            const ironGrad = ctx.createLinearGradient(-22, -16, 22, 16);
            ironGrad.addColorStop(0, '#f1f5f9');
            ironGrad.addColorStop(0.5, '#94a3b8');
            ironGrad.addColorStop(1, '#334155');
            ctx.fillStyle = ironGrad;
            ctx.beginPath();
            ctx.moveTo(-22, 10);
            ctx.lineTo(24, 10);
            ctx.quadraticCurveTo(22, -6, 0, -10);
            ctx.lineTo(-18, -10);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(-12, -10);
            ctx.lineTo(-8, -20);
            ctx.lineTo(12, -20);
            ctx.lineTo(15, -10);
            ctx.stroke();
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(-24, 10, 50, 5);
        } else if (trap.kind === 'marbles') {
            // Połyskujące szklane kulki i świąteczne bombki na ziemi
            for (let i = 0; i < trap.items.length; i++) {
                const m = trap.items[i];
                const mg = ctx.createRadialGradient(m.ox - m.r * 0.35, m.oy - m.r * 0.35, 0.8, m.ox, m.oy, m.r);
                mg.addColorStop(0, '#ffffff');
                mg.addColorStop(0.3, m.light);
                mg.addColorStop(0.85, m.dark);
                mg.addColorStop(1, 'rgba(15, 23, 42, 0.65)');
                ctx.fillStyle = mg;
                ctx.beginPath();
                ctx.arc(m.ox, m.oy, m.r, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (trap.kind === 'torch') {
            // Mosiężny palnik gazowy
            const cyl = ctx.createLinearGradient(-12, 0, 12, 0);
            cyl.addColorStop(0, '#1e3a8a');
            cyl.addColorStop(0.4, '#3b82f6');
            cyl.addColorStop(1, '#172554');
            ctx.fillStyle = cyl;
            ctx.beginPath();
            roundedRectPath(ctx, -10, -8, 20, 32, 4);
            ctx.fill();
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 4.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, -8);
            ctx.lineTo(0, -20);
            ctx.lineTo(trap.flameDir * 18, -20);
            ctx.stroke();

            // Migoczący płomień palnika
            const flameLen = (trap.triggered ? 34 : 15) + Math.sin(trap.age * 38) * 4;
            const fx = trap.flameDir * 19;
            const fg = ctx.createRadialGradient(fx + trap.flameDir * 4, -20, 1, fx + trap.flameDir * (flameLen * 0.5), -20, flameLen);
            fg.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
            fg.addColorStop(0.35, 'rgba(253, 224, 71, 0.92)');
            fg.addColorStop(0.75, 'rgba(249, 115, 22, 0.72)');
            fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.ellipse(fx + trap.flameDir * (flameLen * 0.45), -20, flameLen * 0.55, trap.triggered ? 10 : 5.5, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (trap.kind === 'cars') {
            // Realistyczne małe metalowe samochodziki
            for (let i = 0; i < trap.items.length; i++) {
                const car = trap.items[i];
                ctx.save();
                ctx.translate(car.ox, car.oy);
                ctx.rotate(car.rot);
                ctx.fillStyle = car.color;
                ctx.beginPath();
                roundedRectPath(ctx, -14, -5, 28, 9, 3);
                ctx.fill();
                ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
                ctx.beginPath();
                ctx.moveTo(-8, -5);
                ctx.lineTo(-4, -11);
                ctx.lineTo(6, -11);
                ctx.lineTo(9, -5);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.arc(-8, 5, 3.6, 0, Math.PI * 2);
                ctx.arc(8, 5, 3.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        } else if (trap.kind === 'spider') {
            // Realistyczna czarna tarantula opuszczana na cienkiej nitce
            const sy = trap.dropOffset;
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(0, -135);
            ctx.lineTo(0, sy - 6);
            ctx.stroke();

            ctx.translate(0, sy);
            ctx.strokeStyle = '#1c1917';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            const legWiggle = Math.sin(trap.age * 18) * 3.5;
            for (let side = -1; side <= 1; side += 2) {
                for (let j = -1; j <= 1; j++) {
                    ctx.beginPath();
                    ctx.moveTo(side * 6, j * 3);
                    ctx.lineTo(side * 18, j * 8 - 5 + legWiggle * j);
                    ctx.lineTo(side * 24, j * 11 + 6);
                    ctx.stroke();
                }
            }
            const bodyG = ctx.createRadialGradient(-2, -3, 1, 0, 0, 12);
            bodyG.addColorStop(0, '#57534e');
            bodyG.addColorStop(0.5, '#292524');
            bodyG.addColorStop(1, '#0c0a09');
            ctx.fillStyle = bodyG;
            ctx.beginPath();
            ctx.ellipse(0, -2, 10, 8.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, 8, 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(-2.2, 10, 1.2, 0, Math.PI * 2);
            ctx.arc(2.2, 10, 1.2, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    function startRealisticStage(config) {
        const visitorPool = [];
        if (config.visitors.santa) { visitorPool.push('santa'); }
        if (config.visitors.grinch) { visitorPool.push('grinch'); }
        if (config.visitors.shrek) { visitorPool.push('shrek'); }
        if (config.visitors.kevin) { visitorPool.push('kevin'); }

        if (visitorPool.length === 0 && !config.elves.enabled) {
            return;
        }

        const canvas = document.createElement('canvas');
        canvas.className = 'christmas-stage-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);

        // Warstwa DOM dla animowanego naklejkowego GIF/WebP Grincha z Giphy (ładowana tylko gdy Grinch włączony)
        const grinchSticker = {
            el: null,
            ready: false,
            aspect: 1,
            triedGif: false,
        };
        if (config.visitors.grinch) {
            const mediaLayer = document.createElement('div');
            mediaLayer.className = 'christmas-media-layer';
            mediaLayer.setAttribute('aria-hidden', 'true');
            document.body.appendChild(mediaLayer);

            grinchSticker.el = document.createElement('img');
            grinchSticker.el.className = 'christmas-giphy-actor';
            grinchSticker.el.alt = '';
            grinchSticker.el.decoding = 'async';
            grinchSticker.el.referrerPolicy = 'no-referrer';
            grinchSticker.el.onload = function () {
                grinchSticker.ready = true;
                if (grinchSticker.el.naturalWidth && grinchSticker.el.naturalHeight) {
                    grinchSticker.aspect = grinchSticker.el.naturalWidth / grinchSticker.el.naturalHeight;
                }
            };
            grinchSticker.el.onerror = function () {
                if (!grinchSticker.triedGif) {
                    grinchSticker.triedGif = true;
                    grinchSticker.el.src = 'https://media.giphy.com/media/' + GRINCH_GIPHY_ID + '/giphy.gif';
                } else {
                    grinchSticker.ready = false;
                }
            };
            grinchSticker.el.src = 'https://media.giphy.com/media/' + GRINCH_GIPHY_ID + '/giphy.webp';
            mediaLayer.appendChild(grinchSticker.el);
        }

        function hideGiphyStickers() {
            if (grinchSticker.el) {
                grinchSticker.el.style.display = 'none';
            }
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }

        let width = window.innerWidth;
        let height = window.innerHeight;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);

        function resize() {
            width = window.innerWidth;
            height = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = width + 'px';
            canvas.style.height = height + 'px';
        }
        resize();
        window.addEventListener('resize', resize, { passive: true });

        // Asynchroniczne ładowanie wyłącznie aktywnych zasobów 3D zgodnie z konfiguracją
        const sprites = { elves: [] };
        const loaders = [];

        if (config.visitors.santa) {
            loaders.push(
                loadSantaSleighBundle().then(function (bundle) {
                    sprites.santaSleigh = bundle.normal;
                    sprites.santaSleighWaving = bundle.waving;
                }),
                svgToSprite(buildSantaFrontHeadSvg(), 150, 175).then(function (s) { sprites.santaFrontHead = s; }),
                svgToSprite(buildSantaWavingArmSvg(), 130, 150).then(function (s) { sprites.santaWavingArm = s; }),
                loadPuppetAsset('reindeer.jpg', REINDEER_RIG, buildFallbackReindeerPuppet).then(function (p) { sprites.reindeer = p; })
            );
        }
        if (config.visitors.grinch) {
            loaders.push(
                loadSpriteAsset('grinch-sleigh.jpg', buildPainterlyGrinchSvg(), 420, 185).then(function (s) { sprites.grinchFallback = s; })
            );
        }
        if (config.visitors.shrek) {
            loaders.push(
                loadPuppetAsset('shrek-running.jpg', KEVIN_RIG, buildPainterlyShrekPuppet).then(function (p) { sprites.shrek = p; }),
                loadPuppetAsset('donkey-running.jpg', REINDEER_RIG, buildPainterlyDonkeyPuppet).then(function (p) { sprites.donkey = p; })
            );
        }
        if (config.visitors.kevin) {
            loaders.push(
                loadPuppetAsset('kevin-running.jpg', KEVIN_RIG, buildFallbackKevinPuppet).then(function (p) { sprites.kevin = p; }),
                loadDualPuppetAsset('bandits-running.jpg', MARV_RIG, HARRY_RIG, buildFallbackMarvPuppet, buildFallbackHarryPuppet).then(function (pair) {
                    sprites.marv = pair[0];
                    sprites.harry = pair[1];
                })
            );
        }
        if (config.elves.enabled) {
            loaders.push(
                loadElfVariantPuppets('elf-running-1.jpg', ELF1_RIG, ELF_COLOR_VARIANTS).then(function (list) {
                    sprites.elves = sprites.elves.concat(list);
                }),
                loadElfVariantPuppets('elf-running-2.jpg', ELF2_RIG, ELF_COLOR_VARIANTS).then(function (list) {
                    sprites.elves = sprites.elves.concat(list);
                })
            );
        }

        const assetsReady = Promise.all(loaders);

        // Stan aktywnych obiektów na scenie
        let activeActor = null;
        const elves = [];
        const droppedGifts = [];
        const traps = [];
        const particles = [];

        const reindeerCounts = [2, 4, 6, 8];
        let visitorBag = [];
        let lastVisitor = null;

        let nextActorCountdown = 2.4;
        let nextElfWaveCountdown = 1.6;

        function pickNextVisitor() {
            if (visitorBag.length === 0) {
                visitorBag = visitorPool.slice();
                for (let i = visitorBag.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    const tmp = visitorBag[i];
                    visitorBag[i] = visitorBag[j];
                    visitorBag[j] = tmp;
                }
                if (visitorBag.length > 1 && visitorBag[visitorBag.length - 1] === lastVisitor) {
                    const swap = visitorBag[0];
                    visitorBag[0] = visitorBag[visitorBag.length - 1];
                    visitorBag[visitorBag.length - 1] = swap;
                }
            }
            const next = visitorBag.pop();
            lastVisitor = next;
            return next;
        }

        function spawnParticles(x, y, count, opts) {
            if (particles.length > 340) {
                return;
            }
            for (let i = 0; i < count; i++) {
                const angle = opts.angleMin + Math.random() * (opts.angleMax - opts.angleMin);
                const speed = opts.speedMin + Math.random() * (opts.speedMax - opts.speedMin);
                const colors = opts.colors;
                particles.push({
                    x: x + (Math.random() - 0.5) * (opts.spread || 8),
                    y: y + (Math.random() - 0.5) * (opts.spread || 8),
                    vx: Math.cos(angle) * speed + (opts.baseVx || 0),
                    vy: Math.sin(angle) * speed + (opts.baseVy || 0),
                    gravity: opts.gravity || 0,
                    drag: opts.drag || 0.98,
                    size: opts.sizeMin + Math.random() * (opts.sizeMax - opts.sizeMin),
                    grow: opts.grow || 0,
                    life: 0,
                    maxLife: opts.lifeMin + Math.random() * (opts.lifeMax - opts.lifeMin),
                    color: colors[Math.floor(Math.random() * colors.length)],
                    glow: !!opts.glow,
                });
            }
        }

        const giftPalettes = [
            // 1. Czerwony papier w złote paski + złota wstążka
            { boxLight: '#dc2626', boxMain: '#b91c1c', boxDark: '#7f1d1d', pattern: 'stripes', patternColor: 'rgba(254, 240, 138, 0.42)', patternAccent: 'rgba(255, 255, 255, 0.45)', ribbonLight: '#fef08a', ribbonMain: '#eab308', ribbonDark: '#a16207', chutePrimary: '#b91c1c', chuteHighlight: '#ef4444', chuteShadow: '#7f1d1d' },
            // 2. Świąteczna kratka tartan (czerwień i świerkowa zieleń) + złota wstążka
            { boxLight: '#166534', boxMain: '#14532d', boxDark: '#0b321c', pattern: 'plaid', patternColor: 'rgba(220, 38, 38, 0.48)', patternAccent: 'rgba(250, 204, 21, 0.62)', ribbonLight: '#fca5a5', ribbonMain: '#dc2626', ribbonDark: '#991b1b', chutePrimary: '#15803d', chuteHighlight: '#22c55e', chuteShadow: '#14532d' },
            // 3. Granatowy papier w śnieżynki + srebrno-złota wstążka
            { boxLight: '#2563eb', boxMain: '#1e3a8a', boxDark: '#172554', pattern: 'snowflakes', patternColor: 'rgba(224, 242, 254, 0.72)', patternAccent: 'rgba(254, 240, 138, 0.78)', ribbonLight: '#fef9c3', ribbonMain: '#facc15', ribbonDark: '#ca8a04', chutePrimary: '#1d4ed8', chuteHighlight: '#3b82f6', chuteShadow: '#1e3a8a' },
            // 4. Kremowy papier kraft w czerwono-zielone romby + szkarłatna wstążka
            { boxLight: '#fef3c7', boxMain: '#e7d5b0', boxDark: '#bfa57a', pattern: 'diamonds', patternColor: 'rgba(185, 28, 28, 0.34)', patternAccent: 'rgba(21, 128, 61, 0.42)', ribbonLight: '#f87171', ribbonMain: '#dc2626', ribbonDark: '#7f1d1d', chutePrimary: '#b91c1c', chuteHighlight: '#dc2626', chuteShadow: '#7f1d1d' },
            // 5. Śliwkowy aksamit w złote kropki + szampańska wstążka
            { boxLight: '#9333ea', boxMain: '#6b21a8', boxDark: '#4c1d95', pattern: 'dots', patternColor: 'rgba(254, 240, 138, 0.65)', patternAccent: 'rgba(255, 255, 255, 0.75)', ribbonLight: '#fef08a', ribbonMain: '#eab308', ribbonDark: '#a16207', chutePrimary: '#7e22ce', chuteHighlight: '#a855f7', chuteShadow: '#4c1d95' },
            // 6. Zimowy turkus w jodełkę + malinowa wstążka
            { boxLight: '#14b8a6', boxMain: '#0f766e', boxDark: '#134e4a', pattern: 'chevron', patternColor: 'rgba(240, 253, 250, 0.48)', patternAccent: 'rgba(254, 240, 138, 0.55)', ribbonLight: '#fda4af', ribbonMain: '#e11d48', ribbonDark: '#9f1239', chutePrimary: '#0f766e', chuteHighlight: '#14b8a6', chuteShadow: '#134e4a' },
            // 7. Głębokie bordo w śnieżynki + kremowo-złota wstążka
            { boxLight: '#be123c', boxMain: '#881337', boxDark: '#4c0519', pattern: 'snowflakes', patternColor: 'rgba(255, 241, 242, 0.65)', patternAccent: 'rgba(253, 224, 71, 0.75)', ribbonLight: '#fef3c7', ribbonMain: '#f59e0b', ribbonDark: '#92400e', chutePrimary: '#9f1239', chuteHighlight: '#e11d48', chuteShadow: '#4c0519' },
            // 8. Szmaragdowy papier w złote kropki + czerwona wstążka
            { boxLight: '#16a34a', boxMain: '#15803d', boxDark: '#14532d', pattern: 'dots', patternColor: 'rgba(254, 240, 138, 0.68)', patternAccent: 'rgba(255, 255, 255, 0.72)', ribbonLight: '#fca5a5', ribbonMain: '#dc2626', ribbonDark: '#991b1b', chutePrimary: '#15803d', chuteHighlight: '#22c55e', chuteShadow: '#14532d' },
            // 9. Złoty papier w burgundowe paski + zielona wstążka
            { boxLight: '#fbbf24', boxMain: '#d97706', boxDark: '#92400e', pattern: 'stripes', patternColor: 'rgba(153, 27, 27, 0.36)', patternAccent: 'rgba(255, 251, 235, 0.52)', ribbonLight: '#4ade80', ribbonMain: '#15803d', ribbonDark: '#14532d', chutePrimary: '#b45309', chuteHighlight: '#f59e0b', chuteShadow: '#78350f' },
            // 10. Królewski granat w tartan + czerwona wstążka
            { boxLight: '#1d4ed8', boxMain: '#1e40af', boxDark: '#1e3a8a', pattern: 'plaid', patternColor: 'rgba(220, 38, 38, 0.42)', patternAccent: 'rgba(255, 255, 255, 0.55)', ribbonLight: '#fca5a5', ribbonMain: '#dc2626', ribbonDark: '#7f1d1d', chutePrimary: '#1d4ed8', chuteHighlight: '#3b82f6', chuteShadow: '#1e3a8a' },
        ];

        function spawnDroppedGift(x, y, actorVx, dir) {
            if (x < 40 || x > width - 40 || droppedGifts.length >= 16) {
                return;
            }
            const pal = giftPalettes[Math.floor(Math.random() * giftPalettes.length)];
            const hasParachute = Math.random() < 0.36;
            droppedGifts.push({
                x: x,
                y: y,
                vx: actorVx * 0.42 - dir * (28 + Math.random() * 44),
                vy: -(85 + Math.random() * 70),
                angle: (Math.random() - 0.5) * 0.4,
                vAngle: (Math.random() >= 0.5 ? 1 : -1) * (1.6 + Math.random() * 2.4),
                size: 36 + Math.random() * 16,
                ratio: 0.78 + Math.random() * 0.38,
                parachute: hasParachute,
                chuteOpen: 0,
                swayPhase: Math.random() * Math.PI * 2,
                age: 0,
                boxLight: pal.boxLight,
                boxMain: pal.boxMain,
                boxDark: pal.boxDark,
                pattern: pal.pattern,
                patternColor: pal.patternColor,
                patternAccent: pal.patternAccent,
                ribbonLight: pal.ribbonLight,
                ribbonMain: pal.ribbonMain,
                ribbonDark: pal.ribbonDark,
                chutePrimary: pal.chutePrimary,
                chuteHighlight: pal.chuteHighlight,
                chuteShadow: pal.chuteShadow,
            });
            spawnParticles(x, y, 7, {
                angleMin: 0,
                angleMax: Math.PI * 2,
                speedMin: 20,
                speedMax: 70,
                gravity: 40,
                sizeMin: 2,
                sizeMax: 4.5,
                lifeMin: 0.4,
                lifeMax: 0.85,
                colors: ['#fef08a', '#facc15', '#ffffff'],
                glow: true,
            });
        }

        function spawnKevinTrap(x, groundY, dir) {
            if (x < 60 || x > width - 60 || traps.length >= 6) {
                return;
            }
            const kinds = ['paint', 'iron', 'marbles', 'torch', 'cars', 'spider'];
            const kind = kinds[Math.floor(Math.random() * kinds.length)];
            const paintColors = ['#2563eb', '#dc2626', '#16a34a', '#eab308'];
            const trap = {
                kind: kind,
                x: x,
                y: kind === 'marbles' || kind === 'cars' ? groundY - 4 : groundY - 26,
                groundY: groundY,
                dir: dir,
                flameDir: -dir,
                triggered: false,
                age: 0,
                triggerAge: 0,
                alpha: 0,
                swingAngle: -dir * 1.05,
                dropOffset: kind === 'iron' || kind === 'spider' ? -90 : 0,
                tilt: 0,
                paintColor: paintColors[Math.floor(Math.random() * paintColors.length)],
                items: [],
            };

            if (kind === 'marbles') {
                const marblePalette = [
                    { light: '#fca5a5', dark: '#b91c1c' },
                    { light: '#bae6fd', dark: '#0369a1' },
                    { light: '#fef08a', dark: '#b45309' },
                    { light: '#bbf7d0', dark: '#15803d' },
                ];
                for (let i = 0; i < 6; i++) {
                    const mp = marblePalette[i % marblePalette.length];
                    trap.items.push({
                        ox: -22 + i * 9 + (Math.random() - 0.5) * 4,
                        oy: -2 + (Math.random() - 0.5) * 6,
                        vx: 0,
                        vy: 0,
                        r: 4.5 + Math.random() * 2.5,
                        light: mp.light,
                        dark: mp.dark,
                    });
                }
            } else if (kind === 'cars') {
                trap.items.push(
                    { ox: -16, oy: 0, vx: 0, vy: 0, rot: 0, vrot: 0, color: '#dc2626' },
                    { ox: 14, oy: 2, vx: 0, vy: 0, rot: 0, vrot: 0, color: '#eab308' }
                );
            }

            traps.push(trap);
        }

        function triggerTrapEffect(trap) {
            trap.triggered = true;
            trap.triggerAge = 0;

            if (trap.kind === 'paint') {
                spawnParticles(trap.x, trap.y - 10, 22, {
                    angleMin: 0,
                    angleMax: Math.PI * 2,
                    speedMin: 60,
                    speedMax: 210,
                    gravity: 420,
                    drag: 0.97,
                    sizeMin: 3,
                    sizeMax: 7.5,
                    lifeMin: 0.55,
                    lifeMax: 1.05,
                    colors: [trap.paintColor, '#ffffff', trap.paintColor],
                });
            } else if (trap.kind === 'iron') {
                spawnParticles(trap.x, trap.y - 20, 18, {
                    angleMin: Math.PI * 0.9,
                    angleMax: Math.PI * 2.1,
                    speedMin: 70,
                    speedMax: 220,
                    gravity: 340,
                    sizeMin: 2,
                    sizeMax: 5,
                    lifeMin: 0.35,
                    lifeMax: 0.75,
                    colors: ['#fef08a', '#f97316', '#e2e8f0'],
                    glow: true,
                });
            } else if (trap.kind === 'marbles') {
                for (let i = 0; i < trap.items.length; i++) {
                    trap.items[i].vx = (Math.random() - 0.5) * 260;
                    trap.items[i].vy = -(90 + Math.random() * 140);
                }
                spawnParticles(trap.x, trap.y, 14, {
                    angleMin: Math.PI,
                    angleMax: Math.PI * 2,
                    speedMin: 40,
                    speedMax: 140,
                    gravity: 240,
                    sizeMin: 2,
                    sizeMax: 4,
                    lifeMin: 0.4,
                    lifeMax: 0.7,
                    colors: ['#e0f2fe', '#fef08a', '#ffffff'],
                    glow: true,
                });
            } else if (trap.kind === 'torch') {
                spawnParticles(trap.x + trap.flameDir * 18, trap.y - 20, 26, {
                    angleMin: trap.flameDir > 0 ? -0.45 : Math.PI - 0.45,
                    angleMax: trap.flameDir > 0 ? 0.45 : Math.PI + 0.45,
                    speedMin: 90,
                    speedMax: 250,
                    gravity: -90,
                    drag: 0.94,
                    sizeMin: 4,
                    sizeMax: 11,
                    grow: 6,
                    lifeMin: 0.35,
                    lifeMax: 0.75,
                    colors: ['#fef08a', '#fb923c', '#ef4444', 'rgba(71, 85, 105, 0.55)'],
                    glow: true,
                });
            } else if (trap.kind === 'cars') {
                for (let i = 0; i < trap.items.length; i++) {
                    trap.items[i].vx = (i === 0 ? -1 : 1) * (110 + Math.random() * 90);
                    trap.items[i].vy = -(160 + Math.random() * 90);
                    trap.items[i].vrot = (i === 0 ? -1 : 1) * 9;
                }
                spawnParticles(trap.x, trap.y, 12, {
                    angleMin: Math.PI,
                    angleMax: Math.PI * 2,
                    speedMin: 50,
                    speedMax: 130,
                    gravity: 280,
                    sizeMin: 2.5,
                    sizeMax: 5.5,
                    lifeMin: 0.35,
                    lifeMax: 0.65,
                    colors: ['#e2e8f0', '#cbd5e1', '#fef08a'],
                });
            } else if (trap.kind === 'spider') {
                spawnParticles(trap.x, trap.y - 16, 10, {
                    angleMin: 0,
                    angleMax: Math.PI * 2,
                    speedMin: 25,
                    speedMax: 85,
                    gravity: 40,
                    sizeMin: 2,
                    sizeMax: 4,
                    lifeMin: 0.35,
                    lifeMax: 0.65,
                    colors: ['#e2e8f0', '#94a3b8'],
                });
            }
        }

        function spawnActor() {
            const type = pickNextVisitor();
            const dir = Math.random() >= 0.5 ? 1 : -1;
            const scaleBase = Math.max(0.78, Math.min(1.22, width / 1400));

            if (type === 'santa') {
                const reindeerCount = reindeerCounts[Math.floor(Math.random() * reindeerCounts.length)];
                const pairs = reindeerCount / 2;
                const sleighH = Math.round(168 * scaleBase);
                const sleighW = Math.round(sleighH * (sprites.santaSleigh ? sprites.santaSleigh.aspect : 1.55));
                const deerH = Math.round(112 * scaleBase);
                const deerW = Math.round(deerH * (sprites.reindeer ? sprites.reindeer.aspect : 1.5));
                const pairSpacing = Math.round(92 * scaleBase);
                const teamLen = sleighW + pairs * pairSpacing + deerW * 0.8;

                const startY = height * (0.09 + Math.random() * 0.58);
                const endY = Math.max(
                    height * 0.08,
                    Math.min(height * 0.72, startY + (-90 + Math.random() * 180))
                );
                const speed = (155 + Math.random() * 45) * scaleBase;

                const greetingText = SANTA_GREETINGS[Math.floor(Math.random() * SANTA_GREETINGS.length)];
                activeActor = {
                    type: 'santa',
                    dir: dir,
                    reindeerCount: reindeerCount,
                    pairs: pairs,
                    sleighW: sleighW,
                    sleighH: sleighH,
                    deerW: deerW,
                    deerH: deerH,
                    pairSpacing: pairSpacing,
                    teamLen: teamLen,
                    x: dir > 0 ? -teamLen * 0.65 : width + teamLen * 0.65,
                    endX: dir > 0 ? width + teamLen * 0.75 : -teamLen * 0.75,
                    startX: dir > 0 ? -teamLen * 0.65 : width + teamLen * 0.65,
                    startY: startY,
                    endY: endY,
                    speed: speed,
                    time: 0,
                    nextGiftTime: 0.8 + Math.random() * 0.9,
                    sparkleAcc: 0,
                    greetTriggerX: width * (0.28 + Math.random() * 0.44),
                    greetStarted: false,
                    greetDone: false,
                    greetTime: 0,
                    greetDuration: 3.2,
                    greetText: greetingText,
                };
            } else if (type === 'grinch') {
                // Grinch jako realistyczna animacja 3D z Giphy (z fallbackiem na canvas w trybie offline)
                const useGiphy = grinchSticker.ready;
                const h = Math.round((useGiphy ? 225 : 178) * scaleBase);
                const w = Math.round(h * (useGiphy ? grinchSticker.aspect : (sprites.grinchFallback ? sprites.grinchFallback.aspect : 2.2)));
                const startY = height * (0.14 + Math.random() * 0.50);
                const endY = Math.max(
                    height * 0.12,
                    Math.min(height * 0.68, startY + (-75 + Math.random() * 150))
                );
                const speed = (142 + Math.random() * 34) * scaleBase;

                activeActor = {
                    type: 'grinch',
                    useGiphy: useGiphy,
                    dir: dir,
                    w: w,
                    h: h,
                    startX: dir > 0 ? -w * 0.65 : width + w * 0.65,
                    x: dir > 0 ? -w * 0.65 : width + w * 0.65,
                    endX: dir > 0 ? width + w * 0.7 : -w * 0.7,
                    startY: startY,
                    endY: endY,
                    speed: speed,
                    time: 0,
                    sparkleAcc: 0,
                };
            } else if (type === 'shrek') {
                // Shrek w czapce Mikołaja biegnący razem z galopującym Osłem!
                const shrekH = Math.round(176 * scaleBase);
                const shrekW = Math.round(shrekH * (sprites.shrek ? sprites.shrek.aspect : 0.88));
                const donkeyH = Math.round(126 * scaleBase);
                const donkeyW = Math.round(donkeyH * (sprites.donkey ? sprites.donkey.aspect : 1.3));
                const pairGap = Math.round(46 * scaleBase);
                const totalW = shrekW + pairGap + donkeyW;
                const groundY = height * (0.64 + Math.random() * 0.20);
                const speed = (168 + Math.random() * 36) * scaleBase;

                activeActor = {
                    type: 'shrek',
                    dir: dir,
                    shrekW: shrekW,
                    shrekH: shrekH,
                    donkeyW: donkeyW,
                    donkeyH: donkeyH,
                    pairGap: pairGap,
                    totalW: totalW,
                    x: dir > 0 ? -totalW * 0.65 : width + totalW * 0.65,
                    endX: dir > 0 ? width + totalW * 0.72 : -totalW * 0.72,
                    groundY: groundY,
                    speed: speed,
                    time: 0,
                    shrekPhase: 0,
                    donkeyPhase: 0.7,
                };
            } else {
                // Kevin uciekający przed 2 bandytami (Harry z łomem i wysoki Marv w płaszczu)
                const kevinH = Math.round(126 * scaleBase);
                const kevinW = Math.round(kevinH * (sprites.kevin ? sprites.kevin.aspect : 1.05));
                const harryH = Math.round(138 * scaleBase);
                const harryW = Math.round(harryH * (sprites.harry ? sprites.harry.aspect : 1.05));
                const marvH = Math.round(162 * scaleBase);
                const marvW = Math.round(marvH * (sprites.marv ? sprites.marv.aspect : 0.92));
                const gapKevinHarry = Math.round(165 * scaleBase);
                const gapHarryMarv = Math.round(34 * scaleBase);
                const totalW = kevinW + gapKevinHarry + harryW + gapHarryMarv + marvW;
                const groundY = height * (0.62 + Math.random() * 0.22);
                const speed = (178 + Math.random() * 34) * scaleBase;

                activeActor = {
                    type: 'kevin',
                    dir: dir,
                    kevinW: kevinW,
                    kevinH: kevinH,
                    harryW: harryW,
                    harryH: harryH,
                    marvW: marvW,
                    marvH: marvH,
                    gapKevinHarry: gapKevinHarry,
                    gapHarryMarv: gapHarryMarv,
                    totalW: totalW,
                    x: dir > 0 ? -totalW * 0.6 : width + totalW * 0.6,
                    endX: dir > 0 ? width + totalW * 0.7 : -totalW * 0.7,
                    groundY: groundY,
                    speed: speed,
                    time: 0,
                    kevinPhase: 0,
                    harryPhase: 1.2,
                    marvPhase: 2.8,
                    harryStumble: 0,
                    harryLag: 0,
                    marvStumble: 0,
                    marvLag: 0,
                    nextTrapTime: 1.0 + Math.random() * 0.7,
                };
            }
        }

        function spawnElfWave() {
            if (!config.elves.enabled || sprites.elves.length === 0) {
                return;
            }
            const roll = Math.random();
            const count = roll < 0.25 ? 2 : (roll < 0.65 ? 3 : (roll < 0.90 ? 4 : 5));
            const sharedDir = Math.random() >= 0.5 ? 1 : -1;
            const scaleBase = Math.max(0.82, Math.min(1.22, width / 1400));

            // Losowa kolejność wariantów kolorów strojów i prezentów bez powtórzeń w tej samej fali
            const wavePool = sprites.elves.slice();
            for (let i = wavePool.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = wavePool[i];
                wavePool[i] = wavePool[j];
                wavePool[j] = tmp;
            }

            for (let i = 0; i < count; i++) {
                const dir = (i > 0 && Math.random() < 0.35) ? -sharedDir : sharedDir;
                const delay = i === 0 ? 0 : (0.45 + Math.random() * 0.95) * i;
                const sprite = wavePool[i % wavePool.length];
                window.setTimeout(function () {
                    if (document.hidden || elves.length >= 9 || !sprite) {
                        return;
                    }
                    const h = Math.round((108 + Math.random() * 28) * scaleBase);
                    const w = Math.round(h * (sprite.aspect || 1));
                    const speed = (145 + Math.random() * 85) * scaleBase;
                    elves.push({
                        sprite: sprite,
                        dir: dir,
                        w: w,
                        h: h,
                        x: dir > 0 ? -w * 0.65 : width + w * 0.65,
                        endX: dir > 0 ? width + w * 0.7 : -w * 0.7,
                        groundY: height - (10 + Math.random() * 14),
                        speed: speed,
                        phase: Math.random() * Math.PI * 2,
                        strideFreq: Math.max(8.2, speed / (h * 0.145)),
                    });
                }, Math.round(delay * 1000));
            }
        }

        function drawSantaGreetingBubble(ctx, anchorX, anchorY, text, blend, greetTime) {
            if (blend <= 0.02 || !text) {
                return;
            }
            ctx.save();
            const fontSize = Math.round(Math.max(14, Math.min(18, width * 0.013)));
            ctx.font = '700 ' + fontSize + 'px Georgia, "Times New Roman", serif';
            const textW = ctx.measureText(text).width;
            const padX = 16;
            const boxW = Math.ceil(textW + padX * 2);
            const boxH = Math.ceil(fontSize + 18);

            // Pozycjonowanie nad głową Mikołaja z zabezpieczeniem przed wyjściem poza ekran
            const bob = Math.sin(greetTime * 5.2) * 3;
            let bx = Math.max(14 + boxW * 0.5, Math.min(width - 14 - boxW * 0.5, anchorX));
            let by = anchorY - boxH * 0.5 - 24 + bob;
            let tailBelow = true;
            if (by - boxH * 0.5 < 12) {
                by = anchorY + boxH * 0.5 + 24 + bob;
                tailBelow = false;
            }

            const popScale = 0.72 + 0.28 * blend + Math.sin(blend * Math.PI) * 0.05;
            ctx.globalAlpha = Math.min(1, blend * 1.15);
            ctx.translate(bx, by);
            ctx.scale(popScale, popScale);

            // Cień i ciepłe świąteczne tło dymka
            ctx.shadowColor = 'rgba(15, 23, 42, 0.26)';
            ctx.shadowBlur = 12;
            ctx.shadowOffsetY = 5;

            const bg = ctx.createLinearGradient(0, -boxH * 0.5, 0, boxH * 0.5);
            bg.addColorStop(0, '#fffef9');
            bg.addColorStop(1, '#f9efd9');
            ctx.fillStyle = bg;
            ctx.beginPath();
            roundedRectPath(ctx, -boxW * 0.5, -boxH * 0.5, boxW, boxH, boxH * 0.48);
            ctx.fill();

            // Ogon dymka wskazujący na uśmiechniętego Mikołaja
            ctx.shadowBlur = 0;
            ctx.shadowOffsetY = 0;
            const tailOffX = Math.max(-boxW * 0.34, Math.min(boxW * 0.34, anchorX - bx));
            ctx.beginPath();
            if (tailBelow) {
                ctx.moveTo(tailOffX - 7, boxH * 0.46);
                ctx.quadraticCurveTo(tailOffX - 1, boxH * 0.5 + 9, tailOffX + 3, boxH * 0.5 + 12);
                ctx.quadraticCurveTo(tailOffX + 5, boxH * 0.5 + 6, tailOffX + 8, boxH * 0.46);
            } else {
                ctx.moveTo(tailOffX - 7, -boxH * 0.46);
                ctx.quadraticCurveTo(tailOffX - 1, -boxH * 0.5 - 9, tailOffX + 3, -boxH * 0.5 - 12);
                ctx.quadraticCurveTo(tailOffX + 5, -boxH * 0.5 - 6, tailOffX + 8, -boxH * 0.46);
            }
            ctx.closePath();
            ctx.fillStyle = tailBelow ? '#f9efd9' : '#fffef9';
            ctx.fill();

            // Złote obramowanie dymka
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 2;
            ctx.beginPath();
            roundedRectPath(ctx, -boxW * 0.5, -boxH * 0.5, boxW, boxH, boxH * 0.48);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            roundedRectPath(ctx, -boxW * 0.5 + 2.5, -boxH * 0.5 + 2.5, boxW - 5, boxH - 5, boxH * 0.44);
            ctx.stroke();

            // Ozdobny ostrokrzew w narożniku dymka
            const hx = -boxW * 0.5 + 8;
            const hy = -boxH * 0.5 + 3;
            ctx.fillStyle = '#15803d';
            ctx.beginPath();
            ctx.ellipse(hx - 4, hy, 5.5, 2.6, -0.45, 0, Math.PI * 2);
            ctx.ellipse(hx + 4, hy - 1, 5.5, 2.6, 0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(hx, hy, 2.3, 0, Math.PI * 2);
            ctx.arc(hx + 3, hy + 2, 1.9, 0, Math.PI * 2);
            ctx.fill();

            // Świąteczny napis
            ctx.fillStyle = '#991b1b';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, 0, 1);
            ctx.restore();
        }

        function updateAndDrawSanta(dt, actor) {
            actor.time += dt;
            actor.x += actor.dir * actor.speed * dt;

            const span = actor.endX - actor.startX;
            const progress = span !== 0 ? Math.max(0, Math.min(1, (actor.x - actor.startX) / span)) : 0;
            const baseY = actor.startY + (actor.endY - actor.startY) * progress;

            // Sanki płyną za falą lotu reniferów
            const sleighWaveY = Math.sin(actor.time * 2.6) * 8;
            const sleighPitch = Math.cos(actor.time * 2.6) * 0.045 * actor.dir;
            const sleighX = actor.x - actor.dir * (actor.teamLen * 0.28);
            const sleighY = baseY + sleighWaveY;

            // Raz na przejazd: Mikołaj odwraca głowę do ekranu, macha ręką i woła świąteczne życzenia!
            if (!actor.greetStarted && !actor.greetDone) {
                const reached = (actor.dir > 0 && sleighX >= actor.greetTriggerX)
                    || (actor.dir < 0 && sleighX <= actor.greetTriggerX);
                if (reached) {
                    actor.greetStarted = true;
                    actor.greetTime = 0;
                    const burstPos = spriteAnchor(sprites.santaSleigh, sleighX, sleighY, actor.sleighW, actor.sleighH, sleighPitch, actor.dir, 0.47, 0.22);
                    spawnParticles(burstPos.x, burstPos.y - 10, 12, {
                        angleMin: 0,
                        angleMax: Math.PI * 2,
                        speedMin: 22,
                        speedMax: 78,
                        gravity: 25,
                        sizeMin: 2,
                        sizeMax: 4.5,
                        lifeMin: 0.5,
                        lifeMax: 1.0,
                        spread: 24,
                        colors: ['#fef08a', '#fde047', '#ffffff'],
                        glow: true,
                    });
                }
            }

            let greetBlend = 0;
            if (actor.greetStarted && !actor.greetDone) {
                actor.greetTime += dt;
                if (actor.greetTime >= actor.greetDuration) {
                    actor.greetDone = true;
                    actor.greetStarted = false;
                } else {
                    const fadeIn = 0.42;
                    const fadeOut = 0.46;
                    let raw = 1;
                    if (actor.greetTime < fadeIn) {
                        raw = actor.greetTime / fadeIn;
                    } else if (actor.greetTime > actor.greetDuration - fadeOut) {
                        raw = (actor.greetDuration - actor.greetTime) / fadeOut;
                    }
                    raw = Math.max(0, Math.min(1, raw));
                    greetBlend = raw * raw * (3 - 2 * raw);
                }
            }

            const handAnchor = spriteAnchor(
                sprites.santaSleigh,
                sleighX,
                sleighY,
                actor.sleighW,
                actor.sleighH,
                sleighPitch,
                actor.dir,
                0.60,
                0.36
            );
            const hitchAnchor = spriteAnchor(
                sprites.santaSleigh,
                sleighX,
                sleighY,
                actor.sleighW,
                actor.sleighH,
                sleighPitch,
                actor.dir,
                0.73,
                0.53
            );

            // Wylicz pozycje wszystkich par reniferów (2, 4, 6 lub 8)
            const farCollars = [];
            const nearCollars = [];
            const farDeers = [];
            const nearDeers = [];

            for (let p = 0; p < actor.pairs; p++) {
                const phase = actor.time * 3.1 + (p + 1) * 0.62;
                const gallopPhase = actor.time * 9.2 + p * 0.88;
                const leadOffset = actor.sleighW * 0.56 + (p + 0.55) * actor.pairSpacing;
                const nearX = sleighX + actor.dir * leadOffset;
                const nearY = baseY - (p + 1) * 5 + Math.sin(phase) * 9.5 - Math.cos(gallopPhase) * 3.5;
                const nearPitch = (Math.cos(phase) * 0.055 - Math.sin(gallopPhase) * 0.045) * actor.dir;
                const isLead = p === actor.pairs - 1;
                const nearScale = isLead ? 1.04 : 0.98;

                // Dalszy renifer w parze lekko przesunięty w głąb i w górę z własną fazą galopu
                const farPhase = phase - 0.35;
                const farGallopPhase = gallopPhase - 0.55;
                const farX = nearX - actor.dir * (actor.deerW * 0.14);
                const farY = nearY - actor.deerH * 0.22 + Math.sin(farPhase) * 2.5 - Math.cos(farGallopPhase) * 2.8;
                const farPitch = (Math.cos(farPhase) * 0.05 - Math.sin(farGallopPhase) * 0.04) * actor.dir;
                const farScale = 0.87;

                const farDW = actor.deerW * farScale;
                const farDH = actor.deerH * farScale;
                const nearDW = actor.deerW * nearScale;
                const nearDH = actor.deerH * nearScale;

                farDeers.push({ x: farX, y: farY, w: farDW, h: farDH, pitch: farPitch, gallopPhase: farGallopPhase });
                nearDeers.push({ x: nearX, y: nearY, w: nearDW, h: nearDH, pitch: nearPitch, gallopPhase: gallopPhase, isLead: isLead });

                farCollars.push(spriteAnchor(sprites.reindeer, farX, farY, farDW, farDH, farPitch, actor.dir, 0.64, 0.52));
                nearCollars.push(spriteAnchor(sprites.reindeer, nearX, nearY, nearDW, nearDH, nearPitch, actor.dir, 0.64, 0.52));
            }

            // 1. Dalsze lejce (za dalszym rzędem reniferów)
            function drawCatenaryChain(startPt, points, color, lineWidth) {
                ctx.save();
                ctx.strokeStyle = color;
                ctx.lineWidth = lineWidth;
                ctx.lineCap = 'round';
                ctx.beginPath();
                let prev = startPt;
                ctx.moveTo(prev.x, prev.y);
                for (let i = 0; i < points.length; i++) {
                    const pt = points[i];
                    const midX = (prev.x + pt.x) * 0.5;
                    const midY = (prev.y + pt.y) * 0.5 + 10;
                    ctx.quadraticCurveTo(midX, midY, pt.x, pt.y);
                    prev = pt;
                }
                ctx.stroke();
                ctx.restore();
            }

            drawCatenaryChain(handAnchor, farCollars, 'rgba(180, 128, 38, 0.72)', 1.5);

            // 2. Dalszy rząd galopujących reniferów
            for (let i = 0; i < farDeers.length; i++) {
                const d = farDeers[i];
                drawArticulatedPuppet(
                    ctx,
                    sprites.reindeer,
                    d.x,
                    d.y,
                    d.h,
                    d.pitch,
                    actor.dir,
                    computeReindeerGallopPose(d.gallopPhase),
                    0.88,
                    6
                );
            }

            // 3. Uprząż i główne złote lejce
            drawCatenaryChain(hitchAnchor, nearCollars, 'rgba(146, 98, 28, 0.82)', 1.7);
            drawCatenaryChain(handAnchor, nearCollars, 'rgba(234, 179, 8, 0.92)', 1.9);

            // 4. Bliższy rząd galopujących reniferów + atmosferyczny blask czerwonego nosa Rudolfa
            for (let i = 0; i < nearDeers.length; i++) {
                const d = nearDeers[i];
                drawArticulatedPuppet(
                    ctx,
                    sprites.reindeer,
                    d.x,
                    d.y,
                    d.h,
                    d.pitch,
                    actor.dir,
                    computeReindeerGallopPose(d.gallopPhase),
                    1,
                    10
                );

                if (d.isLead) {
                    const nose = spriteAnchor(sprites.reindeer, d.x, d.y, d.w, d.h, d.pitch, actor.dir, 0.805, 0.41);
                    const pulse = 0.82 + 0.18 * Math.sin(actor.time * 7);
                    const glowR = 16 * pulse;
                    const rg = ctx.createRadialGradient(nose.x, nose.y, 1, nose.x, nose.y, glowR);
                    rg.addColorStop(0, 'rgba(255, 110, 90, 0.95)');
                    rg.addColorStop(0.32, 'rgba(239, 68, 68, 0.72)');
                    rg.addColorStop(0.68, 'rgba(239, 68, 68, 0.24)');
                    rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                    ctx.save();
                    ctx.fillStyle = rg;
                    ctx.beginPath();
                    ctx.arc(nose.x, nose.y, glowR, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            // 5. Sanie ze św. Mikołajem (płynne przejście w pozę machania i obrotu głowy do ekranu)
            if (greetBlend > 0.02 && sprites.santaSleighWaving) {
                drawOrientedSprite(ctx, sprites.santaSleighWaving, sleighX, sleighY, actor.sleighW, actor.sleighH, sleighPitch, actor.dir, 1, 14);
                const restAlpha = Math.max(0, 1 - greetBlend * 2.2);
                if (restAlpha > 0.02) {
                    drawOrientedSprite(ctx, sprites.santaSleigh, sleighX, sleighY, actor.sleighW, actor.sleighH, sleighPitch, actor.dir, restAlpha, 0);
                }

                // A. Odwrócenie głowy Mikołaja przodem do ekranu z animacją uśmiechu i mówienia
                if (sprites.santaFrontHead) {
                    const headPos = spriteAnchor(sprites.santaSleigh, sleighX, sleighY, actor.sleighW, actor.sleighH, sleighPitch, actor.dir, 0.468, 0.228);
                    const headH = actor.sleighH * 0.325;
                    const headW = headH * sprites.santaFrontHead.aspect;
                    const headNod = Math.sin(actor.greetTime * 8.5) * 0.055;
                    const turnScaleX = 0.86 + 0.14 * greetBlend;
                    ctx.save();
                    ctx.globalAlpha = greetBlend;
                    ctx.translate(headPos.x, headPos.y);
                    ctx.rotate(sleighPitch + headNod);
                    if (actor.dir < 0) {
                        ctx.scale(-turnScaleX, 1);
                    } else {
                        ctx.scale(turnScaleX, 1);
                    }
                    ctx.drawImage(sprites.santaFrontHead.canvas, -headW * 0.5, -headH * 0.5, headW, headH);

                    // Radosne otwieranie ust podczas wołania życzeń pod wąsami
                    const talkOpen = 0.35 + 0.65 * Math.abs(Math.sin(actor.greetTime * 9.5));
                    ctx.fillStyle = '#7f1d1d';
                    ctx.beginPath();
                    ctx.ellipse(headW * 0.01, headH * 0.085, headW * 0.075, headH * (0.022 + 0.022 * talkOpen), 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }

                // B. Unosząca się i machająca dłoń Mikołaja w brązowej rękawicy
                if (sprites.santaWavingArm) {
                    const shoulderPos = spriteAnchor(sprites.santaSleigh, sleighX, sleighY, actor.sleighW, actor.sleighH, sleighPitch, actor.dir, 0.442, 0.342);
                    const armH = actor.sleighH * 0.285;
                    const armW = armH * sprites.santaWavingArm.aspect;
                    const raiseAngle = (1 - greetBlend) * 1.12;
                    const waveOsc = Math.sin(actor.greetTime * 11.5) * 0.28 * greetBlend;
                    ctx.save();
                    ctx.globalAlpha = Math.min(1, greetBlend * 1.35);
                    ctx.translate(shoulderPos.x, shoulderPos.y);
                    ctx.rotate(sleighPitch);
                    if (actor.dir < 0) {
                        ctx.scale(-1, 1);
                    }
                    ctx.rotate(raiseAngle + waveOsc);
                    // Pivot barku w SVG santaWavingArm to ok. (34/130, 118/150)
                    ctx.drawImage(
                        sprites.santaWavingArm.canvas,
                        -armW * 0.26,
                        -armH * 0.79,
                        armW,
                        armH
                    );
                    ctx.restore();
                }

                // C. Świąteczny dymek z losowym okrzykiem ("Ho, ho, ho!", "Merry Christmas!", "Wesołych świąt!")
                const bubbleAnchor = spriteAnchor(sprites.santaSleigh, sleighX, sleighY, actor.sleighW, actor.sleighH, sleighPitch, actor.dir, 0.475, 0.115);
                drawSantaGreetingBubble(ctx, bubbleAnchor.x, bubbleAnchor.y, actor.greetText, greetBlend, actor.greetTime);
            } else {
                drawOrientedSprite(ctx, sprites.santaSleigh, sleighX, sleighY, actor.sleighW, actor.sleighH, sleighPitch, actor.dir, 1, 14);
            }

            // 6. Subtelny złoty pył mrozowy za płozami
            actor.sparkleAcc += dt;
            if (actor.sparkleAcc >= 0.045) {
                actor.sparkleAcc = 0;
                const runnerBack = spriteAnchor(sprites.santaSleigh, sleighX, sleighY, actor.sleighW, actor.sleighH, sleighPitch, actor.dir, 0.16, 0.84);
                spawnParticles(runnerBack.x, runnerBack.y, 2, {
                    angleMin: actor.dir > 0 ? Math.PI * 0.75 : -Math.PI * 0.25,
                    angleMax: actor.dir > 0 ? Math.PI * 1.25 : Math.PI * 0.25,
                    speedMin: 12,
                    speedMax: 48,
                    gravity: 16,
                    drag: 0.96,
                    sizeMin: 1.8,
                    sizeMax: 4.2,
                    lifeMin: 0.65,
                    lifeMax: 1.35,
                    spread: 12,
                    colors: ['#fef08a', '#fde047', '#ffffff'],
                    glow: true,
                });
            }

            // 7. Losowe wyrzucanie prezentów z worka w saniach
            actor.nextGiftTime -= dt;
            if (actor.nextGiftTime <= 0) {
                actor.nextGiftTime = 0.72 + Math.random() * 1.15;
                const sackPos = spriteAnchor(sprites.santaSleigh, sleighX, sleighY, actor.sleighW, actor.sleighH, sleighPitch, actor.dir, 0.24, 0.34);
                spawnDroppedGift(sackPos.x, sackPos.y, actor.dir * actor.speed, actor.dir);
            }

            return (actor.dir > 0 && actor.x > actor.endX) || (actor.dir < 0 && actor.x < actor.endX);
        }

        function updateAndDrawGrinch(dt, actor) {
            actor.time += dt;
            actor.x += actor.dir * actor.speed * dt;

            const span = actor.endX - actor.startX;
            const progress = span !== 0 ? Math.max(0, Math.min(1, (actor.x - actor.startX) / span)) : 0;
            const y = actor.startY + (actor.endY - actor.startY) * progress + Math.sin(actor.time * 2.4) * 10;
            const pitch = Math.cos(actor.time * 2.4) * 0.05 * actor.dir;

            if (actor.useGiphy && grinchSticker.ready) {
                const el = grinchSticker.el;
                el.style.display = 'block';
                el.style.width = actor.w + 'px';
                el.style.height = actor.h + 'px';
                const tx = actor.x - actor.w * 0.5;
                const ty = y - actor.h * 0.5;
                const deg = (pitch * 180 / Math.PI).toFixed(2);
                el.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px, 0) rotate(' + deg + 'deg)';
            } else {
                hideGiphyStickers();
                drawOrientedSprite(ctx, sprites.grinchFallback, actor.x, y, actor.w, actor.h, pitch, actor.dir, 1, 14);
            }

            actor.sparkleAcc += dt;
            if (actor.sparkleAcc >= 0.055) {
                actor.sparkleAcc = 0;
                const tailX = actor.x - actor.dir * actor.w * 0.32;
                const tailY = y + actor.h * 0.22;
                spawnParticles(tailX, tailY, 2, {
                    angleMin: 0,
                    angleMax: Math.PI * 2,
                    speedMin: 12,
                    speedMax: 44,
                    gravity: 16,
                    sizeMin: 1.8,
                    sizeMax: 4.2,
                    lifeMin: 0.6,
                    lifeMax: 1.25,
                    spread: 18,
                    colors: ['#a3e635', '#fde047', '#ffffff'],
                    glow: true,
                });
            }

            const done = (actor.dir > 0 && actor.x > actor.endX) || (actor.dir < 0 && actor.x < actor.endX);
            if (done) {
                hideGiphyStickers();
            }
            return done;
        }

        function updateAndDrawShrekAndDonkey(dt, actor) {
            actor.time += dt;
            actor.x += actor.dir * actor.speed * dt;

            const prevShrekPhase = actor.shrekPhase;
            const prevDonkeyPhase = actor.donkeyPhase;
            actor.shrekPhase += dt * (actor.speed / (actor.shrekH * 0.16));
            actor.donkeyPhase += dt * (actor.speed / (actor.donkeyH * 0.125));

            // Osioł biegnie z przodu z radosnym, sprężystym galopem; Shrek pędzi ciężkim krokiem tuż za nim
            const shrekFlight = Math.abs(Math.cos(actor.shrekPhase));
            const donkeyFlight = Math.max(0, -Math.cos(actor.donkeyPhase));
            const donkeyJoyBuck = Math.max(0, Math.sin(actor.time * 2.1) - 0.72) * 34;
            const donkeyWeave = Math.sin(actor.time * 2.6) * 14;

            const donkeyX = actor.x + actor.dir * (actor.totalW * 0.5 - actor.donkeyW * 0.5 + donkeyWeave);
            const donkeyY = actor.groundY - actor.donkeyH * 0.5 - donkeyFlight * 12 - donkeyJoyBuck;
            const donkeyTilt = actor.dir * (0.03 - Math.sin(actor.donkeyPhase) * 0.055 - donkeyJoyBuck * 0.005);

            const shrekX = actor.x - actor.dir * (actor.totalW * 0.5 - actor.shrekW * 0.5);
            const shrekY = actor.groundY - actor.shrekH * 0.5 - shrekFlight * 10;
            const shrekTilt = actor.dir * (0.055 + Math.sin(actor.shrekPhase * 2) * 0.035);

            // Cienie kontaktowe pod stopami Shreka i kopytami Osła
            drawGroundShadow(ctx, shrekX, actor.groundY + 2, actor.shrekW * 0.44 * (1 - shrekFlight * 0.14), 10, 0.28);
            drawGroundShadow(ctx, donkeyX, actor.groundY + 2, actor.donkeyW * 0.38 * (1 - donkeyFlight * 0.18), 8, 0.24);

            // Rysowanie Shreka (z ruchomymi rękami i nogami) oraz galopującego Osła (4 ruchome nogi)
            drawArticulatedPuppet(ctx, sprites.shrek, shrekX, shrekY, actor.shrekH, shrekTilt, actor.dir, computeBipedPose(actor.shrekPhase, 0), 1, 11);
            drawArticulatedPuppet(ctx, sprites.donkey, donkeyX, donkeyY, actor.donkeyH, donkeyTilt, actor.dir, computeReindeerGallopPose(actor.donkeyPhase), 1, 10);

            // Pył śnieżny spod ciężkich butów Shreka i kopyt Osła
            if (crossedFootStrike(prevShrekPhase, actor.shrekPhase)) {
                spawnFootSnowPuff(shrekX, actor.groundY, actor.dir);
                spawnFootSnowPuff(shrekX - actor.dir * 8, actor.groundY, actor.dir);
            }
            if (crossedFootStrike(prevDonkeyPhase, actor.donkeyPhase)) {
                spawnFootSnowPuff(donkeyX, actor.groundY, actor.dir);
            }

            return (actor.dir > 0 && shrekX - actor.shrekW * 0.65 > width + 90)
                || (actor.dir < 0 && shrekX + actor.shrekW * 0.65 < -90);
        }

        function spawnFootSnowPuff(x, groundY, dir) {
            if (x < 10 || x > width - 10) {
                return;
            }
            spawnParticles(x - dir * 10, groundY - 3, 3, {
                angleMin: dir > 0 ? Math.PI * 0.78 : -Math.PI * 0.22,
                angleMax: dir > 0 ? Math.PI * 1.15 : Math.PI * 0.18,
                speedMin: 20,
                speedMax: 58,
                gravity: 110,
                sizeMin: 2.4,
                sizeMax: 5.2,
                lifeMin: 0.32,
                lifeMax: 0.62,
                colors: ['rgba(255, 255, 255, 0.92)', 'rgba(196, 220, 238, 0.75)'],
            });
        }

        function crossedFootStrike(prevPhase, nextPhase) {
            return Math.floor((prevPhase + Math.PI * 0.5) / Math.PI) !== Math.floor((nextPhase + Math.PI * 0.5) / Math.PI);
        }

        function updateAndDrawKevinChase(dt, actor) {
            actor.time += dt;
            actor.x += actor.dir * actor.speed * dt;

            // Niezależny rytm biegu (przebierania nogami) dla Kevina, Harry'ego i Marva
            const prevKevinPhase = actor.kevinPhase;
            const prevHarryPhase = actor.harryPhase;
            const prevMarvPhase = actor.marvPhase;
            actor.kevinPhase += dt * (actor.speed / (actor.kevinH * 0.14));
            actor.harryPhase += dt * (actor.speed / (actor.harryH * 0.135));
            actor.marvPhase += dt * (actor.speed / (actor.marvH * 0.155));

            // Tłumienie potknięcia każdego z bandytów po wejściu w pułapkę
            if (actor.harryStumble > 0) {
                actor.harryStumble = Math.max(0, actor.harryStumble - dt * 1.6);
            }
            if (actor.marvStumble > 0) {
                actor.marvStumble = Math.max(0, actor.marvStumble - dt * 1.5);
            }
            actor.harryLag += ((actor.harryStumble * 30) - actor.harryLag) * Math.min(1, dt * 8);
            actor.marvLag += ((actor.marvStumble * 36) - actor.marvLag) * Math.min(1, dt * 7);

            // Realistyczne podbicie tułowia w fazie wybicia (2 odbicia na pełen cykl kroku)
            const kevinFlight = Math.abs(Math.cos(actor.kevinPhase));
            const harryFlight = Math.abs(Math.cos(actor.harryPhase));
            const marvFlight = Math.abs(Math.cos(actor.marvPhase));

            const kevinX = actor.x + actor.dir * (actor.totalW * 0.5 - actor.kevinW * 0.5);
            const kevinY = actor.groundY - actor.kevinH * 0.5 - kevinFlight * 9;
            const kevinTilt = actor.dir * (0.045 + Math.sin(actor.kevinPhase * 2) * 0.032);

            const harryHop = Math.sin(actor.harryStumble * Math.PI) * 26;
            const harryX = kevinX - actor.dir * (actor.kevinW * 0.5 + actor.gapKevinHarry + actor.harryW * 0.5 + actor.harryLag);
            const harryY = actor.groundY - actor.harryH * 0.5 - harryFlight * 8 - harryHop;
            const harryTilt = actor.dir * (0.04 + Math.sin(actor.harryPhase * 2) * 0.03)
                - actor.dir * Math.sin(actor.harryStumble * Math.PI) * 0.36;

            const marvHop = Math.sin(actor.marvStumble * Math.PI) * 28;
            const marvX = harryX - actor.dir * (actor.harryW * 0.5 + actor.gapHarryMarv + actor.marvW * 0.5 + actor.marvLag);
            const marvY = actor.groundY - actor.marvH * 0.5 - marvFlight * 9 - marvHop;
            const marvTilt = actor.dir * (0.035 + Math.sin(actor.marvPhase * 2) * 0.03)
                - actor.dir * Math.sin(actor.marvStumble * Math.PI) * 0.32;

            // Cienie kontaktowe pod stopami każdej postaci
            drawGroundShadow(ctx, marvX, actor.groundY + 2, actor.marvW * 0.36 * (1 - marvFlight * 0.16), 8, 0.25);
            drawGroundShadow(ctx, harryX, actor.groundY + 2, actor.harryW * 0.38 * (1 - harryFlight * 0.16), 8, 0.26);
            drawGroundShadow(ctx, kevinX, actor.groundY + 2, actor.kevinW * 0.36 * (1 - kevinFlight * 0.16), 8, 0.24);

            // Rysowanie postaci z dynamicznym przebieraniem nogami
            drawArticulatedPuppet(ctx, sprites.marv, marvX, marvY, actor.marvH, marvTilt, actor.dir, computeBipedPose(actor.marvPhase, actor.marvStumble), 1, 9);
            drawArticulatedPuppet(ctx, sprites.harry, harryX, harryY, actor.harryH, harryTilt, actor.dir, computeBipedPose(actor.harryPhase, actor.harryStumble), 1, 10);
            drawArticulatedPuppet(ctx, sprites.kevin, kevinX, kevinY, actor.kevinH, kevinTilt, actor.dir, computeBipedPose(actor.kevinPhase, 0), 1, 10);

            // Pył śnieżny zsynchronizowany z każdym odbiciem buta od podłoża
            if (crossedFootStrike(prevKevinPhase, actor.kevinPhase)) {
                spawnFootSnowPuff(kevinX, actor.groundY, actor.dir);
            }
            if (actor.harryStumble < 0.2 && crossedFootStrike(prevHarryPhase, actor.harryPhase)) {
                spawnFootSnowPuff(harryX, actor.groundY, actor.dir);
            }
            if (actor.marvStumble < 0.2 && crossedFootStrike(prevMarvPhase, actor.marvPhase)) {
                spawnFootSnowPuff(marvX, actor.groundY, actor.dir);
            }

            // Zastawianie losowych pułapek przez Kevina
            actor.nextTrapTime -= dt;
            if (actor.nextTrapTime <= 0) {
                actor.nextTrapTime = 1.45 + Math.random() * 1.1;
                const trapX = kevinX - actor.dir * (actor.kevinW * 0.42);
                spawnKevinTrap(trapX, actor.groundY, actor.dir);
            }

            // Detekcja wejścia Harry'ego (a chwilę potem Marva) w pułapkę Kevina!
            for (let i = 0; i < traps.length; i++) {
                const tr = traps[i];
                if (Math.abs(tr.groundY - actor.groundY) >= 40) {
                    continue;
                }
                if (!tr.triggered && Math.abs(harryX - tr.x) < 36) {
                    triggerTrapEffect(tr);
                    actor.harryStumble = 1.0;
                } else if (tr.triggered && !tr.hitMarv && Math.abs(marvX - tr.x) < 38) {
                    tr.hitMarv = true;
                    actor.marvStumble = 0.88;
                }
            }

            return (actor.dir > 0 && marvX - actor.marvW * 0.6 > width + 80)
                || (actor.dir < 0 && marvX + actor.marvW * 0.6 < -80);
        }

        function updateAndDrawElves(dt) {
            for (let i = elves.length - 1; i >= 0; i--) {
                const e = elves[i];
                const prevPhase = e.phase;
                e.x += e.dir * e.speed * dt;
                e.phase += e.strideFreq * dt;

                const flight = Math.abs(Math.cos(e.phase));
                const hop = flight * 10;
                const lean = e.dir * (0.045 + Math.sin(e.phase * 2) * 0.035);
                const cy = e.groundY - e.h * 0.5 - hop;

                drawGroundShadow(ctx, e.x, e.groundY + 2, e.w * 0.34 * (1 - flight * 0.18), 7, 0.25);
                drawArticulatedPuppet(ctx, e.sprite, e.x, cy, e.h, lean, e.dir, computeBipedPose(e.phase, 0), 1, 8);

                if (crossedFootStrike(prevPhase, e.phase)) {
                    spawnFootSnowPuff(e.x, e.groundY, e.dir);
                }

                if ((e.dir > 0 && e.x > e.endX) || (e.dir < 0 && e.x < e.endX)) {
                    elves.splice(i, 1);
                }
            }
        }

        function updateAndDrawGifts(dt, timeSec) {
            const windX = Math.sin(timeSec * 0.45) * 22;

            for (let i = droppedGifts.length - 1; i >= 0; i--) {
                const g = droppedGifts[i];
                g.age += dt;

                if (g.parachute && g.age > 0.32) {
                    g.chuteOpen = Math.min(1, g.chuteOpen + dt * 3.4);
                    // Opór powietrza po otwarciu spadochronu
                    const targetVy = 78;
                    g.vy += (targetVy - g.vy) * Math.min(1, dt * 4.5);
                    g.vx += (windX - g.vx) * Math.min(1, dt * 2.2);
                    g.swayPhase += dt * 2.8;
                    g.angle = Math.sin(g.swayPhase) * 0.24;
                } else {
                    g.vy += 360 * dt;
                    g.vx *= Math.pow(0.992, dt * 60);
                    g.angle += g.vAngle * dt;
                }

                g.x += g.vx * dt;
                g.y += g.vy * dt;

                ctx.save();
                ctx.translate(g.x, g.y);
                ctx.rotate(g.angle);
                ctx.shadowColor = 'rgba(15, 23, 42, 0.26)';
                ctx.shadowBlur = 7;
                ctx.shadowOffsetY = 4;
                drawRealisticGiftBox(ctx, g);
                ctx.restore();

                if (g.y > height + 110 || g.x < -120 || g.x > width + 120) {
                    droppedGifts.splice(i, 1);
                }
            }
        }

        function updateAndDrawTraps(dt) {
            for (let i = traps.length - 1; i >= 0; i--) {
                const tr = traps[i];
                tr.age += dt;
                tr.alpha = Math.min(1, tr.age * 4);

                if (tr.kind === 'iron' || tr.kind === 'spider') {
                    const targetDrop = tr.triggered ? 4 : (tr.kind === 'spider' ? -18 : -46);
                    tr.dropOffset += (targetDrop - tr.dropOffset) * Math.min(1, dt * (tr.triggered ? 18 : 6));
                }

                if (tr.triggered) {
                    tr.triggerAge += dt;
                    if (tr.kind === 'paint') {
                        tr.swingAngle += (tr.dir * 0.55 - tr.swingAngle) * Math.min(1, dt * 11);
                    } else if (tr.kind === 'iron') {
                        tr.tilt = Math.sin(tr.triggerAge * 26) * 0.22 * Math.max(0, 1 - tr.triggerAge);
                    } else if (tr.kind === 'marbles' || tr.kind === 'cars') {
                        for (let j = 0; j < tr.items.length; j++) {
                            const it = tr.items[j];
                            it.vy += 460 * dt;
                            it.ox += it.vx * dt;
                            it.oy += it.vy * dt;
                            if (it.vrot) {
                                it.rot += it.vrot * dt;
                            }
                        }
                    }

                    if (tr.triggerAge > 0.75) {
                        tr.alpha = Math.max(0, 1 - (tr.triggerAge - 0.75) / 0.55);
                    }
                    if (tr.triggerAge > 1.35) {
                        traps.splice(i, 1);
                        continue;
                    }
                } else if (tr.age > 6.5) {
                    tr.alpha = Math.max(0, 1 - (tr.age - 6.5) / 0.6);
                    if (tr.age > 7.2) {
                        traps.splice(i, 1);
                        continue;
                    }
                }

                drawRealisticTrap(ctx, tr);
            }
        }

        function updateAndDrawParticles(dt) {
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life += dt;
                if (p.life >= p.maxLife) {
                    particles.splice(i, 1);
                    continue;
                }
                p.vy += p.gravity * dt;
                const damp = Math.pow(p.drag, dt * 60);
                p.vx *= damp;
                p.vy *= damp;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.size = Math.max(0.5, p.size + p.grow * dt);

                const alpha = Math.max(0, 1 - p.life / p.maxLife);
                ctx.save();
                ctx.globalAlpha = alpha;
                if (p.glow) {
                    ctx.shadowColor = p.color;
                    ctx.shadowBlur = p.size * 2.2;
                }
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        let rafId = null;
        let lastTime = 0;

        function tick(ts) {
            if (!lastTime) {
                lastTime = ts;
            }
            const dt = Math.min((ts - lastTime) / 1000, 0.05);
            lastTime = ts;
            const timeSec = ts / 1000;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, width, height);

            // Harmonogram głównych animacji (wg konfiguracji w christmas-effects.config.js)
            if (visitorPool.length > 0) {
                if (!activeActor) {
                    nextActorCountdown -= dt;
                    if (nextActorCountdown <= 0) {
                        spawnActor();
                    }
                } else {
                    let done = false;
                    if (activeActor.type === 'santa') {
                        done = updateAndDrawSanta(dt, activeActor);
                    } else if (activeActor.type === 'kevin') {
                        done = updateAndDrawKevinChase(dt, activeActor);
                    } else if (activeActor.type === 'shrek') {
                        done = updateAndDrawShrekAndDonkey(dt, activeActor);
                    } else {
                        done = updateAndDrawGrinch(dt, activeActor);
                    }
                    if (done) {
                        activeActor = null;
                        nextActorCountdown = 12 + Math.random() * 14;
                    }
                }
            }

            // Nieregularny harmonogram biegnących elfów
            if (config.elves.enabled) {
                nextElfWaveCountdown -= dt;
                if (nextElfWaveCountdown <= 0) {
                    spawnElfWave();
                    nextElfWaveCountdown = Math.random() < 0.45
                        ? (4 + Math.random() * 4)
                        : (7 + Math.random() * 6);
                }
            }

            updateAndDrawTraps(dt);
            updateAndDrawGifts(dt, timeSec);
            updateAndDrawElves(dt);
            updateAndDrawParticles(dt);

            rafId = window.requestAnimationFrame(tick);
        }

        function start() {
            if (rafId === null) {
                lastTime = 0;
                rafId = window.requestAnimationFrame(tick);
            }
        }

        function stop() {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
            hideGiphyStickers();
        }

        assetsReady.then(function () {
            document.addEventListener('visibilitychange', function () {
                if (document.hidden) {
                    stop();
                } else {
                    start();
                }
            });
            if (!document.hidden) {
                start();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initChristmasEffects);
    } else {
        initChristmasEffects();
    }
})();
