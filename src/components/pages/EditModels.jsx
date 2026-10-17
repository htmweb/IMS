import React, { useEffect, useRef, useState } from 'react'
import AlertBox from '../alertbox';

function EditModels() {
  const [comps,setComps] = useState([]);
  const [cats,setCats] = useState([]);
  const [modal,setModal] = useState(false);
  const [msg,setMsg] = useState("");
  const [selectedDelCom,setSelectedDelCom] = useState();
  const [confirm,setConfirm] = useState(null);
  const compRef = useRef();
  const selectCom = useRef();
  const catRef = useRef();
  const delCat = useRef();
  const delCom = useRef();
  const delSelectCom = useRef();


  useEffect(()=>{
    start();
  },[modal]);
  async function start() {
    let id = await getCompanies();
    let cats = await window.db.getCats({id});
    setCats(cats);
  }
  async function getCats() {
    let id = delCom.current.value;
    let cats = await window.db.getCats({id});
    setCats(cats);
  }
  async function getCompanies() {
    let comps = await window.db.getCompanies();
    setComps(comps);
    setSelectedDelCom(comps[0].name);
    return comps[0].id;
  }
  async function addComp() {
    let val = compRef.current.value;
    if(val!=""){
      let res = await window.db.addComp(val);
      if(res){
        compRef.current.value = "";
        setMsg("Company added");
        setModal(true);
      }
      
      
    }
    
  }
  async function deleteCat() {
    let catName = delCat.current.value;
    let comId = delCom.current.value;
    let comName = comps.find(i=>i.id==comId).name;
    console.log(catName,comName);
    if(catName != "Please add a Category" && comName != "Please add a Company"){
      let res = await window.db.deleteCat({catName:catName,comId:Number(comId),comName:comName});
      console.log({catName:catName,comId:Number(comId),comName:comName})
      if(res == "deleted"){
        setMsg("Category and related items deleted.");
        setModal(true);
      }
    }
    
  }
  async function deleteCom() {
    let name = delSelectCom.current.value;
    let id = comps.find(i=>i.name==name).id;
    let res = await window.db.delCom({id:id,name:name});
      if(res == "deleted"){
        setMsg("Company,related categories and all related items deleted.");
        setModal(true);
      }
  }
  // Delete buttons only open the confirmation popup; the real delete runs when the user confirms
  function askDeleteCat() {
    if(comps.length==0 || cats.length==0) return;
    let comId = delCom.current.value;
    let comName = comps.find(i=>i.id==comId).name;
    setConfirm({type:"cat",name:delCat.current.value,comName:comName});
  }
  function askDeleteCom() {
    if(comps.length==0) return;
    setConfirm({type:"com",name:delSelectCom.current.value});
  }
  async function addCat() {
    let comName = selectCom.current.value;
    let catName = catRef.current.value;
    console.log(comName)
    let res = await window.db.addCat({cat:catName,id:comName});
    if(res="added"){
      catRef.current.value="";
      setMsg("Category deleted");
      setModal(true);
    }
    
  }
  
  return (
    <div>
      <h2>Add Company</h2>
      <div className="container">
         <input type="text" className='add-input' placeholder='Company name' ref={compRef}/>
         <button className='add-btn' onClick={async()=>{await addComp()}}>Add Company</button>
      </div>
      <h2>Add Category</h2>
      <div className="container">
        <select className='add-selector' name="company" ref={selectCom}>
          
          {
            comps != 0 ?
            comps.map((item,index)=>{
              return <option key={index} value={item.id}>{item.name}</option>
            }) : <option key={"comerr"} value={null}>Please add a Company</option>
          }
          
        </select>
         <input type="text" ref={catRef} className='add-input' placeholder='Category name'/>
         <button className='add-btn' onClick={async()=>{
          await addCat();
         }}>Add Category</button>
      </div>
      <h2>Delete Category</h2>
       <div className="container">
        <p className="warn">This action will delete all items related to the category.</p>
         <select className='add-selector' value={selectedDelCom} name="company" ref={delCom} onChange={(e)=>{getCats();setSelectedDelCom(e.target.value)}}>
          
          {
            comps != 0 ?
            comps.map((item,index)=>{
              return <option key={index} value={item.id}>{item.name}</option>
            }) : <option key={"comerr"} value={null}>Please add a Company</option>
          }
          
        </select>
        <select className='add-selector' name="company" ref={delCat}>
          
          {
            cats != 0 ?
            cats.map((item,index)=>{
              return <option key={index} value={item.name}>{item.name}</option>
            }) : <option key={"comerr"} value={null}>Please add a Category</option>
          }
          
        </select>
        <button  className='add-btn' onClick={async()=>{
         askDeleteCat();
        }} style={{
          backgroundColor:"red"
        }}>Delete Category</button>
       </div>

       <h2>Delete Company</h2>
       <div className="container">
        <p className="warn">This action will delete all categories and all items related to the company.</p>
        <select className='add-selector' name="company" ref={delSelectCom}>
          
          {
            comps != 0 ?
            comps.map((item,index)=>{
              return <option key={index} value={item.name}>{item.name}</option>
            }) : <option key={"comerr"} value={null}>Please add a Company</option>
          }
          
        </select>
        <button style={{
          backgroundColor:"red"
        }} className='add-btn' onClick={async()=>{
          askDeleteCom();
         }}>Delete Company</button>
       </div>
       {confirm && (
        <div className="popup-fix" style={{display:"block"}}>
          <div className="popup">
            <h2>{confirm.type=="cat" ? "Delete Category" : "Delete Company"}</h2>
            <h4>Name: {confirm.name}</h4>
            {confirm.type=="cat" && <h4>Company: {confirm.comName}</h4>}
            <h3>{confirm.type=="cat" ? "Are you sure to delete this category and all its items?" : "Are you sure to delete this company, its categories and all its items?"}</h3>
            <button className='popup-up' onClick={async()=>{
              const type = confirm.type;
              setConfirm(null);
              if(type=="cat") await deleteCat();
              else await deleteCom();
            }}>Delete</button>
            <button className='popup-close' onClick={()=>{
              setConfirm(null);
            }}>Cancel</button>
          </div>
        </div>
       )}
       {
     modal && <AlertBox setModal={()=>{setModal(null)}} msg={msg}/> 
     }
     
    </div>
  )
}

export default EditModels
