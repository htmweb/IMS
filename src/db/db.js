// main/db.js
import path from "path";
import { app } from "electron";
const sqlite3 = require("C:/node_modules_global/node_modules/sqlite3").verbose();

const dbPath = path.join(app.getPath("userData"), "shop.sqlite");
let db;

export function initDatabase() {

  return new Promise((resolve,reject)=>{
    db = new sqlite3.Database(dbPath);
    db.run("PRAGMA foreign_keys = ON");
    db.serialize(() => {
      db.run(
    `CREATE TABLE IF NOT EXISTS company (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      created_at DATETIME DEFAULT (datetime('now','localtime'))
    )`,
    logErr("company")
  );
  db.run(
    `CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      des TEXT,
      price INTEGER,
      sale_price INTEGER,
      category TEXT,
      company TEXT,
      img TEXT,
      qty DOUBLE,
      isDeleted INTEGER,
      unit TEXT DEFAULT 'any'
    )`,
    logErr("items")
  );

  db.run(
    `CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER,
      price INTEGER,
      sale_price INTEGER,
      qty INTEGER,
      sale_id TEXT,
      is_deleted INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (item_id) REFERENCES items(id)
    )`,
    logErr("sales")
  );

  db.run(
    `CREATE TABLE IF NOT EXISTS cat (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      cid INTEGER,
      created_at DATETIME DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (cid) REFERENCES company(id)
    )`,
    logErr("cat")
  );

  // Migration: add the unit column to existing databases (m, ft or any).
  // On later launches the column already exists, so that error is ignored.
  db.run("ALTER TABLE items ADD COLUMN unit TEXT DEFAULT 'any'", (err) => {
    if (err && !/duplicate column/i.test(err.message)) console.error("items unit column error:", err.message);
  });
});

 resolve();
  });
  
}
function logErr(name) {
  return (err) => {
    if (err) console.error(`${name} table error:`, err.message);
    else console.log(` ${name} table ready`);
  };
}
export function getItems({cat,com}) {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM items WHERE category=? AND company=? AND isDeleted = 0",[cat,com], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}
export function getCompanies() {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM company", (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}
export function getCats({id}) {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM cat WHERE cid=?",[id], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}
export function addComp(val){
  return new Promise((resolve,reject)=>{
    db.run("INSERT INTO company (name) VALUES (?)",[val],(err)=>{
      if(err) reject(err);
      else resolve("added");
    });
  });
}
export function addCat(obj){
  return new Promise((resolve,reject)=>{
    db.all("INSERT INTO cat (name,cid) VALUES (?,?)",[obj.cat,obj.id],(err)=>{
      if(err) reject(err);
      else {resolve("added");}
    });
  });
}
export function deleteCat(obj){
  return new Promise((resolve,reject)=>{
    db.run("DELETE FROM cat WHERE name=? AND cid=?",[obj.catName,obj.comId],(err)=>{
      if(err) reject(err);
      else{
        db.run("UPDATE items SET isDeleted=1 WHERE category=? AND company = ?",[obj.catName,obj.comName],(err)=>{
          if(err) reject(err);
          else resolve("deleted");
        })
      }
    })
  })
}
export function delCom(obj){
  return new Promise((resolve,reject)=>{
    db.run("DELETE FROM cat WHERE cid=?",[obj.id],(err)=>{
      if(err) reject(err);
      else{
        db.run("DELETE FROM company WHERE id=?",[obj.id],(err)=>{
          if(err) reject(err);
          else{
            db.run("UPDATE items SET isDeleted=1 WHERE company = ?",[obj.name],(err)=>{
              if(err) reject(err);
              else resolve("deleted");
          });
          }
        });
      }
    });
  });
}
export function getShopItems({cat,com}) {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM items WHERE category=? AND company=? AND isDeleted = 0  AND qty>0",[cat,com], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}
export function updateItem(item){
  return new Promise((resolve,reject)=>{
    db.run("UPDATE items SET title=?,price=?,qty=?,sale_price=? WHERE id=?",[item.title,item.price,item.qty,item.sale_price,item.id],(err)=>{
      if(err) reject(err);
      else resolve("updated");
    });
  });
}

// Image-only update: touches nothing except the img column
export function updateItemImage({id,img}){
  return new Promise((resolve,reject)=>{
    db.run("UPDATE items SET img=? WHERE id=?",[img,id],(err)=>{
      if(err) reject(err);
      else resolve("image updated");
    });
  });
}

export function deleteItem(id){
  return new Promise((resolve,reject)=>{
    db.run("UPDATE items SET isDeleted = 1 WHERE id=?",[id],(err)=>{
      if(err) reject(err);
      else resolve("Item deleted");
    });
  });
}


export function addbill(items){
     return new Promise((resolve, reject) => {
        const sale_id= Date.now();
        const queries = items.map(item => {
           return new Promise((res,rej)=>{
            if(item.title.trim().toLowerCase() !== 'shopping'){
              db.run("INSERT INTO sales (item_id,price,sale_price,qty,sale_id,is_deleted) VALUES (?,?,?,?,?,0)", [item.id,item.price,item.sale_price,item.sqty,sale_id], function (err) {
       
            if (err) return rej(err);
            db.run("UPDATE items SET qty=qty-? WHERE id=?", [item.sqty,item.id], function (err) {
       
            if (err) rej(err);
              else res();
            });
            });
            }else{
              
            db.run("UPDATE items SET qty=qty-? WHERE id=?", [item.sqty,item.id], function (err) {
                  if (err) rej(err);
                  else res();
                  });
            }
           });
            
    });
    Promise.all(queries).then(()=>{
      resolve("All items added");
    }).catch(err=>reject(err));
   
  });
}

export function cleanDB(){
  return new Promise((resolve,reject)=>{
    db.run("DELETE FROM sales WHERE strftime('%Y',created_at)!=strftime('%Y', 'now')",(err)=>{
      if(err) reject(err);
      else resolve("old items deleted");
    })
  })
}

// Soft-delete a whole bill (every row that shares the sale_id)
export function deleteSale(saleId){
  return new Promise((resolve,reject)=>{
    db.run("UPDATE sales SET is_deleted = 1 WHERE sale_id = ?",[saleId],(err)=>{
      if(err) reject(err);
      else resolve("sale deleted");
    });
  });
}

// Deleted bills are still listed, so they still count toward the page count
export function getPages(date){
  return new Promise((resolve,reject)=>{
    const sql = "SELECT COUNT(DISTINCT sale_id) AS pages FROM sales WHERE substr(created_at,1,length(?))=?";
    db.get(sql,[date,date],function(err,data){
      if(err) reject(err);
      else resolve(data);
    });
  });
}

// Returns deleted sales too (flagged with is_deleted) so the UI can show them in red
export function getSale(date,offset){
  return new Promise((resolve,reject)=>{
    const sql = `
      SELECT items.title, sales.qty, sales.price, sales.sale_price, sales.sale_id,
             sales.created_at, IFNULL(sales.is_deleted, 0) AS is_deleted,items.company
      FROM sales
      JOIN (
        SELECT DISTINCT sale_id FROM sales
        WHERE substr(created_at,1,length(?)) = ?
        ORDER BY created_at DESC LIMIT 10 OFFSET ?
      ) g ON sales.sale_id = g.sale_id
      INNER JOIN items ON items.id = sales.item_id
      WHERE substr(sales.created_at,1,length(?)) = ?
      ORDER BY sales.created_at DESC`;
    db.all(sql,[date,date,offset,date,date],function(err,rows){
      if(err) reject(err);
      else resolve(rows);
    });
  });
}

// Totals ignore deleted sales (IFNULL handles old rows where is_deleted is NULL)
export function getTotal(date){
  return new Promise((resolve,reject)=>{
    const sql = "SELECT SUM(sale_price*qty) AS income, SUM(price*qty) AS cost FROM sales WHERE strftime('%Y-%m',created_at) = ? AND IFNULL(is_deleted,0) = 0";
    db.get(sql,[date],(err,rows)=>{
      if(err) reject(err);
      else resolve(rows);
    });
  });
}

export function getTotalDay(date){
  return new Promise((resolve,reject)=>{
    const sql = "SELECT SUM(sale_price*qty) AS income, SUM(price*qty) AS cost FROM sales WHERE date(created_at) = ? AND IFNULL(is_deleted,0) = 0";
    db.get(sql,[date],(err,rows)=>{
      if(err) reject(err);
    
      else resolve(rows);
    });
  });
}
export function insertItem(item){
  return new Promise((resolve,reject)=>{
    const sql = `
      INSERT INTO items 
      (title, price, category, img, qty, company, sale_price, isDeleted, unit) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      item.title,
      item.price,
      item.cat,    
      item.img,
      item.qty,
      item.com,
      item.sale_price,
      0,
      item.unit || 'any'
    ];

    db.run(sql, values, function (err) {
      if (err) return reject(err);
      resolve(this.lastID); // returns inserted row ID
    });
  });
}