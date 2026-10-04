import React from 'react'
import home from '../assets/home.png'
import shop from '../assets/shop.png'
import edit from '../assets/edit.png'
import add from '../assets/add.png'
import Shop from './pages/Shop'
import Home from './pages/Home'
import Update from './pages/Update'
import LinkerPage from './pages/linkerPage'

function TabNav({active,setActive,setPage}) {
  return (
    <div className='tabnav'>
      <div className="navIcons">
        <img src={home} style={active==0?{border:"2px solid #000"}:{border:"none"}} onClick={()=>{setActive(0);
          setPage(<Home/>);
        }}/>
        <img src={shop} style={active==1?{border:"2px solid #000"}:{border:"none"}} onClick={()=>{setActive(1);
         setPage(<Shop/>); 
        }}/>
        <img src={edit} style={active==2?{border:"2px solid #000"}:{border:"none"}} onClick={()=>{setActive(2);
          setPage(<Update/>);
        }}/>
        <img src={add} style={active==3?{border:"2px solid #000"}:{border:"none"}} onClick={()=>{setActive(3);
          setPage(<LinkerPage/>);
        }}/>
      </div>
    </div>
  )
}

export default TabNav
