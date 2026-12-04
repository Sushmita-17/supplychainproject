from flask import Blueprint, request, jsonify, make_response
import json
import csv
import io
from db import query
from finance_ai import MODEL_NAME, analyze_finance, build_verified_analysis

finance_bp = Blueprint('finance', __name__)

DEFAULT_MODEL = MODEL_NAME


def safe_float(val):
    try:
        return round(float(val or 0), 2)
    except Exception:
        return 0


def serialize(obj):
    """Convert Decimal/date types to JSON-safe types."""
    if isinstance(obj, list):
        return [serialize(i) for i in obj]
    if isinstance(obj, dict):
        return {k: serialize(v) for k, v in obj.items()}
    try:
        import decimal
        if isinstance(obj, decimal.Decimal):
            return float(obj)
    except Exception:
        pass
    try:
        import datetime
        if isinstance(obj, (datetime.date, datetime.datetime)):
            return str(obj)
    except Exception:
        pass
    return obj


def get_financial_data():
    """Fetch all financial data directly from DB."""
    try:
        totals = query("""
            SELECT 
                COALESCE(SUM(revenue), 0)                        AS total_revenue,
                COALESCE(SUM(revenue * profit_margin / 100), 0)  AS total_profit,
                COUNT(*)                                         AS total_transactions,
                COALESCE(AVG(price), 0)                          AS avg_order_value
            FROM transactions
        """, fetchone=True) or {}

        top_categories = query("""
            SELECT 
                category,
                SUM(revenue)                       AS revenue,
                SUM(revenue * profit_margin / 100) AS profit,
                COUNT(*)                           AS transactions
            FROM transactions
            GROUP BY category
            ORDER BY revenue DESC
            LIMIT 5
        """) or []

        by_season = query("""
            SELECT 
                season,
                SUM(revenue)                       AS revenue,
                SUM(revenue * profit_margin / 100) AS profit,
                COUNT(*)                           AS transactions
            FROM transactions
            GROUP BY season
            ORDER BY FIELD(season, 'Spring', 'Summer', 'Fall', 'Winter')
        """) or []

        by_location = query("""
            SELECT 
                location,
                SUM(revenue) AS revenue,
                COUNT(*)     AS transactions
            FROM transactions
            GROUP BY location
            ORDER BY revenue DESC
            LIMIT 5
        """) or []

        by_store = query("""
            SELECT 
                store_type,
                SUM(revenue) AS revenue,
                COUNT(*)     AS transactions
            FROM transactions
            GROUP BY store_type
            ORDER BY revenue DESC
        """) or []

        top_brands = query("""
            SELECT 
                brand,
                SUM(revenue)                       AS revenue,
                SUM(revenue * profit_margin / 100) AS profit
            FROM transactions
            GROUP BY brand
            ORDER BY revenue DESC
            LIMIT 5
        """) or []

        return serialize({
            "totals":         totals,
            "top_categories": top_categories,
            "by_season":      by_season,
            "by_location":    by_location,
            "by_store":       by_store,
            "top_brands":     top_brands,
        })

    except Exception as e:
        return {"error": str(e)}


def calculate_health_score(totals):
    revenue      = float(totals.get('total_revenue') or 0)
    profit       = float(totals.get('total_profit') or 0)
    transactions = float(totals.get('total_transactions') or 0)
    avg_order    = float(totals.get('avg_order_value') or 0)

    score  = 50
    margin = (profit / revenue * 100) if revenue > 0 else 0

    if margin >= 30:   score += 25
    elif margin >= 20: score += 15
    elif margin >= 10: score += 5
    else:              score -= 10

    if transactions >= 1000:   score += 15
    elif transactions >= 500:  score += 10
    elif transactions >= 100:  score += 5
    else:                      score -= 5

    if avg_order >= 300:   score += 10
    elif avg_order >= 150: score += 5
    elif avg_order < 50:   score -= 5

    return max(0, min(100, round(score)))


