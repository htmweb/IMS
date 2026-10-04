import { useEffect, useState } from "react";
import Item from "./item";

export default function Cart({items,checkout,reset,total,setTotal}){
   
    const getTotal = (price)=>{
        setTotal(p=>p+price);
    }

    return (
        <div className="cart" >
             
           <div className="no-data" style={total==0?{display:"flex"}:{display:"none"}}>
                <p>No items in the bill</p>
            </div>

            <div className="item-con">
                
             {items.map((item)=>{
              return (<Item qcount={(c)=>item.sqty=c} max={item.qty} title={item.title} price={item.sale_price} settotal={getTotal}/>);
            })}
            </div>

            <div className="bottom">
                <div className="total-con">
                <h3>Total: <span className="total"> Rs.{total}</span></h3>
            </div>
            
            <button className="checkout" onClick={()=>checkout(total)}>Checkout</button>
            <button className="reset" onClick={()=>{
                reset();
                setTotal(0);
            }}>Reset</button>
            </div>
            
        </div>
    );
}