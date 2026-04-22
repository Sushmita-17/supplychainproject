import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify, make_response
from db import query
import csv
import io
from datetime import datetime

reports_bp = Blueprint('reports', __name__)


def get_all_report_data():
    inventory = query("SELECT * FROM v_inventory_summary WHERE is_active=1 ORDER BY total_sold DESC") or []
    sales     = query("""
        SELECT DATE_FORMAT(sale_date,'%Y-%m') AS month,
               SUM(total_amount) AS revenue, SUM(profit) AS profit,
               SUM(quantity) AS units_sold, COUNT(*) AS transactions,
               AVG(total_amount) AS avg_order_value
        FROM sales GROUP BY DATE_FORMAT(sale_date,'%Y-%m')
        ORDER BY month DESC LIMIT 24
    """) or []
    suppliers = query("SELECT * FROM v_supplier_performance ORDER BY total_orders DESC") or []
    customers = query("SELECT * FROM v_customer_summary ORDER BY total_spent DESC") or []
    shipments = query("""
        SELECT sh.id, sh.tracking_number, sh.carrier, sh.from_city, sh.to_city,
               sh.status, sh.shipped_date, sh.estimated_delivery,
               i.name AS product_name, su.name AS supplier_name, p.quantity
        FROM shipments sh
        JOIN purchases p ON sh.purchase_id = p.id
        JOIN inventory i ON p.product_id = i.id
        LEFT JOIN suppliers su ON p.supplier_id = su.id
        ORDER BY sh.created_at DESC
    """) or []
    return inventory, sales, suppliers, customers, shipments


@reports_bp.route('/inventory', methods=['GET'])
def inventory_report():
    data = query("SELECT * FROM v_inventory_summary WHERE is_active=1 ORDER BY total_sold DESC")
    return jsonify({'items': data or []})


@reports_bp.route('/sales', methods=['GET'])
def sales_report():
    data = query("""
        SELECT DATE_FORMAT(sale_date,'%Y-%m') AS month,
               SUM(total_amount) AS revenue, SUM(profit) AS profit,
               SUM(quantity) AS units_sold, COUNT(*) AS transactions,
               AVG(total_amount) AS avg_order_value
        FROM sales GROUP BY DATE_FORMAT(sale_date,'%Y-%m')
        ORDER BY month DESC LIMIT 24
    """)
    return jsonify({'items': data or []})


@reports_bp.route('/suppliers', methods=['GET'])
def supplier_report():
    data = query("SELECT * FROM v_supplier_performance ORDER BY total_orders DESC")
    return jsonify({'items': data or []})


@reports_bp.route('/customers', methods=['GET'])
def customer_report():
    data = query("SELECT * FROM v_customer_summary ORDER BY total_spent DESC")
    return jsonify({'items': data or []})


@reports_bp.route('/shipments', methods=['GET'])
def shipment_report():
    data = query("""
        SELECT sh.id, sh.tracking_number, sh.carrier, sh.from_city, sh.to_city,
               sh.status, sh.shipped_date, sh.estimated_delivery, sh.actual_delivery,
               sh.created_at, i.name AS product_name, i.category,
               su.name AS supplier_name, p.quantity
        FROM shipments sh
        JOIN purchases p ON sh.purchase_id = p.id
        JOIN inventory i ON p.product_id = i.id
        LEFT JOIN suppliers su ON p.supplier_id = su.id
        ORDER BY sh.created_at DESC
    """)
    return jsonify({'items': data or []})


