from app import connect,root
with connect() as db:
    if db.execute("SELECT to_regclass('public.runs')").fetchone()[0] is None:
        db.execute((root/'schema.sql').read_text(encoding='utf-8-sig'))
    db.execute('SELECT mode FROM runs LIMIT 0')
print('Schema ready')
