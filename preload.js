const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('kt',(n,...a)=>ipcRenderer.invoke(n,...a));
