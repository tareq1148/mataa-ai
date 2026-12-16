from studio import *
from fastapi.testclient import TestClient
client=TestClient(api)
def query(**params):
 r=client.post('/ask',json=params,headers={'origin':'http://localhost:8046','x-mataa':'chat'})
 print(r.status_code)
 return r.json()
if __name__=="__main__":
 q='عندي ٥ آلاف ريال وأبغى قطع PC'
 a=query(text=q)
 print(a['answer'])
 b=query(text='ألعاب 1080p، القطع فقط',history=[dict(q=q,a=a['answer'])])
 print(b.get('answer','')[:140],len(b.get('items',[])),b.get('searched'))
