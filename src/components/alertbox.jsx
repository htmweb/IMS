import React, { useEffect, useState } from 'react'

function AlertBox({msg,setModal}) {
  useEffect(()=>{
    const timer = setTimeout(()=>
        setModal()
    ,1000);
    return () => {clearTimeout(timer);}
  },[])  
  return (
    <div className='alertbox'>
      <p>{msg}</p>
    </div>
  )
}

export default AlertBox;
