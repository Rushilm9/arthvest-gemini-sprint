from app.core.config import SessionLocal
from sqlalchemy import text
session = SessionLocal()
print('68:', session.execute(text("SELECT count(*) FROM discovered_stock WHERE run_id='68c8e20a-8229-4907-8e4e-795f1c543575'")).scalar())
