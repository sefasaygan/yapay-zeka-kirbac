const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kirbac', {
  onState: (cb) => ipcRenderer.on('state', (_e, s) => cb(s)),
  visible: (v) => ipcRenderer.send('visible', v)
});
