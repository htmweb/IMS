import React, { useEffect, useState } from 'react'
import MonthSelect from '../monthSelect';

function Home() {
  let monthInit = (new Date().getMonth()+1).toString().padStart(2,"0");
  

  const [today,setToday] = useState({income:0,profit:0});
  const [monthV,setMonthV] = useState({income:0,profit:0});
  const [month,setMonth] = useState(monthInit);
  const [rows,setRows] = useState({});
  const [reportData,setReportData] = useState({});
  const [pages,setPages] = useState(0);
  const [currentPage,setCurrentPage] = useState(0);
  const [day,setDay] = useState("");   // "" = whole month, otherwise "YYYY-MM-DD"

  useEffect(()=>{
    getPages();
    fetchrows(month,0);
    getTotal();
    getReportData();
  },[month, day]);

  async function getReportData() {
    const time = new Date();
    const dateMonth = `${time.getFullYear().toString()}-${month}`;
    const data = day
      ? await window.db.getTotalDay(day)
      : await window.db.getTotal(dateMonth);
    const income = data.income ?? 0;
    const cost = data.cost ?? 0;
    setReportData({income: income, profit: income - cost});
  }
  async function getPages() {
    setCurrentPage(0);
    const time = new Date();
    const dateMonth = day || `${time.getFullYear().toString()}-${month}`;
    const data = await window.db.getPages(dateMonth);
    const count = Math.ceil(data.pages/10);
    setPages(count);
    
  }

  async function getTotal() {
    const time = new Date();
    const dateMonth = `${time.getFullYear().toString()}-${(time.getMonth()+1).toString().padStart(2,'0')}`;
    const day = ""+dateMonth+"-"+time.getDate().toString().padStart(2,"0")+"";
    const todayTotal = await window.db.getTotalDay(day);
    const monthTotal = await window.db.getTotal(dateMonth);

    if(todayTotal.income == null){
      todayTotal.income = 0;
    }
    if(todayTotal.cost == null){
      todayTotal.cost = 0;
    }
    if(monthTotal.income == null){
      monthTotal.income = 0;
    }
    if(monthTotal.cost == null){
      monthTotal.cost = 0;
    }
    setToday({income:todayTotal.income,profit:todayTotal.income - todayTotal.cost});
    setMonthV({income:monthTotal.income,profit:monthTotal.income - monthTotal.cost});
  }

  async function fetchrows(val,ft){
    const time = new Date();
    const d = day || `${time.getFullYear().toString()}-${val.toString().padStart(2,'0')}`;
    const rows = await window.db.getSale(d,ft);
    const itemsObj = {};
    rows.forEach(item => {
      if(!itemsObj[item.sale_id]) itemsObj[item.sale_id] = [];
      itemsObj[item.sale_id].push(item);
    });
    setRows(itemsObj);
  }
  
  function handleDay(e){
    const v = e.target.value;      // "YYYY-MM-DD" or ""
    setDay(v);
    if(v) setMonth(v.slice(5,7));  // keep the month dropdown in sync with the chosen day
  }
  function changeMonth(m){
    setDay("");                    // picking a month goes back to the month view
    setMonth(m);
  }

  async function handlePages(page) {
    const offset = page*10;
    setCurrentPage(page);
    fetchrows(month,offset)
  }

  async function handleDelete(saleId) {
    if (!window.confirm(`Delete sale ${saleId}? This cannot be undone.`)) return;
    await window.db.deleteSale(saleId);
    // refresh without resetting the current page
    fetchrows(month, currentPage * 10);
    getTotal();
    getReportData();
  }

  return (
      <div className="home">
        <div className="head-box">
        <p className='income-txt'>Today Sale : <span className="inc-val">Rs {today.income}</span></p>
        <p className='income-txt'>Today Profit : <span className="inc-val"> Rs {today.profit}</span></p>
      </div>

      <div className="head-box">
        <p className='income-txt'>This Month Sale : <span className="inc-val">Rs {monthV.income}</span></p>
        <p className='income-txt'>This Month Profit : <span className="inc-val"> Rs {monthV.profit}</span></p>
      </div>

      <h2 className='report-txt'>Report</h2>
      <p className='month-txt'>Month : <MonthSelect month={month} setMonth={changeMonth} fetchrows={fetchrows}/>
        &nbsp; Day : <input type="date" className='month-btn day-input' value={day} onChange={handleDay}
          min={`${new Date().getFullYear()}-01-01`} max={`${new Date().getFullYear()}-12-31`} />
        {day && <button className='month-btn' onClick={()=>setDay("")}>Clear</button>}
        </p>
         {(Object.keys(rows).length === 0) ? <div className='emp'>No Sales</div> : 
        <>
         <p className='income-stxt'>Income in selected {day ? 'day' : 'month'} :<span className="inc-val"> Rs. {reportData.income}</span></p>
         <p className='income-stxt'>Profit in selected {day ? 'day' : 'month'} :<span className="inc-val"> Rs. {reportData.profit}</span></p>
        <div className='page-buttons'>
        { pages !=0 ? Array.from({length:pages}).map((_,index)=>{
          
          return <button className="page" key={index} onClick={()=>handlePages(index)} style={
            currentPage == index ? {
              backgroundColor:"#0d47a1",color:"#ffffff"
            } : {backgroundColor:"#fff"} 
          }
          >
            {index+1}
          </button>
          
        }):""
        }
        </div>
        <table className='item-table'>
          <thead>
            <tr>
          <th>Item Name</th>
          <th>Quantity</th>
          <th>Price</th>
          <th>Sale Price</th>
          <th>Total Sale</th>
          <th>Sold Date Time</th>
          </tr>
          </thead>
          <tbody>
            {Object.entries(rows).map(([entry, items]) => {
              const isDeleted = items[0].is_deleted === 1;
              const bg = isDeleted ? { backgroundColor: '#ffcdd2' } : {};
              let total = 0;
              return (
                <React.Fragment key={entry}>
                  <tr className='row' style={bg}>
                    <td className='sale-id' colSpan={5}>
                      SALE_ID : {entry} {isDeleted && <b style={{ color: '#b71c1c' }}>(DELETED)</b>}
                    </td>
                    <td>
                      {!isDeleted && (
                        <button className='delete_sale_btn' onClick={() => handleDelete(entry)}>Delete</button>
                      )}
                    </td>
                  </tr>

                  {items.map((item, i) => {
                    total += item.sale_price * item.qty;
                    console.log(item);
                    return (
                      <tr key={i} style={bg}>
                        <td>{item.title} - {item.company}</td>
                        <td>{item.qty}</td>
                        <td>{item.price}</td>
                        <td>{item.sale_price}</td>
                        <td>{item.sale_price * item.qty}</td>
                        <td>{item.created_at}</td>
                      </tr>
                    );
                  })}

                  <tr style={bg}>
                    <td className='total-amount'>Total Bill</td>
                    <td></td><td></td><td></td>
                    <td className='total-bill' style={isDeleted ? { textDecoration: 'line-through' } : {}}>
                      {total}
                    </td>
                    <td></td>
                  </tr>
                  <tr>
                    <td colSpan={6} className='empty_row'>
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table></>
        }
        
      </div>
  )
}

export default Home
