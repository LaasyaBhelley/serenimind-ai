import requests
import json

try:
    r = requests.post("http://127.0.0.1:5000/api/chat", json={"message": "hello"})
    with open("response.txt", "w", encoding="utf-8") as f:
        f.write(str(r.status_code) + "\n")
        f.write(json.dumps(r.json(), ensure_ascii=False))
except Exception as e:
    print(e)
