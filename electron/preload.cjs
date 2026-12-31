const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nookDesktop', {
  isElectron: true,
  platform: process.platform,
  setWindowSize: (width, height, modal = false) => {
    if (!Number.isFinite(width) || !Number.isFinite(height)) return;
    ipcRenderer.send('nook:set-bounds', {
      width: Math.round(width),
      height: Math.round(height),
      modal: Boolean(modal),
    });
  },
  setIgnoreMouseEvents: (ignore) => {
    if (typeof ignore !== 'boolean') return;
    ipcRenderer.send('nook:set-ignore-mouse', ignore);
  },
  onOpenSettings: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = () => callback();
    ipcRenderer.on('nook:open-settings', listener);
    return () => ipcRenderer.removeListener('nook:open-settings', listener);
  },
});
