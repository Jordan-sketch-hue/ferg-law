# Reverses UTF-8 text that was misread as Windows-1252 and saved again. --check only reports.
import io, re, subprocess, sys

def to_byte(ch):
    try:
        return ch.encode("cp1252")
    except UnicodeEncodeError:
        if 0x80 <= ord(ch) <= 0x9F:
            return bytes([ord(ch)])
        raise

# A UTF-8 lead byte followed by its continuation bytes, as cp1252 characters.
CONT = "".join(chr(b) for b in range(0x80, 0xA0)) + bytes(range(0x80, 0xC0)).decode("cp1252", "ignore")
C = "[" + re.escape(CONT) + "]"
SEQ = re.compile(f"[\u00c2-\u00df]{C}|[\u00e0-\u00ef]{C}{{2}}|[\u00f0-\u00f4]{C}{{3}}")

def repair(match):
    try:
        return b"".join(to_byte(c) for c in match.group()).decode("utf-8")
    except (UnicodeError, KeyError):
        return match.group()

def fix(text):
    while True:
        new = SEQ.sub(repair, text)
        if new == text:
            return new
        text = new

check = "--check" in sys.argv
total = 0
files = subprocess.check_output(["git", "ls-files", "src", "public", "supabase", "scripts", "docs"]).decode().splitlines()
for path in files:
    if not re.search(r"\.(tsx?|jsx?|mjs|json|css|html|md|sql|txt|svg|webmanifest)$", path):
        continue
    try:
        old = io.open(path, encoding="utf-8", newline="").read()
    except (UnicodeDecodeError, FileNotFoundError):
        print("NOT UTF-8:", path)
        continue
    new = fix(old)
    if new != old:
        n = sum(1 for a, b in zip(old.split("\n"), new.split("\n")) if a != b)
        total += n
        print(f"{n:4} lines  {path}")
        if not check:
            io.open(path, "w", encoding="utf-8", newline="").write(new)
print("lines", total)
