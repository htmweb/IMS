import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("db", {
  getItems: (obj) => ipcRenderer.invoke("db:getItems",obj),
  addBill : (items) => ipcRenderer.invoke("db:addbill",items),
  getSale : (date,offset)=> ipcRenderer.invoke("db:getSale",{date,offset}),
  getTotal : (date)=> ipcRenderer.invoke("db:getTotal",date),
  getTotalDay : (date)=> ipcRenderer.invoke("db:getTotalDay",date),
  getPages : (date)=>ipcRenderer.invoke("db:getPages",date),
  updateItem : (item)=>ipcRenderer.invoke("db:updateItem",item),
  updateItemImage : (obj) => ipcRenderer.invoke("db:updateItemImage",obj),
  deleteItem : (id)=>ipcRenderer.invoke("db:deleteItem",id),
  getShopItems : (obj) => ipcRenderer.invoke("db:getShopItems",obj),
  insertItem : (item) => ipcRenderer.invoke("db:insertItem",item),
  getCompanies : () => ipcRenderer.invoke("db:getCompanies"),
  getCats : (id) => ipcRenderer.invoke("db:getCats",id),
  addComp : (val)=> ipcRenderer.invoke("db:addComp",val),
  addCat : (obj) => ipcRenderer.invoke("db:addCat",obj),
  deleteCat : (obj) => ipcRenderer.invoke("db:deleteCat",obj),
  delCom : (obj) => ipcRenderer.invoke("db:delCom",obj),
  deleteSale : (saleId) => ipcRenderer.invoke("db:deleteSale",saleId),
});
contextBridge.exposeInMainWorld("api",{
  saveImg: (path)=>ipcRenderer.invoke("api:saveImg",path),
  deleteImg: (path) => ipcRenderer.invoke("api:deleteImg",path),
  selectFile: () => ipcRenderer.invoke("dialog:openFile"),
  printBill: (obj) => ipcRenderer.invoke("api:printR",obj),
  listPrinters: () => ipcRenderer.invoke('print:listPrinters'),
  getPrinterConfig: () => ipcRenderer.invoke('print:getConfig'),
  savePrinterConfig: (cfg) => ipcRenderer.invoke('print:saveConfig', cfg),
  testPrint: () => ipcRenderer.invoke('print:test'),
});