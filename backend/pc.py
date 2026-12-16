from fastapi import FastAPI
from fastapi.responses import HTMLResponse,FileResponse
from pathlib import Path
from threading import Thread
import app,os,json,time
from openai import OpenAI
from langfuse import Langfuse
from uuid import uuid4
ask="عندي ٥ آلاف ريال وأبغى قطع PC"
api=FastAPI()
result={"status":"waiting","ask":ask}
@api.get("/")
def page():return FileResponse("pc.html")
@api.get("/logo")
def logo():return FileResponse("../docs/Mataa.svg")
@api.get("/result")
def report():return result
def run():
    result.update(status="searching")
    lf=Langfuse()
    try:
        with lf.start_as_current_observation(name="mataa.pc.5000",as_type="generation",model=os.getenv("OPENAI_MODEL")) as span:
            r=OpenAI(timeout=115,max_retries=0).responses.create(model=os.getenv("OPENAI_MODEL"),store=False,tools=[{"type":"web_search","user_location":{"type":"approximate","country":"SA"}}],tool_choice="required",input=ask,instructions="""Answer in Saudi Arabic. Research Saudi stores via web search for one balanced general-purpose compatible desktop tower parts list under SAR 5000, excluding peripherals, clearly mark assumptions. Use individual parts not prebuilt. Include CPU, cooler, board, RAM, SSD, GPU, PSU and case. Give exact model and SAR price with inline source links where found. For missing prices give clearly labelled target budgets instead. Never invent links or call estimates verified. Explain compatibility caveats and shipping. One short line per part, total and remaining budget. Plain text, no tables. Max 350 words.""")
            if not any(i.type=='web_search_call' and i.status=='completed' for i in r.output):raise ValueError()
            links=list(dict.fromkeys(a.url for i in r.output if i.type=='message' for c in i.content for a in getattr(c,'annotations',[]) if a.type=='url_citation' and a.url.startswith('https://')))
            span.update(usage_details={'input':r.usage.input_tokens,'output':r.usage.output_tokens})
            result.update(status="done",body=r.output_text,links=links)
            Path('pc-result.json').write_text(json.dumps(result,ensure_ascii=False),encoding='utf8')
    except Exception as e:
        result.update(status="error",reason=type(e).__name__)
    finally:lf.flush()
if __name__=='__main__':
    import uvicorn
    Thread(target=run,daemon=True).start()
    uvicorn.run(api,host="127.0.0.1",port=8043,access_log=False)
