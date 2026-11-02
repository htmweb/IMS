import { app, BrowserWindow, ipcMain,dialog } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promises as fs } from 'fs';
import {
  initDatabase, getItems, addbill, getSale, getTotal, getTotalDay, getPages,
  updateItem, updateItemImage, deleteItem, getShopItems, cleanDB, insertItem, getCats,
  getCompanies, addComp, addCat, deleteCat, delCom, deleteSale,
} from './db/db.js';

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
    icon: path.join(__dirname, 'assets/icon.png'),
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
app.whenReady().then(async () => {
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

// ======================= DATABASE IPC =======================
ipcMain.handle('db:getItems', async (e, obj) => {
  const items = await getItems(obj);
  return items;
});
ipcMain.handle('db:addbill', async (e, items) => {
  const result = await addbill(items);
  return result;
});
ipcMain.handle('db:getSale', async (e, { date, offset }) => {
  return await getSale(date, offset);
});
ipcMain.handle('db:getTotal', async (e, date) => {
  return await getTotal(date);
});
ipcMain.handle('db:getTotalDay', async (e, date) => {
  return await getTotalDay(date);
});
ipcMain.handle('db:getPages', async (e, date) => {
  return await getPages(date);
});
ipcMain.handle('db:deleteSale', async (e, saleId) => {
  return await deleteSale(saleId);
});
ipcMain.handle('db:updateItem', async (e, item) => {
  return await updateItem(item);
});
ipcMain.handle('db:deleteItem', async (e, id) => {
  return await deleteItem(id);
});
ipcMain.handle('db:getShopItems', async (e, id) => {
  return await getShopItems(id);
});
ipcMain.handle('db:insertItem', async (e, item) => {
  return await insertItem(item);
});
ipcMain.handle('getLink', (e, url) => {
  return pathToFileURL(url).href;
});
ipcMain.handle('db:getCompanies', async () => {
  return await getCompanies();
});
ipcMain.handle('db:getCats', async (e, id) => {
  return await getCats(id);
});
ipcMain.handle('db:addComp', async (err, val) => {
  return await addComp(val);
});
ipcMain.handle('db:addCat', async (err, obj) => {
  return await addCat(obj);
});
ipcMain.handle('db:deleteCat', async (err, obj) => {
  return await deleteCat(obj);
});
ipcMain.handle('db:delCom', async (err, obj) => {
  return await delCom(obj);
});
ipcMain.handle('api:saveImg', async (e, filePath) => {
  try {
    const imagesDir = path.join(app.getPath('userData'), 'images');
    await fs.mkdir(imagesDir, { recursive: true });

    const fileName = `${Date.now()}${path.extname(filePath)}`;
    const destPath = path.join(imagesDir, fileName);

    await fs.copyFile(filePath, destPath);

    return destPath;
  } catch (err) {
    console.error('Error saving image:', err);
    throw err;
  }
});

// ======================= PRINTING (80mm thermal, raw ESC/POS) =======================

// ---- Config: saved printer + paper width, stored in the app's userData folder ----
const PRINTER_CONFIG_FILE = () => path.join(app.getPath('userData'), 'printer.json');
const DEFAULT_PRINTER_CONFIG = {
  printerName: null,
  paperWidth: 80,
  shopName: 'Chandra Radio',
  address: 'No:287,Kudugalwatte,Ratnapura',
  phone: '071-069 24 28 , 077-740 42 85',
  footer: 'Thank you! Come again',
  columns: null, // optional: force characters per line (Font A: 48 for 80mm, 32 for 58mm; try 42 or 44 if text is cut off)
};

async function loadPrinterConfig() {
  try {
    const raw = await fs.readFile(PRINTER_CONFIG_FILE(), 'utf8');
    return { ...DEFAULT_PRINTER_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PRINTER_CONFIG };
  }
}

async function savePrinterConfig(cfg) {
  const merged = { ...(await loadPrinterConfig()), ...cfg };
  await fs.writeFile(PRINTER_CONFIG_FILE(), JSON.stringify(merged, null, 2));
  return merged;
}

// ---- Printer discovery / resolution ----
async function listPrinters() {
  const win = BrowserWindow.getAllWindows().find(
    w => !w.isDestroyed() && !w.webContents.getURL().startsWith('devtools://')
  );
  if (!win) throw new Error('No app window available to query printers');

  const printers = await win.webContents.getPrintersAsync();
  return printers.map(p => ({ name: p.name, isDefault: p.isDefault }));
}

// A POS never guesses a printer: it uses the one the user saved in settings.
async function resolvePrinterName(cfg) {
  const printers = await listPrinters();
  if (cfg.printerName && printers.some(p => p.name === cfg.printerName)) return cfg.printerName;
  throw new Error('PRINTER_NOT_CONFIGURED');
}

// ---- Raw send to the Windows spooler (document type RAW, so ESC/POS passes untouched) ----
const RAW_PS1 = `
param([string]$Printer,[string]$Data)
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class RawPrint {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Ansi)]
  public class DOCINFOA {
    [MarshalAs(UnmanagedType.LPStr)] public string pDocName;
    [MarshalAs(UnmanagedType.LPStr)] public string pOutputFile;
    [MarshalAs(UnmanagedType.LPStr)] public string pDataType;
  }
  [DllImport("winspool.Drv", EntryPoint="OpenPrinterA", SetLastError=true, CharSet=CharSet.Ansi, ExactSpelling=true)]
  public static extern bool OpenPrinter(string n, out IntPtr h, IntPtr d);
  [DllImport("winspool.Drv", SetLastError=true, ExactSpelling=true)]
  public static extern bool ClosePrinter(IntPtr h);
  [DllImport("winspool.Drv", EntryPoint="StartDocPrinterA", SetLastError=true, CharSet=CharSet.Ansi, ExactSpelling=true)]
  public static extern bool StartDocPrinter(IntPtr h, int level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOA di);
  [DllImport("winspool.Drv", SetLastError=true, ExactSpelling=true)]
  public static extern bool EndDocPrinter(IntPtr h);
  [DllImport("winspool.Drv", SetLastError=true, ExactSpelling=true)]
  public static extern bool StartPagePrinter(IntPtr h);
  [DllImport("winspool.Drv", SetLastError=true, ExactSpelling=true)]
  public static extern bool EndPagePrinter(IntPtr h);
  [DllImport("winspool.Drv", SetLastError=true, ExactSpelling=true)]
  public static extern bool WritePrinter(IntPtr h, IntPtr b, int c, out int w);

  public static void Send(string printer, byte[] data) {
    IntPtr h;
    if (!OpenPrinter(printer, out h, IntPtr.Zero)) throw new Exception("OpenPrinter failed: " + Marshal.GetLastWin32Error());
    var di = new DOCINFOA { pDocName = "Receipt", pDataType = "RAW" };
    if (!StartDocPrinter(h, 1, di)) throw new Exception("StartDocPrinter failed: " + Marshal.GetLastWin32Error());
    if (!StartPagePrinter(h)) throw new Exception("StartPagePrinter failed: " + Marshal.GetLastWin32Error());
    IntPtr p = Marshal.AllocCoTaskMem(data.Length);
    Marshal.Copy(data, 0, p, data.Length);
    int written;
    bool ok = WritePrinter(h, p, data.Length, out written);
    Marshal.FreeCoTaskMem(p);
    EndPagePrinter(h); EndDocPrinter(h); ClosePrinter(h);
    if (!ok) throw new Exception("WritePrinter failed");
  }
}
"@
try { [RawPrint]::Send($Printer, [System.IO.File]::ReadAllBytes($Data)) } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }
`;

async function sendRaw(printerName, data) {
  const dir = app.getPath('temp');
  const bin = path.join(dir, `receipt-${Date.now()}.bin`);
  const ps1 = path.join(dir, 'rawprint.ps1');

  await fs.writeFile(bin, data);
  await fs.writeFile(ps1, RAW_PS1);

  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, '-Printer', printerName, '-Data', bin],
      (err, stdout, stderr) => {
        console.log('PRINT RESULT:', { err: err && err.message, stdout, stderr });
        fs.unlink(bin).catch(() => {});
        if (err) reject(new Error(stderr || err.message));
        else resolve(true);
      }
    );
  });
}

