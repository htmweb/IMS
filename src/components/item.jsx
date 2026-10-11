import React from 'react'

// quantity now comes from the bill (items[].sqty) so the keyboard and the buttons stay in sync
function Item({max,title,price,count,comp,onIncrease,onDecrease}) {
  const increase = ()=>{
    if(max == null || count<max){
        onIncrease();
    }
  }
  const decrease = ()=>{
    if(count>1){
        onDecrease();
    }
  }
  return (
    <div className="item">
         <p>{title} <span className='comp'>[{comp}]</span></p>
         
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
