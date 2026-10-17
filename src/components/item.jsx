import React from 'react'
import { hasUnit, stepOf } from './unitUtils'

// quantity now comes from the bill (items[].sqty) so the keyboard and the buttons stay in sync
function Item({itemId,max,title,price,count,unit,comp,onIncrease,onDecrease,onUnitChange}) {
  const increase = ()=>{
    if(max == null || count<max){
        onIncrease();
    }
  }
  const decrease = ()=>{
    if(count>stepOf(unit)){
        onDecrease();
    }
  }
  // m / ft items can be switched between the two units (unit is the unit shown in the bill)
  const changeUnit = (u)=>{
    if(u !== unit) onUnitChange(u);
  }
  return (
    <div className="item">
         <p>{title} <span className='comp'>[{comp}]</span></p>
         
        <div className="sec">
            <p>Rs.{price}</p>
            <div className="shifter">
                <button onClick={decrease}>-</button>
                <p>{count}{hasUnit(unit) ? ` ${unit}` : ''}</p>
                <button onClick={increase}>+</button>
            </div>
        </div>

        {hasUnit(unit) && (
          <div className="unit-toggle" style={{display:"flex",gap:"6px",paddingTop:"6px"}}>
            {['m','ft'].map(u=>{
              const on = unit === u;
              return (
                <label key={u} style={{
                  position:"relative", cursor:"pointer", userSelect:"none",
                  padding:"4px 18px", borderRadius:"6px", fontSize:"14px",
                  backgroundColor: on ? '#0d47a1' : '#e2eeff',
                  color: on ? '#ffffff' : '#000000'
                }}>
                  <input type="radio" name={"unit-"+itemId} value={u} checked={on} onChange={()=>changeUnit(u)} style={{position:"absolute",opacity:0,pointerEvents:"none"}}/>{u}
                </label>
              );
            })}
          </div>
        )}
    </div>
  )
}

export default Item;
