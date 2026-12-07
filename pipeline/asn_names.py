"""Display names for local ISPs from RIPE holder strings ("ASNAME Org name")."""
import json
import re
import urllib.request

LEGAL = re.compile(r"\b(s\.\s?r\.\s?o\.?|a\.\s?s\.?|spol\.|z\.\s?s\.|z\.s\.p\.o|SE|družstvo|druzstvo|s\.r\.o)\b", re.I)


def brand(asname: str) -> str:
    b = re.sub(r"(^AS[-_]?|[-_](AS|CZ|NET|ISP|ASN)$|^ASN?[-_])", "", asname, flags=re.I)
    b = b.replace("_", " ").replace("-", " ").strip()
    return b.title() if b.isupper() else b


def display_name(holder: str) -> str:
    holder = holder.split(" - ")[-1].strip().strip('"') if " - " in holder else holder.strip()
    parts = holder.split(" ", 1)
    if len(parts) == 2 and not re.search(r"[a-z]", parts[0][1:] or "x") or (len(parts) == 2 and "-" in parts[0]):
        asname, org = parts
    elif len(parts) == 2 and parts[1].lower().startswith(parts[0].lower()):
        asname, org = parts
    elif len(parts) == 2 and LEGAL.search(parts[1]) and not LEGAL.search(parts[0]):
        asname, org = parts
    elif len(parts) == 2:
        asname, org = parts
    else:
        asname, org = "", holder
    org = org.strip().strip('"')
    if LEGAL.search(org):
        short = re.sub(r"[,\s]*(spol\.\s*s\s*r\.\s*o\.|s\.\s?r\.\s?o\.?|a\.\s?s\.?|SE|z\.\s?s\.\s?p\.\s?o\.?|z\.\s?s\.)\s*$", "", org, flags=re.I).strip(" ,")
        short = re.sub(r"^(Druzstvo|Družstvo)\s+", "", short)
        return short or org
    return brand(asname) if asname else org


def ripe_holder(asn: str) -> str:
    url = f"https://stat.ripe.net/data/as-overview/data.json?resource=AS{asn}"
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)["data"]["holder"] or ""
