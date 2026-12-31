# db.py
import os

import mysql.connector


def _required_env(name):
    value = os.getenv(name)
    if value is None or not value.strip():
        raise RuntimeError(f"{name} is required")
    return value.strip()


def get_db():
    return mysql.connector.connect(
        host=_required_env("DB_HOST"),
        port=int(_required_env("DB_PORT")),
        user=_required_env("DB_USER"),
        password=os.getenv("DB_PASSWORD", ""),
        database=_required_env("DB_NAME"),
    )


def query(sql, params=None, fetchone=False, commit=False):
    conn = get_db()
    cursor = None
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(sql, params or ())
        if commit:
            conn.commit()
            return cursor.lastrowid
        if fetchone:
            return cursor.fetchone()
        return cursor.fetchall()
    except Exception:
        if commit:
            conn.rollback()
        raise
    finally:
        if cursor is not None:
            cursor.close()
        conn.close()