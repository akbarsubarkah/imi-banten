import sqlite3
c = sqlite3.connect("prisma/prod.db")
c.row_factory = sqlite3.Row
print("kolom:", [r[1] for r in c.execute("pragma table_info(Registration)")])
for code in ("KIS-2026-DEMO02", "KIS-2026-3VKHTH"):
    r = c.execute("select * from Registration where code=?", (code,)).fetchone()
    print(code, "->", dict(r) if r else "tidak ada")
c.close()
