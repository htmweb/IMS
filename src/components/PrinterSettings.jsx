import { useEffect, useState } from 'react';

export default function PrinterSettings({ onClose }) {
  const [printers, setPrinters] = useState([]);
  const [cfg, setCfg] = useState({ printerName: '', paperWidth: 80, shopName: '', address: '', phone: '', footer: '' });

  useEffect(() => {
    (async () => {
      const [list, saved] = await Promise.all([
        window.api.listPrinters(),
        window.api.getPrinterConfig(),
      ]);
      setPrinters(list);
      setCfg({
        ...saved,
        // preselect: saved printer, else the Windows default, else the first one
        printerName: saved.printerName || list.find(p => p.isDefault)?.name || list[0]?.name || '',
      });
    })();
  }, []);

  const save = async () => {
    await window.api.savePrinterConfig({
  printerName: cfg.printerName,
  paperWidth: Number(cfg.paperWidth),
  shopName: cfg.shopName,
  address: cfg.address,
  phone: cfg.phone,
  footer: cfg.footer,
});
  };

  const onSave = async () => {
    await save();
    onClose();
  };

  const onTest = async () => {
    try {
      await save(); // the test print uses the saved settings, so save first
      await window.api.testPrint();
    } catch (e) {
      alert('Print failed: ' + e.message);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'grid', placeItems: 'center', zIndex: 1000 }}>
      <div style={{ background: '#fff', padding: 20, borderRadius: 8, display: 'grid', gap: 10, minWidth: 320 }}>
        <h3>Printer settings</h3>

        <select value={cfg.printerName} onChange={e => setCfg({ ...cfg, printerName: e.target.value })}>
          {printers.map(p => (
            <option key={p.name} value={p.name}>{p.name}{p.isDefault ? ' (default)' : ''}</option>
          ))}
        </select>

        <select value={cfg.paperWidth} onChange={e => setCfg({ ...cfg, paperWidth: e.target.value })}>
          <option value={58}>58 mm</option>
          <option value={80}>80 mm</option>
        </select>

        <input placeholder="Shop name" value={cfg.shopName} onChange={e => setCfg({ ...cfg, shopName: e.target.value })} />
        <input placeholder="Address" value={cfg.address || ''} onChange={e => setCfg({ ...cfg, address: e.target.value })} />
        <input placeholder="Phone" value={cfg.phone || ''} onChange={e => setCfg({ ...cfg, phone: e.target.value })} />
        <input placeholder="Footer message" value={cfg.footer || ''} onChange={e => setCfg({ ...cfg, footer: e.target.value })} />

        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onSave}>Save</button>
          <button onClick={onTest}>Test print</button>
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}