import worker from '../../src/index.js';
export {MailHub} from '../../src/index.js';
let failRussian=false;
let calls=0;
const ai={async run(model,input){
 calls++;
 const policy=input.messages[0].content;
 if(failRussian && policy.includes('Русский')) throw new Error('mock translation failure');
 const source=JSON.parse(input.messages[1].content);
 return {response:JSON.stringify({...source,title:'Translated '+(policy.includes('Русский')?'RU':policy.includes('日本語')?'JA':'EN')+' '+source.title,seoTitle:'Translated mail guide',description:'A translated guide to using and organizing your mailboxes.',body:source.body})};
}};
export default {fetch(request,env,ctx){
 const url=new URL(request.url);
 if(url.pathname==='/api/__workflow_mock') {if(request.method==='POST')failRussian=url.searchParams.get('fail')==='ru';return Response.json({calls,failRussian});}
 return worker.fetch(request,{...env,ai},ctx);
}};