@reports_bp.route('/summary', methods=['GET'])
def summary():
    try:
        total_revenue   = query("SELECT COALESCE(SUM(total_amount),0) AS total FROM sales",   fetchone=True)['total']
        total_profit    = query("SELECT COALESCE(SUM(profit),0) AS total FROM sales",          fetchone=True)['total']
        total_products  = query("SELECT COUNT(*) AS cnt FROM inventory WHERE is_active=1",     fetchone=True)['cnt']
        low_stock       = query("SELECT COUNT(*) AS cnt FROM inventory WHERE stock_quantity <= reorder_point AND is_active=1", fetchone=True)['cnt']
        total_orders    = query("SELECT COUNT(*) AS cnt FROM purchases",                       fetchone=True)['cnt']
        total_customers = query("SELECT COUNT(*) AS cnt FROM customers",                       fetchone=True)['cnt']
        total_suppliers = query("SELECT COUNT(*) AS cnt FROM suppliers WHERE is_active=1",     fetchone=True)['cnt']
        total_shipments = query("SELECT COUNT(*) AS cnt FROM shipments",                       fetchone=True)['cnt']
        delivered       = query("SELECT COUNT(*) AS cnt FROM shipments WHERE status='Delivered'", fetchone=True)['cnt']
        return jsonify({
            'total_revenue': float(total_revenue), 'total_profit': float(total_profit),
            'total_products': total_products, 'low_stock': low_stock,
            'total_orders': total_orders, 'total_customers': total_customers,
            'total_suppliers': total_suppliers, 'total_shipments': total_shipments,
            'delivered': delivered,
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@reports_bp.route('/export/csv', methods=['GET'])
def export_csv():
    try:
        report_type = request.args.get('type', 'all')
        inventory, sales, suppliers, customers, shipments = get_all_report_data()

        output = io.StringIO()
        writer = csv.writer(output)
        now    = datetime.now().strftime('%Y-%m-%d %H:%M')

        writer.writerow([f'Supply Chain Report — {now}'])
        writer.writerow([])

        if report_type in ('all', 'sales'):
            writer.writerow(['=== SALES REPORT ==='])
            writer.writerow(['Month','Revenue','Profit','Units Sold','Transactions','Avg Order'])
            for r in sales:
                writer.writerow([r.get('month'), round(float(r.get('revenue') or 0), 2),
                                  round(float(r.get('profit') or 0), 2), r.get('units_sold'),
                                  r.get('transactions'), round(float(r.get('avg_order_value') or 0), 2)])
            writer.writerow([])

        if report_type in ('all', 'inventory'):
            writer.writerow(['=== INVENTORY REPORT ==='])
            writer.writerow(['SKU','Name','Category','Brand','Stock','Status','Price','Cost','Units Sold','Revenue','Profit'])
            for r in inventory:
                writer.writerow([r.get('sku'), r.get('name'), r.get('category'), r.get('brand'),
                                  r.get('stock_quantity'), r.get('stock_status'),
                                  round(float(r.get('price') or 0), 2), round(float(r.get('cost') or 0), 2),
                                  r.get('total_sold'), round(float(r.get('total_revenue') or 0), 2),
                                  round(float(r.get('total_profit') or 0), 2)])
            writer.writerow([])

        if report_type in ('all', 'suppliers'):
            writer.writerow(['=== SUPPLIERS REPORT ==='])
            writer.writerow(['Name','Total Orders','Delivered','Pending','Cancelled','Total Spent','Rating'])
            for r in suppliers:
                writer.writerow([r.get('name'), r.get('total_orders'), r.get('delivered'),
                                  r.get('pending'), r.get('cancelled'),
                                  round(float(r.get('total_spent') or 0), 2), r.get('rating')])
            writer.writerow([])

        if report_type in ('all', 'customers'):
            writer.writerow(['=== CUSTOMERS REPORT ==='])
            writer.writerow(['Name','Email','Type','Orders','Total Spent','Avg Order','Last Order'])
            for r in customers:
                writer.writerow([r.get('name'), r.get('email'), r.get('customer_type'),
                                  r.get('order_count'), round(float(r.get('total_spent') or 0), 2),
                                  round(float(r.get('avg_order_value') or 0), 2), r.get('last_order_date')])
            writer.writerow([])

        if report_type in ('all', 'shipments'):
            writer.writerow(['=== SHIPMENTS REPORT ==='])
            writer.writerow(['ID','Tracking','Product','Supplier','From','To','Status','Shipped','ETA'])
            for r in shipments:
                writer.writerow([r.get('id'), r.get('tracking_number'), r.get('product_name'),
                                  r.get('supplier_name'), r.get('from_city'), r.get('to_city'),
                                  r.get('status'), r.get('shipped_date'), r.get('estimated_delivery')])

        output.seek(0)
        response = make_response(output.getvalue())
        response.headers['Content-Disposition'] = f'attachment; filename=report_{report_type}_{datetime.now().strftime("%Y%m%d")}.csv'
        response.headers['Content-Type'] = 'text/csv'
        return response

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@reports_bp.route('/export/excel', methods=['GET'])
def export_excel():
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment
        from openpyxl.utils import get_column_letter

        inventory, sales, suppliers, customers, shipments = get_all_report_data()

        wb  = openpyxl.Workbook()
        now = datetime.now().strftime('%Y-%m-%d %H:%M')

        header_font = Font(bold=True, color='FFFFFF', size=11)
        header_fill = PatternFill('solid', fgColor='1E3A5F')
        title_font  = Font(bold=True, size=13, color='1E3A5F')
        alt_fill    = PatternFill('solid', fgColor='F0F4FF')

        def style_sheet(ws, title, headers, rows, col_widths=None):
            ws.append([title])
            ws['A1'].font = title_font
            ws.append([f'Generated: {now}'])
            ws.append([])
            ws.append(headers)
            for col, _ in enumerate(headers, 1):
                cell = ws.cell(row=4, column=col)
                cell.font = header_font
                cell.fill = header_fill
                cell.alignment = Alignment(horizontal='center')
            for i, row in enumerate(rows, 5):
                ws.append(row)
                if i % 2 == 0:
                    for col in range(1, len(headers) + 1):
                        ws.cell(row=i, column=col).fill = alt_fill
            if col_widths:
                for i, w in enumerate(col_widths, 1):
                    ws.column_dimensions[get_column_letter(i)].width = w

        ws1 = wb.active
        ws1.title = 'Sales'
        style_sheet(ws1, 'Sales Report', ['Month','Revenue','Profit','Units Sold','Transactions','Avg Order'],
            [[r.get('month'), round(float(r.get('revenue') or 0), 2),
              round(float(r.get('profit') or 0), 2), r.get('units_sold'),
              r.get('transactions'), round(float(r.get('avg_order_value') or 0), 2)] for r in sales],
            [15, 15, 15, 12, 15, 15])

        ws2 = wb.create_sheet('Inventory')
        style_sheet(ws2, 'Inventory Report',
            ['SKU','Name','Category','Brand','Stock','Status','Price','Cost','Units Sold','Revenue','Profit'],
            [[r.get('sku'), r.get('name'), r.get('category'), r.get('brand'),
              r.get('stock_quantity'), r.get('stock_status'),
              round(float(r.get('price') or 0), 2), round(float(r.get('cost') or 0), 2),
              r.get('total_sold'), round(float(r.get('total_revenue') or 0), 2),
              round(float(r.get('total_profit') or 0), 2)] for r in inventory],
            [12, 25, 12, 12, 8, 14, 10, 10, 12, 14, 14])

        ws3 = wb.create_sheet('Suppliers')
        style_sheet(ws3, 'Suppliers Report',
            ['Name','Total Orders','Delivered','Pending','Cancelled','Total Spent','Rating'],
            [[r.get('name'), r.get('total_orders'), r.get('delivered'),
              r.get('pending'), r.get('cancelled'),
              round(float(r.get('total_spent') or 0), 2), r.get('rating')] for r in suppliers],
            [25, 14, 12, 12, 12, 15, 10])

        ws4 = wb.create_sheet('Customers')
        style_sheet(ws4, 'Customers Report',
            ['Name','Email','Type','Orders','Total Spent','Avg Order','Last Order'],
            [[r.get('name'), r.get('email'), r.get('customer_type'),
              r.get('order_count'), round(float(r.get('total_spent') or 0), 2),
              round(float(r.get('avg_order_value') or 0), 2), r.get('last_order_date')] for r in customers],
            [20, 28, 12, 10, 15, 14, 15])

        ws5 = wb.create_sheet('Shipments')
        style_sheet(ws5, 'Shipments Report',
            ['ID','Tracking','Product','Supplier','From','To','Status','Shipped','ETA'],
            [[r.get('id'), r.get('tracking_number'), r.get('product_name'),
              r.get('supplier_name'), r.get('from_city'), r.get('to_city'),
              r.get('status'), str(r.get('shipped_date') or ''), str(r.get('estimated_delivery') or '')] for r in shipments],
            [8, 18, 22, 18, 14, 14, 16, 14, 14])

        output = io.BytesIO()
        wb.save(output)
        output.seek(0)

        response = make_response(output.getvalue())
        response.headers['Content-Disposition'] = f'attachment; filename=report_{datetime.now().strftime("%Y%m%d")}.xlsx'
        response.headers['Content-Type'] = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        return response

    except ImportError:
        return jsonify({'error': 'Run: pip install openpyxl'}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@reports_bp.route('/export/pdf', methods=['GET'])
def export_pdf():
    try:
        inventory, sales, suppliers, customers, shipments = get_all_report_data()
        now = datetime.now().strftime('%Y-%m-%d %H:%M')

        total_revenue = sum(float(r.get('revenue') or 0) for r in sales)
        total_profit  = sum(float(r.get('profit') or 0) for r in sales)
        margin        = (total_profit / total_revenue * 100) if total_revenue > 0 else 0

        def table_rows(rows, keys):
            return ''.join(
                '<tr>' + ''.join(f'<td>{r.get(k, "") or ""}</td>' for k in keys) + '</tr>'
                for r in rows
            )

        html = f"""<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
  body {{ font-family: Arial, sans-serif; font-size: 12px; color: #1e293b; margin: 30px; }}
  h1   {{ color: #1e3a5f; font-size: 22px; margin-bottom: 4px; }}
  h2   {{ color: #1e3a5f; font-size: 15px; margin: 28px 0 8px; border-bottom: 2px solid #1e3a5f; padding-bottom: 4px; }}
  .meta  {{ color: #64748b; font-size: 11px; margin-bottom: 20px; }}
  .kpis  {{ display: flex; gap: 16px; margin-bottom: 24px; }}
  .kpi   {{ background: #f0f4ff; border-radius: 8px; padding: 14px 20px; flex: 1; text-align: center; }}
  .kpi .val {{ font-size: 20px; font-weight: bold; color: #1e3a5f; }}
  .kpi .lbl {{ font-size: 11px; color: #64748b; margin-top: 4px; }}
  table {{ width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 11px; }}
  th    {{ background: #1e3a5f; color: white; padding: 7px 10px; text-align: left; }}
  td    {{ padding: 6px 10px; border-bottom: 1px solid #e2e8f0; }}
  tr:nth-child(even) td {{ background: #f8fafc; }}
</style></head><body>
<h1>Supply Chain Report</h1>
<div class="meta">Generated: {now}</div>
<div class="kpis">
  <div class="kpi"><div class="val">${total_revenue:,.0f}</div><div class="lbl">Total Revenue</div></div>
  <div class="kpi"><div class="val">${total_profit:,.0f}</div><div class="lbl">Total Profit</div></div>
  <div class="kpi"><div class="val">{margin:.1f}%</div><div class="lbl">Profit Margin</div></div>
  <div class="kpi"><div class="val">{len(inventory)}</div><div class="lbl">Products</div></div>
  <div class="kpi"><div class="val">{len(shipments)}</div><div class="lbl">Shipments</div></div>
</div>
<h2>Sales Performance</h2>
<table><thead><tr><th>Month</th><th>Revenue</th><th>Profit</th><th>Units Sold</th><th>Transactions</th></tr></thead>
<tbody>{table_rows(sales, ['month','revenue','profit','units_sold','transactions'])}</tbody></table>
<h2>Inventory Summary</h2>
<table><thead><tr><th>Name</th><th>Category</th><th>Stock</th><th>Status</th><th>Revenue</th><th>Profit</th></tr></thead>
<tbody>{table_rows(inventory[:30], ['name','category','stock_quantity','stock_status','total_revenue','total_profit'])}</tbody></table>
<h2>Supplier Performance</h2>
<table><thead><tr><th>Name</th><th>Orders</th><th>Delivered</th><th>Pending</th><th>Total Spent</th><th>Rating</th></tr></thead>
<tbody>{table_rows(suppliers, ['name','total_orders','delivered','pending','total_spent','rating'])}</tbody></table>
<h2>Top Customers</h2>
<table><thead><tr><th>Name</th><th>Email</th><th>Type</th><th>Orders</th><th>Total Spent</th></tr></thead>
<tbody>{table_rows(customers[:20], ['name','email','customer_type','order_count','total_spent'])}</tbody></table>
<h2>Shipments</h2>
<table><thead><tr><th>Tracking</th><th>Product</th><th>From</th><th>To</th><th>Status</th><th>ETA</th></tr></thead>
<tbody>{table_rows(shipments[:30], ['tracking_number','product_name','from_city','to_city','status','estimated_delivery'])}</tbody></table>
</body></html>"""

        try:
            import pdfkit
            config = pdfkit.configuration(wkhtmltopdf=r'C:\Program Files\wkhtmltopdf\bin\wkhtmltopdf.exe')
            pdf = pdfkit.from_string(html, False, configuration=config)
            response = make_response(pdf)
            response.headers['Content-Disposition'] = f'attachment; filename=report_{datetime.now().strftime("%Y%m%d")}.pdf'
            response.headers['Content-Type'] = 'application/pdf'
            return response
        except ImportError:
            response = make_response(html)
            response.headers['Content-Disposition'] = f'attachment; filename=report_{datetime.now().strftime("%Y%m%d")}.html'
            response.headers['Content-Type'] = 'text/html'
            return response

    except Exception as e:
        return jsonify({'error': str(e)}), 500