import sqlite3, glob, os
for f in ["prisma/prod.db", "prisma/dev.db", "prod.db", "dev.db"]:
    if not os.path.exists(f):
        continue
    c = sqlite3.connect(f)
    try:
        rows = c.execute("select code, type, name, paymentStatus, kisNumber from Registration").fetchall()
        print(f, "| total:", len(rows), "| kis:", [r for r in rows if r[1] == "kis"])
    except Exception as e:
        print(f, "| error:", e)
    c.close()
print("cwd:", os.getcwd())
