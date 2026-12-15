# Shop Inventory & POS Billing System

**Developed by Heshan Meewalaarachchi as a product of my startup, CookieCode.**

A fast, offline-first inventory management and Point-of-Sale (POS) billing application built specifically for retail shops. It streamlines daily store operations by combining local SQLite stock tracking with instant thermal receipt printing.

---

## Features

* **Inventory Management:** Add, update, and categorize products with real-time stock level tracking and low-stock alerts.
* **Fast POS Billing:** Quick item lookup and cart calculation with support for discounts, taxes, and multiple payment methods.
* **Thermal Bill Printing:** Seamless integration with ESC/POS thermal receipt printers for instant, formatted customer invoices.
* **Sales & Stock Reports:** Track daily revenue, best-selling items, and stock movements to make informed restocking decisions.
* **100% Offline Reliability:** Powered by an embedded SQLite database, ensuring zero downtime and instant read/write speeds without needing an internet connection or external database server.

---

## Tech Stack

* **Frontend:** React / Electron / Tailwind CSS *(update if needed)*
* **Backend:** Node.js
* **Database:** SQLite (Local embedded database)
* **Hardware Integration:** ESC/POS Thermal Printer Support

---

## Getting Started

### Prerequisites
* Node.js (v18 or higher)
* npm or yarn
* Configured ESC/POS compatible thermal printer (USB / Network)

## ⚠️ Special Requirement

To run the built software properly, the `node_modules` directory **must** be located at:

`C:\node_modules_global`

*Note: If this path is not set up, Electron.js will not be able to locate the SQLite modules and the application will fail to run.*


### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com
   cd your-repo-name
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create a `.env` file in the root directory to set your local SQLite file path and printer interface:
   ```env
   DB_PATH=./database/shop_inventory.sqlite
   PRINTER_INTERFACE=usb
   ```
   *(Note: The SQLite database file and required tables will be automatically initialized on the first run.)*

4. **Run the application:**
   ```bash
   npm start
   ```

---

## Usage

1. **Setup Inventory:** Navigate to the **Products** tab to enter your shop's items, SKU/barcodes, unit prices, and initial stock quantities.
2. **Process a Sale:** Open the **Billing / POS** screen, select or scan items, apply any discounts, and finalize the payment.
3. **Print Receipt:** Upon checkout, the system automatically deducts the sold quantities from SQLite and sends the formatted bill to your connected thermal printer.

---

## About cookiecode

**cookiecode** builds practical, custom software solutions tailored to real-world business workflows. 

For support, customization requests, or inquiries, please reach out to our team.

---

## License

This project is proprietary software developed by **cookiecode**. All rights reserved.
