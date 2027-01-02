import argparse
import os
import shutil
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path

from dotenv import load_dotenv


BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(BACKEND_DIR / '.env')

DB_HOST = os.getenv('DB_HOST', 'localhost')
DB_PORT = os.getenv('DB_PORT', '3306')
DB_USER = os.getenv('DB_USER', 'root')
DB_PASSWORD = os.getenv('DB_PASSWORD', '')
DB_NAME = os.getenv('DB_NAME', 'supply_chain_db')
BACKUP_DIR = Path(os.getenv('BACKUP_DIR', str(BACKEND_DIR / 'backups')))
RETENTION_DAYS = int(os.getenv('BACKUP_RETENTION_DAYS', '30'))


def _executable(name):
    executable = shutil.which(name)
    if executable:
        return executable
    possible = [
        r'C:\Program Files\xampp.c\mysql\bin\mysqldump.exe',
        r'C:\xampp\mysql\bin\mysqldump.exe',
    ]
    for path in possible:
        if Path(path).exists():
            return path
    return None


def create_backup():
    mysqldump = _executable('mysqldump')
    if not mysqldump:
        raise RuntimeError('mysqldump is not installed or not available in PATH')

    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now().strftime('%Y%m%d-%H%M%S')
    output = BACKUP_DIR / f"{DB_NAME}-{timestamp}.sql"
    command = [
        mysqldump,
        f"--host={DB_HOST}",
        f"--port={DB_PORT}",
        f"--user={DB_USER}",
        '--single-transaction',
        '--routines',
        '--triggers',
        '--events',
        DB_NAME,
    ]
    environment = os.environ.copy()
    if DB_PASSWORD:
        environment['MYSQL_PWD'] = DB_PASSWORD

    with output.open('wb') as backup_file:
        result = subprocess.run(command, stdout=backup_file, stderr=subprocess.PIPE, env=environment)
    if result.returncode != 0:
        output.unlink(missing_ok=True)
        raise RuntimeError(result.stderr.decode('utf-8', errors='replace').strip())

    apply_retention()
    print(f"Backup created: {output}")
    return output


def restore_backup(backup_file):
    mysql = _executable('mysql')
    if not mysql:
        raise RuntimeError('mysql is not installed or not available in PATH')

    backup = Path(backup_file).resolve()
    if not backup.exists():
        raise FileNotFoundError(f"Backup file not found: {backup}")

    command = [
        mysql,
        f"--host={DB_HOST}",
        f"--port={DB_PORT}",
        f"--user={DB_USER}",
        DB_NAME,
    ]
    environment = os.environ.copy()
    if DB_PASSWORD:
        environment['MYSQL_PWD'] = DB_PASSWORD

    with backup.open('rb') as restore_file:
        result = subprocess.run(command, stdin=restore_file, stderr=subprocess.PIPE, env=environment)
    if result.returncode != 0:
        raise RuntimeError(result.stderr.decode('utf-8', errors='replace').strip())
    print(f"Backup restored: {backup}")


def apply_retention():
    cutoff = datetime.now() - timedelta(days=RETENTION_DAYS)
    deleted = 0
    if not BACKUP_DIR.exists():
        return deleted
    for backup in BACKUP_DIR.glob(f"{DB_NAME}-*.sql"):
        modified = datetime.fromtimestamp(backup.stat().st_mtime)
        if modified < cutoff:
            backup.unlink()
            deleted += 1
    return deleted


def list_backups():
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    backups = sorted(BACKUP_DIR.glob(f"{DB_NAME}-*.sql"), reverse=True)
    if not backups:
        print("No backups found")
        return
    for backup in backups:
        print(f"{backup.name}\t{backup.stat().st_size} bytes")


def main():
    parser = argparse.ArgumentParser(description='Supply Chain database backup tool')
    subparsers = parser.add_subparsers(dest='command', required=True)
    subparsers.add_parser('backup', help='Create a database backup')
    subparsers.add_parser('list', help='List database backups')
    restore = subparsers.add_parser('restore', help='Restore a database backup')
    restore.add_argument('backup_file')
    subparsers.add_parser('cleanup', help='Remove backups older than retention days')
    args = parser.parse_args()

    try:
        if args.command == 'backup':
            create_backup()
        elif args.command == 'restore':
            restore_backup(args.backup_file)
        elif args.command == 'cleanup':
            print(f"Deleted {apply_retention()} old backups")
        else:
            list_backups()
    except Exception as error:
        print(f"Error: {error}", file=sys.stderr)
        raise SystemExit(1)


if __name__ == '__main__':
    main()
