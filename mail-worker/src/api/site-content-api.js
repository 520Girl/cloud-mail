import { bodyLimit } from 'hono/body-limit';
import app from '../hono/hono';
import result from '../model/result';
import BizError from '../error/biz-error';
import siteContentService, { readSiteSettings } from '../service/site-content-service.js';

app.get('/site-content/public', async c => c.json(result.ok(await readSiteSettings(c.env))));

app.get('/site-content', async c => c.json(result.ok(await siteContentService.adminData(c.env))));

app.put('/site-content/settings', async c => {
	return c.json(result.ok(await siteContentService.saveSettings(c.env, await c.req.json())));
});

app.get('/site-content/automation', async c => {
	return c.json(result.ok(await siteContentService.getAutomation(c.env)));
});

app.get('/site-content/automation/sources', async c => {
	return c.json(result.ok(await siteContentService.recentReferences(c.env)));
});

app.put('/site-content/automation', async c => {
	return c.json(result.ok(await siteContentService.setAutomation(c.env, await c.req.json())));
});

app.post('/site-content/image', bodyLimit({
	maxSize: 6 * 1024 * 1024,
	onError: () => { throw new BizError('图片不得超过 4 MB。', 413); }
}), async c => {
	return c.json(result.ok(await siteContentService.uploadImage(c, await c.req.json())));
});

app.get('/site-content/articles', async c => {
	return c.json(result.ok(await siteContentService.listArticleGroups(c.env, c.req.query())));
});

app.get('/site-content/articles/:id/group', async c => {
	return c.json(result.ok(await siteContentService.articleGroup(c.env, c.req.param('id'))));
});

app.post('/site-content/articles/review', async c => {
	return c.json(result.ok(await siteContentService.reviewArticle(c.env, await c.req.json())));
});

app.post('/site-content/articles/publish-group', async c => {
	return c.json(result.ok(await siteContentService.publishArticleGroup(c.env, await c.req.json())));
});

app.get('/site-content/articles/:id', async c => {
	return c.json(result.ok(await siteContentService.adminReadArticle(c.env, c.req.param('id'))));
});

app.post('/site-content/articles', async c => {
	return c.json(result.ok(await siteContentService.saveArticle(c.env, await c.req.json())));
});

app.post('/site-content/articles/check', async c => {
	return c.json(result.ok(await siteContentService.checkArticle(c.env, await c.req.json())));
});

app.post('/site-content/articles/optimize', async c => {
	return c.json(result.ok(await siteContentService.optimizeArticle(c.env, await c.req.json())));
});

app.post('/site-content/articles/translate', async c => {
	return c.json(result.ok(await siteContentService.translateArticle(c.env, await c.req.json())));
});

app.delete('/site-content/articles/:id', async c => {
	await siteContentService.deleteArticle(c.env, c.req.param('id'));
	return c.json(result.ok());
});

app.post('/site-content/ai', async c => {
	return c.json(result.ok(await siteContentService.draftArticle(c.env, await c.req.json())));
});
