const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('floorApi', {
  onPaint: cb => ipcRenderer.on('floor-paint', (_, data) => cb(data)),
  ready: (id, loading) => ipcRenderer.send('floor-ready', id, loading)
});
