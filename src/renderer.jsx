import { createRoot } from 'react-dom/client';
import Cart from './components/Cart';
import TabNav from './components/tabNav';
import Nav from './components/nav';
import Wrapper from './components/wrapper';
import Shop from './components/pages/Shop';
import PrinterSettings from './components/PrinterSettings';
import { useState, useEffect } from 'react';

function App(){
    const [active,setActive] = useState(1);
    const [page,setPage] = useState(<Shop/>);
    const [showPrinter,setShowPrinter] = useState(false);

    // lets any component open the settings, e.g. when printing fails
    useEffect(() => {
      const open = () => setShowPrinter(true);
      window.addEventListener('open-printer-settings', open);
      return () => window.removeEventListener('open-printer-settings', open);
    }, []);

    return <>
    <Nav/>

    <TabNav active={active} setActive={setActive} setPage={setPage}/>
    <Wrapper page={page}/>

    <button
      onClick={() => setShowPrinter(true)}
      style={{ position: 'fixed', bottom: 12, right: 12, zIndex: 900 }}
    >⚙ Printer</button>
    {showPrinter && <PrinterSettings onClose={() => setShowPrinter(false)} />}
    </>;
}

// Render your React component instead
const root = createRoot(document.getElementById('app'));
root.render(<App />);



import './index.css';
import './home.css';
import './update.css';