// ---- Minimal ESC/POS builder (replaces the escpos library) ----
const ESC = 0x1b, GS = 0x1d, FS = 0x1c;

// Keep printable ASCII only, so no byte can ever be misread as a symbol or double-byte character
const clean = s => String(s ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // strip accents
  .replace(/[^\x20-\x7E]/g, '?');

class Receipt {
  constructor() {
    this.buf = [];
    this.cmd(ESC, 0x40);    // initialize printer
    this.cmd(FS, 0x2e);     // cancel Chinese/Kanji mode (fixes squares)
    this.cmd(ESC, 0x74, 0); // code page PC437
    this.cmd(ESC, 0x4d, 0); // Font A (clear standard font)
    this.cmd(GS, 0x21, 0);  // normal size
  }
  cmd(...bytes) { this.buf.push(Buffer.from(bytes)); return this; }
  align(a) { return this.cmd(ESC, 0x61, { left: 0, center: 1, right: 2 }[a]); }
  bold(on) { return this.cmd(ESC, 0x45, on ? 1 : 0); }
  size(w = 1, h = 1) { return this.cmd(GS, 0x21, ((w - 1) << 4) | (h - 1)); }
  line(s = '') { this.buf.push(Buffer.from(clean(s) + '\n', 'latin1')); return this; }
  feed(n = 1) { return this.cmd(ESC, 0x64, n); }
  cut() { return this.cmd(GS, 0x56, 66, 3); } // feed + partial cut
  toBuffer() { return Buffer.concat(this.buf); }
}

// ---- Layout helpers ----
const CURRENCY = 'Rs.';
const money = n => Number(n || 0).toLocaleString('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function getLayout(paperWidth, override = null) {
  // Font A: 48 chars on 80mm, 32 chars on 58mm
  const auto = paperWidth === 58 ? 32 : 48;
  const LINE = Number(override) > 0 ? Number(override) : auto;
  return { LINE, DASH: '-'.repeat(LINE), EQ: '='.repeat(LINE) };
}

function wrapText(text, width) {
  const lines = [];
  let line = '';

  String(text).split(' ').forEach(word => {
    while (word.length > width) { // break words longer than a full line
      if (line) { lines.push(line); line = ''; }
      lines.push(word.slice(0, width));
      word = word.slice(width);
    }
    if ((line + ' ' + word).trim().length <= width) {
      line = line ? line + ' ' + word : word;
    } else {
      lines.push(line);
      line = word;
    }
  });

  if (line) lines.push(line);
  return lines;
}

// left text + right text on one line of `width` characters
function row(left, right, width) {
  left = String(left);
  right = String(right);
  const room = width - right.length - 1;
  return left.slice(0, Math.max(room, 0)).padEnd(room + 1) + right;
}

// ---- Receipt ----
async function printReceipt(items, total) {
  const cfg = await loadPrinterConfig();
  const printerName = await resolvePrinterName(cfg);
  const L = getLayout(cfg.paperWidth, cfg.columns);

  const now = new Date();
  const date = now.toLocaleDateString('en-GB');
  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const totalQty = items.reduce((s, i) => s + (i.sqty ?? 1), 0);

  const r = new Receipt();

  // Header
  r.align('center').bold(true).size(2, 2).line(cfg.shopName).size(1, 1).bold(false);
  if (cfg.address) wrapText(cfg.address, L.LINE).forEach(l => r.line(l));
  if (cfg.phone) r.line('Tel: ' + cfg.phone);
  r.line(L.DASH);

  // Date / time
  r.align('left').line(row('Date: ' + date, 'Time: ' + time, L.LINE));
  r.line(L.DASH);

  // Items
  r.bold(true).line(row('ITEM', 'AMOUNT', L.LINE)).bold(false);
  r.line(L.DASH);

  items.forEach(item => {
    const qty = item.sqty ?? 1;
    const unit = (item.unit === 'm' || item.unit === 'ft') ? ` ${item.unit}` : ''; // m / ft after the quantity, nothing for items without a unit
    const price = item.sale_price;
    const label = [item.name ?? item.title, item.company].filter(Boolean).join(' - ');
    wrapText(label, L.LINE).forEach(l => r.line(l));
    r.line(row(`   ${qty}${unit} x ${money(price)}`, money(qty * price), L.LINE));
  });

  r.line(L.DASH);

  // Summary
  r.line(row('Total items', items.length, L.LINE));
  r.line(row('Total qty', totalQty, L.LINE));
  r.line(L.EQ);

  // Total (taller only, so the line width stays the same)
  r.bold(true).size(1, 2)
    .line(row('TOTAL', `${CURRENCY} ${money(total)}`, L.LINE))
    .size(1, 1).bold(false);
  r.line(L.EQ);

  // Footer
  r.align('center').feed(2);
  if (cfg.footer) wrapText(cfg.footer, L.LINE).forEach(l => r.line(l));

  r.line("");
  r.align('center').size(0,0).feed(1);
  if (cfg.footer) wrapText("Need a POS system? cookielabslk@gmail.com", L.LINE).forEach(l => r.line(l));

  r.cut();

  await sendRaw(printerName, r.toBuffer());
  return true;
}

// ---- Printing IPC handlers ----
// existing channel, same name as before so the renderer keeps working
ipcMain.handle('api:printR', async (e, { items, total }) => await printReceipt(items, total));

// settings-screen helpers
ipcMain.handle('print:listPrinters', async () => await listPrinters());
ipcMain.handle('print:getConfig', async () => await loadPrinterConfig());
ipcMain.handle('print:saveConfig', async (e, cfg) => await savePrinterConfig(cfg));
ipcMain.handle('print:test', async () =>
  await printReceipt(
    [{ name: 'Test Item', company: 'Test Co', sqty: 1, sale_price: 100 }],
    100
  )
);
// ===================== END PRINTING =====================

ipcMain.handle("dialog:openFile", async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ["openFile"]
  });
  if (canceled) return null;
  return filePaths[0]; // absolute file path
});
ipcMain.handle("db:updateItemImage", async (_e, obj) => await updateItemImage(obj));

ipcMain.handle("api:deleteImg", async (_e, imgPath) => {
  try {
    if (!imgPath) return "no image";
    const p = String(imgPath).replace(/^file:\/\/\//i, "");
    // safety: only delete inside the folder where saveImg stores images
    const imgDir = path.resolve(app.getPath('userData'), 'images');
    if (!path.resolve(p).startsWith(imgDir + path.sep)) return "blocked";
    await fs.unlink(p); // fs here is already fs.promises
    return "deleted";
  } catch (err) {
    console.error("deleteImg error:", err.message);
    return "failed";
  }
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