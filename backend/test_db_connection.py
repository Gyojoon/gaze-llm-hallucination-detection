from dotenv import load_dotenv
import os
from sqlalchemy import inspect

# Load environment variables
load_dotenv()

# Get DATABASE_URL
db_url = os.getenv("DATABASE_URL")
print(f"DATABASE_URL: {db_url}")

# Try to connect
from app.database.database import Database

db = Database()
db.initialize()

# Check if connected to PostgreSQL
if "postgresql" in db_url:
    print("[OK] Connected to PostgreSQL!")
    
    # List tables
    inspector = inspect(db.engine)
    tables = inspector.get_table_names()
    print(f"[OK] Tables created: {len(tables)} tables")
    for table in sorted(tables):
        print(f"  - {table}")
else:
    print("[WARNING] Still using SQLite, not PostgreSQL")
