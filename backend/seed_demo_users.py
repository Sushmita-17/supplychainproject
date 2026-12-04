from werkzeug.security import generate_password_hash

from db import query


DEMO_USERS = (
    ('demo_admin', 'demo-admin@example.test', 'Admin@123', 'admin', 'Demo Admin'),
    ('demo_staff', 'demo-staff@example.test', 'Staff@123', 'staff', 'Demo Staff'),
)


def seed_demo_users():
    for username, email, password, role, full_name in DEMO_USERS:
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