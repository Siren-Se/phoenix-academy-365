"""One-shot, read-only check of public reference candidates.
No credentials, cookies, learner records or response-body logging.
A successful response is not a content/rights/accessibility certification.
"""
import collections
import concurrent.futures
import ipaddress
import json
import socket
import subprocess
import threading
import urllib.error
import urllib.parse
import urllib.request

inventory = json.loads(subprocess.check_output(["node", "tests/source-inventory.cjs"], text=True))
rows = inventory["rows"]
excluded = {"send.monobank.ua", "siren-se.github.io", "cdn.jsdelivr.net"}
locks = collections.defaultdict(lambda: threading.BoundedSemaphore(2))

def validate(url):
    p = urllib.parse.urlsplit(url)
    if p.scheme != "https" or not p.hostname or p.username or p.password or p.port not in (None, 443):
        raise ValueError("unsafe scheme or credentials")
    h = p.hostname.lower().rstrip(".")
    if h in excluded or h.endswith(".supabase.co"):
        raise ValueError("excluded destination")
    if any(any(x in k.lower() for x in ("token", "key", "secret", "auth", "code", "password"))
           for k, v in urllib.parse.parse_qsl(p.query)):
        raise ValueError("sensitive query")
    if not all(ipaddress.ip_address(a[4][0]).is_global for a in socket.getaddrinfo(h, 443, type=socket.SOCK_STREAM)):
        raise ValueError("non-public destination")

class Redirect(urllib.request.HTTPRedirectHandler):
    max_redirections = 5
    max_repeats = 2
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        validate(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def check(row):
    url = row["url"]
    result = {"url": url, "files": row["files"], "kind": row["kind"]}
    with locks[urllib.parse.urlsplit(url).hostname]:
        try:
            validate(url)
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), Redirect())
            req = urllib.request.Request(url, headers={
                "User-Agent": "PHOENIX-Academy-reference-audit/1.0",
                "Range": "bytes=0-2047", "Accept": "*/*"
            })
            with opener.open(req, timeout=7) as response:
                result["status"] = response.status
                result["classification"] = "reachable"
                content_type = response.headers.get_content_type()
                result["content_type"] = content_type
                if row["kind"] == "image" and not content_type.startswith("image/"):
                    result["classification"] = "image_type_review"
                result["redirected"] = response.geturl() != url
        except urllib.error.HTTPError as e:
            result["status"] = e.code
            result["classification"] = ("not_found_review" if e.code in (404,410) else
                "access_limited" if e.code in (401,403,429,451) else
                "server_error" if e.code >= 500 else "http_review")
            e.close()
        except ValueError:
            result["classification"] = "destination_review"
        except (OSError, urllib.error.URLError, TimeoutError):
            result["classification"] = "network_unverified"
        except Exception:
            result["classification"] = "other_unverified"
    return result

with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
    results = list(pool.map(check, rows))
counts = dict(collections.Counter(r["classification"] for r in results))
assert sum(counts.values()) == len(rows)
print(json.dumps({"candidates": len(rows), "counts": counts}, ensure_ascii=False))
for row in results:
    # Only the original public inventory URL is printed, not redirect targets,
    # cookies, exceptions, bodies or request headers.
    print(json.dumps(row, ensure_ascii=False))
