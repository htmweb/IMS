import React, { useState } from 'react'
import Add from './Add';
import EditModels from './EditModels';

function LinkerPage() {
  const [active,setActive] = useState(0);

  return (
    <div className='home'>
     <div className="btnwrap">
      <button className='tabBtn' onClick={()=>{setActive(0)}} style={
        active == 0 ? {color:"#fff",backgroundColor:"#0d47a1"} : {color:"#0d47a1",backgroundColor:"#fff"}
      }>Add Item</button>
      <button className='tabBtn' style={
        active == 1 ? {color:"#fff",backgroundColor:"#0d47a1"} : {color:"#0d47a1",backgroundColor:"#fff"}
      } onClick={()=>{setActive(1)}}>Manage Models</button>
     </div>
      {
        active == 0 ? <Add/> : <EditModels/>
      }
    </div>
  )
}

export default LinkerPage;
