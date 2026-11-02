import React, { useEffect, useRef, useState } from 'react'
import AlertBox from '../alertbox';

// lower-case and drop everything except letters/numbers (spaces, dashes, dots...) so
// "Coca-Cola", "coca cola" and "COCACOLA" all become "cocacola"
const normalize = (text) =>
  String(text ?? "").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");

// returns the unit text, or "" when the item has no real unit
const getUnit = (unit) => {
  const u = String(unit ?? "").trim();
  return !u || ["none", "any", "n/a", "-"].includes(u.toLowerCase()) ? "" : u;
};

// turns the saved img value into something <img> can load
const getImgSrc = (img) => {
  const p = String(img ?? "").trim();
  if (!p) return "";
  if (/^(https?:|data:|file:|blob:)/i.test(p)) return p;
  return "file:///" + p.replace(/\\/g, "/");
};

function Update() {
  const [activeTab, setActiveTab] = useState(0); 
  const comp = ['akra','laxapana','other'];
  const akraCat = ['LED Bulbs', 'Solar Lights', 'Flood Lights', 'Panel Lights', 'Down Lights','Lawn Lights','Street Lights','Tube Lights','Batteries'];
  const laxapanaCat = ['LED Bulbs'];
  const otherCat = ['All'];

  const [category, setCategory] = useState(akraCat);
  const [selectedChip, setSelectedChip] = useState(0);

  const [popup,setPopup] = useState(false);
  const [popupDel,setPopupDel] = useState(false);
  const [popupImg,setPopupImg] = useState(false);
  const [imgFailed,setImgFailed] = useState(false);
  const [popupData,setPopupData] = useState({});
  const [items,setItems] = useState([]);
  const [modal,setModal] = useState(false);
  const [msg,setMsg] = useState("");
  const [coms,setComs] = useState([]);
  const [search,setSearch] = useState("");

  const qtyRef = useRef(0);
  const priceRef = useRef(0);
  const sale_priceRef = useRef(0);
  const titleRef = useRef("");
  


  useEffect(() => {  
    start();
    setPopupData([]);
    setSearch("");
    
  }, [selectedChip,activeTab]);
  async function start() {
    let obj = await loadComsCats();
    if(!obj){
      setItems([]);
      return;
    }
    let rows = await window.db.getItems(obj);
    setItems(rows);
 } 
  async function loadComsCats() {
    let coms = await window.db.getCompanies();
    let id = coms[activeTab].id;
    let cats = await window.db.getCats({id});
    setCategory(cats);
    setComs(coms);
    if(cats.length === 0){
      return null;
    }
    
    return ({cat:cats[selectedChip].name,com:coms[activeTab].name});
  }
  async function getItems() {
    let rows = await window.db.getItems({cat:category[selectedChip].name,com:coms[activeTab].name});
    setItems(rows);
  }

   function handleTabChange(i) {
    setActiveTab(i);
    setSelectedChip(0);
  }

  function handleUpdate(item){
    setPopupData(item);
    if(popupData){
      setPopup(true);
    } 
  }

  function handleImage(item){
    setPopupData(item);
    setImgFailed(false);
    setPopupImg(true);
  }

  async function updateImageOnly(){
    let saved = "";
    try {
      const r = await window.api.selectFile();
      const p = typeof r === "string" ? r : (r?.filePaths?.[0] ?? r?.filePath);
      if(!p) return; // user cancelled the dialog

      const oldImg = popupData.img;
      saved = await window.api.saveImg(p);
      const res = await window.db.updateItemImage({id:popupData.id,img:saved});

      if(res === "image updated"){
        // DB points at the new image now, so the old file can go
        if(oldImg) await window.api.deleteImg(oldImg);
        setPopupData({...popupData,img:saved});
        setImgFailed(false);
        await getItems();
      }
    } catch (err) {
      console.error("updateImageOnly error:", err);
      // DB update failed, so remove the newly saved copy and keep the old image
      if(saved) await window.api.deleteImg(saved);
      setMsg("Could not update the image");
      setModal(true);
    }
  }

  function handleDelete(item){
    setPopupData(item);
    setPopupDel(true);
  }

  async function itemDelete() {
    let res = await window.db.deleteItem(popupData.id);
    setMsg(res);
    setModal(true);
    setPopupDel(false);
    await getItems();
  }

  async function itemUpdate(item) {
    const newTitle = titleRef.current.value.trim();
    if(!newTitle){
      setMsg("Item name cannot be empty");
      setModal(true);
      return;
    }
    const itemObj =  {id:item.id,title:newTitle,price:priceRef.current.value,sale_price:sale_priceRef.current.value,qty:qtyRef.current.value};
    console.log(itemObj);
    let res = await window.db.updateItem(itemObj);
    if(res=="updated"){
      setPopup(false);
    }
    setPopupData([]);
    setMsg("Item Updated");
    setModal(true);
    await getItems();
  }

  // same search as the Shop page: every word typed must be found somewhere in the item name + company + category.
  // case, spaces/symbols and the order of the words are ignored.
  const terms = search.split(/\s+/).map(normalize).filter(Boolean);
  const filteredItems = items
    .filter((item) => {
      const haystack = normalize(`${item.title ?? ""} ${item.company ?? ""} ${item.category ?? ""}`);
      return terms.every(t => haystack.includes(t));
    })
    .sort((a, b) => {
      const qa = parseFloat(a.qty);
      const qb = parseFloat(b.qty);
      // items with a missing/non-numeric qty go to the bottom
      if (isNaN(qa) && isNaN(qb)) return 0;
      if (isNaN(qa)) return 1;
      if (isNaN(qb)) return -1;
      return qa - qb;
    });

  return (
    <> 
    <div className="popup-fix" style={
      popup ? {display:"block"} : {display:"none"}
    }>
      <div className="popup">
       <h2>Update Item</h2>
        <label htmlFor="title">Name: </label>
       <input key={popupData.id+"title"} type="text" id='title' ref={titleRef} defaultValue={popupData.title}/>
        <label htmlFor="qty">
          Available QTY{getUnit(popupData.unit) ? ` (${getUnit(popupData.unit)})` : ""}:{" "}
        </label>
       <div style={{display:"flex", alignItems:"center", gap:"8px"}}>
         <input key={popupData.id} type="number" step="any" id='qty' ref={qtyRef} defaultValue={popupData.qty}/>
         {getUnit(popupData.unit) && <span>{getUnit(popupData.unit)}</span>}
       </div>
        <label htmlFor="price">Price: </label>
       <input key={popupData.id+"price"} type="number" id='price' ref={priceRef} defaultValue={popupData.price}/>
        <label htmlFor="sale_price">Sale price: </label>
       <input key={popupData.id+"sprice"} type="number" id='sale_price' ref={sale_priceRef} defaultValue={popupData.sale_price}/>
       <button className='popup-up' onClick={
        async()=>{
          await itemUpdate(popupData);
        }
       }>Update</button>
       <button className='popup-close' onClick={()=>{
        setPopup(false);
        setPopupData([]);
       }}>Cancel</button>
    </div>
    </div>

    <div className="popup-fix" style={
      popupImg ? {display:"block"} : {display:"none"}
    }>
      <div className="popup">
       <h2>{popupData.title}</h2>
       {getImgSrc(popupData.img) && !imgFailed ? (
         <img
           src={getImgSrc(popupData.img)}
           alt={popupData.title}
           style={{maxWidth:"100%", maxHeight:"60vh", objectFit:"contain", display:"block", margin:"0 auto 12px"}}
           onError={()=>setImgFailed(true)}
         />
       ) : (
         <p style={{textAlign:"center"}}>No image available for this item</p>
       )}
       <button className='popup-up' onClick={updateImageOnly}>
        {getImgSrc(popupData.img) ? "Change Image" : "Add Image"}
       </button>
       <button className='popup-close' onClick={()=>{
        setPopupImg(false);
        setPopupData([]);
       }}>Close</button>
    </div>
    </div>

     <div className="popup-fix" style={
      popupDel ? {display:"block"} : {display:"none"}
    }>
      <div className="popup">
       <h2>Delete Item</h2>
       <h4>Name: {popupData.title}</h4>
       <h3>Are you sure to delete this item?</h3>
       <button className='popup-up' onClick={async()=>{
        await itemDelete();
       }}>Delete</button>
       <button className='popup-close' onClick={()=>{
        setPopupDel(false);
       }}>Close</button>
    </div>
    </div>

      <div className='home'>
       <h2>Inventory Management</h2>
       <div className="container">
        <div className='tabButton'>
          {
            coms.map((item,index)=>{
              return  <button key={item.id ?? index} style={activeTab == index ? {
             backgroundColor: '#0d47a1',color: '#ffffffff'} : {backgroundColor: '#e2eeff',color: '#000000'}}
             onClick={()=>handleTabChange(index)}>{item.name}</button>
            })
          }
       
        
      </div>

      <div className="chips">
        {category.map((item, index) => (
          <button key={item.id ?? index} style={
            selectedChip == index ? {border: "2px solid #0d47a1"} : {border:"none"}
          } onClick={()=>setSelectedChip(index)}>{item.name}</button>
        ))}
      </div>

      <div className="search-box">
        <input
          type="text"
          className="search-bar"
          placeholder="Search items..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        
      </div>
        
        <table className='edit-table'>
          <thead>
            <tr>
          <th>Item Name</th>
          <th>Available QTY</th>
          <th>Price</th>
          <th>Sale Price</th>
          <th>Actions</th>
          </tr>
          </thead>
          <tbody>
          {
            filteredItems.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", padding: "16px" }}>
                  No items found
                </td>
              </tr>
            ) : (
              filteredItems.map((item)=>{
                return <tr key={item.id}>
                  <td style={{cursor:"pointer"}} onClick={()=>handleImage(item)}>{item.title}</td>
                  <td className='available'>{item.qty}{getUnit(item.unit) ? ` ${getUnit(item.unit)}` : ""}</td>
                  <td>Rs. {item.price}</td>
                  <td>Rs. {item.sale_price}</td>
                  <td>
                    <button className='up-btn' onClick={()=>{
                      handleUpdate(item);
                    }}>Update</button>
                    <button className='del-btn' onClick={()=>{
                      handleDelete(item);
                    }}>Delete</button>
                  </td>
                </tr>
              })
            )
          }
          </tbody>
        </table>
       </div>
     </div>

     {
     modal && <AlertBox setModal={()=>{setModal(null)}} msg={msg}/> 
     }
     </>
  )
}

export default Update
