import { app, BrowserWindow, ipcMain,dialog } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { pathToFileURL } from 'node:url';
import { initDatabase,getItems, addbill,getSale, getTotal, getTotalDay, getPages, updateItem, deleteItem, getShopItems, cleanDB, insertItem, getCats, getCompanies, addComp, addCat, deleteCat, delCom } from './db/db.js';
import { promises as fs } from "fs";
const escpos = require('escpos');
escpos.USB = require('escpos-usb');

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    title: 'Inventory Management System',
    icon: path.join(__dirname,"assets/icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

   if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(async() => {
  await initDatabase();
  cleanDB();
  createWindow();

  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

ipcMain.handle('db:getItems', async (e,obj) => {
  const items = await getItems(obj);
  return items;
});
ipcMain.handle('db:addbill',async(e,items)=>{
  const result = await addbill(items);
  return result;
});
ipcMain.handle('db:getSale',async(e,{date,offset})=>{
  return await getSale(date,offset);
});
ipcMain.handle('db:getTotal',async(e,date)=>{
  return await getTotal(date);
});
ipcMain.handle('db:getTotalDay',async(e,date)=>{
  return await getTotalDay(date);
});
ipcMain.handle('db:getPages',async(e,date)=>{
  return await getPages(date);
});
ipcMain.handle('db:updateItem',async(e,item)=>{
  return await updateItem(item);
});
ipcMain.handle('db:deleteItem',async(e,id)=>{
  return await deleteItem(id);
});
ipcMain.handle('db:getShopItems',async(e,id)=>{
  return await getShopItems(id);
});
ipcMain.handle('db:insertItem',async(e,item)=>{
  return await insertItem(item);
});
ipcMain.handle("getLink",(e,url)=>{
  return pathToFileURL(url).href;
});
ipcMain.handle('db:getCompanies',async(e)=>{
  return await getCompanies();
});
ipcMain.handle('db:getCats',async(e,id)=>{
  return await getCats(id);
});
ipcMain.handle('db:addComp',async(err,val)=>{
  return await addComp(val);
});
ipcMain.handle('db:addCat',async(err,obj)=>{
  return await addCat(obj);
});
ipcMain.handle('db:deleteCat',async(err,obj)=>{
  return await deleteCat(obj);
});
ipcMain.handle('db:delCom',async(err,obj)=>{
  return await delCom(obj);
});
ipcMain.handle("api:saveImg", async (e, filePath) => {
  try {
    const imagesDir = path.join(app.getPath("userData"), "images");
    await fs.mkdir(imagesDir, { recursive: true });

    const fileName = `${Date.now()}${path.extname(filePath)}`;
    const destPath = path.join(imagesDir, fileName);

    await fs.copyFile(filePath, destPath);

    return destPath; 
  } catch (err) {
    console.error("Error saving image:", err);
    throw err;
  }
});
function wrapText(text, width) {
  const words = text.split(' ');
  let lines = [];
  let line = '';

  words.forEach(word => {
    if ((line + word).length <= width) {
      line += (line ? ' ' : '') + word;
    } else {
      lines.push(line);
      line = word;
    }
  });

  if (line) lines.push(line);
  return lines;
}

function printItem(printer, item) {
  const NAME_WIDTH = 24; // 58mm printer
  const QTY_WIDTH = 4;
  const PRICE_WIDTH = 8;

  const totalPrice = item.sqty * item.sale_price;
  const nameLines = wrapText(item.name+": "+item.company, NAME_WIDTH);

  // Print wrapped name
  nameLines.forEach(line => printer.text(line));

  // Print qty & price on last line
  printer.text(
    ' '.repeat(NAME_WIDTH) +
    item.sqty.toString().padStart(QTY_WIDTH) +
    totalPrice.toFixed(2).padStart(PRICE_WIDTH)
  );
}


ipcMain.handle('api:printR', async (e, { items, total }) => {
  return new Promise((resolve, reject) => {
  

const device = new escpos.USB(0x0483, 0x70B);
  device.open(err => {
      if (err) {
        console.error('OPEN ERROR:', err);
        return reject(err);
      }
      const printer = new escpos.Printer(device);

      printer
        .align('CT')
        .size(2, 2)
        .text('MY SHOP')
        .size(1, 1)
        .newLine()
        .align('LT')
        .text('--------------------------------')
        .text('Item')
        .text('                    Qty   Price')
        .text('--------------------------------');

      items.forEach(item => {
        printItem(printer, item);
        printer.text('--------------------------------');
      });

      printer
        .style('B')
        .size(2, 2)
        .text(
          'TOTAL BILL : ' + total
        )
        .size(1, 1)
        .style('NORMAL')
        .newLine()
        .align('CT')
        .text('Thank you! Come again')
        .newLine()
        .cut()
        .close();



      resolve(true);
    });
  });
});
ipcMain.handle("dialog:openFile", async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ["openFile"]
  });
  if (canceled) return null;
  return filePaths[0]; // absolute file path
});
// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});


// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
