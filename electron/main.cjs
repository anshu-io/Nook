const { app, BrowserWindow, ipcMain, Menu, nativeImage, screen, shell, Tray } = require('electron');
const path = require('path');
const fs = require('fs');

// Keep a single running instance
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
  process.exit(0);
}

let mainWindow = null;
let tray = null;

// Track desired logical (DIP) bounds so display scaling / monitor changes re-center cleanly
let currentBounds = { width: 190, height: 38, modal: false };

const MIN_WIDTH = 140;
const MIN_HEIGHT = 28;
const MAX_WIDTH = 720;
const MAX_HEIGHT = 760;

function getTrayIconPath() {
  const candidates = [
    path.join(__dirname, '../dist/pwa-192x192.png'),
    path.join(__dirname, '../public/pwa-192x192.png'),
    path.join(__dirname, '../dist/apple-touch-icon.png'),
  ];
  return candidates.find((p) => fs.existsSync(p)) || candidates[0];
}

function positionWindowAtTopCenter(width, height, modal = false) {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const display = screen.getPrimaryDisplay();
  const bounds = display.bounds;
  const workArea = display.workArea;

  const maxW = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, workArea.width - 16));
  const maxH = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, workArea.height - 8));

  const safeW = Math.round(Math.max(MIN_WIDTH, Math.min(maxW, Number(width) || 190)));
  const safeH = Math.round(Math.max(MIN_HEIGHT, Math.min(maxH, Number(height) || 38)));

  const x = Math.round(bounds.x + (bounds.width - safeW) / 2);
  // Anchor to the real top bezel edge of the primary display so the notch never jumps
  const y = Math.round(bounds.y);

  currentBounds = { width: safeW, height: safeH, modal: Boolean(modal) };
  mainWindow.setBounds({ x, y, width: safeW, height: safeH }, false);
}

function updateTrayMenu() {
  if (!tray) return;
  const isVisible = Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible());

  const contextMenu = Menu.buildFromTemplate([
    {
      label: isVisible ? 'Hide Nook' : 'Show Nook',
      click: () => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (mainWindow.isVisible()) {
          mainWindow.hide();
        } else {
          if (process.platform === 'darwin') mainWindow.setAlwaysOnTop(true, 'screen-saver');
          positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
          mainWindow.show();
          positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
        }
        updateTrayMenu();
      },
    },
    {
      label: 'Settings…',
      click: () => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (!mainWindow.isVisible()) {
          if (process.platform === 'darwin') mainWindow.setAlwaysOnTop(true, 'screen-saver');
          positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
          mainWindow.show();
          positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
        }
        mainWindow.focus();
        mainWindow.webContents.send('nook:open-settings');
        updateTrayMenu();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit Nook',
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

function createTray() {
  const iconPath = getTrayIconPath();
  let icon = nativeImage.createFromPath(iconPath);
  if (!icon.isEmpty()) {
    const size = process.platform === 'darwin' ? 18 : 16;
    icon = icon.resize({ width: size, height: size, quality: 'best' });
  }

  tray = new Tray(icon);
  tray.setToolTip('Nook');
  tray.on('click', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      if (process.platform === 'darwin') mainWindow.setAlwaysOnTop(true, 'screen-saver');
      positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
      mainWindow.show();
      positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
    }
    updateTrayMenu();
  });

  updateTrayMenu();
}

function isSafeExternalUrl(urlString) {
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

function createWindow() {
  const isMac = process.platform === 'darwin';

  mainWindow = new BrowserWindow({
    width: currentBounds.width,
    height: currentBounds.height,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    focusable: true,
    show: false,
    ...(isMac
      ? {
          type: 'panel',
          enableLargerThanScreen: true,
        }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  if (isMac) {
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
  } else {
    mainWindow.setAlwaysOnTop(true, 'floating');
  }

  // Block unexpected navigations & route safe external links to the OS browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const devUrl = process.env.NOOK_DEV_URL;
    if (devUrl && url.startsWith(devUrl)) return;
    if (url.startsWith('file://')) return;
    event.preventDefault();
    if (isSafeExternalUrl(url)) {
      shell.openExternal(url);
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (isMac) {
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
    }
    positionWindowAtTopCenter(currentBounds.width, currentBounds.height, false);
    mainWindow.show();
    positionWindowAtTopCenter(currentBounds.width, currentBounds.height, false);
    updateTrayMenu();
  });

  mainWindow.on('show', updateTrayMenu);
  mainWindow.on('hide', updateTrayMenu);
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const devUrl = process.env.NOOK_DEV_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

ipcMain.on('nook:set-bounds', (event, payload) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (event.sender !== mainWindow.webContents) return;
  if (!payload || typeof payload !== 'object') return;

  const { width, height, modal } = payload;
  if (!Number.isFinite(width) || !Number.isFinite(height)) return;

  positionWindowAtTopCenter(width, height, Boolean(modal));
});

ipcMain.on('nook:set-ignore-mouse', (event, ignore) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (event.sender !== mainWindow.webContents) return;
  if (typeof ignore !== 'boolean') return;

  mainWindow.setIgnoreMouseEvents(ignore, { forward: true });
});

app.on('second-instance', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (process.platform === 'darwin') mainWindow.setAlwaysOnTop(true, 'screen-saver');
    positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
    mainWindow.show();
    positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
    mainWindow.focus();
    updateTrayMenu();
  }
});

app.whenReady().then(() => {
  // Hide macOS dock icon so Nook behaves purely as a notch utility
  if (process.platform === 'darwin' && app.dock) {
    app.dock.hide();
  }

  createWindow();
  createTray();

  const recenter = () => {
    positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
  };
  screen.on('display-metrics-changed', recenter);
  screen.on('display-added', recenter);
  screen.on('display-removed', recenter);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow && !mainWindow.isDestroyed()) {
      if (process.platform === 'darwin') mainWindow.setAlwaysOnTop(true, 'screen-saver');
      positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
      mainWindow.show();
      positionWindowAtTopCenter(currentBounds.width, currentBounds.height, currentBounds.modal);
    }
  });
});

app.on('window-all-closed', () => {
  // Keep running from the tray until user explicitly clicks Quit
  if (process.platform !== 'darwin' && !tray) {
    app.quit();
  }
});
