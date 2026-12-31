import argparse
import getpass

from werkzeug.security import generate_password_hash

from db import query


def create_account(username, email, password, role, organization_slug='default'):
    existing = query(
        "SELECT id FROM users WHERE username=%s OR email=%s",
        (username, email),
        fetchone=True,
    )
    if existing:
        raise RuntimeError("Username or email already exists")

    organization = query(
        "SELECT id FROM organizations WHERE slug=%s",
        (organization_slug,),
        fetchone=True,
    )
    if not organization:
        raise RuntimeError("Organization not found")

    user_id = query(
        "INSERT INTO users "
        "(organization_id, username, email, password_hash, role, full_name, is_active) "
        "VALUES (%s, %s, %s, %s, %s, %s, 1)",
        (organization['id'], username, email, generate_password_hash(password), role, username),
        commit=True,
    )
    query(
        "INSERT INTO organization_members (organization_id, user_id, role) VALUES (%s,%s,%s)",
        (organization['id'], user_id, 'owner' if role == 'admin' else role),
        commit=True,
    )


def change_role(username, role):
    user = query(
        "SELECT id, organization_id FROM users WHERE username=%s",
        (username,),
        fetchone=True,
    )
    if not user:
        raise RuntimeError("User not found")

    query(
        "UPDATE users SET role=%s, is_active=1 WHERE id=%s",
        (role, user["id"]),
        commit=True,
    )
    if user.get("organization_id"):
        query(
            "UPDATE organization_members SET role=%s, is_active=1 "
            "WHERE organization_id=%s AND user_id=%s",
            (role, user["organization_id"], user["id"]),
            commit=True,
        )


def main():
    parser = argparse.ArgumentParser(description="Manage Admin and Staff accounts")
    subparsers = parser.add_subparsers(dest="command", required=True)

    create = subparsers.add_parser("create", help="Create a new Admin or Staff account")
    create.add_argument("role", choices=("admin", "staff"))
    create.add_argument("username")
    create.add_argument("email")
    create.add_argument("--organization", default="default")

    promote = subparsers.add_parser("promote", help="Promote an existing account")
    promote.add_argument("username")
    promote.add_argument("role", choices=("admin", "staff"))

    args = parser.parse_args()

    if args.command == "create":
        password = getpass.getpass("Password: ")
        confirmation = getpass.getpass("Confirm password: ")
        if password != confirmation:
            raise RuntimeError("Passwords do not match")
        if len(password) < 8:
            raise RuntimeError("Password must be at least 8 characters")
        create_account(args.username, args.email, password, args.role, args.organization)
        print(f"Created {args.role} account: {args.username}")
    else:
        change_role(args.username, args.role)
        print(f"Updated {args.username}: role={args.role}")


if __name__ == "__main__":
    main()
