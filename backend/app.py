from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager, create_access_token,
    jwt_required, get_jwt_identity
)
from werkzeug.security import generate_password_hash, check_password_hash
import mysql.connector

app = Flask(__name__)
CORS(app)

# -------------------------------
# JWT Configuration
# -------------------------------
app.config["JWT_SECRET_KEY"] = "super-secret-key"  # Change for production
jwt = JWTManager(app)

# -------------------------------
# Database Connection
# -------------------------------
def get_db_connection():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="",
        database="supplychainproject"
    )

# -------------------------------
# Register Endpoint
# -------------------------------
@app.route("/register", methods=["POST"])
def register():
    data = request.json
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"message": "Email and password required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    # Check if user already exists
    cursor.execute("SELECT id FROM users WHERE email=%s", (email,))
    if cursor.fetchone():
        cursor.close()
        conn.close()
        return jsonify({"message": "User already exists"}), 409

    # Hash password before storing
    hashed_password = generate_password_hash(password)

    cursor.execute(
        "INSERT INTO users (email, password) VALUES (%s, %s)",
        (email, hashed_password)
    )
    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"message": "Registered successfully"}), 201

# -------------------------------
# Login Endpoint
# -------------------------------
@app.route("/login", methods=["POST"])
def login():
    data = request.json
    email = data.get("email")
    password = data.get("password")

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute(
        "SELECT id, email, password FROM users WHERE email=%s",
        (email,)
    )
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    if not user or not check_password_hash(user["password"], password):
        return jsonify({"message": "Invalid credentials"}), 401

    access_token = create_access_token(identity=user["id"])

    return jsonify({
        "token": access_token,
        "user": {
            "id": user["id"],
            "username": user["email"],
            "role": "Admin"
        }
    }), 200

# -------------------------------
# Dashboard Stats Endpoint
# -------------------------------
@app.route("/api/dashboard/stats", methods=["GET"])
@jwt_required()
def dashboard_stats():
    user_id = get_jwt_identity()

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    # Total Products
    cursor.execute("SELECT COUNT(*) as total FROM products")
    total_products = cursor.fetchone()["total"]

    # Low Stock Items (quantity < 20)
    cursor.execute("SELECT COUNT(*) as low_stock FROM products WHERE quantity < 20")
    low_stock_items = cursor.fetchone()["low_stock"]

    # Pending Orders
    cursor.execute("SELECT COUNT(*) as pending FROM orders WHERE status='Pending'")
    pending_orders = cursor.fetchone()["pending"]

    # Total Revenue
    cursor.execute("SELECT IFNULL(SUM(total_amount),0) as revenue FROM sales")
    total_revenue = cursor.fetchone()["revenue"]

    cursor.close()
    conn.close()

    return jsonify({
        "totalProducts": total_products,
        "lowStock": low_stock_items,
        "pendingOrders": pending_orders,
        "revenue": total_revenue
    })

# -------------------------------
if __name__ == "__main__":
    app.run(debug=True)