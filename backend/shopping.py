"""Phase 2: direct store search by model number. No LLM calls."""
import json
import re
import subprocess
from pathlib import Path
from typing import TypedDict
from decimal import Decimal
from urllib.parse import urlsplit
from langgraph.graph import StateGraph, START, END
from fastapi import APIRouter, Query

router=APIRouter()
hosts=("sonyworld.sa","saudi.microless.com")
class State(TypedDict,total=False):
    model:str
    raw:list
    sources:list
    offers:list
    report:dict

def plan(s):
    return {"model":s["model"].strip().upper()}

def research(s):
    js="require('./server.cjs').search(process.argv[1]).then(r=>console.log(JSON.stringify(r)))"
    try:
        proc=subprocess.run(["node","-e",js,"--",s["model"]],
            cwd=Path(__file__).resolve().parents[1]/"prototype",capture_output=True,
            encoding="utf8",check=True,timeout=32)
        data=json.loads(proc.stdout)
    except (OSError,subprocess.SubprocessError,ValueError):
        data=[{"error":True} for _ in hosts]
    return {"raw":data}

def compare(s):
    rows=[]
    sources=[]
    for host,source in zip(hosts,s["raw"]):
        sources.append({"host":host,"status":"failed" if source.get("error") else "responded"})
        if source.get("error") or not source.get("time"):
            continue
        for item in source.get("items",[]):
            price=item.get("price")
            if type(price) not in (float,int) or not 0<price<10000000:
                continue
            if item.get("available") is True:
                rows.append(dict(host=host,model_title=item["name"],url=item["url"],
                    price_halala=int(round(Decimal(str(price))*100)),checked_at=source["time"]))
    return {"offers":sorted(rows,key=lambda i:i["price_halala"]),"sources":sources}

def review(s):
    pattern=r'(?<![A-Z0-9])'+r'[\s-]*'.join(re.findall('[A-Z0-9]',s["model"]))+r'(?![A-Z0-9])'
    def valid(row):
        u=urlsplit(row["url"])
        title=row["model_title"].upper()
        return (u.scheme=="https" and u.netloc==row["host"] and row["price_halala"]>0
                and re.search(pattern,title) and not re.search(r'EAR PADS?|COVER FOR|CASE FOR|REPLACEMENT|وسائد|جراب',title))
    return {"offers":list({r["url"]:r for r in s["offers"] if valid(r)}.values())}

def recommend(s):
    status="offers_found" if s["offers"] else ("unavailable" if all(x["status"]=="failed" for x in s["sources"]) else "no_verified_match")
    return {"report":dict(mode="live_stores",status=status,model=s["model"],sources=s["sources"],
        offers=s["offers"],currency="SAR",shipping=None,delivery=None,
        note="الترتيب بسعر السلعة فقط. راجع اللون والنسخة وتكلفة الشحن في المتجر.")}

def build(worker=research):
    g=StateGraph(State)
    prev=START
    for name,fn in zip(("planner","research","comparison","reviewer","recommendation"),(plan,worker,compare,review,recommend)):
        g.add_node(name,fn)
        g.add_edge(prev,name)
        prev=name
    g.add_edge(prev,END)
    return g.compile()

graph=build()

@router.get("/search")
def search(model:str=Query(min_length=3,max_length=40,pattern="^[A-Za-z0-9][A-Za-z0-9-]*[0-9][A-Za-z0-9-]*$")):
    return graph.invoke({"model":model})["report"]
