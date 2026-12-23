# Pokoje — Sylwester (Paywall + Bramka Płatności Prank + Lista Złapanych Imion xD)

Fejkowy arkusz Google Sheets / Excel **„Pokoje”** z wyblurowaną rozpiską pokoi sylwestrowych, polem **„Wpisz swoje imię”** nad przyciskiem **„Zapłać 125,00 zł”** oraz bramką płatności w zielonym stylu PayU (BLIK, Karta, Apple Pay, Google Pay, 12 polskich banków, Revolut, PayPo, Twisto, Raty 0%, PayPal, Visa Mobile, przelew tradycyjny).

- Po wpisaniu imienia i kliknięciu **Zapłać 125,00 zł**, imię zapisuje się na serwerze (`/api/imiona`), a po kliknięciu dowolnej metody płatności dopisuje się także wybrana metoda (np. `BLIK`, `Raty 0%`, `PayPo`) i wyskakuje konfetti z tekstem:
  > **nie no trolluję xD**  
  > **zaraz wpadną normalnie**
- W **stopce strony płatności** (prawy dolny róg) znajduje się mały, dyskretny przycisk **`imiona`**, który otwiera listę wszystkich osób złapanych na paywalla wraz z godziną i klikniętą metodą płatności! *(Możesz też wejść bezpośrednio na `/#platnosc`, żeby podejrzeć stopkę bez dopisywania nowego imienia).*

---

## Jak wrzucić na Rendera, żeby zapisywało imiona wszystkich znajomych i nie usypiało

Ponieważ lista `imiona` ma być wspólna dla wszystkich osób wchodzących z różnych telefonów, aplikacja działa na lekkim serwerze Node.js (`server.js` — zero zewnętrznych zależności).

1. Wypchnij to repozytorium na swojego GitHuba:
   ```powershell
   git remote add origin https://github.com/TWOJ_NICK/pokoje-sylwester.git
   git push -u origin main
   ```
2. Wejdź na [dashboard.render.com](https://dashboard.render.com/) → kliknij **New +** → **Blueprint** (automatycznie wykryje `render.yaml`) **albo** **New + → Web Service**:
   - **Runtime:** `Node`
   - **Build Command:** `node scripts/generate-og.js`
   - **Start Command:** `npm start`
   - **Plan:** `Free`
3. **Żeby darmowy Render nie zasypiał po 15 minutach (i trzymał listę imion non-stop aktywną):**
   - Serwer ma już wbudowany auto-ping co 10 minut na `RENDER_EXTERNAL_URL/health`.
   - Dodatkowo dla 100% pewności z zewnątrz: w repozytorium jest gotowy cykliczny cron `.github/workflows/render-keepalive.yml` (co 10 min) — wystarczy w ustawieniach repo na GitHubie (*Settings → Secrets and variables → Actions → Variables*) dodać zmienną **`RENDER_APP_URL`** z linkiem z Rendera (np. `https://pokoje-sylwester.onrender.com`), albo wkleić adres `https://pokoje-sylwester.onrender.com/health` do darmowego [cron-job.org](https://cron-job.org) co 10 minut.

---

## Uruchomienie lokalne
```powershell
npm start
```
Strona działa pod adresem `http://localhost:3000`.
