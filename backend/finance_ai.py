import ollama
import json
import os

MODEL_NAME = os.getenv('FINANCE_OLLAMA_MODEL', 'gemma3:1b')


def build_verified_analysis(data):
    summary = data.get('summary', {})

    def number(value):
        try:
            return float(value or 0)
        except (TypeError, ValueError):
            return 0.0

    revenue = number(summary.get('total_revenue'))
    profit = number(summary.get('total_profit'))
    cost = number(summary.get('total_cost'))
    margin = number(summary.get('profit_margin_pct'))
    transactions = int(number(summary.get('total_transactions')))
    average_order = number(summary.get('avg_order_value'))
    health_score = int(number(summary.get('health_score')))

    lines = [
        'Verified financial analysis (calculated from transaction records)',
        f'Revenue: ${revenue:,.2f}',
        f'Profit: ${profit:,.2f}',
        f'Cost: ${cost:,.2f}',
        f'Profit margin: {margin:.2f}%',
        f'Transactions: {transactions:,}',
        f'Average order value: ${average_order:,.2f}',
        f'Financial health score: {health_score}/100',
    ]

    categories = data.get('top_categories') or []
    if categories:
        top_category = max(categories, key=lambda row: number(row.get('revenue')))
        lines.append(
            f"Highest-revenue category: {top_category.get('category') or 'Unknown'} "
            f"(${number(top_category.get('revenue')):,.2f})."
        )

    seasons = data.get('by_season') or []
    if seasons:
        highest_season = max(seasons, key=lambda row: number(row.get('revenue')))
        lowest_season = min(seasons, key=lambda row: number(row.get('revenue')))
        lines.append(
            f"Seasonal revenue was highest in {highest_season.get('season') or 'Unknown'} "
            f"(${number(highest_season.get('revenue')):,.2f}) and lowest in "
            f"{lowest_season.get('season') or 'Unknown'} (${number(lowest_season.get('revenue')):,.2f})."
        )

    if revenue <= 0:
        lines.append('Interpretation: no positive revenue is recorded in this transaction set.')
    elif profit < 0:
        lines.append('Interpretation: recorded costs exceed recorded profit for this transaction set.')
    elif margin < 10:
        lines.append('Interpretation: the recorded profit margin is below 10%; review transaction costs and discounts.')
    else:
        lines.append('Interpretation: recorded transactions are profitable at the margin shown above.')

    lines.append('These figures describe recorded transactions; they are not a forecast.')
    return '\n'.join(lines)


def analyze_finance(data):
    summary      = data.get("summary", {})
    health_score = summary.get("health_score", 0)
    revenue      = summary.get("total_revenue", 0)
    profit       = summary.get("total_profit", 0)
    cost         = summary.get("total_cost", 0)
    margin       = summary.get("profit_margin_pct", 0)
    transactions = summary.get("total_transactions", 0)
    avg_order    = summary.get("avg_order_value", 0)

    # Pre-format every section as plain text so AI just reads, never guesses
    categories_lines = "\n".join([
        f"  - {c['category']}: Revenue=${c['revenue']:,.2f}, Profit=${c['profit']:,.2f}, Transactions={c['transactions']}"
        for c in data.get("top_categories", [])
    ]) or "  - No data"

    seasons_lines = "\n".join([
        f"  - {s['season']}: Revenue=${s['revenue']:,.2f}, Profit=${s['profit']:,.2f}, Transactions={s['transactions']}"
        for s in data.get("by_season", [])
    ]) or "  - No data"

    brands_lines = "\n".join([
        f"  - {b['brand']}: Revenue=${b['revenue']:,.2f}, Profit=${b['profit']:,.2f}"
        for b in data.get("top_brands", [])
    ]) or "  - No data"

    stores_lines = "\n".join([
        f"  - {s['store_type']}: Revenue=${s['revenue']:,.2f}, Transactions={s['transactions']}"
        for s in data.get("by_store_type", [])
    ]) or "  - No data"

    locations_lines = "\n".join([
        f"  - {l['location']}: Revenue=${l['revenue']:,.2f}, Transactions={l['transactions']}"
        for l in data.get("by_location", [])
    ]) or "  - No data"

    prompt = f"""You are a financial analyst writing a report using ONLY the exact data below.

STRICT RULES — violation is not allowed:
1. Use ONLY the numbers and category names listed below. Do NOT invent, estimate, or add any values.
2. The only valid product categories are those listed under "Top Categories". Do not add others.
3. The Financial Health Score is EXACTLY {health_score}/100. Do not change or re-estimate it.
4. Do not reference any time period (Q1, Q2, Q3, year) — we have no date data.
5. Be concise. Use bullet points.

========== EXACT DATABASE DATA ==========

SUMMARY:
  Health Score:        {health_score}/100
  Total Revenue:       ${revenue:,.2f}
  Total Profit:        ${profit:,.2f}
  Total Cost:          ${cost:,.2f}
  Profit Margin:       {margin:.2f}%
  Total Transactions:  {transactions}
  Avg Order Value:     ${avg_order:,.2f}

TOP CATEGORIES (use only these names, no others):
{categories_lines}

REVENUE BY SEASON:
{seasons_lines}

TOP BRANDS:
{brands_lines}

BY STORE TYPE:
{stores_lines}

BY LOCATION:
{locations_lines}



Provide brief supplemental commentary only. Do not repeat metrics, invent external market risks,
add categories, or make claims unsupported by these records. If the records do not support a risk
or recommendation, say that there is not enough data to assess it.
"""

    try:
        response = ollama.chat(
            model=MODEL_NAME,
            messages=[{'role': 'user', 'content': prompt}],
            options={"num_predict": 600, "temperature": 0.1}
        )
        return response['message']['content']
    except Exception as e:
        return f"Error connecting to Ollama: {str(e)}\nMake sure Ollama is running with: ollama serve"