import Item from "./item";
import { shownUnit, maxInShown, baseQty, fmt, stepOf } from "./unitUtils";

export default function Cart({items,checkout,reset,total,onAdd,onRemove,onUnitChange,printing}){

    return (
        <div className="cart" >

           <div className="no-data" style={items.length==0?{display:"flex"}:{display:"none"}}>
                <p>No items in the bill</p>
            </div>

            <div className="item-con">

             {items.map((item)=>{
              return (
                <Item key={item.id} itemId={item.id} count={fmt(item.sqty)} max={fmt(maxInShown(item))} unit={shownUnit(item)} title={item.title} price={fmt(item.sale_price*baseQty(item,1))} comp={item.company} onIncrease={()=>onAdd(item, stepOf(item.unit))} onDecrease={()=>onRemove(item, stepOf(item.unit))} onUnitChange={(u)=>onUnitChange(item,u)}/>
              );
            })}
            </div>

            <div className="bottom">
                <div className="total-con">
                <h3>Total: <span className="total"> Rs.{total}</span></h3>
            </div>

            <button className="checkout" disabled={printing} onClick={()=>checkout(total)}>{printing ? "Printing..." : "Checkout"}</button>
            <button className="reset" onClick={reset}>Reset</button>
            </div>

        </div>
    );
}
