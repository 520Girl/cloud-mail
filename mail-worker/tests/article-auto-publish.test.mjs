import test from 'node:test';
import assert from 'node:assert/strict';
import {articleMemoryContext, overlappingArticleBody, autoPublicationIssues, runAutomaticPublication} from '../src/service/article-auto-publish.js';

const body = '## 先核对联系场景\n\n处理来信之前，先确认当前打开的是哪个邮箱，再根据发件人、主题和日期找到需要跟进的信息。不要只依据显示名称判断发件人，也不要把不认识的链接当成本站提示。如果你准备回复，应检查收件地址是否与原先联系的人一致。\n\n## 处理与确认\n\n例如收到一封需要补充附件的邮件，先在已有往来里确认文件要求，再检查文件名称和内容，写清这次补充了什么。发出后核对发件地址与收件人；重要事项应通过双方事先约定的方式确认，不要仅凭已经发送就判断对方读过。\n\n## 需要支持时\n\n如果仍然找不到相关来信，可以向管理员说明大致时间、当前邮箱和看到的错误提示。提供截图前遮盖验证码、找回链接和邮件正文中的私人信息，不需要提交登录密码。';
const article = {id:1,slug:'mail-follow-up',language:'zh',title:'怎样核对需要跟进的邮件',seoTitle:'邮件跟进之前的地址与内容核对',description:'从当前邮箱、发件地址和附件内容逐步核对待处理的来信，并确认结果。',body,version:'initial',translationGroup:'one'};

test('memory is bounded public article context and detects reused bodies under new titles', () => {
    const rows = Array.from({length:50}, () => ({...article,body:body.repeat(8),privateField:'secret'}));
    const context = articleMemoryContext(rows);
    assert.equal(context.length,12);
    assert.ok(context.every(row=>row.excerpt.length<=480 && !('privateField' in row)));
    assert.ok(overlappingArticleBody(body,[{body}]));
    assert.ok(autoPublicationIssues({...article,title:'一个不同的标题'},[{...article,title:'原来的不同题目',seoTitle:'旧的文章'}]).some(reason=>reason.includes('重合')));
    assert.deepEqual(autoPublicationIssues(article,[]),[]);
    assert.ok(autoPublicationIssues({...article,body:body+'\n\n待核实'},[]).length);
});

function harness({reject, fail, changed=false} = {}) {
    const events=[];
    let id=1;
    const options={
        id:1,read:async()=>({...article}),history:async()=>[],
        translate:async(_,language)=>{events.push('translate:'+language);if(fail===language)throw new Error('AI failed');return {...article,id:++id,language,version:'draft-'+language}},
        polish:async(draft)=>{events.push('polish:'+draft.language);return {body:draft.body+'\n\n请按你当前界面开放的功能操作。'}},
        save:async(draft)=>{events.push('save:'+draft.language);assert.ok(draft.expectedVersion);return {...draft,version:'edited-'+draft.language}},
        assess:async(draft)=>{events.push('assess:'+draft.language);return {approved:draft.language!==reject,reasons:draft.language===reject?['内容需要核实']:[]}},
        publish:async(versions)=>{events.push('publish');assert.equal(versions.length,4);assert.ok(versions.every(a=>a.version.startsWith('edited-') && a.published===false));return !changed}
    };
    return {events,options};
}

test('all four versions are polished, saved and checked before publishing once',async()=>{
    const {events,options}=harness();
    assert.equal((await runAutomaticPublication(options)).status,'auto-published');
    assert.equal(events.filter(x=>x.startsWith('polish')).length,4);
    assert.equal(events.filter(x=>x.startsWith('assess')).length,4);
    assert.equal(events.at(-1),'publish');
});

test('quality rejection, translation failures and a stale publish guard never publish a partial group',async()=>{
    const rejected=harness({reject:'ru'});
    assert.equal((await runAutomaticPublication(rejected.options)).status,'needs-review');
    assert.ok(!rejected.events.includes('publish'));
    const failed=harness({fail:'ru'});
    await assert.rejects(runAutomaticPublication(failed.options));
    assert.ok(failed.events.includes('save:en') && !failed.events.includes('publish'));
    assert.equal((await runAutomaticPublication(harness({changed:true}).options)).status,'needs-review');
});
