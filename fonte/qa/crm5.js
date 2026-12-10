// Lembretes de relacionamento com mensagem pronta no WhatsApp (parabéns 1 ano, renovação 5/10 anos, álbum)
const OUT=require('path').join(__dirname,'saida')+'/'; require('fs').mkdirSync(OUT,{recursive:true});
const {launch,watch}=require('./lib'); const {installMock}=require('./mock');
const R=[]; const ok=(n,c,d)=>{R.push((c?'PASS ':'FAIL ')+n+(d?' :: '+d:''));};
const yAgo=(n,dd=0)=>{const x=new Date(); x.setFullYear(x.getFullYear()-n); x.setDate(x.getDate()+dd); return x.toISOString().slice(0,10);};
(async()=>{
 const b=await launch(); const ctx=await b.newContext({viewport:{width:1440,height:900}}); const st=await installMock(ctx);
 const base={checklist:[],marcos:{},servicos:[],parcelas_avulsas:[],created_at:new Date().toISOString(),updated_at:new Date().toISOString(),stage:'done',event_type:'wed',source:'outro'};
 st.db.crm_clients.push(
  {...base,id:'a1',couple:'Lia & Caio',event_date:yAgo(1),whatsapp:'(48) 99999-1111'},
  {...base,id:'a5',couple:'Bruna & Igor',event_date:yAgo(5,10),whatsapp:'48988882222'},
  {...base,id:'a10',couple:'Clara & Tom',event_date:yAgo(10,20),whatsapp:'48977773333'},
  {...base,id:'aAlb',couple:'Duda & Gui',event_date:(()=>{const x=new Date(); x.setMonth(x.getMonth()-6); return x.toISOString().slice(0,10);})(),whatsapp:'48966664444'},
  {...base,id:'aTem',couple:'Rita & Beto',event_date:(()=>{const x=new Date(); x.setMonth(x.getMonth()-6); return x.toISOString().slice(0,10);})(),whatsapp:'48955555555',servicos:['album']},
  {...base,id:'aSem',couple:'Nina & Zé',event_date:yAgo(5)});
 const p=await ctx.newPage(); const L=[]; watch(p,L);
 await p.goto('http://127.0.0.1:8080/crm/'); await p.waitForTimeout(1200);
 await p.fill('#email','bia@teste.com'); await p.fill('#password','senha123'); await p.click('#loginBtn'); await p.waitForTimeout(2000);
 const links=await p.$$eval('#annivs [data-wamsg]',a=>a.map(x=>({r:x.dataset.wamsg,h:decodeURIComponent(x.href)})));
 const t=await p.textContent('#annivs');
 const f=k=>links.find(l=>l.r.endsWith(k));
 ok('parabéns 1 ano com WhatsApp', f('a1:parabens1')&&/wa\.me\/5548999991111\?text=Oi, Lia & Caio!.*Hoje faz 1 ano/s.test(f('a1:parabens1').h), JSON.stringify(links.map(l=>l.r)));
 ok('5 anos: renovação', f('a5:renov5')&&/completam 5 anos.*ensaio de renovação/s.test(f('a5:renov5').h));
 ok('10 anos: renovação', f('a10:renov10')&&/completam 10 anos/.test(f('a10:renov10').h));
 ok('álbum para quem não contratou', !!f('aAlb:album')&&/álbum/.test(f('aAlb:album').h));
 ok('sem lembrete de álbum para quem já tem', !links.some(l=>l.r==='aTem:album')&&!/Oferecer o álbum — Rita/.test(t));
 ok('sem WhatsApp cadastrado: sem link, mas com botão que leva ao cadastro', /ensaio de renovação — Nina/.test(t)&&!links.some(l=>l.r.startsWith('aSem'))&&await p.isVisible('#annivs [data-wafalta="aSem"]'));
 await p.click('#annivs [data-wafalta="aSem"]'); await p.waitForTimeout(500);
 ok('botão sem WhatsApp abre a edição do casal', await p.evaluate(()=>!!document.querySelector('[name="whatsapp"],#f_whatsapp,input[data-k="whatsapp"]')&&/Editar cliente/.test(document.body.innerText)));
 await p.keyboard.press('Escape'); await p.waitForTimeout(400);
 ok('aniversário não duplica com o lembrete', (t.match(/1 ano — Lia/g)||[]).length===2, t.slice(0,300));
 await p.locator('#annivs').scrollIntoViewIfNeeded(); await p.locator('#annivs').screenshot({path:OUT+'crm5-painel.png'});
 // clicar só abre o WhatsApp: o lembrete continua até clicar em feito
 const [pop]=await Promise.all([ctx.waitForEvent('page').catch(()=>null), p.click('#annivs [data-wamsg="a1:parabens1"]')]);
 await p.waitForTimeout(800);
 ok('clicar abre o WhatsApp', !!pop&&/wa\.me|whatsapp/.test(pop.url()), pop&&pop.url().slice(0,80));
 ok('clicar no WhatsApp NÃO marca como feito', !st.db.crm_clients.find(c=>c.id==='a1').marcos.parabens1 && await p.isVisible('#annivs [data-wamsg="a1:parabens1"]'), JSON.stringify(st.db.crm_clients.find(c=>c.id==='a1').marcos));
 await p.click('#annivs [data-marco="a1:parabens1"][data-v="feito"]'); await p.waitForTimeout(600);
 ok('clicar em feito tira o lembrete e o botão', st.db.crm_clients.find(c=>c.id==='a1').marcos.parabens1===new Date().toLocaleDateString('sv') && !(await p.isVisible('#annivs [data-wamsg="a1:parabens1"]')));
 // ficha do casal
 await p.click('#annivs [data-open="client:a5"] .inf'); await p.waitForTimeout(600);
 ok('ficha mostra botão WhatsApp na linha do tempo', await p.isVisible('#drTimeline [data-wamsg="a5:renov5"]'));
 await p.screenshot({path:OUT+'crm5-ficha.png'});
 console.log([...new Set(L)].filter(x=>!/wa\.me|whatsapp/.test(x)).join('\n')); console.log(R.join('\n')); await b.close();
})();
