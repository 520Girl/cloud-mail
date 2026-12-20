// Local integration fixture only. Never use as a production Worker entry point.
import service, {runDailyArticle, listPublishedArticles, readSiteSettings} from '../../src/service/site-content-service.js';
import {renderSiteSitemap} from '../../src/const/site-sitemap.js';

const body='## 先确认待处理的信息\n\n收到需要跟进的邮件后，先确认当前正在查看哪一个邮箱，再核对完整发件地址与收件人。不要仅凭发件人显示名称判断身份，也不要在不认识的链接中填写密码。根据主题、时间和已有往来缩小查找范围，找到原先讨论的事情后再开始回复。\n\n## 回复前核对附件\n\n例如对方要求补充材料，先确认这次需要提供的文件，再检查附件名称和实际内容是否一致，避免把旧稿或包含私人信息的文件发出去。正文写清楚补充了什么，以及还有什么需要对方确认。发送前再次检查发件邮箱、收件地址和附件内容，确保这封信属于当前联系场景。\n\n## 确认结果与求助\n\n发出后可以核对已发邮件中的目标地址。重要事项通过双方约定的渠道确认，不要把成功发送当作对方已读。如果界面报错，联系管理员时提供操作时间、邮箱地址与经过脱敏的提示，不需要发送登录密码、验证码或完整邮件内容。';
const draft={title:'回复材料邮件前的地址与附件核对',seoTitle:'补充邮件材料时怎样检查收件地址和附件',description:'按当前邮箱、往来主题和实际文件检查回复内容，并说明怎样确认结果和联系支持。',body};
let mode='pass',calls=0,polished=[],assessed=[],remembered=false;
let activeEnv;
function countedDatabase(db, counter) {
    function wrap(statement) {
        return {raw:statement,bind:(...args)=>wrap(statement.bind(...args)),
            first:async(...args)=>{counter.calls++;return statement.first(...args)},
            all:async(...args)=>{counter.calls++;return statement.all(...args)},
            run:async(...args)=>{counter.calls++;return statement.run(...args)}};
    }
    return {prepare:sql=>wrap(db.prepare(sql)),batch:async statements=>{counter.calls++;return db.batch(statements.map(statement=>statement.raw))}};
}
const ai={async run(_model,input){
    calls++;
    const policy=input.messages[0].content;
    const data=JSON.parse(input.messages[1].content);
    if(policy.includes('自动发布质量检查')) {
        assessed.push(data.language);
        if(data.language==='ja' && mode==='disabled') await activeEnv.db.prepare("UPDATE site_content_settings SET settings = json_patch(settings, '{\"articleAutoPublish\":false}') WHERE id=1").run();
        if(data.language==='ja' && mode==='changed') await activeEnv.db.prepare("UPDATE site_content_articles SET body=body || '管理员补充' WHERE id=(SELECT draft_id FROM site_content_automation_runs LIMIT 1)").run();
        return {response:JSON.stringify({approved:!(mode==='reject' && data.language==='ru'),reasons:mode==='reject' && data.language==='ru'?['示例来源需要核实']:[]})};
    }
    if(policy.includes('专业邮箱帮助文档译者')) {
        if(mode==='failure' && policy.includes('Русский')) throw new Error('mock translation failure');
        return {response:JSON.stringify({...data,title:'Translated '+data.title})};
    }
    if(policy.includes('对初稿进行编辑润色')) {
        if(mode==='polish-failure') throw new Error('mock editing failure');
        const language=policy.includes('正文为English')?'en':policy.includes('正文为Русский')?'ru':policy.includes('正文为日本語')?'ja':'zh';
        polished.push(language);
        return {response:JSON.stringify({...data.draft,body:data.draft.body+'\n\n请按当前账号实际显示的功能完成操作。'})};
    }
    remembered=Boolean(data.previousArticles?.length);
    return {response:JSON.stringify(draft)};
}};

export default {async fetch(request,env){
    activeEnv=env;
    try {
        const url=new URL(request.url);
        if(url.pathname==='/reset') {
            await service.adminData(env);
            await env.db.batch(['site_content_article_workflow','site_content_article_locales','site_content_articles','site_content_automation_runs'].map(table=>env.db.prepare('DELETE FROM '+table)));
            await env.db.prepare("UPDATE site_content_settings SET settings='{}' WHERE id=1").run();
            await service.setAutomation(env,{enabled:false,autoPublish:false,polishDrafts:false});
            mode=url.searchParams.get('mode') || 'pass';calls=0;polished=[];assessed=[];remembered=false;
            if(mode==='duplicate') await service.saveArticle(env,{...draft,slug:'older-mail-guide',title:'已有的另一篇文章',seoTitle:'原来的另一篇文章',language:'zh',published:true});
            return Response.json(await service.getAutomation(env));
        }
        if(url.pathname==='/options') return Response.json(request.method==='PUT'?await service.setAutomation(env,await request.json()):await service.getAutomation(env));
        if(url.pathname==='/run') {
            const counter={calls:0};activeEnv={...env,db:countedDatabase(env.db,counter)};
            await runDailyArticle({...activeEnv,ai},Number(url.searchParams.get('time')));
            return Response.json({calls,polished,assessed,remembered,dbCalls:counter.calls,...await service.getAutomation(env)});
        }
        if(url.pathname==='/articles') return Response.json(await service.listArticleGroups(env,{}));
        if(url.pathname==='/group') return Response.json(await service.articleGroup(env,Number(url.searchParams.get('id'))));
        if(url.pathname==='/sitemap.xml') return new Response(renderSiteSitemap(url.origin,await listPublishedArticles(env)),{headers:{'Content-Type':'application/xml'}});
        if(url.pathname==='/public') return Response.json(await readSiteSettings(env));
        return new Response('Not found',{status:404});
    } catch(error) {return Response.json({error:error.message},{status:400})}
}};
