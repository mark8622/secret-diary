import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  exitApp: () => ipcRenderer.send('app:exit'),
});
