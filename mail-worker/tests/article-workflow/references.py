"""Run against the local mock Worker on port 8805; no real AI or feed requests."""
import json
import urllib.request
import time

base = 'http://127.0.0.1:8805'
token = None
def req(path, method='GET', data=None):
    headers = {'Content-Type':'application/json'}
    if token:
        headers['Authorization'] = token
    request = urllib.request.Request(base + path, None if data is None else json.dumps(data).encode(), headers, method=method)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)

def api(path, method='GET', data=None):
    result = req('/api/site-content' + path, method, data)
    assert result['code'] == 200, result
    return result['data']

token = req('/api/login', 'POST', {'email':'admin@example.test','password':'local-preview-only-31','agreed':True})['data']['token']
initial = api('/automation')
assert initial['useRecentSources'] is False and initial['polishDrafts'] is False
options = api('/automation', 'PUT', {'useRecentSources':True,'polishDrafts':True})
assert options['useRecentSources'] and options['polishDrafts']
assert 'useRecentSources' not in api('/public')
req('/api/__workflow_reference', 'POST', {})
assert len(api('/automation/sources')['items']) == 1
before = req('/api/__workflow_mock')['calls']
now = int(time.time() * 1000)
req('/api/__workflow_daily?time=' + str(now), 'POST', {})
assert req('/api/__workflow_mock')['calls'] == before, 'Disabled daily generation must not call AI'
api('/automation', 'PUT', {'enabled':True})
req('/api/__workflow_daily?time=' + str(now), 'POST', {})
assert req('/api/__workflow_mock')['calls'] == before + 2, 'One initial draft plus one optional editing call'
status = api('/automation')
assert status['lastStatus'] == 'succeeded', status
draft = api('/articles/' + str(status['lastDraftId']))
assert draft['published'] is False and draft['title'] == '整理后的多邮箱使用指南'
assert draft['slug'].startswith('mail-reference-')
assert 'https://workspaceupdates.googleblog.com/2026/12/test-email.html' in draft['body']
req('/api/__workflow_daily?time=' + str(now), 'POST', {})
assert req('/api/__workflow_mock')['calls'] == before + 2
api('/automation', 'PUT', {'polishDrafts':False})
req('/api/__workflow_reference?empty=1&time=' + str(now + 86400000), 'POST', {})
req('/api/__workflow_daily?time=' + str(now + 86400000), 'POST', {})
assert req('/api/__workflow_mock')['calls'] == before + 3
assert api('/automation')['lastStatus'] == 'succeeded'
api('/automation', 'PUT', {'enabled':False})
print('PASS: opt-in settings, private config, source preview, disabled daily, source attribution, optional editing, daily limit and regular-topic fallback')
