import pandas as pd
from db import query

df = pd.read_csv('Furniture.csv')
df = df.dropna()

query("""
    CREATE TABLE IF NOT EXISTS transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        price DECIMAL(10,4),
        cost DECIMAL(10,4),
        sales INT,
        profit_margin DECIMAL(10,4),
        inventory INT,
        discount_percentage DECIMAL(10,4),
        delivery_days INT,
        category VARCHAR(50),
        material VARCHAR(50),
        color VARCHAR(50),
        location VARCHAR(50),
        season VARCHAR(20),
        store_type VARCHAR(20),
        brand VARCHAR(50),
        revenue DECIMAL(10,4),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
""", commit=True)

success = 0
errors = 0

for _, row in df.iterrows():
    try:
        query("""
            INSERT INTO transactions 
            (price, cost, sales, profit_margin, inventory, discount_percentage,
             delivery_days, category, material, color, location, season, 
             store_type, brand, revenue)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
        """, (
            float(row['price']),
            float(row['cost']),
            int(row['sales']),
            float(row['profit_margin']),
            int(row['inventory']),
            float(row['discount_percentage']),
            int(row['delivery_days']),
            str(row['category']),
            str(row['material']),
            str(row['color']),
            str(row['location']),
            str(row['season']),
            str(row['store_type']),
            str(row['brand']),
            float(row['revenue'])
        ), commit=True)
        success += 1
    except Exception as e:
        errors += 1
        print(f"❌ Row {_} failed: {e}")

print(f"✅ Imported {success} rows | ❌ Failed: {errors}")