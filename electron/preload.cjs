const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('amiDesktop', {
  isDesktop: true,
  platform: process.platform,
  signInWithGoogle: () => ipcRenderer.invoke('desktop-google-signin'),
  cancelGoogleSignIn: () => ipcRenderer.invoke('desktop-google-cancel'),
  reloadIgnoringCache: () => ipcRenderer.invoke('desktop-reload-app'),
});
