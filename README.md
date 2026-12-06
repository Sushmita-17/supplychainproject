# Supply Chain Management System

A web app for running the basics of a supply chain: inventory, suppliers, customers, sales and purchases, orders, shipments, payments, invoices and finance. There are also forecasting and report pages, notifications, a feedback page and audit logs.

The backend is Flask with MySQL. The frontend is a Create React App project using Material UI, Chart.js and Leaflet for the shipment map. The finance analysis and the chat assistant use a local model through Ollama, so those parts only work if Ollama is installed.

## Setup

You need Python, Node.js and MySQL.

1. Create the database:
   ```sql
   CREATE DATABASE supply_chain_db;
   ```
2. Backend:
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate      # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Database settings are read from environment variables. These are the defaults, so only set the ones that differ (you will need `DB_PASSWORD`):
   ```
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=supply_chain_db
   ```
4. Optional, load the sample furniture data: `python run_import.py`
5. Start the API (it runs on port 5000): `python app.py`
6. In another terminal start the frontend:
   ```bash
   cd frontend
   npm install
   npm start
   ```
   It opens on http://localhost:3000.
