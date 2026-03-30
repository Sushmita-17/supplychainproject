import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import csv
from db import query

def import_furniture_data():
    csv_file = 'Furniture.csv'

    if not os.path.exists(csv_file):
        print(f"ERROR: {csv_file} not found in {os.getcwd()}")
        return

    print("Starting import...")
    inserted = 0
    skipped  = 0
    errors   = 0

    with open(csv_file, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for i, row in enumerate(reader):
            try:
                category  = row['category'].strip()
                material  = row['material'].strip()
                color     = row['color'].strip()
                brand     = row['brand'].strip()
                location  = row['location'].strip()
                season    = row['season'].strip()
                store     = row['store_type'].strip()
                price     = float(row['price'])
                cost      = float(row['cost'])
                stock     = int(float(row['inventory']))
                discount  = float(row['discount_percentage'])
                margin    = float(row['profit_margin'])
                revenue   = float(row['revenue'])

                name      = f"{category} {material} {color} ({brand})"
                sku       = f"{category[:2].upper()}-{material[:2].upper()}-{brand[-1]}-{i+1:04d}"
                reorder   = max(10, int(stock * 0.2))

                existing = query(
                    "SELECT id FROM inventory WHERE sku=%s",
                    (sku,), fetchone=True
                )
                if existing:
                    skipped += 1
                    continue

                query("""
                    INSERT INTO inventory
                    (sku, name, category, price, cost, stock_quantity,
                     reorder_point, location, season, store_type,
                     material, color, discount_percentage, is_active)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,1)
                """, (
                    sku, name, category, round(price,2), round(cost,2),
                    stock, reorder, location, season, store,
                    material, color, round(discount,2)
                ), commit=True)

                inserted += 1
                if inserted % 500 == 0:
                    print(f"  Inserted {inserted} rows...")

            except Exception as e:
                errors += 1
                print(f"  Row {i+1} error: {e}")
                continue

    print(f"\n✅ Done!")
    print(f"   Inserted : {inserted}")
    print(f"   Skipped  : {skipped}")
    print(f"   Errors   : {errors}")

if __name__ == '__main__':
    import_furniture_data()