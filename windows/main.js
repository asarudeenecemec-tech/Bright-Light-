// Bright Light Electronics — Windows desktop app (Electron).
// Loads the live website, so every stock upload, invoice and return is saved to the live shop.
const { app, BrowserWindow, Menu, Notification, session, shell } = require("electron");
const fs = require("fs");
const path = require("path");

const HOME_URL = "https://bright-light-electronics-bfhlq8.freebuff.site";
const LIVE_HOSTS = new Set([
  "bright-light-electronics-bfhlq8.freebuff.site",
  "bright-light-electronics-bfhlq8-preview.freebuff.site",
]);

let mainWindow = null;

function isLiveUrl(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && LIVE_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

function uniquePath(dir, name) {
  const ext = path.extname(name);
  const base = path.basename(name, ext);
  let candidate = path.join(dir, name);
  let n = 1;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${base} (${n})${ext}`);
    n += 1;
  }
  return candidate;
}

function offlinePage(reason) {
  const safe = String(reason || "").replace(/[<>&"]/g, "");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Bright Light Electronics</title>
<style>
body{font-family:"Segoe UI",Arial,sans-serif;background:#f5f6fa;color:#111827;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}
.card{background:#fff;border-radius:16px;padding:36px 40px;max-width:460px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.08)}
h1{font-size:20px;margin:0 0 10px}p{color:#4b5563;line-height:1.5;margin:0 0 14px}
a{display:inline-block;margin-top:8px;background:#f59e0b;color:#111827;font-weight:700;text-decoration:none;padding:12px 26px;border-radius:10px}
small{color:#9ca3af;font-size:12px}
</style></head><body><div class="card"><h1>No internet connection</h1>
<p>Bright Light Electronics could not be reached. Check your internet connection, then try again.</p>
<a href="${HOME_URL}">Try again</a><p><small>${safe}</small></p></div></body></html>`;
  return "data:text/html;charset=utf-8," + encodeURIComponent(html);
}

function buildMenu() {
  const template = [
    { label: "File", submenu: [{ role: "quit", label: "Exit" }] },
    {
      label: "View",
      submenu: [
        {
          label: "Reload",
          accelerator: "CmdOrCtrl+R",
          click: () => mainWindow && mainWindow.webContents.reload(),
        },
        { type: "separator" },
        { role: "zoomIn", label: "Zoom in" },
        { role: "zoomOut", label: "Zoom out" },
        { role: "resetZoom", label: "Actual size" },
        { type: "separator" },
        { role: "togglefullscreen", label: "Full screen" },
      ],
    },
    {
      label: "Help",
      submenu: [
        { label: "Open shop website", click: () => shell.openExternal(HOME_URL) },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1320,
    height: 880,
    minWidth: 380,
    minHeight: 560,
    title: "Bright Light Electronics",
    backgroundColor: "#ffffff",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "icon.ico"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  mainWindow = win;
  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });

  // Links that open a new window stay in the app; other websites open in the normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isLiveUrl(url)) {
      win.loadURL(url);
      return { action: "deny" };
    }
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (isLiveUrl(url) || url.startsWith("data:") || url.startsWith("file:")) return;
    event.preventDefault();
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
  });

  win.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    if (validatedURL && validatedURL.startsWith("data:")) return;
    win.loadURL(offlinePage(errorDescription));
  });

  win.loadURL(HOME_URL);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    app.setAppUserModelId("com.brightlight.electronics");

    // Excel exports and invoice PDFs save straight to the Downloads folder.
    session.defaultSession.on("will-download", (_event, item) => {
      try {
        const dir = app.getPath("downloads");
        fs.mkdirSync(dir, { recursive: true });
        const fileName = item.getFilename() || "download";
        const filePath = uniquePath(dir, fileName);
        item.setSavePath(filePath);
        item.once("done", (_evt, state) => {
          if (state === "completed" && Notification.isSupported()) {
            new Notification({
              title: "Download complete",
              body: `${path.basename(filePath)} was saved to your Downloads folder.`,
            }).show();
          }
        });
      } catch {
        // If the save path cannot be set, Electron asks the user where to save the file.
      }
    });

    buildMenu();
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
