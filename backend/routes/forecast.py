import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

forecast_bp = Blueprint('forecast', __name__)

def safe_query(sql, fetchone=False):
    try:
        result = query(sql, fetchone=fetchone)
        return result or ({} if fetchone else [])
    except Exception as e:
        print(f'[forecast] query error: {e}')
        return {} if fetchone else []

def safe(val):
    if val is None:
        return None
    try:
        return float(val)
    except (TypeError, ValueError):
        return str(val)

def serialize_row(r):
    return {k: safe(v) if not isinstance(v, str) else v for k, v in r.items()}


@forecast_bp.route('/', methods=['GET', 'OPTIONS'])
@token_required
def get_forecast(current_user):
    if request.method == 'OPTIONS':
        return jsonify({}), 200

    try:
        # ── Reorder needed (no correlated subquery on i.id) ──────────────
        reorder = safe_query("""
            SELECT
                inv.id,
                inv.sku,
                inv.name,
                inv.category,
                inv.stock_quantity,
                inv.reorder_point,
                inv.cost,
                GREATEST(0, inv.reorder_point - inv.stock_quantity) AS shortage,
                COALESCE(avg_sales.avg_monthly_sales, 0)            AS avg_monthly_sales,
                GREATEST(
                    inv.reorder_point - inv.stock_quantity,
                    COALESCE(avg_sales.avg_monthly_sales, inv.reorder_point) * 2
                ) AS suggested_reorder_qty
            FROM inventory inv
            LEFT JOIN (
                SELECT
                    s.product_id,
                    AVG(monthly_qty) AS avg_monthly_sales
                FROM (
                    SELECT
                        product_id,
                        DATE_FORMAT(sale_date, '%Y-%m') AS mo,
                        SUM(quantity)                   AS monthly_qty
                    FROM sales
                    GROUP BY product_id, mo
                ) monthly_sales
                JOIN sales s ON s.product_id = monthly_sales.product_id
                GROUP BY s.product_id
            ) avg_sales ON avg_sales.product_id = inv.id
            WHERE inv.is_active = 1
              AND inv.stock_quantity <= inv.reorder_point
            ORDER BY shortage DESC
        """)

        # ── Monthly revenue trend ────────────────────────────────────────
        monthly = safe_query("""
            SELECT
                DATE_FORMAT(sale_date, '%Y-%m') AS month,
                SUM(total_amount)               AS revenue,
                SUM(profit)                     AS profit,
                SUM(quantity)                   AS units_sold,
                COUNT(*)                        AS transactions,
                AVG(total_amount)               AS avg_order_value
            FROM sales
            GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
            ORDER BY month ASC
            LIMIT 24
        """)

        # ── Sales by category ────────────────────────────────────────────
        by_cat = safe_query("""
            SELECT
                i.category,
                SUM(s.quantity)     AS units_sold,
                SUM(s.total_amount) AS revenue,
                SUM(s.profit)       AS profit
            FROM sales s
            JOIN inventory i ON s.product_id = i.id
            GROUP BY i.category
            ORDER BY units_sold DESC
        """)

        # ── Sales by season (safe — returns [] if column missing) ────────
        by_season = safe_query("""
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

        # ── Sales by location ────────────────────────────────────────────
        by_location = safe_query("""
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

        # ── Sales by store type ──────────────────────────────────────────
        by_store = safe_query("""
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

        # ── Top products ─────────────────────────────────────────────────
        top_products = safe_query("""
            SELECT
                i.id,
                i.name,
                i.sku,
                i.category,
                i.stock_quantity,
                i.reorder_point,
                COALESCE(SUM(s.quantity), 0)     AS units_sold,
                COALESCE(SUM(s.total_amount), 0) AS revenue,
                COALESCE(SUM(s.profit), 0)       AS profit
            FROM inventory i
            LEFT JOIN sales s ON s.product_id = i.id
            WHERE i.is_active = 1
            GROUP BY i.id, i.name, i.sku, i.category, i.stock_quantity, i.reorder_point
            ORDER BY units_sold DESC
            LIMIT 10
        """)

        # ── Stock health summary ─────────────────────────────────────────
        stock_health = safe_query("""
            SELECT
                COUNT(*) AS total_products,
                SUM(CASE WHEN stock_quantity = 0                                     THEN 1 ELSE 0 END) AS out_of_stock,
                SUM(CASE WHEN stock_quantity > 0 AND stock_quantity <= reorder_point THEN 1 ELSE 0 END) AS low_stock,
                SUM(CASE WHEN stock_quantity > reorder_point                         THEN 1 ELSE 0 END) AS healthy_stock
            FROM inventory
            WHERE is_active = 1
        """, fetchone=True)

        return jsonify({
            'reorder_needed': [serialize_row(r) for r in reorder],
            'monthly_trend':  [serialize_row(r) for r in monthly],
            'by_category':    [serialize_row(r) for r in by_cat],
            'by_season':      [serialize_row(r) for r in by_season],
            'by_location':    [serialize_row(r) for r in by_location],
            'by_store':       [serialize_row(r) for r in by_store],
            'top_products':   [serialize_row(r) for r in top_products],
            'stock_health':   {k: safe(v) for k, v in (stock_health or {}).items()},
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500