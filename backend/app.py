from pathlib import Path
from uuid import uuid4
import os, time
from typing import TypedDict
from dotenv import load_dotenv
import psycopg
from fastapi import FastAPI, HTTPException
from langgraph.graph import StateGraph, START, END

root = Path(__file__).parent
load_dotenv(root / ".env")
if not os.getenv("DATABASE_URL") and (root / ".env.db").is_file():
    from dotenv import dotenv_values
    os.environ["DATABASE_URL"] = dotenv_values(root / ".env.db")["DATABASE_URL"]
app = FastAPI(title="MATAA · Phase 2")
owner = uuid4()  # local diagnostics only

def connect():
    return psycopg.connect(os.environ["DATABASE_URL"], connect_timeout=4)

def configured(*names):
    return all(os.getenv(n, "").strip() for n in names)

def tracing():
    return configured("LANGFUSE_PUBLIC_KEY","LANGFUSE_SECRET_KEY","LANGFUSE_BASE_URL")

@app.get("/health")
def health():
    try:
        with connect() as db:
            db.execute("SELECT mode FROM runs LIMIT 0")
        database = True
    except Exception:
        database = False
    return dict(database=database, openai_configured=configured("OPENAI_API_KEY"),
                langfuse_configured=tracing(), phase=2)

class Check(TypedDict, total=False):
    subtotal: int
    shipping: int | None
    budget: int
    retries: int
    status: str
    total: int | None

def assess(s):
    if s["shipping"] is None:
        return dict(status="partial", total=None)
    total = s["subtotal"] + s["shipping"]
    return dict(total=total, status="within_budget" if total<=s["budget"] else "over_budget")

def route(s):
    return "retry" if s["status"]=="over_budget" and s["retries"]<2 else END

def build_graph(next_offer):
    graph=StateGraph(Check)
    graph.add_node("check",assess)
    graph.add_node("retry",lambda s:dict(**next_offer(s["retries"]+1),retries=s["retries"]+1))
    graph.add_edge(START,"check")
    graph.add_conditional_edges("check",route)
    graph.add_edge("retry","check")
    return graph.compile()

def totals(db,run,basket):
    rows=db.execute("""SELECT s.id,s.shipping_halala,s.extra_fees_halala,
        sum(i.quantity*o.price_halala),bool_and(o.merchant=s.merchant)
        FROM shipments s JOIN items i ON (i.run_id,i.basket_id,i.shipment_id)=(s.run_id,s.basket_id,s.id)
        JOIN offers o ON (o.run_id,o.id)=(i.run_id,i.offer_id)
        WHERE s.run_id=%s AND s.basket_id=%s GROUP BY s.run_id,s.basket_id,s.id""",(run,basket)).fetchall()
    if not rows or not all(r[4] for r in rows):
        raise ValueError("Invalid basket")
    fees=None if any(None in r[1:3] for r in rows) else sum(r[1]+r[2] for r in rows)
    return dict(subtotal=int(sum(r[3] for r in rows)),shipping=fees)

@app.post("/diagnostics/local")
def local():
    start=time.monotonic()
    run=uuid4()
    with connect() as db:
        db.execute("INSERT INTO runs(id,owner_id,status,budget_halala,mode) VALUES(%s,%s,'started',300000,'fixture')",(run,owner))
        def sample(n):
            basket,shipment=uuid4(),uuid4()
            db.execute("INSERT INTO baskets(run_id,id) VALUES (%s,%s)",(run,basket))
            db.execute("INSERT INTO shipments(run_id,basket_id,id,merchant,shipping_halala,extra_fees_halala) VALUES(%s,%s,%s,'demo',8000,0)",(run,basket,shipment))
            for price in (200000,95000 if not n else 85000):
                offer=uuid4()
                db.execute("INSERT INTO offers VALUES(%s,%s,'demo','fixture','https://example.invalid',now(),true,%s)",(run,offer,price))
                db.execute("INSERT INTO items VALUES(%s,%s,%s,%s,1)",(run,basket,shipment,offer))
            db.execute("INSERT INTO events(run_id,seq,kind,agent) VALUES(%s,%s,'fixture.loaded','budget')",(run,n+1))
            return totals(db,run,basket)
        result=build_graph(sample).invoke(dict(**sample(0),budget=300000,retries=0))
        db.execute("UPDATE runs SET status=%s,retry_count=%s WHERE id=%s",(result["status"],result["retries"],run))
        db.execute("INSERT INTO events(run_id,seq,kind,duration_ms) VALUES(%s,10,'completed',%s)",(run,int((time.monotonic()-start)*1000)))
    return dict(mode="fixture",run_id=str(run),amount_unit="halala",**result)

def live():
    if not configured("OPENAI_API_KEY"):
        raise HTTPException(503,"OPENAI_API_KEY missing")
    from openai import OpenAI
    run=uuid4()
    with connect() as db:
        db.execute("INSERT INTO runs(id,owner_id,status,mode) VALUES(%s,%s,'started','live')",(run,owner))
    t=time.monotonic()
    status="failed"
    trace=None
    try:
        r=OpenAI(timeout=45,max_retries=0).responses.create(
            model=os.getenv("OPENAI_MODEL") or "gpt-4.1-mini",store=False,
            tools=[{"type":"web_search"}],tool_choice="required",
            input="Find a Saudi store page for Sony WH-1000XM5, cite the direct source. No purchasing.")
        links=[a.url for item in r.output if item.type=="message" for c in item.content
               for a in getattr(c,"annotations",[]) if a.type=="url_citation" and a.url.startswith("https://")]
        if not links or not any(i.type=="web_search_call" and i.status=="completed" for i in r.output):
            raise ValueError("No live evidence")
        status="completed"
        if tracing():
            try:
                from langfuse import Langfuse
                lf=Langfuse()
                with lf.start_as_current_observation(name="mataa.live.check",as_type="span",metadata={"sources":len(links)}):
                    trace=lf.get_current_trace_id()
                lf.flush()
            except Exception:
                trace=None
        return dict(mode="live",sources=links,trace_id=trace)
    except Exception:
        raise HTTPException(502,"Live search failed or missing evidence") from None
    finally:
        with connect() as db:
            db.execute("UPDATE runs SET status=%s,trace_id=%s WHERE id=%s",(status,trace,run))
            db.execute("INSERT INTO events(run_id,seq,kind,duration_ms) VALUES(%s,1,%s,%s)",(run,status,int((time.monotonic()-t)*1000)))



from shopping import router
app.include_router(router)

