import Cart from '../Cart'
import { useEffect, useRef, useState } from 'react'
import Loader from '../loading'
import AlertBox from '../alertbox'
import { stepOf, baseQty, convert, shownUnit, hasUnit } from '../unitUtils'



// lower-case and drop everything except letters/numbers (spaces, dashes, dots...) so
// "Coca-Cola", "coca cola" and "COCACOLA" all become "cocacola"
const normalize = (text) =>
  String(text ?? "").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");

function Shop() {
  const [items,setItems] = useState([]);
  // total is derived from the items so it can never go out of sync with quantities
  const total = Number(items.reduce((sum,i)=> sum + i.sale_price * baseQty(i, i.sqty ?? 1), 0).toFixed(2));
  const [modal,setModal] = useState(false);
  const [msg,setMsg] = useState("");
  const [products,setProducts] = useState([]);
  const [loading,setLoading] = useState(false);
  const selectedItem = useRef(0);
  const itemsConRef = useRef(null); // used to measure columns for up/down arrow navigation
  const [selectedItemState,setSelectedItem] = useState(0);
  const [search, setSearch] = useState("");
  

  const [printing,setPrinting] = useState(false); //for printing machine
  const checkingOut = useRef(false); // blocks a second checkout (button or Enter key) while one is running

  // load every item from all companies and all categories once
  useEffect(() => {
    (async () => {
      setLoading(true);
      try{
        await loadAll();
      }catch(e){
        console.log(e);
      }finally{
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const listner = (e) => {checkoutHandlerRef.current(e)};
    window.addEventListener('keydown', listner);
    return () => {
      window.removeEventListener('keydown', listner);
    };
  },[]);

  useEffect(() => {
    const listner = (e) => {selectItemHandlerRef.current(e)};
    window.addEventListener('keydown', listner);
    return () => {
      window.removeEventListener('keydown', listner);
    };
  },[]);

  // keep the selected item visible while navigating with the arrow keys
  useEffect(() => {
    const el = itemsConRef.current?.children[selectedItemState];
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selectedItemState]);


  // every word typed must be found somewhere in the item name + company + category.
  // case, spaces/symbols and the order of the words are ignored.
  const terms = search.split(/\s+/).map(normalize).filter(Boolean);
  const filteredProducts = products.filter(p => {
    const haystack = normalize(`${p.title ?? ""} ${p.companyName ?? ""} ${p.categoryName ?? ""}`);
    return terms.every(t => haystack.includes(t));
  });


 const handleCheckout = async (e) => {
    // Insert: switch the last item in the bill between m and ft (does nothing for items without a unit)
    if(e.key === 'Insert'){
      e.preventDefault();
      if(!e.repeat) toggleLastUnit();
      return;
    }
    if (e.target.tagName === 'INPUT' && e.key === 'Enter') {
      e.target.blur();
      return;
    }
    if(e.key === 'Enter'){
      e.preventDefault();
      await checkout();
    }
    else if(e.key === 'Delete'){
      e.preventDefault();
      setSearch("");
      reset();
    }
    else if(e.target.tagName == 'INPUT'){
      if(e.key === 'Escape'){
        document.getElementById("shop_search").blur();
        e.preventDefault();
      }
      return;
    }
    else if(e.key === 'Alt' || e.key === 'AltGraph'){
      e.preventDefault();
      const input = document.getElementById("shop_search");
      input.focus();
    }
    else if(e.key === 'Escape'){
      document.getElementById("shop_search").blur();
      e.preventDefault();
      setSearch("");
      setItems(prev => prev.slice(0, -1));
    }

 };

 // counts how many items sit on the first row, so it works at any screen size
 function getColumns() {
  const con = itemsConRef.current;
  if (!con || con.children.length === 0) return 1;

  const children = Array.from(con.children);
  const firstTop = children[0].offsetTop;

  let cols = 0;
  for (const child of children) {
    if (child.offsetTop === firstTop) cols++;
    else break; // first item of the 2nd row reached
  }
  return cols || 1;
 }

 const handleSelect = async (e) => {
    const len = filteredProducts.length;

    // Home: jump to the search bar (skipped while typing so Home still moves the cursor inside the input)
    if (e.key === 'Home' && e.target.tagName !== 'INPUT') {
      e.preventDefault();
      const input = document.getElementById("shop_search");
      input?.focus();
      input?.select();
      return;
    }

    if (e.target.tagName === 'INPUT' || len === 0) {
      if(['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)){
        e.target.blur();
      }
    }
    if (len === 0) return;

    if(e.key === 'ArrowRight'){
      e.preventDefault();
      selectedItem.current = (selectedItem.current + 1) % len;
      setSelectedItem(selectedItem.current);
    }
    if(e.key === 'ArrowLeft'){
      e.preventDefault();
      selectedItem.current = (selectedItem.current - 1 + len) % len;
      setSelectedItem(selectedItem.current);
    }
    if(e.key === 'ArrowDown'){
      e.preventDefault();
      const cols = getColumns();
      const cur = selectedItem.current;
      const next = cur + cols;

      if(next < len){
        selectedItem.current = next;              // item directly below
      } else {
        // no item directly below: if there is a partial last row, jump to the last item
        const lastRowStart = Math.floor((len - 1) / cols) * cols;
        if(cur < lastRowStart) selectedItem.current = len - 1;
      }
      setSelectedItem(selectedItem.current);
    }
    if(e.key === 'ArrowUp'){
      e.preventDefault();
      const cols = getColumns();
      const prev = selectedItem.current - cols;
      if(prev >= 0){
        selectedItem.current = prev;              // item directly above
        setSelectedItem(prev);
      }
    }
    if(e.key === ' ' && e.target.tagName !== 'INPUT'){
      e.preventDefault();
      addItem(filteredProducts[selectedItem.current]);
    }
    if(e.key === 'Backspace' && e.target.tagName !== 'INPUT'){
      e.preventDefault();
      removeOne(filteredProducts[selectedItem.current]);
    }
 }
 const selectItemHandlerRef = useRef(handleSelect);
 selectItemHandlerRef.current = handleSelect;

 const checkoutHandlerRef = useRef(handleCheckout);
 checkoutHandlerRef.current = handleCheckout;


  // fetch the items of every category of every company and tag each item with its company + category
  async function loadAll() {
    const coms = await window.db.getCompanies();
    const lists = await Promise.all(coms.map(async (com) => {
      const cats = await window.db.getCats({id: com.id});

      if (cats.length === 0) {
        const its = await window.db.getShopItems({cat: null, com: com.name});
        return its.map(it => ({...it, companyName: com.name, categoryName: ""}));
      }

      const perCat = await Promise.all(cats.map(async (cat) => {
        const its = await window.db.getShopItems({cat: cat.name, com: com.name});
        return its.map(it => ({...it, companyName: com.name, categoryName: cat.name}));
      }));
      return perCat.flat();
    }));

    const all = lists.flat();
    setProducts(all);
    // keep the selection inside the new list
    selectedItem.current = Math.min(selectedItem.current, Math.max(all.length - 1, 0));
    setSelectedItem(selectedItem.current);
  }

  async function checkout(){
  if(checkingOut.current) return;   // a checkout is already in progress
  if(items.length==0) return;

  checkingOut.current = true;
  setPrinting(true);
  try{
    let printed = true;

    // database: always in the item's own unit, so stock and sales stay consistent
    const dbItems = items.map(i=>({...i, sqty:Number(baseQty(i).toFixed(4))}));
    // receipt: in the unit shown in the bill; the price is adjusted so qty x price = the real line total
    const printItems = items.map(i=>{
      const shown = shownUnit(i);
      const q = Number(i.sqty.toFixed(2));
      if(shown === i.unit) return {...i, sqty:q};
      return {...i, unit:shown, sqty:q, sale_price:(i.sale_price*baseQty(i))/q};
    });
    
    try{
      await window.api.printBill({items:printItems,total});
    }catch(e){
      printed = false;
      console.log(e);
      // no printer saved yet: open the settings modal in App
      if (String(e.message).includes('PRINTER_NOT_CONFIGURED')) {
        window.dispatchEvent(new Event('open-printer-settings'));
      }
    }

    // the sale is saved even if printing failed, so a printer problem never loses a sale
    let res = await window.db.addBill(dbItems);
    reset();
    await loadAll();   // refresh stock for all companies

    console.log(res);
    setMsg(printed ? "Bill Added" : "Bill saved, but printing failed. Check the printer settings.");
    setModal(true);
  }catch(e){
    console.log(e);
    setMsg("Checkout failed. Please try again.");
    setModal(true);
  }finally{
    checkingOut.current = false;
    setPrinting(false);   // always re-enable the checkout button
  }
}

  function reset(){
    setItems([]);
  }

  // add the item, or +1 quantity if it is already in the bill (capped by stock)
  function addItem(item, step = stepOf(item?.unit)){
    if(!item) return;
    setItems(prev=>{
      const found = prev.find(i=>i.id==item.id);
      if(!found) return [...prev,{...item, sqty:Math.min(step, item.qty ?? step)}];
      if(found.qty != null && baseQty(found, found.sqty + step) > found.qty + 1e-9) return prev; // no more stock
      return prev.map(i=> i.id==item.id ? {...i, sqty:i.sqty+step} : i);
    });
  }

  // remove one quantity; when it reaches 0 the item is removed from the bill
  function removeOne(item, step = stepOf(item?.unit)){
    if(!item) return;
    setItems(prev=>{
      const found = prev.find(i=>i.id==item.id);
      if(!found) return prev;
      if(found.sqty <= step) return prev.filter(i=>i.id!=item.id);
      return prev.map(i=> i.id==item.id ? {...i, sqty:i.sqty-step} : i);
    });
  }

  // switch an m/ft item between m and ft: the quantity number stays (always in 0.5 steps) and the line total changes with the unit
  function changeUnit(item,newUnit){
    setItems(prev=>prev.map(i=>{
      if(i.id!=item.id || !hasUnit(i.unit)) return i;
      if(shownUnit(i) === newUnit) return i;
      let sqty = i.sqty;
      // the same number in the new unit can be more than the stock: cap it to the stock, in 0.5 steps
      if(i.qty != null && convert(sqty, newUnit, i.unit) > i.qty + 1e-9){
        const step = stepOf(newUnit);
        sqty = Math.floor(convert(i.qty, i.unit, newUnit) / step) * step;
        if(sqty <= 0) return i;
      }
      return {...i, sqty, sunit:newUnit};
    }));
  }

  function toggleLastUnit(){
    const last = items[items.length - 1];
    if(!last || !hasUnit(last.unit)) return;
    changeUnit(last, shownUnit(last) === 'm' ? 'ft' : 'm');
  }

  return ( loading ? <Loader/> :
    <div className='shop'>
      <h2>Shop</h2>
    <input
        className="search-bar"
        id='shop_search'
        type="text"
        placeholder="Search by item, company or category"
        value={search}
        onChange={(e) => {  
          setSearch(e.target.value);
          selectedItem.current = 0;
          setSelectedItem(0);
      }}
/>

      <div className="container">
        <div className="items-con" ref={itemsConRef}>
        {!(filteredProducts.length===0)? filteredProducts.map((item,index)=>{
          const imgSrc = item.img;

          return selectedItemState == index ? 
             <div className="shop-item selected" key={index} >
          <img className='prod-img' src={imgSrc} alt="item" />
          <p className='title'>{item.title}</p>
          <p className='des'>{item.description}</p>
          <p className='price'>Rs.{item.sale_price}</p>
          <button onClick={()=>addItem(item)}>+</button>  
           </div>
           : <div className="shop-item" key={index} >
          <img className='prod-img' src={imgSrc} alt="item" />
          <p className='title'>{item.title}</p>
          <p className='des'>{item.description}</p>
          <p className='price'>Rs.{item.sale_price}</p>
          <button onClick={()=>addItem(item)}>+</button>  
        </div>;

        
        }) :  
          <div className="no-item">No Items</div>
        }
  
        </div>
      </div>
      
      <Cart total={total} printing={printing} items={items} checkout={checkout} reset={reset} onAdd={addItem} onRemove={removeOne} onUnitChange={changeUnit}/>
      {
     modal && <AlertBox setModal={()=>{setModal(null)}} msg={msg}/> 
     }
    </div>
  )
}

export default Shop
