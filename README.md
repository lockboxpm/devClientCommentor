# DevCommentor

Drop-in client feedback widget. **One file to copy. One line of code.**

---

## How to Use

### Option A: Curl it (fastest)

```bash
# Download the built widget directly — no clone, no build needed
curl -L https://github.com/lockboxpm/devClientCommentor/releases/latest/download/dev-commentor.js -o dev-commentor.js
```

Then copy `dev-commentor.js` into your project and add the script tag (Step 3 below).

### Option B: Build from source

#### Step 1: Build (one time)

```bash
cd ~/Projects/devClientCommentor
npm install    # only needed once
npm run build  # creates dist/dev-commentor.js
```

### Step 2: Copy ONE file to your project

```bash
# Example: copy to a Next.js project's public folder
cp dist/dev-commentor.js ~/Projects/my-client-site/public/

# Example: copy to a plain HTML project
cp dist/dev-commentor.js ~/Projects/my-landing-page/

# Example: copy to a Vite/React project
cp dist/dev-commentor.js ~/Projects/my-react-app/public/
```

> **That's the only file you need.** All the modules, packages, and source code
> in this project get bundled into that single `dev-commentor.js` file during
> the build step. You never need to copy `node_modules/`, `src/`, or anything
> else. Just that one `.js` file.

### Step 3: Add ONE line to your HTML

```html
<!-- Paste this before </body> in your index.html or layout file -->
<script src="/dev-commentor.js"></script>
```

### Step 4: Remove when done

Comment it out or delete it:

```html
<!-- <script src="/dev-commentor.js"></script> -->
```

---

## Cloudflare Tunnel Workflow

```
Your machine                          Client's browser
┌──────────────────────┐              ┌──────────────────────┐
│ my-client-site/      │   tunnel     │                      │
│   public/            │ ──────────>  │  Sees your site      │
│     dev-commentor.js │              │  + purple feedback    │
│   index.html ← has   │              │    button in corner   │
│     the <script> tag │              │                      │
└──────────────────────┘              └──────────────────────┘
```

1. Build the widget: `npm run build` (in this project)
2. Copy `dist/dev-commentor.js` into your client project's public/static folder
3. Add the `<script>` tag to your HTML
4. Start your tunnel → clients see the purple toggle button
5. When project is done → remove the `<script>` tag

All feedback data stays in the client's browser (IndexedDB). Nothing hits your server or database.

---

## What Clients Get

| Tool | What it does |
|---|---|
| 📌 Pin Comment | Click anywhere on the page to leave a note |
| 🖊 Pen | Freehand drawing on the page |
| ▭ Rectangle / ◯ Ellipse / → Arrow | Shape annotations |
| T Text | Click to type text on the page |
| 📸 Screenshot | Captures the page as PNG |
| 🎥 Screen Record | Records their screen + audio as WebM |
| 🎤 Voice Note | Records voice + auto-transcribes to text |
| ↩ Undo / Redo | 5-step history (Ctrl+Z / Ctrl+Shift+Z) |
| 📦 Download Report | Exports a ZIP with report.json + all media |

Everything auto-saves. Clients can close the tab and come back — their work is still there.

---

## FAQ

**Q: Do I need to copy node_modules or the src folder?**
No. `npm run build` bundles everything into one file. You only copy `dist/dev-commentor.js`.

**Q: Will it mess with my project's CSS or JavaScript?**
No. The widget uses Shadow DOM so its styles are completely isolated from your app.

**Q: Does it need a backend or database?**
No. Everything runs in the browser and stores data in IndexedDB.

**Q: How do I get the client's feedback?**
The client clicks "Download Report" → gets a ZIP file containing `report.json`
(all comments + transcripts) and all screenshots/recordings. They can email it to you
or share it however you like.

---

## Development

If you want to modify the widget itself:

```bash
npm run dev    # Starts dev server with hot reload (localhost:5173)
npm run build  # Rebuilds dist/dev-commentor.js
```

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Ctrl+Z` / `⌘+Z` | Undo |
| `Ctrl+Shift+Z` / `⌘+Shift+Z` | Redo |
| `Escape` | Deselect tool / close popup |

## Programmatic Control

```js
window.DevCommentor.destroy(); // Remove the widget at runtime
```
