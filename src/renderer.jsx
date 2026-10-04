import { createRoot } from 'react-dom/client';
import Cart from './components/Cart';
import TabNav from './components/tabNav';
import Nav from './components/nav';
import Wrapper from './components/wrapper';
import Shop from './components/pages/Shop';
import { useState } from 'react';

function App(){
    const [active,setActive] = useState(1);
    const [page,setPage] = useState(<Shop/>);  
    
    return <>
    <Nav/>
    
    <TabNav active={active} setActive={setActive} setPage={setPage}/>
    <Wrapper page={page}/>
    </>;
}


// Render your React component instead
const root = createRoot(document.getElementById('app'));
root.render(<App />);

import './index.css';
import './home.css';
import './update.css';

