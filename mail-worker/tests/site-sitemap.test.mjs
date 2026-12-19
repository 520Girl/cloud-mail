import test from 'node:test';
import assert from 'node:assert/strict';
import {DOMParser} from 'linkedom';
import {renderSiteSitemap} from '../src/const/site-sitemap.js';

const origin = 'https://mail.example.test';
const parse = xml => [...new DOMParser().parseFromString(xml,'application/xml').querySelectorAll('url')].map(node => ({
    href:node.querySelector('loc').textContent,
    modified:node.querySelector('lastmod')?.textContent,
    alternates:[...node.querySelectorAll('xhtml\\:link')].map(link => [link.getAttribute('hreflang'),link.getAttribute('href')]),
}));

test('home and help versions have complete reciprocal alternate sets', () => {
    const xml = renderSiteSitemap(origin);
    assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
    const pages = parse(xml);
    assert.equal(pages.length,9);
    for (const path of ['/','/en/','/ru/','/ja/']) {
        const page = pages.find(item=>item.href===origin+path);
        assert.equal(page.alternates.length,5);
        assert.deepEqual(page.alternates,pages[0].alternates);
        assert.ok(page.alternates.some(([language,href])=>language==='x-default' && href===origin+'/'));
        const help = pages.find(item=>item.href===origin+path+'help/');
        assert.equal(help.alternates.length,4);
        assert.deepEqual(help.alternates,pages.find(item=>item.href===origin+'/help/').alternates);
    }
    assert.deepEqual(pages.find(item=>item.href===origin+'/contact/').alternates,[]);
});

test('articles link only to published variants of their own group, including themselves', () => {
    const articles = ['zh','en','ru','ja'].map((language,id)=>({id,language,slug:'mail-'+language,
        translationGroup:'one',published:true,updatedAt:'2026-12-01T09:00:00.000Z'}));
    articles.push({id:5,language:'zh',slug:'unrelated',translationGroup:'two',published:1});
    articles.push({id:6,language:'en',slug:'unpublished',translationGroup:'two',published:false});
    const pages = parse(renderSiteSitemap(origin,articles));
    assert.equal(pages.length,14);
    assert.ok(!pages.some(item=>item.href.includes('unpublished')));
    const translated = pages.find(item=>item.href.endsWith('/mail-en/'));
    assert.equal(translated.alternates.length,4);
    assert.equal(translated.modified,'2026-12-01T09:00:00.000Z');
    for (const [,href] of translated.alternates) assert.deepEqual(pages.find(item=>item.href===href).alternates,translated.alternates);
    assert.equal(pages.find(item=>item.href.endsWith('/unrelated/')).alternates.length,1);
    articles[2].published = false;
    const updated = parse(renderSiteSitemap(origin,articles));
    assert.ok(!updated.some(item=>item.href.endsWith('/mail-ru/')));
    assert.equal(updated.find(item=>item.href.endsWith('/mail-en/')).alternates.length,3);
});
