import React, { useEffect, useState } from 'react'

function Item({max,title,price,settotal,qcount}) {
  const [count,setCount] = useState(1);
  useEffect(()=>{
    settotal(price);
    qcount(count);
  },[]);
  const increase = ()=>{
    if(count<max){
        setCount((c)=>(c+1));
        settotal(price);
        qcount(count+1);
    }
  }
  const decrease = ()=>{
    if(count>1){
        setCount((c)=>c-1);
        settotal(-price);
        qcount(count-1);
    }
  }
  return (
    <div className="item">
         <p>{title}</p>
        <div className="sec">
            <p>Rs.{price}</p>
            <div className="shifter">
                <button onClick={decrease}>-</button>
                <p>{count}</p>
                <button onClick={increase}>+</button>
            </div>
        </div>
    </div>
  )
}

export default Item;
