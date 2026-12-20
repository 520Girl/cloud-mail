"""Local-only D1 integration checks: start this fixture on 127.0.0.1:8806 with fresh local state."""
import json
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET

base='http://127.0.0.1:8806'
day=1797667200000
def req(path,method='GET',data=None):
    request=urllib.request.Request(base+path,None if data is None else json.dumps(data).encode(),{'Content-Type':'application/json'},method=method)
    with urllib.request.urlopen(request,timeout=90) as response:
        return response.read().decode() if path=='/sitemap.xml' else json.load(response)

def run():return req('/run?time='+str(day),'POST')
def enable():return req('/options','PUT',{'enabled':True,'autoPublish':True})

initial=req('/reset');assert not initial['autoPublish'] and not initial['enabled']
assert run()['calls']==0
options=enable();assert options['autoPublish'] and options['polishDrafts']
try:req('/options','PUT',{'polishDrafts':False});raise AssertionError('Must require polishing')
except urllib.error.HTTPError as error:assert error.code==400
assert 'autoPublish' not in req('/public')
outcome=run();assert outcome['lastStatus']=='auto-published',outcome
assert outcome['calls']==12 and len(outcome['polished'])==4 and len(outcome['assessed'])==4,outcome
assert outcome['dbCalls']+outcome['calls']<=50,('Keep the routine within free per-invocation request limits',outcome)
group=req('/group?id='+str(outcome['lastDraftId']))
assert len(group['versions'])==4 and all(article['published'] for article in group['versions']),group
assert all(not article['reviewed'] for article in group['versions']),'Must not fabricate human approval'
root=ET.fromstring(req('/sitemap.xml'));ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','x':'http://www.w3.org/1999/xhtml'}
assert len(root.findall('s:url',ns))==13
assert len(root.findall('s:url',ns)[-1].findall('x:link',ns))==4
assert run()['calls']==12,'One run per day'

for mode,expected in [('reject','needs-review'),('failure','failed'),('polish-failure','failed'),('disabled','needs-review'),('changed','needs-review'),('duplicate','needs-review')]:
    req('/reset?mode='+mode);enable();outcome=run()
    assert outcome['lastStatus']==expected,(mode,outcome)
    assert outcome['lastDraftId'] and outcome['lastReasons'],(mode,outcome)
    group=req('/group?id='+str(outcome['lastDraftId']))
    assert all(not article['published'] for article in group['versions']),(mode,group)
    assert all(not article['reviewed'] for article in group['versions'])
    assert len(ET.fromstring(req('/sitemap.xml')).findall('s:url',ns))==(10 if mode=='duplicate' else 9)
    if mode=='duplicate':assert outcome['remembered'] and any('重合' in reason for reason in outcome['lastReasons'])

req('/reset');req('/options','PUT',{'enabled':True});outcome=run()
assert outcome['lastStatus']=='succeeded' and outcome['calls']==1
assert not req('/group?id='+str(outcome['lastDraftId']))['versions'][0]['published']
print('PASS: default off, mandatory polishing, four-language atomic publication, real D1 guards, bounded query count, no fake human approvals, quality/translation failure retention, duplicate memory, sitemap and daily limit')
