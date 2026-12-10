// QA das animações Seda (crm/motion.js): ligadas por padrão, ?motion=off desliga. Grava um vídeo.
const {launch}=require('./lib'); const {installMock}=require('./mock');
const OUT=process.argv[2]||require('path').join(__dirname,'saida'); require('fs').mkdirSync(OUT,{recursive:true});
const R=[]; const ok=(n,c,d)=>{R.push((c?'PASS ':'FAIL ')+n+(d?' :: '+d:''));};
const yAgo=(n,dd=0)=>{const x=new Date(); x.setFullYear(x.getFullYear()-n); x.setDate(x.getDate()+dd); return x.toISOString().slice(0,10);};
const mAgo=n=>{const x=new Date(); x.setMonth(x.getMonth()-n); return x.toISOString().slice(0,10);};
const mode=process.argv[3]||'desk';
(async()=>{
 const b=await launch();
 for(const v of ['seda']){
  const vp=mode==='mob'?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1280,height:800}};
  const ctx=await b.newContext({...vp,recordVideo:{dir:OUT+'/tmp-'+v+'-'+mode,size:vp.viewport}});
  const st=await installMock(ctx);
  const base={checklist:[],marcos:{},servicos:[],parcelas_avulsas:[],created_at:new Date().toISOString(),updated_at:new Date().toISOString(),stage:'done',event_type:'wed',source:'outro'};
  st.db.crm_clients.push({...base,id:'a1',couple:'Lia & Caio',event_date:yAgo(1,3),whatsapp:'48999991111'},{...base,id:'a5',couple:'Bruna & Igor',event_date:yAgo(5,10),whatsapp:'48988882222'},{...base,id:'aAlb',couple:'Duda & Gui',event_date:mAgo(6),whatsapp:'48966664444'});
  const p=await ctx.newPage(); const L=[]; p.on('pageerror',e=>L.push('PAGEERROR '+e.message)); p.on('popup',x=>x.close());
  await p.goto('http://127.0.0.1:8080/crm/'); await p.waitForTimeout(800);
  await p.fill('#email','bia@teste.com'); await p.fill('#password','senha123'); await p.click('#loginBtn'); await p.waitForTimeout(2200);
  ok(v+': Motion carregou', await p.evaluate(()=>!!window.Motion&&document.documentElement.dataset.motion));
  for(const view of ['agenda','clientes','painel']){ await p.click(`#nav button[data-view="${view}"]`); await p.waitForTimeout(1500); }
  ok(v+': pílula do menu no Painel', await p.evaluate(()=>{const i=document.querySelector('.mx-ind'),b=document.querySelector('#nav button.on'); if(!i||!b) return false; return Math.abs(i.getBoundingClientRect().left-b.getBoundingClientRect().left)<3;}));
  await p.evaluate(()=>document.querySelector('#annivs').scrollIntoView({block:'center'})); await p.waitForTimeout(500);
  await p.click('#annivs [data-open="client:a5"] .inf'); await p.waitForTimeout(1300);
  ok(v+': ficha abre', await p.evaluate(()=>{const r=document.querySelector('#drawer').getBoundingClientRect(); return r.left<innerWidth-100;}));
  await p.keyboard.press('Escape'); await p.click('#scrim').catch(()=>{}); await p.waitForTimeout(1300);
  ok(v+': ficha fecha', await p.evaluate(()=>{const d=document.querySelector('#drawer'); const r=d.getBoundingClientRect(); return !d.classList.contains('on') && (r.left>=innerWidth-2 || /inset\(0(px)? 0(px)? 0(px)? 100%\)/.test(getComputedStyle(d).clipPath));}), await p.evaluate(()=>document.querySelector('#drawer').style.cssText));
  await p.evaluate(()=>scrollTo(0,0)); await p.click('#newBtn'); await p.waitForTimeout(600);
  await p.click('#newMenu [data-new="task"]'); await p.waitForTimeout(1000);
  ok(v+': formulário abre', await p.isVisible('#formOv.on .mbox'));
  await p.click('#formOv [data-close]'); await p.waitForTimeout(500);
  await p.evaluate(()=>document.querySelector('#annivs').scrollIntoView({block:'center'})); await p.waitForTimeout(400);
  await p.click('#annivs [data-marco="aAlb:album"][data-v="feito"]'); await p.waitForTimeout(1200);
  ok(v+': feito ainda funciona', st.db.crm_clients.find(c=>c.id==='aAlb').marcos.album);
  ok(v+': sem erro na página', !L.length, L.join(' | '));
  await ctx.close();
  const fs=require('fs'); const d=OUT+'/tmp-'+v+'-'+mode; const f=fs.readdirSync(d)[0]; fs.renameSync(d+'/'+f, OUT+`/motion-${v}-${mode}.webm`); fs.rmdirSync(d);
 }
 // sem ?motion: nada é carregado
 const ctx=await b.newContext(); await installMock(ctx); const p=await ctx.newPage(); await p.goto('http://127.0.0.1:8080/crm/?motion=off'); await p.waitForTimeout(800);
 ok('?motion=off: não carrega a biblioteca', await p.evaluate(()=>!window.Motion&&!document.documentElement.dataset.motion));
 await p.goto('http://127.0.0.1:8080/crm/'); await p.waitForTimeout(800);
 ok('off fica salvo no navegador', await p.evaluate(()=>!window.Motion));
 await p.goto('http://127.0.0.1:8080/crm/?motion=on'); await p.waitForTimeout(800);
 ok('?motion=on liga de novo', await p.evaluate(()=>!!window.Motion));
 console.log(R.join('\n')); await b.close();
})();
