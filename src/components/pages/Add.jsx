import React, { useEffect, useRef, useState } from 'react'
import AlertBox from '../alertbox';

function Add() {
 
  const [cat,setCat] = useState([]);
  const [coms,setComs] = useState([]);
  const [com,setCom] = useState();
  const [filePath, setFilePath] = useState("");
  const [modal,setModal] = useState(false);
  const [msg,setMsg] = useState("");
  const titleRef = useRef();
  const qtyRef = useRef();
  const priceRef = useRef();
  const spriceRef = useRef();
  const chipRef = useRef();
  const comRef = useRef();
  const unitRef = useRef();


  useEffect(()=>{
    start();
  },[]);
  async function start() {
    let fid = await getComs();
    await getCats(fid);
    setCom(coms[0]);
  }
  async function getComs() {
    let companies = await window.db.getCompanies();
    setComs(companies);
    return companies[0].id;
  }

  async function handleComp(){
    let name = comRef.current.value;
    let id = coms.find(i=>i.name==name).id;
    setCom(name);    
    console.log(name);
    await getCats(id)
  }

  async function getCats(id) {
    let cats = await window.db.getCats({id});
    setCat(cats);
    console.log(cats);
  }



  async function handleAdd() {
    if(filePath !=""){
    let path = await window.api.saveImg(filePath);
    const itemObj = {
      title : (titleRef.current.value),
      price: Number(priceRef.current.value) || 0,
      sale_price: Number(spriceRef.current.value) || 0,
      qty: Number(qtyRef.current.value) || 0,
      com : comRef.current.value,
      cat: cat[chipRef.current.value].name,
      img: path,
      unit: unitRef.current.value
    }
    let res = await window.db.insertItem(itemObj);
    console.log(typeof(itemObj.img));
    setMsg("Item Added");
    titleRef.current.value="";
    priceRef.current.value="";
    qtyRef.current.value="";
    spriceRef.current.value="";
    setFilePath("");
    setModal(true);
    }
    
  }
  return (
    <div className="home" style={{marginTop:"0"}}>
      <h2>Add Item</h2>
      <div className="container">
        <button onClick={async () => {
             const path = await window.api.selectFile();
            console.log("Selected file path:", path);
            setFilePath(path);
          }}>
          Select File
        </button>
        {(filePath !="" || filePath != null) ? "Selected File: "+filePath : ""}
        <textarea rows={3} type="text" ref={titleRef} placeholder='Item Title'/>
        <input className='add-input' ref={qtyRef} type="number" placeholder='Quantity '/>
        <select ref={unitRef} className='add-selector' name="unit" defaultValue="any">
          <option value="any">Unit: Any (no unit)</option>
          <option value="m">Unit: Meter (m)</option>
          <option value="ft">Unit: Feet (ft)</option>
        </select>
        <input className='add-input' ref={priceRef} type="number" placeholder='Price'/>
        <input className='add-input' ref={spriceRef} type="number" placeholder='Sale Price'/>
       
        <select ref={comRef} className='add-selector' name="company" onChange={async(e)=>{
          await handleComp();
          console.log(e.target.value)
        }}>
          {
            coms != 0 ?
            coms.map((item,index)=>{
              return <option key={index} value={item.name

              }>{item.name}</option>
            }) : <option key={"comerr"} value={null}>Please add a Company</option>
          }
        </select>

        <select ref={chipRef} className='add-selector' name="cat" >
          { 
          cat.length!=0 ?
            cat.map((item,index)=>{
              return <option key={index+"cat"} value={index}>{item.name}</option>
            }) : <option key={"caterr"} value={null}>Please add category</option>
          }
        </select>

        <button className='add-btn' onClick={async()=>{
         await handleAdd();
        }}>Add Item</button>
      </div>
      {
     modal && <AlertBox setModal={()=>{setModal(null)}} msg={msg}/> 
     }
    </div>
  )
}

export default Add
