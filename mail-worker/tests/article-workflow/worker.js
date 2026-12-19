import worker from '../../src/index.js';
import {runDailyArticle} from '../../src/service/site-content-service.js';
export {MailHub} from '../../src/index.js';
let failRussian=false;
let calls=0;
const ai={async run(model,input){
 calls++;
 const policy=input.messages[0].content;
 if(failRussian && policy.includes('Русский')) throw new Error('mock translation failure');
 if(policy.includes('专业邮箱帮助文档译者')) {
  const source=JSON.parse(input.messages[1].content);
  return {response:JSON.stringify({...source,title:'Translated '+(policy.includes('Русский')?'RU':policy.includes('日本語')?'JA':'EN')+' '+source.title,seoTitle:'Translated mail guide',description:'A translated guide to using and organizing your mailboxes.',body:source.body})};
 }
 if(policy.includes('对初稿进行编辑')) return {response:JSON.stringify({...JSON.parse(input.messages[1].content).draft,title:'整理后的多邮箱使用指南'})};
 return {response:JSON.stringify({title:'多邮箱使用中的信息整理方法',seoTitle:'多邮箱使用指南',description:'核对邮箱用途，检查发件地址并整理需要跟进的来信。',body:'先确认当前邮箱的用途，再按任务查找来信。\n\n## 核对结果\n\n例如从另一个邮箱发一封新邮件，确认在对应收件箱中能找到。'})};
}};
export default {async fetch(request,env,ctx){
 const url=new URL(request.url);
 if(url.pathname==='/api/__workflow_mock') {if(request.method==='POST')failRussian=url.searchParams.get('fail')==='ru';return Response.json({calls,failRussian});}
 if(url.pathname==='/api/__workflow_reference' && request.method==='POST') {
  const items=url.searchParams.has('empty')?[]:[{provider:'Google Workspace · Gmail',title:'Gmail inbox organization',url:'https://workspaceupdates.googleblog.com/2026/12/test-email.html',publishedAt:new Date(Date.now()-86400000).toISOString(),summary:'A short reference about finding email.'}];
  await env.kv.put('site-content:recent-email-references:v1',JSON.stringify({fetchedAt:Number(url.searchParams.get('time')) || Date.now(),items}));
  return Response.json({ready:true});
 }
 if(url.pathname==='/api/__workflow_daily' && request.method==='POST') {
  await runDailyArticle({...env,ai},Number(url.searchParams.get('time')) || Date.now());
  return Response.json({calls});
 }
 return worker.fetch(request,{...env,ai},ctx);
}};
