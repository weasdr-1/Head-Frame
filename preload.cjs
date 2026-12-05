const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('headFrame', {
  startVirtualCamera: () => ipcRenderer.invoke('virtualcam:start'),
  stopVirtualCamera: () => ipcRenderer.send('virtualcam:stop'),
  sendVirtualFrame: bytes => ipcRenderer.send('virtualcam:frame', bytes)
});
