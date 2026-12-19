import test from 'node:test';
import assert from 'node:assert/strict';
import {articleReferenceFeeds, parseArticleReferences, recentArticleReferences, appendArticleReference, referenceTopicSlug} from '../src/service/article-references.js';
import {articleQuality} from '../src/service/article-editorial.js';

const now = Date.parse('2026-12-19T00:00:00Z');
const source = articleReferenceFeeds[0];
const feed = (link = 'https://workspaceupdates.googleblog.com/2026/12/mail.html', date = 'Fri, 18 Dec 2026 09:00:00 GMT') =>
    `<rss><channel><item><title>Gmail inbox organization</title><link>${link}</link><pubDate>${date}</pubDate><description><![CDATA[<p>Manage email <b>carefully</b>.</p><script>unsafe()</script>]]></description></item></channel></rss>`;

test('extracts bounded plain references, filters unsafe hosts, old/future dates and XML declarations', () => {
    const [reference] = parseArticleReferences(feed(),source,now);
    assert.equal(reference.summary,'Manage email carefully.');
    assert.equal(reference.provider,source.name);
    for (const url of ['http://127.0.0.1/x','https://evil.test/mail','https://user:password@workspaceupdates.googleblog.com/x']) {
        assert.equal(parseArticleReferences(feed(url),source,now).length,0);
    }
    assert.equal(parseArticleReferences(feed(undefined,'Fri, 18 Dec 2020 09:00:00 GMT'),source,now).length,0);
    assert.equal(parseArticleReferences(feed(undefined,'Fri, 25 Dec 2026 09:00:00 GMT'),source,now).length,0);
    assert.equal(parseArticleReferences('<!DOCTYPE rss>'+feed(),source,now).length,0);
});

test('partial feed failure still yields references, repeated previews use the cache', async () => {
    const storage = new Map();
    const env = {kv:{get:async key=>storage.has(key)?JSON.parse(storage.get(key)):null,put:async(key,value)=>storage.set(key,value)}};
    let calls = 0;
    const fetcher = async url => {calls++;if(url.includes('microsoft'))throw new Error('unavailable');return new Response(feed(),{headers:{'content-type':'application/rss+xml'}})};
    const items = await recentArticleReferences(env,now,fetcher);
    assert.equal(items.length,1);
    assert.equal(calls,2);
    assert.deepEqual(await recentArticleReferences(env,now,fetcher),items);
    assert.equal(calls,2);
    assert.match(await referenceTopicSlug(items[0]),/^mail-reference-[a-f0-9]{20}$/);
    const body = appendArticleReference('A user guide.',items[0]);
    assert.ok(body.includes(items[0].url));
    assert.equal(appendArticleReference(body,items[0]),body);
});

test('redirects cannot send fetches to an internal host; complete failures return no references', async () => {
    let calls = 0;
    const items = await recentArticleReferences({},now,async()=>{calls++;return new Response(null,{status:302,headers:{location:'http://127.0.0.1/private'}})});
    assert.deepEqual(items,[]);
    assert.equal(calls,2);
});

test('editorial checks identify missing evidence, not whether prose is AI written', () => {
    const article = {title:'邮箱使用指南',seoTitle:'邮箱使用指南',description:'核对地址并查找来信的步骤和使用注意事项。',body:'研究显示，最新政策改变了邮箱的使用。请先确认完整地址。'};
    assert.ok(articleQuality(article,[]).some(issue=>issue.message.includes('来源链接')));
    assert.ok(!articleQuality({...article,body:article.body+' https://example.test/source'},[]).some(issue=>issue.message.includes('来源链接')));
});
