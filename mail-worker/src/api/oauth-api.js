import app from '../hono/hono';
import result from "../model/result";
import oauthService from "../service/oauth-service";
import { readAgreedAuthRequest } from './auth-consent';

app.post('/oauth/linuxDo/login', async (c) => {
	const loginInfo = await oauthService.linuxDoLogin(c, await readAgreedAuthRequest(c));
	return c.json(result.ok(loginInfo))
});

app.post('/oauth/github/login', async (c) => {
	const loginInfo = await oauthService.githubLogin(c, await readAgreedAuthRequest(c));
	return c.json(result.ok(loginInfo))
});

app.post('/oauth/google/login', async (c) => {
	const loginInfo = await oauthService.googleLogin(c, await readAgreedAuthRequest(c));
	return c.json(result.ok(loginInfo))
});

app.put('/oauth/bindUser', async (c) => {
	const loginInfo = await oauthService.bindUser(c, await readAgreedAuthRequest(c));
	return c.json(result.ok(loginInfo))
})
