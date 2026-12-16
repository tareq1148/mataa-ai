"""Explicit trace parenting works even when SSE moves between worker threads."""
from contextlib import contextmanager, ExitStack
from functools import lru_cache
import app

@lru_cache(maxsize=1)
def client():
    from langfuse import Langfuse
    return Langfuse()

def safe(action, **kwargs):
    try:
        return action(**kwargs)
    except Exception as exc:
        print('telemetry unavailable',type(exc).__name__)

def update(span,**fields):
    if span is not None:safe(span.update,**fields)

def root(body):
    if app.tracing():
        return safe(lambda:client().start_observation(name='mataa.chat',as_type='chain',
            input={'image':bool(body.image),'web':body.web,'history_count':len(body.history)}))

@contextmanager
def observe(name,kind='agent',**fields):
    stack=ExitStack()
    span=None
    if app.tracing():
        span=safe(lambda:stack.enter_context(client().start_as_current_observation(
            name='mataa.'+name,as_type=kind,**fields)))
    try:
        yield span
    except Exception as exc:
        update(span,level='ERROR',status_message=type(exc).__name__)
        raise
    finally:
        safe(stack.close)

def usage(span,response,**summary):
    units=getattr(response,'usage',None)
    if units:
        update(span,usage_details={'input':units.input_tokens,'output':units.output_tokens},output=summary)
    else:update(span,output=summary)

def tracked(name,fn):
    def run(s):
        parent=s.get('parent')
        kind='tool' if name in ('prices','budget','report') else 'agent'
        with observe(name,kind,trace_context=parent,input={'attempt':s.get('attempt',0)+1}) as span:
            result=fn(s)
            data=result.get('result') or {}
            update(span,output={'items':len(data.get('items',[])),'sources':len(data.get('sources',[])),
                'pages':data.get('pageCount',0),'retry':result.get('retry',False),
                'clarify':result.get('clarify',False),'reason':result.get('reason','')})
            return result
    return run
