# routes/forecast.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

forecast_bp = Blueprint('forecast', __name__)

@forecast_bp.route('/', methods=['GET'])
@token_required
def get_forecast():
    # Products needing reorder
    reorder = query("SELECT * FROM v_reorder_needed")

    # Monthly revenue trend
    monthly = query("""
        SELECT
            DATE_FORMAT(sale_date, '%Y-%m') AS month,
            SUM(total_amount)               AS revenue,
            SUM(profit)                     AS profit,
            SUM(quantity)                   AS units_sold,
            COUNT(*)                        AS transactions
        FROM sales
        GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
        ORDER BY month ASC
        LIMIT 24
    """)

    # Sales by category
    by_cat = query("""
        SELECT
            i.category,
            SUM(s.quantity)      AS units_sold,
            SUM(s.total_amount)  AS revenue,
            SUM(s.profit)        AS profit
        FROM sales s
        JOIN inventory i ON s.product_id = i.id
        GROUP BY i.category
        ORDER BY units_sold DESC
    """)

    # Sales by season
    by_season = query("""
        SELECT
            i.season,
            SUM(s.quantity)     AS units_sold,
            SUM(s.total_amount) AS revenue
        FROM sales s
        JOIN inventory i ON s.product_id = i.id
        WHERE i.season IS NOT NULL AND i.season != ''
        GROUP BY i.season
        ORDER BY units_sold DESC
    """)

    # Sales by location
    by_location = query("""
        SELECT
            i.location,
            SUM(s.quantity)     AS units_sold,
            SUM(s.total_amount) AS revenue
        FROM sales s
        JOIN inventory i ON s.product_id = i.id
        WHERE i.location IS NOT NULL AND i.location != ''
        GROUP BY i.location
        ORDER BY units_sold DESC
    """)

    # Sales by store type
    by_store = query("""
        SELECT
            i.store_type,
            SUM(s.quantity)     AS units_sold,
            SUM(s.total_amount) AS revenue
        FROM sales s
        JOIN inventory i ON s.product_id = i.id
        WHERE i.store_type IS NOT NULL AND i.store_type != ''
        GROUP BY i.store_type
        ORDER BY units_sold DESC
    """)

    # Top products by quantity sold
    top_products = query("""
        SELECT
            i.name,
            i.sku,
            i.category,
            i.stock_quantity,
            i.reorder_point,
            SUM(s.quantity)     AS units_sold,
            SUM(s.total_amount) AS revenue,
            SUM(s.profit)       AS profit
        FROM sales s
        JOIN inventory i ON s.product_id = i.id
        GROUP BY i.id
        ORDER BY units_sold DESC
        LIMIT 10
    """)

    # Stock health summary
    stock_health = query("""
        SELECT
            COUNT(*)                                                          AS total_products,
            SUM(CASE WHEN stock_quantity = 0 THEN 1 ELSE 0 END)              AS out_of_stock,
            SUM(CASE WHEN stock_quantity <= reorder_point AND stock_quantity > 0 THEN 1 ELSE 0 END) AS low_stock,
            SUM(CASE WHEN stock_quantity > reorder_point THEN 1 ELSE 0 END)  AS healthy_stock
        FROM inventory
        WHERE is_active = 1
    """, fetchone=True)

    return jsonify({
        'reorder_needed': reorder,
        'monthly_trend':  monthly,
        'by_category':    by_cat,
        'by_season':      by_season,
        'by_location':    by_location,
        'by_store':       by_store,
        'top_products':   top_products,
        'stock_health':   stock_health,
    })