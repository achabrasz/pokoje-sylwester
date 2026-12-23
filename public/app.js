/* ==========================================================================
   Pokoje — Sylwester Paywall Prank
   Frontend Logic (Zero real room data in DOM/JS + Responsive Canvas + Prank)
   ========================================================================== */

(function () {
  'use strict';

  // Console Easter Egg for any programmer friend pressing F12
  try {
    console.log(
      '%c👀 Widzę, że zaglądasz w F12 cwaniaczku! xD',
      'font-size:18px;font-weight:bold;color:#188038;'
    );
    console.log(
      '%cW źródle strony nie ma prawdziwych pokoi — zamiast kombinować w DevToolsach, kliknij "Zapłać 125,00 zł" jak człowiek 😎🥂',
      'font-size:13px;color:#334155;'
    );
  } catch (_) {}

  // Optional ?kwota=125 override (defaults to 125)
  const params = new URLSearchParams(window.location.search);
  const rawKwota = parseInt(params.get('kwota') || '125', 10);
  const AMOUNT = Number.isFinite(rawKwota) && rawKwota > 0 && rawKwota <= 9999 ? rawKwota : 125;
  const AMOUNT_FORMATTED = AMOUNT.toFixed(2).replace('.', ',');
  const RATA_FORMATTED = (AMOUNT / 10).toFixed(2).replace('.', ',');

  document.querySelectorAll('.js-amount-inline, .js-amount-text').forEach((el) => {
    el.textContent = String(AMOUNT);
  });
  document.querySelectorAll('.js-amount-formatted').forEach((el) => {
    el.textContent = AMOUNT_FORMATTED;
  });
  const ratyDesc = document.querySelector('.js-raty-desc');
  if (ratyDesc) {
    ratyDesc.textContent = `10 rat × ${RATA_FORMATTED} zł (RRSO 0%)`;
  }

  // Elements
  const sheetView = document.getElementById('sheetView');
  const checkoutView = document.getElementById('checkoutView');
  const redirectOverlay = document.getElementById('redirectOverlay');
  const redirectTitle = document.getElementById('redirectTitle');
  const paywallCard = document.getElementById('paywallCard');
  const paywallNudge = document.getElementById('paywallNudge');
  const guestNameInput = document.getElementById('guestNameInput');
  const goToPayBtn = document.getElementById('goToPayBtn');
  const alreadyPaidBtn = document.getElementById('alreadyPaidBtn');
  const backToSheetBtn = document.getElementById('backToSheetBtn');
  const pgPayerRow = document.getElementById('pgPayerRow');
  const pgPayerName = document.getElementById('pgPayerName');

  const openNamesBtn = document.getElementById('openNamesBtn');
  const namesModal = document.getElementById('namesModal');
  const namesListWrap = document.getElementById('namesListWrap');
  const namesCountBadge = document.getElementById('namesCountBadge');
  const refreshNamesBtn = document.getElementById('refreshNamesBtn');
  const closeNamesBtn = document.getElementById('closeNamesBtn');

  const prankModal = document.getElementById('prankModal');
  const prankPickedMethod = document.getElementById('prankPickedMethod');
  const prankQuip = document.getElementById('prankQuip');
  const tryAnotherMethodBtn = document.getElementById('tryAnotherMethodBtn');
  const prankBackSheetBtn = document.getElementById('prankBackSheetBtn');

  const colHeadersEl = document.getElementById('colHeaders');
  const rowHeadersEl = document.getElementById('rowHeaders');
  const canvas = document.getElementById('sheetCanvas');
  const viewport = document.getElementById('canvasViewport');
  const cursor1 = document.getElementById('liveCursor1');
  const cursor2 = document.getElementById('liveCursor2');

  // =========================================================================
  // 1. SPREADSHEET GRID & BLURRED CANVAS RENDERER
  //    Mimics the exact color layout of the Google Sheet screenshot without
  //    including any real names in the code.
  // =========================================================================

  const COLS = 23; // A..W
  const ROWS = 52;
  const ROW_H = 22;

  function getColWidths() {
    const isMobile = window.innerWidth < 640;
    const widths = [];
    for (let c = 0; c < COLS; c++) {
      if (isMobile) {
        // Compress empty spacer cols B & C on phones so yellow room blocks are visible right behind the card!
        if (c === 0) widths.push(74);
        else if (c === 1 || c === 2) widths.push(28);
        else widths.push(68);
      } else {
        if (c === 0) widths.push(110);
        else if (c === 1 || c === 2) widths.push(64);
        else widths.push(96);
      }
    }
    return widths;
  }

  // Deterministic pseudo-random helper for consistent faux-text pill widths
  function hashVal(r, c, salt) {
    const n = Math.sin((r + 1) * 12.9898 + (c + 1) * 78.233 + salt * 37.719) * 43758.5453;
    return n - Math.floor(n);
  }

  // Color map matching the screenshot structure (0-indexed col, 0-indexed row)
  const BLUE = '#a4c2f4';
  const BLUE_INK = '#3c5a8a';
  const YELLOW = '#ffe599';
  const YELLOW_INK = '#6b5314';
  const GREY = '#b7b7b7';
  const HEADER_INK = '#374151';

  function getCellSpec(r, c) {
    // Column A: blue pairs list rows 0..20, plus row 26
    if (c === 0) {
      if (r === 0) return { bg: '#ffffff', ink: HEADER_INK, text: true, active: true };
      if (r >= 1 && r <= 20) return { bg: BLUE, ink: BLUE_INK, text: true, twoWords: true };
      if (r === 26) return { bg: BLUE, ink: BLUE_INK, text: false };
    }

    // Top Pavilions block: Cols D..H (c = 3..7), header row 0, yellow/grey rows 1..7
    if (c >= 3 && c <= 7 && r === 0) {
      return { bg: '#ffffff', ink: HEADER_INK, text: true };
    }
    if (c >= 3 && c <= 7 && r >= 1 && r <= 7) {
      // Specific grey slots matching screenshot visual pattern
      if (c === 5 && (r === 3 || r === 4)) return { bg: GREY, ink: null, text: false };
      if (c === 4 && r === 5) return { bg: GREY, ink: null, text: false };
      if (c === 7 && r >= 5 && r <= 7) return { bg: GREY, ink: HEADER_INK, text: r === 5 };
      if ((c === 3 || c === 4) && r <= 4) return { bg: YELLOW, ink: YELLOW_INK, text: true };
      if (c === 5 && r <= 2) return { bg: YELLOW, ink: YELLOW_INK, text: true };
      if (c === 6 && r <= 2) return { bg: YELLOW, ink: YELLOW_INK, text: r <= 2 };
      if (c === 7 && r <= 4) return { bg: YELLOW, ink: YELLOW_INK, text: r !== 2 };
    }

    // Right side blue lists: Col M (c = 12) & Col O (c = 14) on desktop,
    // also mirrored slightly closer on medium viewports (c = 11, 13)
    if (c === 12) {
      if (r === 1 || r === 11) return { bg: '#ffffff', ink: HEADER_INK, text: true };
      if ((r >= 2 && r <= 8) || (r >= 12 && r <= 13)) {
        return { bg: BLUE, ink: BLUE_INK, text: true, twoWords: r <= 8 };
      }
    }
    if (c === 14) {
      if (r === 1 || r === 11) return { bg: '#ffffff', ink: HEADER_INK, text: true };
      if ((r >= 2 && r <= 10) || (r >= 12 && r <= 13)) {
        return { bg: BLUE, ink: BLUE_INK, text: true };
      }
    }

    // Floor 1 ("Pietro 1"): Cols D..J (c = 3..9), rows 9..16
    if (c === 3 && r === 9) return { bg: '#ffffff', ink: HEADER_INK, text: true };
    if (c >= 3 && c <= 9 && r === 10) return { bg: '#ffffff', ink: HEADER_INK, text: true };
    if (c >= 3 && c <= 9 && r >= 11 && r <= 15) {
      if (c === 3 && r === 14) return { bg: GREY, ink: null, text: false };
      if (c <= 4 && r <= 13) return { bg: YELLOW, ink: YELLOW_INK, text: true, twoWords: true };
      if (c === 5 && r <= 12) return { bg: YELLOW, ink: YELLOW_INK, text: true };
      if (c === 6 && r === 11) return { bg: YELLOW, ink: YELLOW_INK, text: true, twoWords: true };
      if ((c === 7 || c === 8) && r <= 12) return { bg: YELLOW, ink: YELLOW_INK, text: true };
      if (c === 9 && r <= 14) return { bg: YELLOW, ink: YELLOW_INK, text: true };
    }

    // Floor 2 ("Pietro 2"): Cols D..F (c = 3..5), rows 19..24
    if (c === 3 && r === 19) return { bg: '#ffffff', ink: HEADER_INK, text: true };
    if (c >= 3 && c <= 5 && r === 20) return { bg: '#ffffff', ink: HEADER_INK, text: true };
    if (c >= 3 && c <= 5 && r >= 21 && r <= 24) {
      if (c === 3 && r <= 24) return { bg: YELLOW, ink: YELLOW_INK, text: r <= 22 };
      if (c === 4 && r <= 23) return { bg: YELLOW, ink: YELLOW_INK, text: r <= 22 };
      if (c === 5 && r <= 22) return { bg: YELLOW, ink: YELLOW_INK, text: true };
    }

    // Floor 3 ("Pietro 3"): Cols D..J (c = 3..9), rows 27..35
    if (c === 3 && r === 27) return { bg: '#ffffff', ink: HEADER_INK, text: true };
    if (c >= 3 && c <= 9 && r === 28) return { bg: '#ffffff', ink: HEADER_INK, text: true };
    if (c >= 3 && c <= 9 && r >= 29 && r <= 35) {
      if (c === 3 && r <= 33) return { bg: YELLOW, ink: YELLOW_INK, text: r <= 30 };
      if (c === 3 && r === 34) return { bg: GREY, ink: null, text: false };
      if (c === 4 && r <= 31) return { bg: YELLOW, ink: YELLOW_INK, text: r <= 30 };
      if (c === 4 && r === 32) return { bg: GREY, ink: null, text: false };
      if (c === 5 && r <= 30) return { bg: YELLOW, ink: YELLOW_INK, text: true };
      if (c === 5 && (r === 31 || r === 32)) return { bg: GREY, ink: null, text: false };
      if (c === 6 && r <= 32) return { bg: YELLOW, ink: YELLOW_INK, text: true };
      if (c === 6 && r >= 33 && r <= 35) return { bg: GREY, ink: null, text: false };
      if (c === 7 && r <= 30) return { bg: YELLOW, ink: YELLOW_INK, text: true };
      if (c === 7 && (r === 31 || r === 32)) return { bg: GREY, ink: HEADER_INK, text: true };
      if (c === 8 && r <= 30) return { bg: YELLOW, ink: YELLOW_INK, text: true };
      if (c === 9 && r === 29) return { bg: YELLOW, ink: YELLOW_INK, text: true };
      if (c === 9 && r === 30) return { bg: '#ffffff', ink: HEADER_INK, text: true };
    }

    // Bottom repeat block rows 49..51
    if (c >= 3 && c <= 7 && r === 49) return { bg: '#ffffff', ink: HEADER_INK, text: true };
    if (c >= 3 && c <= 7 && (r === 50 || r === 51)) {
      return { bg: YELLOW, ink: YELLOW_INK, text: true };
    }

    return null;
  }

  let colOffsets = [];
  let currentColWidths = [];

  function renderSpreadsheet() {
    currentColWidths = getColWidths();
    colOffsets = [];
    let acc = 0;
    for (let c = 0; c < COLS; c++) {
      colOffsets.push(acc);
      acc += currentColWidths[c];
    }
    const totalW = Math.max(acc, viewport.clientWidth || 1200);
    const totalH = Math.max(ROWS * ROW_H, viewport.clientHeight || 800);

    // Build crisp column letter headers (A..W)
    colHeadersEl.innerHTML = '';
    for (let c = 0; c < COLS; c++) {
      const div = document.createElement('div');
      div.className = 'gs-col-cell' + (c === 0 ? ' col-selected' : '');
      div.style.width = currentColWidths[c] + 'px';
      div.textContent = String.fromCharCode(65 + c);
      colHeadersEl.appendChild(div);
    }

    // Build crisp row number headers (1..52)
    rowHeadersEl.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      const div = document.createElement('div');
      div.className = 'gs-row-cell' + (r === 0 ? ' row-selected' : '');
      div.style.height = ROW_H + 'px';
      div.textContent = String(r + 1);
      rowHeadersEl.appendChild(div);
    }

    // Draw High-DPI Canvas
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(totalW * dpr);
    canvas.height = Math.round(totalH * dpr);
    canvas.style.width = totalW + 'px';
    canvas.style.height = totalH + 'px';

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // White sheet background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, totalW, totalH);

    // Colored cells & abstract faux-glyph shapes (never real names!)
    for (let r = 0; r < ROWS; r++) {
      const y = r * ROW_H;
      for (let c = 0; c < COLS; c++) {
        const spec = getCellSpec(r, c);
        if (!spec) continue;
        const x = colOffsets[c];
        const w = currentColWidths[c];

        if (spec.bg && spec.bg !== '#ffffff') {
          ctx.fillStyle = spec.bg;
          ctx.fillRect(x, y, w, ROW_H);
        }

        if (spec.text && spec.ink) {
          ctx.fillStyle = spec.ink;
          const padX = 6;
          const maxBar = Math.max(18, w - padX * 2 - 6);
          const h1 = hashVal(r, c, 1);
          const h2 = hashVal(r, c, 2);

          if (spec.twoWords && maxBar > 40) {
            const w1 = Math.round(maxBar * (0.28 + h1 * 0.22));
            const w2 = Math.round(maxBar * (0.24 + h2 * 0.24));
            drawPill(ctx, x + padX, y + 7, w1, 7.5, 3.5);
            drawPill(ctx, x + padX + w1 + 5, y + 7, Math.min(w2, maxBar - w1 - 5), 7.5, 3.5);
          } else {
            const barW = Math.round(maxBar * (0.38 + h1 * 0.44));
            drawPill(ctx, x + padX, y + 7, barW, 7.5, 3.5);
          }
        }
      }
    }

    // Gridlines
    ctx.strokeStyle = '#e1e5ea';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= COLS; c++) {
      const x = (c < COLS ? colOffsets[c] : acc) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, totalH);
    }
    for (let r = 0; r <= ROWS; r++) {
      const y = r * ROW_H + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(totalW, y);
    }
    ctx.stroke();

    // Active blue selection box on A1 (matches Google Sheets screenshot)
    ctx.strokeStyle = '#1a73e8';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, currentColWidths[0] - 2, ROW_H - 2);

    positionLiveCursors();
  }

  function drawPill(ctx, x, y, w, h, r) {
    const rad = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
    ctx.fill();
  }

  // Animated fake collaborator cursors moving across room blocks
  const cursorTargets1 = [
    [3, 2], [4, 3], [5, 11], [3, 12], [6, 2], [4, 21]
  ];
  const cursorTargets2 = [
    [7, 3], [8, 12], [5, 22], [6, 30], [4, 13], [3, 30]
  ];
  let cursorStep = 0;

  function positionLiveCursors() {
    if (!colOffsets.length) return;
    const [c1, r1] = cursorTargets1[cursorStep % cursorTargets1.length];
    const [c2, r2] = cursorTargets2[cursorStep % cursorTargets2.length];

    if (cursor1 && colOffsets[c1] !== undefined) {
      cursor1.style.left = colOffsets[c1] + 'px';
      cursor1.style.top = r1 * ROW_H + 'px';
      cursor1.style.width = currentColWidths[c1] + 'px';
    }
    if (cursor2 && colOffsets[c2] !== undefined) {
      cursor2.style.left = colOffsets[c2] + 'px';
      cursor2.style.top = r2 * ROW_H + 'px';
      cursor2.style.width = currentColWidths[c2] + 'px';
    }
  }

  setInterval(() => {
    if (!sheetView.classList.contains('active')) return;
    cursorStep++;
    positionLiveCursors();
  }, 3200);

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderSpreadsheet, 120);
  });

  // =========================================================================
  // 2. SHEET LOCKED INTERACTIONS & NAVIGATION TO PAYMENT GATEWAY
  // =========================================================================

  let nudgeTimer = null;
  function triggerPaywallNudge(message) {
    if (paywallNudge) {
      paywallNudge.textContent = message;
      paywallNudge.classList.add('visible');
    }
    paywallCard.classList.remove('shake');
    // Force reflow to restart shake animation
    void paywallCard.offsetWidth;
    paywallCard.classList.add('shake');

    clearTimeout(nudgeTimer);
    nudgeTimer = setTimeout(() => {
      paywallCard.classList.remove('shake');
    }, 500);
  }

  document.querySelectorAll('[data-locked-action]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const act = el.getAttribute('data-locked-action');
      if (act === 'tabs') {
        triggerPaywallNudge(`🔒 Przełączanie arkuszy wymaga opłacenia dostępu (${AMOUNT_FORMATTED} zł).`);
      } else if (act === 'Udostępnij') {
        triggerPaywallNudge(`🔒 Udostępnianie zablokowane — najpierw opłać swój dostęp (${AMOUNT_FORMATTED} zł)!`);
      } else {
        triggerPaywallNudge(`🔒 Edycja i podgląd komórek dostępne po wpłacie ${AMOUNT_FORMATTED} zł.`);
      }
    });
  });

  function showView(viewName, pushHash = true) {
    if (viewName === 'checkout') {
      sheetView.classList.remove('active');
      checkoutView.classList.add('active');
      document.title = `Płatność ${AMOUNT_FORMATTED} PLN — Sylwester Pokoje`;
      window.scrollTo(0, 0);
      if (pushHash && window.location.hash !== '#platnosc') {
        history.pushState({ view: 'checkout' }, '', '#platnosc');
      }
    } else {
      prankModal.hidden = true;
      checkoutView.classList.remove('active');
      sheetView.classList.add('active');
      document.title = 'Pokoje - Arkusze';
      renderSpreadsheet();
      if (pushHash && window.location.hash === '#platnosc') {
        history.pushState({ view: 'sheet' }, '', window.location.pathname + window.location.search);
      }
    }
  }

  // =========================================================================
  // 2B. SAVING GUEST NAMES (Backend /api/imiona + localStorage fallback)
  // =========================================================================

  const LOCAL_STORAGE_KEY = 'sylwester_pokoje_imiona_v1';
  let currentGuestName = '';
  let currentEntryId = null;

  function readLocalEntries() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalEntries(list) {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list.slice(-200)));
    } catch (_) {}
  }

  async function recordGuestName(name) {
    const clean = name.trim().slice(0, 50);
    if (!clean) return;
    currentGuestName = clean;

    if (pgPayerRow && pgPayerName) {
      pgPayerName.textContent = clean;
      pgPayerRow.hidden = false;
    }

    const localId = 'loc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    const localList = readLocalEntries();
    localList.push({
      id: localId,
      name: clean,
      method: null,
      createdAt: new Date().toISOString(),
    });
    writeLocalEntries(localList);
    currentEntryId = localId;

    try {
      const resp = await fetch('./api/imiona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: clean }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.entry && data.entry.id) {
          currentEntryId = data.entry.id;
        }
      }
    } catch (_) {
      // Offline / static hosting fallback uses localStorage
    }
  }

  async function recordPickedMethod(methodName) {
    // Update local fallback
    const localList = readLocalEntries();
    if (localList.length > 0) {
      localList[localList.length - 1].method = methodName;
      writeLocalEntries(localList);
    }

    if (!currentEntryId) return;
    try {
      await fetch('./api/imiona/method', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: currentEntryId, method: methodName }),
      });
    } catch (_) {}
  }

  function requireGuestName() {
    if (!guestNameInput) return 'Gość';
    const val = guestNameInput.value.trim();
    if (!val) {
      guestNameInput.classList.add('input-error');
      guestNameInput.focus();
      triggerPaywallNudge('👆 Wpisz najpierw swoje imię, aby odblokować pokoje!');
      return null;
    }
    guestNameInput.classList.remove('input-error');
    if (paywallNudge) paywallNudge.classList.remove('visible');
    return val;
  }

  if (guestNameInput) {
    guestNameInput.addEventListener('input', () => {
      if (guestNameInput.value.trim()) {
        guestNameInput.classList.remove('input-error');
      }
    });
    guestNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        goToPayBtn.click();
      }
    });
  }

  function transitionToCheckout(customLoaderText) {
    redirectTitle.textContent = customLoaderText || 'Przekierowywanie do bramki płatności…';
    redirectOverlay.hidden = false;
    setTimeout(() => {
      redirectOverlay.hidden = true;
      showView('checkout', true);
    }, 620);
  }

  goToPayBtn.addEventListener('click', () => {
    const name = requireGuestName();
    if (!name) return;
    recordGuestName(name);
    transitionToCheckout('Przekierowywanie do bramki płatności…');
  });

  alreadyPaidBtn.addEventListener('click', () => {
    const name = requireGuestName();
    if (!name) return;
    recordGuestName(name);
    alreadyPaidBtn.disabled = true;
    const orig = alreadyPaidBtn.textContent;
    alreadyPaidBtn.textContent = '⏳ Weryfikacja przelewu na liście…';
    setTimeout(() => {
      alreadyPaidBtn.disabled = false;
      alreadyPaidBtn.textContent = orig;
      triggerPaywallNudge(
        `⚠️ Nie znaleziono automatycznego księgowania dla „${name}” — potwierdź metodę w bramce!`
      );
      setTimeout(() => {
        transitionToCheckout('Otwieranie bramki weryfikacji płatności…');
      }, 950);
    }, 750);
  });

  backToSheetBtn.addEventListener('click', () => {
    showView('sheet', true);
  });

  window.addEventListener('popstate', () => {
    if (window.location.hash === '#platnosc') {
      showView('checkout', false);
    } else {
      showView('sheet', false);
    }
  });

  // =========================================================================
  // 3. PAYMENT METHOD CLICK -> INSTANT PRANK REVEAL + CONFETTI
  // =========================================================================

  function getQuipForCategory(category, methodName) {
    switch (category) {
      case 'blik':
        return `Spokojnie, chowaj ten kodzik BLIK — tu nic się nie wpisuje! 😂 Ale jak jeszcze nie puściłeś/aś ${AMOUNT} zł za sylwestra, to skoro masz już telefon w ręku… 👀💸`;
      case 'apple':
        return `Spokojnie, Face ID dzisiaj nic Ci z konta nie ściągnie! 😂 Chociaż jak jeszcze wisisz ${AMOUNT} zł za sylwestra, to zwykły przelewik pamiętaj puścić 👀🥂`;
      case 'google':
        return `Luzik, Google Pay nic nie obciążył! 😂 Ale jeśli Twoje ${AMOUNT} zł za sylwestra jeszcze nie poleciało, to traktuj to jako przyjazną przypominajkę 👀💸`;
      case 'card':
        return `Chowaj kartę do portfela, numerów nie zbieramy! 😂 Ale o normalnym przelewie ${AMOUNT} zł za sylwestra pamiętaj, jeśli jeszcze nie poszedł 👀🥂`;
      case 'paypo':
        return `Serio chciałeś/aś wziąć sylwestra za ${AMOUNT} zł na odroczoną płatność „kup teraz, zapłać w styczniu”?! Szanuję za kreatywność xD 🥂`;
      case 'raty':
        return `${AMOUNT} zł rozłożone na 10 rat po ${RATA_FORMATTED} zł miesięcznie?! Rekin finansjery xD 🦈 (ale normalny przelew za sylwestra pamiętaj puścić 👀)`;
      case 'druczek':
        return `Przelew tradycyjny na poczcie?! Zanim by doszedł, to byłby już Sylwester 2028 xD 📮 Pokoje wpadną normalnie!`;
      case 'paypal':
      case 'revolut':
        return `Spokojnie, ${methodName} dzisiaj odpoczywa! 😂 Rozpiska pokoi zaraz wleci normalnie za darmo (tylko pamiętaj o przelewie ${AMOUNT} zł za sylwestra, jak jeszcze nie poszedł 👀).`;
      case 'bank':
      default:
        return `Spokojnie, do banku (${methodName}) Cię nie przekierujemy! 😂 Pokoje zaraz wpadną normalnie — a jak jeszcze nie przelałeś/aś ${AMOUNT} zł za sylwestra, to wiesz co robić 👀💸`;
    }
  }

  let activeLoadingTile = null;

  document.querySelectorAll('[data-method]').forEach((tile) => {
    tile.addEventListener('click', () => {
      if (activeLoadingTile) return;
      const method = tile.getAttribute('data-method') || 'Płatność online';
      const category = tile.getAttribute('data-category') || 'other';

      activeLoadingTile = tile;
      tile.classList.add('is-loading');

      setTimeout(() => {
        tile.classList.remove('is-loading');
        activeLoadingTile = null;
        openPrankModal(method, category);
      }, 300);
    });
  });

  function openPrankModal(methodName, category) {
    recordPickedMethod(methodName);
    prankPickedMethod.textContent = `Wybrana metoda: ${methodName}`;
    prankQuip.textContent = getQuipForCategory(category, methodName);
    prankModal.hidden = false;
    launchConfetti();
  }

  // =========================================================================
  // 3B. FOOTER "imiona" MODAL VIEWER
  // =========================================================================

  function formatEntryTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function renderNamesList(entries) {
    if (!namesListWrap || !namesCountBadge) return;
    namesCountBadge.textContent = String(entries.length);
    namesListWrap.innerHTML = '';

    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'names-empty';
      empty.textContent = 'Nikt jeszcze nie wpisał imienia.';
      namesListWrap.appendChild(empty);
      return;
    }

    entries.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'names-item';

      const left = document.createElement('div');
      left.className = 'names-item-left';

      const person = document.createElement('div');
      person.className = 'names-item-person';
      person.textContent = item.name || 'Anonim';

      const method = document.createElement('div');
      if (item.method) {
        method.className = 'names-item-method';
        method.textContent = `Kliknięto: ${item.method}`;
      } else {
        method.className = 'names-item-method pending';
        method.textContent = 'W bramce (jeszcze nie wybrano metody)';
      }

      left.appendChild(person);
      left.appendChild(method);

      const time = document.createElement('div');
      time.className = 'names-item-time';
      time.textContent = formatEntryTime(item.createdAt);

      row.appendChild(left);
      row.appendChild(time);
      namesListWrap.appendChild(row);
    });
  }

  async function loadAndShowNames() {
    if (!namesModal) return;
    namesModal.hidden = false;
    if (namesListWrap) {
      namesListWrap.innerHTML = '<div class="names-empty">Ładowanie listy…</div>';
    }

    try {
      const resp = await fetch('./api/imiona', { cache: 'no-store' });
      if (resp.ok) {
        const data = await resp.json();
        if (data && Array.isArray(data.entries)) {
          renderNamesList(data.entries);
          return;
        }
      }
    } catch (_) {}

    // Fallback to localStorage if static host
    renderNamesList(readLocalEntries().slice().reverse());
  }

  if (openNamesBtn) {
    openNamesBtn.addEventListener('click', loadAndShowNames);
  }
  if (refreshNamesBtn) {
    refreshNamesBtn.addEventListener('click', loadAndShowNames);
  }
  if (closeNamesBtn) {
    closeNamesBtn.addEventListener('click', () => {
      namesModal.hidden = true;
    });
  }
  if (namesModal) {
    namesModal.addEventListener('click', (e) => {
      if (e.target === namesModal) namesModal.hidden = true;
    });
  }

  tryAnotherMethodBtn.addEventListener('click', () => {
    prankModal.hidden = true;
  });

  prankBackSheetBtn.addEventListener('click', () => {
    prankModal.hidden = true;
    showView('sheet', true);
  });

  prankModal.addEventListener('click', (e) => {
    if (e.target === prankModal) {
      prankModal.hidden = true;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (namesModal && !namesModal.hidden) namesModal.hidden = true;
      else if (!prankModal.hidden) prankModal.hidden = true;
    }
  });

  // =========================================================================
  // 4. LIGHTWEIGHT NEW YEAR'S CONFETTI BURST
  // =========================================================================

  const confettiCanvas = document.getElementById('confettiCanvas');
  let confettiAnimId = null;

  function launchConfetti() {
    if (!confettiCanvas) return;
    const ctx = confettiCanvas.getContext('2d');
    const W = (confettiCanvas.width = window.innerWidth);
    const H = (confettiCanvas.height = window.innerHeight);

    const colors = ['#a6ce38', '#f59e0b', '#3b82f6', '#ec4899', '#10b981', '#8b5cf6'];
    const pieces = [];
    for (let i = 0; i < 95; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const speed = 6 + Math.random() * 11;
      pieces.push({
        x: W / 2 + (Math.random() - 0.5) * 120,
        y: H * 0.52,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: colors[i % colors.length],
        alpha: 1,
      });
    }

    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);

    let frame = 0;
    function step() {
      frame++;
      ctx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28; // gravity
        p.vx *= 0.99;
        p.rot += p.vrot;
        if (frame > 65) p.alpha -= 0.022;
        if (p.alpha > 0 && p.y < H + 40) {
          alive++;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      if (alive > 0 && frame < 140) {
        confettiAnimId = requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, W, H);
      }
    }
    confettiAnimId = requestAnimationFrame(step);
  }

  // Initial boot
  if (window.location.hash === '#platnosc') {
    showView('checkout', false);
  } else {
    renderSpreadsheet();
  }
})();
