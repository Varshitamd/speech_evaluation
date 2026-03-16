import urllib.request, json, urllib.error, sys

# Force UTF-8 output so Japanese characters don't crash on Windows
sys.stdout.reconfigure(encoding="utf-8")

base = "http://localhost:8000"

print("=== Testing /api/phrase ===")
try:
    req = urllib.request.Request(base + "/api/phrase")
    with urllib.request.urlopen(req, timeout=5) as resp:
        raw = resp.read()
        data = json.loads(raw.decode("utf-8"))
        print(f"[{resp.status}] OK")
        print(f"  id: {data.get('id')}")
        print(f"  japanese_text: {data.get('japanese_text')}")
        print(f"  romaji: {data.get('romaji')}")
        print(f"  english_meaning: {data.get('english_meaning')}")
        print(f"  level: {data.get('level')}")
except urllib.error.HTTPError as e:
    raw = e.read()
    print(f"[HTTP {e.code}] ERROR: {raw.decode('utf-8')}")
except Exception as e:
    print(f"[EXCEPTION]: {e}")

print()
print("=== Testing /api/teacher/login ===")
token = ""
try:
    data = json.dumps({"email": "teacher@sakura.com", "password": "teacher123"}).encode("utf-8")
    req = urllib.request.Request(
        base + "/api/teacher/login",
        data=data,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=5) as resp:
        result = json.loads(resp.read().decode("utf-8"))
        token = result.get("access_token", "")
        print(f"[{resp.status}] OK — token received: {bool(token)}")
except urllib.error.HTTPError as e:
    raw = e.read()
    print(f"[HTTP {e.code}] ERROR: {raw.decode('utf-8')}")
except Exception as e:
    print(f"[EXCEPTION]: {e}")

print()
print("=== Testing /api/teacher/submissions ===")
if token:
    try:
        req = urllib.request.Request(
            base + "/api/teacher/submissions",
            headers={"Authorization": f"Bearer {token}"}
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            raw = resp.read()
            result = json.loads(raw.decode("utf-8"))
            subs = result.get("submissions", [])
            print(f"[{resp.status}] OK — {len(subs)} submission(s) found")
            for s in subs[:2]:
                print(f"  id={s.get('id')} name={s.get('student_name')} score={s.get('score')}")
    except urllib.error.HTTPError as e:
        raw = e.read()
        print(f"[HTTP {e.code}] ERROR: {raw.decode('utf-8')}")
    except Exception as e:
        print(f"[EXCEPTION]: {e}")
else:
    print("No token — skipping")

print()
print("=== Checking for schema issues in /api/phrase response ===")
try:
    req = urllib.request.Request(base + "/api/phrase")
    with urllib.request.urlopen(req, timeout=5) as resp:
        raw = resp.read()
        result = json.loads(raw.decode("utf-8"))
        required_keys = ["id", "japanese_text", "romaji", "english_meaning", "level"]
        missing = [k for k in required_keys if k not in result]
        if missing:
            print(f"[WARN] Missing fields in phrase response: {missing}")
        else:
            print(f"[OK] All required phrase fields present: {list(result.keys())}")
except Exception as e:
    print(f"[EXCEPTION]: {e}")
