"""Integration checks against the local mock Worker on port 8805. Use fresh local state; never run against production."""
import json,urllib.request,urllib.error,sys
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='utf-8')
base='http://127.0.0.1:8805';token=None

def req(path,method='GET',data=None):
 headers={'Content-Type':'application/json'}
 if token:headers['Authorization']=token
 r=urllib.request.Request(base+path,None if data is None else json.dumps(data).encode(),headers,method=method)
 try:r=urllib.request.urlopen(r,timeout=50)
 except urllib.error.HTTPError as e:r=e
 with r:
  text=r.read().decode()
  return json.loads(text) if path.startswith('/api/') and '__workflow_mock' not in path else (r.status,text)

def api(path,method='GET',data=None):
 r=req('/api/site-content'+path,method,data);assert r['code']==200,(path,r);return r['data']
def denied(path,method='POST',data=None):
 r=req('/api/site-content'+path,method,data);assert r['code']!=200,(path,r)

def review(a,source=None):return api('/articles/review','POST',{'id':a['id'],'version':a['version'],'sourceVersion':source and source['version']})

def publish(g):return api('/articles/publish-group','POST',{'id':g['versions'][0]['id'],'versions':[{'id':a['id'],'version':a['version']} for a in g['versions']]})

def save(**kw):
 a={'slug':'workflow-test-2','title':'多邮箱管理测试','seoTitle':'多邮箱收发指南','description':'按用途分配邮箱并逐个核对收发邮件。','body':'先确认当前邮箱地址，再给各个子邮箱分配用途。\n\n## 核对收发\n\n从另一个地址发邮件，确认目标收件箱收到。','language':'zh','published':False};a.update(kw);return api('/articles','POST',a)

for route in ['/articles','/articles/1/group']:
 denied(route,'GET')
denied('/articles/review',data={'id':1})
login=req('/api/login','POST',{'email':'admin@example.test','password':'local-preview-only-31','agreed':True});assert login['code']==200,login;token=login['data']['token']
initial=api('');assert len(initial['articlePage']['items'])==3
source=save();denied('/articles/translate',data={'id':source['id'],'language':'en','sourceVersion':source['version']})
source=review(source)
req('/api/__workflow_mock?fail=ru','POST',{})
def translate(lang):return req('/api/site-content/articles/translate','POST',{'id':source['id'],'language':lang,'sourceVersion':source['version'],'replaceDraft':True})
with ThreadPoolExecutor(max_workers=3) as p:r=list(p.map(translate,['en','ru','ja']))
assert sum(x['code']==200 for x in r)==2,r
g=api('/articles/'+str(source['id'])+'/group');assert len(g['versions'])==3 and not g['canPublish']
denied('/articles/publish-group',data={'id':source['id'],'versions':g['versions']})
req('/api/__workflow_mock','POST',{})
before=json.loads(req('/api/__workflow_mock')[1])['calls']
with ThreadPoolExecutor(max_workers=3) as p:r=list(p.map(translate,['en','ru','ja']))
assert all(x['code']==200 for x in r),r
assert json.loads(req('/api/__workflow_mock')[1])['calls']==before+1
for a in api('/articles/'+str(source['id'])+'/group')['versions']:
 if a['language']!='zh':
  assert not a['published']
  detail=api('/articles/'+str(a['id']));review(detail,source)
g=api('/articles/'+str(source['id'])+'/group');assert g['canPublish'],g
for a in g['versions']:
 path=('' if a['language']=='zh' else '/'+a['language'])+'/help/'+a['slug']+'/'
 assert req(path)[0]==404
published=publish(g);assert all(a['published'] for a in published['versions'])
sitemap=req('/sitemap.xml')[1]
for a in published['versions']:
 path=('' if a['language']=='zh' else '/'+a['language'])+'/help/'+a['slug']+'/'
 status,html=req(path);assert status==200 and path in sitemap
 assert html.count('hreflang=')>=4
# A title or body edit invalidates review and all translations become out of date.
source=api('/articles/'+str(source['id']));source=save(**{**source,'title':'更新后的中文稿','expectedVersion':source['version']})
g=api('/articles/'+str(source['id'])+'/group');assert not source['reviewed'] and not g['canPublish']
assert all(not a['sourceCurrent'] for a in g['versions'] if a['language']!='zh')
denied('/articles/publish-group',data={'id':source['id'],'versions':g['versions']})
# SQL pagination groups languages into a single row; keyword search matches a translated title.
page=api('/articles?pageSize=1&q=Translated');assert page['total']==1 and len(page['items'])==1 and len(page['items'][0]['versions'])==4
assert api('/articles?language=ru')['total']==1
assert api('/articles?state=incomplete')['total']==3
for i in range(22):save(slug='pagination-'+str(i),title='分页文章'+str(i))
p1=api('/articles?pageSize=10');p2=api('/articles?pageSize=10&page=2');assert len(p1['items'])==10 and len(p2['items'])==10
assert not set(a['translationGroup'] for a in p1['items']) & set(a['translationGroup'] for a in p2['items'])
assert len(api('')['articles'])<=80
print('PASS: authorization, source confirmation, partial failure and retry, four reviewed translations, atomic publication, sitemap and hreflang, stale review rejection, grouped keyword/language/status filters and server pagination')
