import Item from "./item";

export default function Cart({items,checkout,reset,total,onAdd,onRemove,printing}){

    return (
        <div className="cart" >

           <div className="no-data" style={items.length==0?{display:"flex"}:{display:"none"}}>
                <p>No items in the bill</p>
            </div>

            <div className="item-con">

             {items.map((item)=>{
              return (<Item key={item.id} count={item.sqty} max={item.qty} unit={item.unit} title={item.title} price={item.sale_price} comp={item.company} onIncrease={()=>onAdd(item)} onDecrease={()=>onRemove(item)}/>);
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
