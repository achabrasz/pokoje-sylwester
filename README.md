# Pokoje — Sylwester (Paywall + Bramka Płatności Prank xD)

Fejkowy arkusz Google Sheets / Excel **„Pokoje”** z wyblurowaną rozpiską pokoi sylwestrowych, komunikatem **„Zapłać 125 złotych, aby zobaczyć pokoje”** oraz bramką płatności w stylu PayU (BLIK, Karta, Apple Pay, Google Pay, 12 polskich banków, Revolut, PayPo, Twisto, Raty 0%, PayPal, Visa Mobile, przelew tradycyjny).

Po kliknięciu **dowolnej metody płatności** (bez żadnych pól do wpisywania danych!) wyskakuje konfetti i komunikat:
> **nie no trolluję xD**
> **zaraz wpadną normalnie**

---

## Co zostało dopracowane (bonusy)
1. **Zero wycieku prawdziwych pokoi przez F12 (Zbadaj element)** — wyblurowana siatka w tle odwzorowuje dokładny układ kolorów (niebieska kolumna par, żółte i szare bloki pawilonów i pięter), ale jest rysowana abstrakcyjnymi kształtami na `<canvas>`. Jeśli jakiś znajomy programista wciśnie `F12` i usunie `blur` w CSS lub zajrzy w HTML/konsolę, nie podejrzy roboczej rozpiski, tylko zobaczy easter egga (`"F12 nic tu nie da cwaniaczku xD"`).
2. **Podgląd linku na Messengerze / WhatsAppie (Open Graph)** — tytuł karty to `Pokoje - Arkusze`, zielona ikonka arkusza i wygenerowana miniatura `og-preview.png`, więc po wklejeniu linku na grupkę wygląda w 100% jak prawdziwy udostępniony arkusz Google.
3. **Pełna responsywność (Telefon + PC)** — na wąskich ekranach smartfonów puste kolumny B i C automatycznie się zwężają, dzięki czemu nawet na telefonie od razu widać kolorowe bloki pokoi pod paywallem, a kafelki płatności układają się wygodnie pod kciuk.
4. **Parametr kwoty (opcjonalnie)** — domyślnie jest `125,00 zł`, ale możesz też otworzyć np. `?kwota=150`, jeśli kiedykolwiek zechcesz zmienić kwotę w locie.

---

## Jak wystawić stronę publicznie za darmo (i BEZ usypiania na Renderze!)

### Sposób 1 (Najlepszy na Renderze — ZERO usypiania bez żadnego crona!): Render **Static Site**
Na darmowym planie Rendera zasypiają tylko kontenery serwerowe (`Web Service`). Natomiast **Render Static Site** działa na globalnym CDN Cloudflare — **jest w 100% darmowy, NIGDY nie zasypia (0 ms wybudzania 24/7) i nie potrzebuje żadnego zadania cyklicznego!**

1. Wrzuć to repozytorium na swojego GitHuba:
   ```powershell
   git remote add origin https://github.com/TWOJ_NICK/pokoje-sylwester.git
   git push -u origin main
   ```
2. Wejdź na [dashboard.render.com](https://dashboard.render.com/) → kliknij **New +** → wybierz **Static Site** (albo **Blueprint**, bo w repo jest już gotowy plik `render.yaml`!).
3. Jeśli wybierzesz ręcznie **Static Site**:
   - **Build Command:** `node scripts/generate-og.js` (lub zostaw puste — plik `og-preview.png` jest już w repo)
   - **Publish Directory:** `public`
4. Kliknij **Deploy Static Site** — po ~20 sekundach dostaniesz publiczny link `https://pokoje-sylwester.onrender.com`, który działa błyskawicznie 24/7 i nigdy nie wygasa.

---

### Sposób 2 (Błyskawiczny bez GitHuba — 10 sekund metodą „przeciągnij i upuść”)
Jeśli nie chcesz nawet robić repo na GitHubie:
- Wejdź na **[app.netlify.com/drop](https://app.netlify.com/drop)** albo **Cloudflare Pages (Direct Upload)** i przeciągnij sam folder **`public`** — dostaniesz od razu publiczny link HTTPS działający 24/7 bez usypiania.

---

### Sposób 3 (Gdybyś mimo wszystko wdrożył na Renderze jako Node `Web Service`)
W projekcie jest też pełny serwer `server.js` (`npm start`) z kompresją gzip i endpointem `/health`:
- Ma wbudowany auto-ping co 10 minut na `RENDER_EXTERNAL_URL/health`.
- Dodatkowo w `.github/workflows/render-keepalive.yml` jest gotowy cykliczny cron GitHub Actions (co 10 min) — wystarczy w ustawieniach repo na GitHubie (*Settings → Secrets and variables → Actions → Variables*) dodać zmienną `RENDER_APP_URL` z adresem swojej strony na Renderze (lub podpiąć darmowy [cron-job.org](https://cron-job.org) pod `https://twoja-apka.onrender.com/health` co 10 minut).

---

## Uruchomienie lokalne
```powershell
npm start
```
Strona odpali się pod adresem `http://localhost:3000`.
