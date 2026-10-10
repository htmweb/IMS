import Cart from '../Cart'
import { useEffect, useRef, useState } from 'react'
import Loader from '../loading'
import AlertBox from '../alertbox'



function Shop() {
  const [activeTab, setActiveTab] = useState(0);

  const [category, setCategory] = useState([]);
  const [selectedChip, setSelectedChip] = useState(0);
  const [items,setItems] = useState([]);
  // total is derived from the items so it can never go out of sync with quantities
  const total = items.reduce((sum,i)=> sum + i.sale_price * (i.sqty ?? 1), 0);
  const [modal,setModal] = useState(false);
  const [msg,setMsg] = useState("");
  const [products,setProducts] = useState([]);
  const [loading,setLoading] = useState(false);
  const [coms,setComs] = useState([]);
  const selectedItem = useRef(0);
  const itemsConRef = useRef(null); // used to measure columns for up/down arrow navigation
  const [selectedItemState,setSelectedItem] = useState(0);
  const [search, setSearch] = useState("");
  

  const [printing,setPrinting] = useState(false); //for printing machine
  const checkingOut = useRef(false); // blocks a second checkout (button or Enter key) while one is running

  useEffect(() => {
    setSearch("");
    // reset selection when the list changes (tab / category)
    selectedItem.current = 0;
    setSelectedItem(0);
    setLoading(true);
    start();
    setLoading(false);
  }, [selectedChip,activeTab]);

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


  const filteredProducts = products.filter(p =>
  (p.title ?? "").toLowerCase().includes(search.trim().toLowerCase())
  );


 const handleCheckout = async (e) => {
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
      return;
    }
    else if(e.key === 'Escape'){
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


 async function start() {
    let obj = await loadComsCats();
    await loadItems(obj);
 } 
  async function loadComsCats() {
    let coms = await window.db.getCompanies();
    let id = coms[activeTab].id;
    let cats = await window.db.getCats({id});
    console.log(cats)
    setCategory(cats);
    setComs(coms);
    return ({cat:cats.length==0?null : cats[selectedChip].name,com:coms[activeTab].name});
  }
 

  async function loadItems(obj) {
    let items = await window.db.getShopItems(obj);
    setProducts(items);
    
  }
  function handleTabChange(i) {
    setActiveTab(i);
    
    setSelectedChip(0);
  }

  async function checkout(){
  if(checkingOut.current) return;   // a checkout is already in progress
  if(items.length==0) return;

  checkingOut.current = true;
  setPrinting(true);
  try{
    let printed = true;

    try{
      await window.api.printBill({items,total});
    }catch(e){
      printed = false;
      console.log(e);
      // no printer saved yet: open the settings modal in App
      if (String(e.message).includes('PRINTER_NOT_CONFIGURED')) {
        window.dispatchEvent(new Event('open-printer-settings'));
      }
    }

    // the sale is saved even if printing failed, so a printer problem never loses a sale
    let res = await window.db.addBill(items);
    reset();
    loadItems({cat:category[selectedChip].name,com:coms[activeTab].name});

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
  function addItem(item){
    if(!item) return;
    setItems(prev=>{
      const found = prev.find(i=>i.id==item.id);
      if(!found) return [...prev,{...item, sqty:1}];
      if(found.qty != null && found.sqty >= found.qty) return prev; // no more stock
      return prev.map(i=> i.id==item.id ? {...i, sqty:i.sqty+1} : i);
    });
  }

  // remove one quantity; when it reaches 0 the item is removed from the bill
  function removeOne(item){
    if(!item) return;
    setItems(prev=>{
      const found = prev.find(i=>i.id==item.id);
      if(!found) return prev;
      if(found.sqty <= 1) return prev.filter(i=>i.id!=item.id);
      return prev.map(i=> i.id==item.id ? {...i, sqty:i.sqty-1} : i);
    });
  }

  return ( loading ? <Loader/> :
    <div className='shop'>
      <h2>Shop</h2>
      <div className='tabButton'>
        {coms.map((i)=>{
          return <button key={i.id ?? i.name} style={ activeTab == coms.indexOf(i) ? {
          backgroundColor: '#0d47a1',color: '#ffffffff'} : {backgroundColor: '#e2eeff',color: '#000000'}}
          onClick={()=>handleTabChange(coms.indexOf(i))}>{i.name}</button>
        })}
        
       
      </div>

      <div className="chips">
        {category.map((item, index) => (
          <button key={item.id ?? item.name} style={
            selectedChip == index ? {border: "2px solid #0d47a1"} : {border:"none"}
          } onClick={()=>setSelectedChip(index)}>{item.name}</button>
        ))}
      </div>

    <input
        className="search-bar"
        type="text"
        placeholder="Search items"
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
      
      <Cart total={total} printing={printing} items={items} checkout={checkout} reset={reset} onAdd={addItem} onRemove={removeOne}/>
      {
     modal && <AlertBox setModal={()=>{setModal(null)}} msg={msg}/> 
     }
    </div>
  )
}

export default Shop