@finance_bp.route("/ai-analysis", methods=["POST"])
def ai_analysis():
    try:
        # Always fetch fresh accurate data from DB — ignore frontend payload
        db_data      = get_financial_data()
        totals       = db_data.get('totals') or {}
        health_score = calculate_health_score(totals)

        revenue      = safe_float(totals.get('total_revenue'))
        profit       = safe_float(totals.get('total_profit'))
        transactions = int(totals.get('total_transactions') or 0)
        avg_order    = safe_float(totals.get('avg_order_value'))
        margin       = round((profit / revenue * 100), 2) if revenue > 0 else 0
        cost         = round(revenue - profit, 2)

        # Clean structured data passed to AI
        ai_data = {
            "summary": {
                "total_revenue":      revenue,
                "total_profit":       profit,
                "total_cost":         cost,
                "profit_margin_pct":  margin,
                "total_transactions": transactions,
                "avg_order_value":    avg_order,
                "health_score":       health_score,  # DB-calculated, locked
            },
            "top_categories": [
                {
                    "category":     r.get("category"),
                    "revenue":      safe_float(r.get("revenue")),
                    "profit":       safe_float(r.get("profit")),
                    "transactions": int(r.get("transactions") or 0),
                }
                for r in (db_data.get('top_categories') or [])
            ],
            "by_season": [
                {
                    "season":       r.get("season"),
                    "revenue":      safe_float(r.get("revenue")),
                    "profit":       safe_float(r.get("profit")),
                    "transactions": int(r.get("transactions") or 0),
                }
                for r in (db_data.get('by_season') or [])
            ],
            "top_brands": [
                {
                    "brand":   r.get("brand"),
                    "revenue": safe_float(r.get("revenue")),
                    "profit":  safe_float(r.get("profit")),
                }
                for r in (db_data.get('top_brands') or [])
            ],
            "by_store_type": [
                {
                    "store_type":   r.get("store_type"),
                    "revenue":      safe_float(r.get("revenue")),
                    "transactions": int(r.get("transactions") or 0),
                }
                for r in (db_data.get('by_store') or [])
            ],
            "by_location": [
                {
                    "location":     r.get("location"),
                    "revenue":      safe_float(r.get("revenue")),
                    "transactions": int(r.get("transactions") or 0),
                }
                for r in (db_data.get('by_location') or [])
            ],
        }

        verified_analysis = build_verified_analysis(ai_data)
        ai_commentary = analyze_finance(ai_data)

        return jsonify({
            "success":      True,
            "model":        DEFAULT_MODEL,
            "analysis":     verified_analysis,
            "ai_commentary": ai_commentary,
            "health_score": health_score,   # always from DB calculation
            "data":         ai_data,
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500


@finance_bp.route("/summary", methods=["GET"])
def summary():
    try:
        totals = query("""
            SELECT 
                COALESCE(SUM(revenue), 0)                        AS total_revenue,
                COALESCE(SUM(revenue * profit_margin / 100), 0)  AS total_profit,
                COUNT(*)                                         AS total_transactions,
                COALESCE(AVG(price), 0)                          AS avg_order_value
            FROM transactions
        """, fetchone=True) or {}

        trend = query("""
            SELECT 
                season                             AS period,
                SUM(revenue)                       AS revenue,
                SUM(revenue * profit_margin / 100) AS profit
            FROM transactions
            GROUP BY season
            ORDER BY FIELD(season, 'Spring', 'Summer', 'Fall', 'Winter')
        """) or []

        top_products = query("""
            SELECT 
                category     AS name,
                SUM(revenue) AS revenue
            FROM transactions
            GROUP BY category
            ORDER BY revenue DESC
            LIMIT 5
        """) or []

        return jsonify(serialize({
            "totals":        totals,
            "revenue_trend": trend,
            "top_products":  top_products,
            "analysis_model": DEFAULT_MODEL,
        }))

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@finance_bp.route("/profit-margin", methods=["GET"])
def profit_margin():
    try:
        data = query("""
            SELECT 
                season                             AS date,
                SUM(revenue)                       AS revenue,
                SUM(revenue * profit_margin / 100) AS profit
            FROM transactions
            GROUP BY season
            ORDER BY FIELD(season, 'Spring', 'Summer', 'Fall', 'Winter')
        """) or []

        return jsonify(serialize(data))

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@finance_bp.route("/export-csv", methods=["GET"])
def export_csv():
    try:
        totals = query("""
            SELECT 
                COALESCE(SUM(revenue), 0)                        AS total_revenue,
                COALESCE(SUM(revenue * profit_margin / 100), 0)  AS total_profit,
                COUNT(*)                                         AS total_transactions,
                COALESCE(AVG(price), 0)                          AS avg_order_value
            FROM transactions
        """, fetchone=True) or {}

        rows = query("""
            SELECT 
                season,
                category,
                brand,
                location,
                store_type,
                SUM(revenue)                       AS total_revenue,
                SUM(revenue * profit_margin / 100) AS total_profit,
                COUNT(*)                           AS transactions,
                AVG(price)                         AS avg_price,
                AVG(discount_percentage)           AS avg_discount,
                AVG(delivery_days)                 AS avg_delivery_days
            FROM transactions
            GROUP BY season, category, brand, location, store_type
            ORDER BY total_revenue DESC
        """) or []

        health_score = calculate_health_score(totals)

        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow(["=== FINANCIAL SUMMARY ==="])
        writer.writerow(["Health Score",       f"{health_score}/100"])
        writer.writerow(["Total Revenue",      safe_float(totals.get("total_revenue"))])
        writer.writerow(["Total Profit",       safe_float(totals.get("total_profit"))])
        writer.writerow(["Total Transactions", totals.get("total_transactions", 0)])
        writer.writerow(["Avg Order Value",    safe_float(totals.get("avg_order_value"))])
        writer.writerow([])

        writer.writerow(["=== DETAILED BREAKDOWN ==="])
        writer.writerow(["Season", "Category", "Brand", "Location", "Store Type",
                         "Total Revenue", "Total Profit", "Transactions",
                         "Avg Price", "Avg Discount %", "Avg Delivery Days"])

        for row in rows:
            writer.writerow([
                row.get("season"),
                row.get("category"),
                row.get("brand"),
                row.get("location"),
                row.get("store_type"),
                safe_float(row.get("total_revenue")),
                safe_float(row.get("total_profit")),
                row.get("transactions"),
                safe_float(row.get("avg_price")),
                safe_float(row.get("avg_discount")),
                safe_float(row.get("avg_delivery_days")),
            ])

        output.seek(0)
        response = make_response(output.getvalue())
        response.headers["Content-Disposition"] = "attachment; filename=financial_report.csv"
        response.headers["Content-Type"] = "text/csv"
        return response

    except Exception as e:
        return jsonify({"error": str(e)}), 500