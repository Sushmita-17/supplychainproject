import os
import secrets
from werkzeug.security import generate_password_hash

from db import query


def _get_demo_users():
    admin_password = os.getenv('DEMO_ADMIN_PASSWORD')
    staff_password = os.getenv('DEMO_STAFF_PASSWORD')

    users = []
    if admin_password:
        users.append((
            os.getenv('DEMO_ADMIN_USER', 'demo_admin'),
            os.getenv('DEMO_ADMIN_EMAIL', 'admin@example.local'),
            admin_password,
            'admin',
            'Demo Owner',
        ))
    if staff_password:
        users.append((
            os.getenv('DEMO_STAFF_USER', 'demo_staff'),
            os.getenv('DEMO_STAFF_EMAIL', 'staff@example.local'),
            staff_password,
            'staff',
            'Demo Staff',
        ))
    return users


def seed_demo_users():
    demo_users = _get_demo_users()
    if not demo_users:
        print("[i] Skipping demo user seeding (DEMO_ADMIN_PASSWORD / DEMO_STAFF_PASSWORD not set)")
        return

    for username, email, password, role, full_name in demo_users:
        if not password:
            password = secrets.token_urlsafe(16)
        user = query(
            "SELECT id FROM users WHERE username=%s OR email=%s",
            (username, email),
            fetchone=True,
        )
        password_hash = generate_password_hash(password)

        if user:
            query(
                "UPDATE users SET password_hash=%s, role=%s, is_active=1 WHERE id=%s",
                (password_hash, role, user['id']),
                commit=True,
            )
            continue

        query(
            "INSERT INTO users "
            "(username, email, password_hash, role, full_name, customer_type, company_name) "
            "VALUES (%s,%s,%s,%s,%s,%s,%s)",
            (username, email, password_hash, role, full_name, None, None),
            commit=True,
        )
