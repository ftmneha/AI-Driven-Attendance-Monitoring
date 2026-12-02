# Integrating the landing page into the main project

This folder holds the new landing page frontend: React, Vite, Tailwind v4 and motion components from React Bits, Skiper UI and Watermelon UI. It does **not** call the backend, so the backend needs **no changes** in either option below.

Pick one option.

- **Option A, replace:** the old `frontend/` is only a placeholder, or you don't need its pages.
- **Option B, merge (recommended if the old frontend already has pages):** keep the old login, dashboard, centres, upload and alerts pages and add this landing page to them.

---

## Option A: replace the old frontend

Run these from the project root, the folder that holds `backend/` and `frontend/`.

1. Keep a backup. Rename the folder; don't delete it.
   ```bash
   mv frontend frontend_old
   ```
2. Unzip this package so it becomes the new `frontend/` folder.
   ```bash
   unzip landing-frontend.zip      # creates ./frontend
   ```
3. If `frontend_old` has a `.env` or `.env.example` (for example `VITE_API_URL`), copy it into `frontend/`.
4. Install and run.
   ```bash
   cd frontend
   npm install
   npm run dev                     # http://localhost:5173
   ```
5. Run the backend exactly as before (`uvicorn app.main:app --reload` from `backend/`). The default port 5173 already matches the backend's `CORS_ORIGINS`.

Note: if `frontend_old` had working login or dashboard pages, they are not in the new folder. Use Option B to keep them.

---

## Option B: merge into the existing frontend

First unzip the package beside the project, not on top of it:
```bash
unzip landing-frontend.zip -d landing-frontend   # creates landing-frontend/frontend/
```
Unless marked otherwise, paths below are inside the **existing** `frontend/`.

1. **Copy the files** from `landing-frontend/frontend/`:
   - `src/pages/Landing.jsx` → `src/pages/Landing.jsx`
   - `src/components/landing/` → `src/components/landing/`
   - `src/components/vendor/` → `src/components/vendor/`
   - `src/lib/cn.js`, `src/lib/rules.js`, `src/lib/theme.jsx` → `src/lib/`
   - `src/index.css` → `src/landing.css` (renamed so it doesn't overwrite the existing CSS)

2. **Install only what the landing page adds:**
   ```bash
   npm install motion lenis gsap @number-flow/react lucide-react
   npm install -D tailwindcss @tailwindcss/vite
   ```

3. **`vite.config.js`:** add the Tailwind plugin next to the React plugin.
   ```js
   import tailwindcss from '@tailwindcss/vite';
   // plugins: [react(), tailwindcss()]
   ```

4. **Keep Tailwind away from the Bootstrap pages.** The rest of the app uses Bootstrap, and Tailwind's base reset (preflight) would restyle those pages. In `src/landing.css`:
   - Replace `@import 'tailwindcss';` with:
     ```css
     @layer theme, base, components, utilities;
     @import 'tailwindcss/theme.css' layer(theme);
     @import 'tailwindcss/utilities.css' layer(utilities);
     ```
   - Change the selectors `html {` and `::selection {` to `.landing-root {` and `.landing-root ::selection {`, so the paper background and fonts only apply on the landing page.

5. **Wire up the landing page.** At the top of `src/pages/Landing.jsx`, add:
   ```js
   import '../landing.css';
   import { ThemeProvider } from '../lib/theme';
   ```
   Then wrap what it returns: `<ThemeProvider><div className="landing-root">…</div></ThemeProvider>`.

6. **`index.html`:** copy the two Google Fonts `<link rel="preconnect">` tags, the fonts stylesheet `<link>` and the small theme `<script>` from this package's `index.html` into the existing `<head>`.

7. **Add a route** in `src/App.jsx`, outside the protected routes:
   ```jsx
   import Landing from './pages/Landing';
   <Route path="/welcome" element={<Landing />} />
   ```
   Use `/welcome`, or make it the page logged-out visitors see first. Its "Sign in" buttons already go to `/login`.

8. Run `npm run dev`, open `/welcome`, then check that `/login` and the dashboard still look as they did before.

---

## Using Claude Code on the other laptop

Unzip with `unzip landing-frontend.zip -d landing-frontend` inside the main project folder, open that folder in Claude Code and say:

> Read `landing-frontend/frontend/INTEGRATION.md` and do Option B (or A). Don't change anything in `backend/`. Look at the existing `frontend/` first and tell me which option fits.

When it's done, delete the `landing-frontend/` folder.
