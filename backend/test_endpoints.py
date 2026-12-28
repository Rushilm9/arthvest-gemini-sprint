import urllib.request; import json; import time; 
endpoints = ['/market/dashboard', '/market/news', '/analysis/discover/cached', '/evals/summary']
print('Testing endpoints...')
for ep in endpoints:
  try:
    req = urllib.request.Request('http://127.0.0.1:8000' + ep)
    start = time.time()
    with urllib.request.urlopen(req) as response:
      data = response.read()
      print(f'[OK] {ep} -> HTTP {response.status} ({len(data)} bytes, {time.time()-start:.2f}s)')
  except Exception as e:
    print(f'[ERROR] {ep} -> {e}')
