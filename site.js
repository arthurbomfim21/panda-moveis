// Gerado por tools/dados.js. Não editar aqui: mude o data/precos.json ou a pasta fonte/ e rode "npm run dados".
(()=>{'use strict';
// Regras do site: preços, medidas, braços e textos que dependem dos dados. Funções puras, sem mexer na página.
// O mesmo arquivo roda no navegador (dentro do site.js) e no Node (tools/dados.js e testes).
// Nada aqui inventa preço nem condição: tudo sai do data/precos.json.
const brl=(v,c)=>'R$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:c?2:0,maximumFractionDigits:c?2:0});
// na tela, "R$ 2.399", "+ R$ 400" e "2,00 m" não se partem no fim da linha (o texto que vai para o WhatsApp fica com o espaço comum)
const cola=h=>h.replace(/R\$ (?=\d)/g,'R$\u00a0').replace(/([+−]) (?=R\$)/g,'$1\u00a0').replace(/(\d) (?=c?m(?![\wÀ-ÿ]))/g,'$1\u00a0');
const mt=cm=>(cm/100).toLocaleString('pt-BR',{minimumFractionDigits:2})+' m';
const faixaCm=(a,b)=>a===b?mt(a):(a/100).toLocaleString('pt-BR',{minimumFractionDigits:2})+' a '+mt(b);
// Confere o precos.json e devolve as constantes usadas pelo site. Qualquer problema vira erro (e o site usa a reserva).
function preparar(j){
 const erro=m=>{throw new Error(m)},chaves=o=>Object.keys(o||{}).filter(k=>k[0]!=='_'),
  n=(v,o,min=0)=>Number.isFinite(v)&&v>=min?v:erro(o+' precisa ser um número ≥ '+min);
 // tabela de preço: uma por número de módulos, medida em cm → preço no Pix
 const TAB={},MODS=chaves(j.tabela).map(Number).sort((a,b)=>a-b);
 if(MODS.join()!=='2,3')erro('a tabela precisa ter as chaves "2" e "3" (número de módulos)');
 for(const m of MODS){TAB[m]={};for(const k of chaves(j.tabela[m])){const cm=+k;if(!(cm>0&&cm%10===0))erro(`medida inválida na tabela: "${k}"`);TAB[m][cm]=n(j.tabela[m][k],`preço de ${k} cm com ${m} módulos`,1)}}
 const cms=[...new Set(MODS.flatMap(m=>Object.keys(TAB[m]).map(Number)))].sort((a,b)=>a-b),MIN=cms[0],MAX=cms[cms.length-1];
 for(let cm=MIN;cm<=MAX;cm+=10)if(!MODS.some(m=>TAB[m][cm]))erro(`a tabela não tem preço para ${cm} cm`);
 const LIM=Math.max(...Object.keys(TAB[2]).map(Number));
 if(Math.min(...Object.keys(TAB[3]).map(Number))!==LIM)erro('as tabelas de 2 e 3 módulos precisam se encontrar em uma única medida (hoje 2,80 m)');
 // pagamento, prazo e loja
 const NP=n(j.pagamento?.parcelas,'pagamento.parcelas',1),CARD=n(j.pagamento?.fatorCartao,'pagamento.fatorCartao',1),PRAZO=n(j.condicoes?.prazoDiasUteis,'condicoes.prazoDiasUteis',1),GAR=n(j.condicoes?.garantiaMeses,'condicoes.garantiaMeses',1);
 const ZAP=String(j.loja?.whatsapp||''),ZAPTXT=String(j.loja?.whatsappTexto||'');if(!/^\d{12,13}$/.test(ZAP)||!ZAPTXT)erro('WhatsApp da loja inválido');
 // módulos e braços
 const LARG=n(j.modulos?.larguraMaximaCm,'modulos.larguraMaximaCm',1),BRI=j.bracos?.impar,BRP=j.bracos?.par,ARMN=j.bracos?.nomes||{},LMIN=n(j.modulos?.larguraMinimaCm,'modulos.larguraMinimaCm',1);
 for(const[l,a]of[['impar',BRI],['par',BRP]])if(!Array.isArray(a)||!a.length||a.some(x=>!Number.isInteger(x)||x<=0||!ARMN[x]))erro(`bracos.${l} inválido (cada braço precisa de um nome em bracos.nomes)`);
 const BR=[...new Set(BRI.concat(BRP))].sort((x,y)=>x-y);
 for(const m of MODS)for(const cm of Object.keys(TAB[m]).map(Number))if(!BR.some(a=>{const s=cm-2*a;return s%(10*m)===0&&s/m>=LMIN&&s/m<=LARG}))erro(`nenhum braço serve para ${cm} cm com ${m} módulos`);
 // molas
 const mola=(k,o)=>({n:o?.nome?String(o.nome):erro(`molas.${k} sem nome`),add:n(o.acrescimoPorModulo,`molas.${k}.acrescimoPorModulo`),pt:n(o.pillowTopCm,`molas.${k}.pillowTopCm`,1)});
 const MOLB=mola('bonel',j.molas?.bonel),MOLE=mola('ensacadas',j.molas?.ensacadas);if(MOLB.add)erro('as molas bonel são de série: o acréscimo delas precisa ser 0');
 // tecidos e cores
 const TEC={};
 for(const k of chaves(j.tecidos)){const t=j.tecidos[k];if(!t?.nome||!Array.isArray(t.cores)||!t.cores.length)erro(`tecido "${k}" incompleto`);
  TEC[k]={n:t.nome,add:n(t.acrescimoPorModulo,`acréscimo de ${t.nome}`),top:t.maisPedido?1:0,d:t.descricao||'',
   c:t.cores.map(c=>c?.nome&&/^#[0-9a-f]{6}$/i.test(c.hex)&&/^[A-Z]{2}-\d{2}$/.test(c.cod)?[c.nome,c.hex,c.cod]:erro(`cor inválida em ${t.nome}: ${JSON.stringify(c)}`))}}
 const cods=Object.values(TEC).flatMap(t=>t.c.map(c=>c[2]));if(new Set(cods).size!==cods.length)erro('código de cor repetido');
 for(const k of['linho','boucle'])if(!TEC[k])erro(`falta o tecido "${k}" (usado no configurador e nos textos)`);
 const ordem=l=>{const a=j.ordemTecidos?.[l];if(!Array.isArray(a)||a.length!==Object.keys(TEC).length||new Set(a).size!==a.length||a.some(k=>!TEC[k]))erro(`ordemTecidos.${l} precisa listar cada tecido uma vez`);return a};
 const TCFG=ordem('configurador'),TSHOW=ordem('vitrine');
 if(new Set(Object.values(TEC).map(t=>t.add).filter(a=>a>0)).size>1)erro('os tecidos com acréscimo precisam ter o mesmo valor (os textos do site falam de um valor só)');
 const cor=(t,nome)=>{const i=TEC[t]?TEC[t].c.findIndex(c=>c[0]===nome):-1;return i>=0?i:erro(`a cor "${nome}" não existe em ${t}`)};
 // acabamento
 const BAB=(j.babados||[]).map(b=>b?.id&&b.nome?[b.id,b.nome,n(b.cm,'babados.'+b.id+'.cm')]:erro('babado inválido: '+JSON.stringify(b)));
 // cada modelo: id (vai no endereço do anúncio, #sofa-<id>), nome e a capa, o tecido e a cor da foto de capa, que já vêm escolhidos quando o anúncio abre
 const idOk=(o,nm)=>/^[a-z]+$/.test(o?.id||'')&&o.nome?o.id:erro(nm+' precisa de id (só letras minúsculas) e nome');
 const capa=(o,nm)=>{const t=o.capa?.tecido;if(!TEC[t])erro(`${nm}.capa: o tecido "${t}" não existe`);return[t,cor(t,o.capa.cor)]};
 // modelos do fornecedor 1 (mesmo preço; o modelo marca o acabamento) e o rodapé de madeira (por módulo)
 const MODL=(j.modelos||[]).map(o=>{const nm='modelos.'+(o?.id||'?');idOk(o,nm);
  if(!BAB.some(b=>b[0]===o.babado))erro(`${nm}.babado "${o.babado}" não existe em babados`);
  if(o.bracoArredondado!=null&&!BRI.concat(BRP).includes(o.bracoArredondado))erro(`${nm}.bracoArredondado precisa ser uma largura de braço`);
  return{id:o.id,n:o.nome,d:o.desc||'',capa:capa(o,nm),bab:o.babado,cap:!!o.capitone,cin:!!o.cintas,rd:o.bracoArredondado||0}});
 if(!MODL.some(o=>o.id==='agata'))erro('falta o modelo agata (o da abertura e das seções do Ágata)');
 const ROD={n:j.rodape?.nome?String(j.rodape.nome):erro('rodape sem nome'),add:n(j.rodape?.porModulo,'rodape.porModulo',1)};
 // modelos com tabela própria (Norte, Ice confort, Catarina, Rio): faixas de medida seguidas, preço que só sobe, e as opções
 // de assento e de base, com o valor por sofá (a primeira vem no preço da tabela). Sem "base", o modelo vem com pés
 const opcoes=(a,nm)=>{const r=(Array.isArray(a)&&a.length?a:erro(nm+' sem opções')).map(e=>e?.nome&&Number.isFinite(e.valor)?[String(e.nome),e.valor]:erro(nm+': opção inválida '+JSON.stringify(e)));
  if(r[0][1])erro(nm+': a primeira opção é a que vem no preço da tabela (valor 0)');return r};
 const MTP=(j.tabelasProprias||[]).map(o=>{const nm='tabelasProprias.'+(o?.id||'?');idOk(o,nm);
  const f=Array.isArray(o.faixas)&&o.faixas.length?o.faixas:erro(nm+' sem faixas');
  f.forEach((x,i)=>{if(!Array.isArray(x)||x.length!==3||x.slice(0,2).some(c=>!(Number.isInteger(c)&&c>0&&c%10===0))||x[1]<x[0])erro(`${nm}: faixa inválida ${JSON.stringify(x)}`);n(x[2],nm+' preço',1);
   if(i&&(x[0]!==f[i-1][1]+10||x[2]<=f[i-1][2]))erro(`${nm}: a faixa ${JSON.stringify(x)} precisa começar 10 cm depois da anterior e custar mais`)});
  if(o.base&&o.rodapeComoAgata)erro(nm+': com uma base própria, o rodapé do Ágata não vale');
  return{id:o.id,n:String(o.nome),d:o.desc||'',capa:capa(o,nm),f:f.map(y=>y.slice()),as:opcoes(o.assento,nm+'.assento'),bs:o.base?opcoes(o.base,nm+'.base'):null,tec:!!o.tecidoComoAgata,rod:!!o.rodapeComoAgata}});
 const ids=MODL.concat(MTP).map(o=>o.id);if(new Set(ids).size!==ids.length)erro('id de modelo repetido');
 // quantos módulos tem um sofá de tabela própria (o tecido e o rodapé são por módulo): o dono ainda não disse; até lá, como no Ágata
 const mTP=cm=>cm<=LIM?2:3;
 // como cada anúncio começa: 2,00 m em todos os modelos (dono, 09/12/2026), o braço do padrão (ou o que fechar a medida) e as molas de série
 const q=j.padrao||{};
 const DEF={cm:n(q.cm,'padrao.cm',1),arm:q.braco,mol:q.molas==='ensacadas'};
 if(DEF.cm%10||DEF.cm<MIN||DEF.cm>MAX||MTP.some(o=>DEF.cm<o.f[0][0]||DEF.cm>o.f[o.f.length-1][1]))erro('padrao.cm precisa ser uma medida que todos os modelos têm');
 if(!BRI.concat(BRP).includes(DEF.arm))erro('padrao.braco precisa ser uma largura de braço');
 if(!['bonel','ensacadas'].includes(q.molas))erro('padrao.molas precisa ser "bonel" ou "ensacadas"');
 // menor e maior preço possíveis (abertura e Google), nos dois tipos de modelo e com todas as opções
 const ad=Object.values(TEC).map(t=>t.add),tot=(f,ta,ma)=>f(...MODS.flatMap(m=>Object.values(TAB[m]).map(b=>b+(ta+ma)*m)));
 const ponta=(f,a)=>f(...a.map(x=>x[1])),tp=f=>MTP.flatMap(o=>o.f.flatMap(([a,b,v])=>{const r=[];
  for(let cm=a;cm<=b;cm+=10){const m=mTP(cm);r.push(v+(o.tec?f(...ad)*m:0)+ponta(f,o.as)+(o.bs?ponta(f,o.bs):o.rod&&f===Math.max?ROD.add*m:0))}return r}));
 // "a partir de" dos modelos da tabela do Ágata: o menor preço da tabela, em linho e com as molas de série
 const K1=Object.fromEntries(Object.keys(TEC).map(t=>[t,Math.min(...MODS.flatMap(m=>Object.values(TAB[m]).map(b=>b+(TEC[t].add+MOLB.add)*m)))]));
 const PMIN=Math.min(tot(Math.min,Math.min(...ad),MOLB.add),...tp(Math.min)),PMAX=Math.max(tot(Math.max,Math.max(...ad),MOLE.add+ROD.add),...tp(Math.max));
 return{ZAP,ZAPTXT,CARD,NP,PRAZO,GAR,TAB,MODS,MIN,MAX,LIM,LARG,LMIN,BR,BRI,BRP,ARMN,MOLB,MOLE,TEC,TCFG,TSHOW,BAB,AT:TEC.boucle.add,DEF,K1,PMIN,PMAX,MODL,ROD,MTP,mTP}}
// até que medida vale o menor preço da tabela do Ágata
const ateMesmo=P=>{let c=P.MIN;while(P.TAB[2][c+10]===P.TAB[2][P.MIN])c+=10;return c};
// Textos fixos que vêm dos dados: elementos com data-d="chave" e o JSON-LD
// Cartão (dono, 14/12/2026): Pix × fatorCartao, dividido nas parcelas e a parcela arredondada para cima até terminar em 0;
// o total no cartão é parcela × parcelas. Ex.: R$ 6.389 → 12x de R$ 610,00 = R$ 7.320,00
const cartao=(pix,P)=>{const parc=Math.ceil(Math.round(pix*P.CARD*100)/100/P.NP/10-1e-9)*10;return{parc,card:parc*P.NP}};
// a parcela de cada "a partir de" (agataParc…): "ou em 12x de R$ 230,00 no cartão (total R$ 2.760)", já escrita no HTML para quem chega
// sem JavaScript. O total vai junto da parcela em todo lugar; a parcela leva os centavos, como na versão de 15/12/2026.
const parcs=(P,T)=>{for(const k of Object.keys(T)){const m=k.match(/^([a-z]+)De$/);if(m)T[m[1]+'Parc']=noCartao(cartao(+T[k].replace(/\D/g,''),P),P.NP)}return T};
const noCartao=(p,np)=>`ou em ${np}x de ${brl(p.parc,1)} no cartão (total ${brl(p.card)})`;
const textos=P=>parcs(P,{de:brl(P.PMIN),rod:brl(P.ROD.add),deCard:brl(cartao(P.PMIN,P).card),deParc:brl(cartao(P.PMIN,P).parc),np:''+P.NP,prazo:''+P.PRAZO,gar:P.GAR+(P.GAR>1?' meses':' mês'),nmod:''+(P.MODL.length+P.MTP.length),ntec:''+P.TSHOW.length,ncor:''+Object.values(P.TEC).reduce((n,t)=>n+t.c.length,0),
 min:mt(P.MIN),max:mt(P.MAX),lim:mt(P.LIM),
 aT:brl(P.AT),aM:brl(P.MOLE.add),pt0:''+P.MOLB.pt,pt1:''+P.MOLE.pt,zap:P.ZAPTXT,bi:P.BRI.join(' ou '),bp:P.BRP.join(' ou '),
 tel:'+55 '+P.ZAPTXT.replace(/[()]/g,''),faixa:brl(P.PMIN)+' – '+brl(P.PMAX),
 // "a partir de" e medidas de cada modelo (agataDe, norteDe, norteMed…): o menor preço em linho, com o assento e a base que vêm no
 // preço; nos de tabela própria, a primeira faixa
 ...Object.fromEntries([...P.MODL,...P.MTP].map(o=>[o.id+'Tc',P.TEC[o.capa[0]].n.toLowerCase()])),
 // "até 2,00 m, em bouclê": o que aquele preço compra, no tecido da foto de capa, em todos os modelos
 ...Object.fromEntries([...P.MODL,...P.MTP].map(o=>{const t=P.TEC[o.capa[0]];return[o.id+'Ref',(o.f?o.f[0][0]===o.f[0][1]?mt(o.f[0][0]):'até '+mt(o.f[0][1]):'até '+mt(ateMesmo(P)))+', em '+t.n.toLowerCase()]})),
 // capa num tecido com acréscimo: o card diz também quanto o mesmo sofá custa em linho. O "a partir de" continua no tecido da foto (dono, 10/12/2026)
 ...Object.fromEntries([...P.MODL,...P.MTP].map(o=>[o.id+'Lin',P.TEC[o.capa[0]].add?`em linho ou suede, ${brl(o.f?o.f[0][2]:P.K1.linho)}`:''])),
 ...Object.fromEntries(P.MODL.flatMap(o=>[[o.id+'De',brl(P.K1[o.capa[0]])],[o.id+'Med',faixaCm(P.MIN,P.MAX)]])),
 ...Object.fromEntries(P.MTP.flatMap(o=>{const a=o.f[0][0],z=o.f[o.f.length-1][1];return[[o.id+'De',brl(o.f[0][2]+(o.tec?P.TEC[o.capa[0]].add*P.mTP(a):0))],[o.id+'Med',faixaCm(a,z)]]}))});

/* ---------- as contas de um sofá montado ----------
   Um sofá é um objeto simples:
     mod modelo · cm medida · cod código da cor (ou null: "decido com o vendedor") · tec tecido
     pa braço que a pessoa prefere · pm módulos que ela escolheu onde dá para escolher (0 = não escolheu)
     mol molas ensacadas · rod rodapé de madeira · as/bs opção de assento e de base (modelos de tabela própria)
     bab/cap/cin babado, capitonê e cintas
   acerta() calcula m (módulos) e arm (braço) a partir da preferência e da medida. Assim o caminho até uma medida não muda
   mais o preço nem o braço: 2,80 m abre sempre com 2 módulos, e só tem 3 se a pessoa tocar em 3. */
function contas(P,ordem){
 const MOD={};
 for(const o of P.MODL)MOD[o.id]={...o,k:1,lo:P.MIN,hi:P.MAX};
 for(const o of P.MTP)MOD[o.id]={...o,k:2,lo:o.f[0][0],hi:o.f[o.f.length-1][1]};
 const ORD=(ordem||Object.keys(MOD)).filter(id=>MOD[id]);
 const COR={};for(const t in P.TEC)P.TEC[t].c.forEach((c,i)=>{COR[c[2]]={n:c[0],hex:c[1],cod:c[2],t,i}});
 const codDe=(t,nome)=>{const c=P.TEC[t]&&P.TEC[t].c.find(x=>x[0]===nome);return c?c[2]:null};
 const modulos=(o,cm)=>o.k===1?P.MODS.filter(m=>P.TAB[m][cm]):[P.mTP(cm)];
 // braços que fecham a medida: módulos iguais, de 10 em 10 cm, entre LMIN e LARG (dono, 14/12/2026)
 const fecha=(cm,m)=>P.BR.filter(a=>{const s=cm-2*a;return s%(10*m)===0&&s/m>=P.LMIN&&s/m<=P.LARG});
 // o Monique só tem braço arredondado de 10 cm: quando 10 cm não fecha a medida, o braço sai quadrado (dono, 08/12/2026)
 const bracos=(o,cm,m)=>{const a=fecha(cm,m);return o.rd&&a.includes(o.rd)?[o.rd]:a};
 const maisPerto=(q,l)=>l.includes(q)?q:l.reduce((p,x)=>{const dx=Math.abs(x-q),dp=Math.abs(p-q);return dx<dp||(dx===dp&&x>p)?x:p});
 const redondo=c=>{const o=MOD[c.mod];return!!o.rd&&c.arm===o.rd};
 function acerta(c){const o=MOD[c.mod]||MOD.agata;c.mod=o.id;
  c.cm=Math.min(o.hi,Math.max(o.lo,Math.round(c.cm/10)*10||P.DEF.cm));
  if(c.cod&&!COR[c.cod])c.cod=codDe(o.capa[0],P.TEC[o.capa[0]].c[o.capa[1]][0]);
  if(c.cod)c.tec=COR[c.cod].t;else{c.cod=null;if(!P.TEC[c.tec])c.tec=o.capa[0]}
  if(!P.BR.includes(c.pa))c.pa=P.DEF.arm;
  const ms=modulos(o,c.cm);c.m=ms.includes(c.pm)?c.pm:ms[0];
  if(o.k===1){c.arm=maisPerto(c.pa,bracos(o,c.cm,c.m));c.as=c.bs=0;if(!P.BAB.some(b=>b[0]===c.bab))c.bab=o.bab;c.mol=!!c.mol;c.rod=!!c.rod;c.cap=!!c.cap;c.cin=!!c.cin}
  else{c.arm=0;c.mol=false;if(!(o.as[c.as]))c.as=0;if(!(o.bs&&o.bs[c.bs]))c.bs=0;c.rod=!!(o.rod&&c.rod)}
  return c}
 // como cada sofá abre (dono, 09/12/2026): 2,00 m, o tecido e a cor da foto de capa, o acabamento do modelo e o resto de série
 const inicio=id=>{const o=MOD[id];return acerta({mod:id,cm:P.DEF.cm,cod:P.TEC[o.capa[0]].c[o.capa[1]][2],tec:o.capa[0],pa:P.DEF.arm,pm:0,mol:P.DEF.mol,rod:false,as:0,bs:0,bab:o.bab,cap:!!o.cap,cin:!!o.cin})};
 const faixa=(o,cm)=>o.f.find(x=>cm>=x[0]&&cm<=x[1]);
 // preço no Pix: a tabela (a do Ágata ou a faixa do modelo) + o tecido por módulo + o assento + a base
 function preco(c){const o=MOD[c.mod],T=P.TEC[c.tec];let b,t,s,r;
  if(o.k===1){b=P.TAB[c.m][c.cm];t=T.add*c.m;s=(c.mol?P.MOLE:P.MOLB).add*c.m;r=c.rod?P.ROD.add*c.m:0}
  else{b=faixa(o,c.cm)[2];t=o.tec?T.add*c.m:0;s=o.as[c.as][1];r=o.bs?o.bs[c.bs][1]:o.rod&&c.rod?P.ROD.add*c.m:0}
  const pix=b+t+s+r;return{b,t,s,r,pix,...cartao(pix,P)}}
 // as medidas em volta da escolhida que custam o mesmo
 const mesmoPreco=c=>{const o=MOD[c.mod],v=preco(c).pix,igual=cm=>cm>=o.lo&&cm<=o.hi&&preco(acerta({...c,cm})).pix===v;let a=c.cm,b=c.cm;while(igual(a-10))a-=10;while(igual(b+10))b+=10;return[a,b]};
 // para um braço que não fecha a medida: a medida mais próxima abaixo e acima em que ele fecha
 const perto=(c,a)=>{const o=MOD[c.mod],r=[];for(const d of[-1,1])for(let cm=c.cm+10*d;cm>=o.lo&&cm<=o.hi;cm+=10*d){const ms=modulos(o,cm).filter(m=>fecha(cm,m).includes(a));if(ms.length){r.push({cm,m:ms.includes(c.m)?c.m:ms[0]});break}}return r};
 // braço redondo do Monique: as duas medidas vizinhas em que ele sai redondo
 const redondoPerto=c=>MOD[c.mod].rd&&!redondo(c)?perto(c,MOD[c.mod].rd):[];

 // "2,70", "2.7", "270", "2m70", "2 metros e 70" → cm. Arredonda para baixo; fora de 1 a 10 m ou ilegível → null
 function lerMedida(s){s=String(s).toLowerCase().replace(/cent[ií]metros?/g,'cm').replace(/metros?|mts?\b/g,'m').replace(/\be\b/g,'').replace(/\s+/g,'');let q,v=null;
  if((q=s.match(/^(\d{1,2})m(\d{1,2})(?:cm)?$/)))v=+q[1]*100+(q[2].length===1?+q[2]*10:+q[2]);
  else if((q=s.match(/^(\d{1,2})[.,](\d{1,3})m?$/)))v=+q[1]*100+Math.floor(+('0.'+q[2])*100+1e-6);
  else if((q=s.match(/^(\d{3,4})(?:cm)?$/)))v=+q[1];
  else if((q=s.match(/^(\d{1,2})m?$/)))v=+q[1]*100;
  return v>=100&&v<=1000?v:null}
 // o maior sofá do modelo que cabe na parede e os dois tamanhos abaixo, com a sobra e o preço. Só conta: a folga ideal a loja não definiu.
 function cabe(c,parede){const o=MOD[c.mod],teto=Math.min(o.hi,Math.floor(parede/10)*10),l=[];
  for(let cm=teto;cm>=o.lo&&l.length<3;cm-=10){const k=acerta({...c,cm});l.push({cm,sobra:parede-cm,pix:preco(k).pix})}
  return l}

 // trocar o tecido sem perder a cor calada. alvo: o código da última cor que a PESSOA tocou. Voltar ao tecido de antes devolve a cor.
 function trocaTecido(c,t,alvo){const q=COR[alvo];let como='nenhuma',cod=null;
  if(q){if(q.t===t){como='mesma';cod=alvo}else if((cod=codDe(t,q.n)))como='igual'}
  return{c:acerta({...c,tec:t,cod}),como,de:q}}
 // trocar de modelo levando a medida, o tecido, a cor e o que o outro aceita
 function trocaModelo(c,id){const n=inicio(id);n.cm=c.cm;n.cod=c.cod;n.tec=c.tec;n.pa=c.pa;n.pm=c.pm;return acerta(n)}

 // o endereço que guarda o sofá: ?m=240&c=LI-08…  semCor: a pessoa não tocou na cor. Se ela ainda é a da foto de capa, fica de fora,
 // e quem abre recebe a cor da foto "a confirmar", como ela mandou
 function paraLink(c,semCor){const o=MOD[c.mod],q=[['m',c.cm]];if(!semCor||c.cod!==inicio(c.mod).cod)q.push(c.cod?['c',c.cod]:['t',c.tec]);
  if(modulos(o,c.cm).length>1)q.push(['n',c.m]);
  if(o.k===1)q.push(['b',c.pa],['a',c.mol?'e':'b'],['r',c.rod?1:0],['k',[c.bab,+c.cap,+c.cin].join('.')]);
  else q.push(['a',c.as],['r',o.bs?c.bs:+c.rod]);
  return'?'+q.map(x=>x.join('=')).join('&')}
 // lê o endereço. Devolve null se ele não traz sofá nenhum (só o fbclid do Instagram, por exemplo). Valor estranho é ignorado.
 function doLink(busca,id){const q={},o=MOD[id];if(!o)return null;
  for(const p of String(busca||'').replace(/^\?/,'').split('&')){const i=p.indexOf('=');if(i>0)q[p.slice(0,i)]=p.slice(i+1)}
  const c=inicio(id),v=/^\d{3}$/.test(q.m||'')?+q.m:0,medida=v&&v%10===0&&v>=o.lo&&v<=o.hi;
  if(!medida&&!COR[q.c]&&!P.TEC[q.t])return null;
  if(medida)c.cm=v;
  if(COR[q.c]){c.cod=q.c;c.tec=COR[q.c].t}else if(P.TEC[q.t]){c.tec=q.t;c.cod=null}
  if(P.MODS.includes(+q.n))c.pm=+q.n;
  if(o.k===1){if(P.BR.includes(+q.b))c.pa=+q.b;c.mol=q.a==='e';c.rod=q.r==='1';
   const k=(q.k||'').split('.');if(P.BAB.some(b=>b[0]===k[0])){c.bab=k[0];c.cap=k[1]==='1';c.cin=k[2]==='1'}}
  else{if(o.as[+q.a])c.as=+q.a;if(o.bs){if(o.bs[+q.r])c.bs=+q.r}else c.rod=q.r==='1'}
  return acerta(c)}
 return{MOD,ORD,COR,codDe,modulos,fecha,bracos,redondo,acerta,inicio,preco,mesmoPreco,perto,redondoPerto,lerMedida,cabe,trocaTecido,trocaModelo,paraLink,doLink}}

// Pedaços de HTML que mudam com a escolha do cliente. Funções puras: recebem o sofá e devolvem texto.
// O gerador (tools/dados.js) usa para escrever a página já pronta; o navegador (site.js) usa para atualizar.
// Por isso a página abre inteira antes do JavaScript, e não existem duas versões do mesmo texto.
function vistas(P,K,X){
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const nome=id=>K.MOD[id].n,mod=c=>K.MOD[c.mod],conteudo=id=>X.modelos.find(m=>m.id===id);
 const minusc=t=>t[0].toLowerCase()+t.slice(1),maiusc=t=>t[0].toUpperCase()+t.slice(1);
 const DOM=X.dominio,ZAP='https://wa.me/'+P.ZAP;
 const zap=msg=>ZAP+'?text='+encodeURIComponent(msg);
 const tec=t=>P.TEC[t].n,cor=c=>c.cod?K.COR[c.cod]:null;
 const mais=v=>v?(v>0?'+ ':'− ')+brl(Math.abs(v)):'incluso';
 const dif=v=>v?(v>0?'+':'−')+brl(Math.abs(v)):'incluso';
 const lista=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' ou '+a[a.length-1];

 /* ---------- fotos ---------- */
 const src=(f,w)=>`img/${f.n}-${w}.webp`;
 const img=(f,sizes,x='')=>{const w=f.w,m=w.includes(800)?800:w[w.length-1];
  return`<img src="${src(f,m)}" srcset="${w.map(v=>src(f,v)+' '+v+'w').join(', ')}" sizes="${sizes}" alt="${esc(f.alt||'')}" width="${m}" height="${Math.round(m*(f.r||.75))}" decoding="async"${x}>`};
 const ILUS='<span class="ilus">Ambiente ilustrativo</span>';
 const codFoto=f=>f.t?K.codDe(f.t,f.c):null;
 const legenda=f=>[f.antes||(f.t?`${tec(f.t)}, cor ${f.c} (cód. ${codFoto(f)}).`:''),f.leg].filter(Boolean).join(' ');
 // a primeira foto DESTE modelo naquela cor. Foto de outro modelo não entra no lugar: a pessoa acharia que é o sofá dela.
 const fotoDaCor=(id,cod)=>conteudo(id).fotos.findIndex(f=>codFoto(f)===cod);
 const amostra=(cod,g)=>`img/amostra/${cod}${g?'':'-p'}.webp`;
 const retalho=(cod,g)=>{const q=K.COR[cod];return`<span class="ret" style="background:${q.hex}"><img src="${amostra(cod,g)}" alt="" width="${g?480:192}" height="${g?480:192}" loading="lazy" decoding="async"></span>`};

 /* ---------- opções (rádio de verdade: funciona com teclado e leitor de tela) ---------- */
 const op=(g,v,t,s='',cls='')=>`<label class="op${cls}"><input type="radio" name="${g}" value="${v}"><span><b>${t}</b>${s?`<small>${s}</small>`:''}</span></label>`;

 const V={};
 // a régua: uma marca a cada 10 cm, maior a cada 50
 V.regua=o=>{const p=cm=>+((cm-o.lo)/(o.hi-o.lo)*100).toFixed(2),n=[];let m='';
  for(let cm=o.lo;cm<=o.hi;cm+=10){m+=`<i${cm%50?'':' class="g"'} style="left:${p(cm)}%"></i>`;if(cm%50===0)n.push(cm)}
  return`<div class="cota" aria-hidden="true"></div><div class="marcas" aria-hidden="true">${m}</div><div class="nums" aria-hidden="true">${n.map(cm=>`<span${cm===o.lo?' class="ini"':cm===o.hi?' class="fim"':''} style="left:${p(cm)}%">${mt(cm).replace(' m','')}</span>`).join('')}</div>`+
   `<input type="range" id="cm" min="${o.lo}" max="${o.hi}" step="10" aria-label="Medida do sofá de ponta a ponta, já com os braços"><span class="pino" aria-hidden="true"></span>`};
 V.posicao=c=>{const o=mod(c);return((c.cm-o.lo)/(o.hi-o.lo)*100).toFixed(2)};
 V.faixa=c=>{const[a,b]=K.mesmoPreco(c);return a===b?'':`Mesmo preço de ${faixaCm(a,b)}`};
 V.prof=id=>{const p=conteudo(id).prof;return p?`Profundidade: ${mt(p[0])} fechado e ${mt(p[1])} aberto`:'Profundidade: a loja confirma no WhatsApp'};
 // o que a medida mudou no braço, dito onde a pessoa está mexendo (nunca só no resumo)
 V.aviso=c=>{const o=mod(c);if(o.k!==1)return'';
  if(o.rd&&!K.redondo(c)){const r=K.redondoPerto(c);
   return`<p>Em ${mt(c.cm)}, o braço sai quadrado, de ${c.arm} cm. O braço arredondado cabe nestas medidas:</p><p class="ir">${r.map(x=>irPara(c,o.rd,x,'medida')).join('')}</p>`}
  return c.arm!==c.pa&&!o.rd?`<p>Em ${mt(c.cm)}, o braço fica com ${c.arm} cm.</p>`:''};
 V.modulos=c=>{const o=mod(c),ms=K.modulos(o,c.cm);if(ms.length<2)return'';
  return ms.map(m=>op('mods',m,`${m} módulos`,brl(K.preco(K.acerta({...c,pm:m})).pix))).join('')};

 V.tecidos=c=>P.TCFG.map(t=>{const d=mod(c).k===1||mod(c).tec?P.TEC[t].add*c.m:0;return op('tec',t,tec(t),d?`+${brl(d)} · ${brl(P.TEC[t].add)}/módulo`:'Sem acréscimo')}).join('');
 V.cores=c=>P.TEC[c.tec].c.map(x=>`<label class="cor"><input type="radio" name="cor" value="${x[2]}"><span>${retalho(x[2])}<b>${esc(x[0])}</b></span></label>`).join('')+
  `<label class="cor sem"><input type="radio" name="cor" value=""><span><span class="ret">?</span><b>Decidir com a loja</b></span></label>`;
 V.quantas=c=>`${P.TEC[c.tec].c.length} opções em ${tec(c.tec).toLowerCase()}`;
 // o painel da cor: a foto deste modelo naquela cor, ou a amostra grande
 V.painel=c=>{const q=cor(c),n=nome(c.mod);
  if(!q)return`<div class="pn-v"><p><b>${tec(c.tec)}, cor a decidir com a loja</b><br>Pelas amostras, na loja, ou por fotos no WhatsApp. As ${P.TEC[c.tec].c.length} cores do ${tec(c.tec).toLowerCase()} têm o mesmo preço.</p></div>`;
  const fs=conteudo(c.mod).fotos,i=fotoDaCor(c.mod,c.cod),f=i<0?null:i?fs[i]:fs.find((x,k)=>k&&codFoto(x)===c.cod)||fs[0]; // a capa já está no alto da página: se houver outra nesta cor, mostra a outra

  const pede=zap(`Olá, Panda Móveis! Estou vendo o sofá ${n} no site. Vocês têm foto de um sofá em ${tec(c.tec).toLowerCase()} ${q.n} (${q.cod})?`);
  return`<div class="pn-q${f?' com':''}">${f?`<span class="pn-f">${img(f,'(min-width: 901px) 300px, 60vw',' loading="lazy"')}${f.ilus?ILUS:''}</span>`:''}<span class="pn-a" style="background:${q.hex}"><img src="${amostra(q.cod,1)}" alt="Amostra de ${tec(c.tec).toLowerCase()} ${esc(q.n)}" width="480" height="480" loading="lazy" decoding="async"></span></div>`+
   `<p class="pn-t"><span><b>${tec(c.tec)} ${esc(q.n)}</b> ${q.cod}</span><a href="${esc(pede)}" target="_blank" rel="noopener">${f?'Pedir mais fotos':'Pedir foto desta cor'}</a></p>`};

 // a cor escolhida não existe no tecido novo: a pessoa escolhe outra, em vez de o site trocar calado
 V.avisoCor=(t,q)=>`<p><b>Falta escolher a cor.</b> Em ${tec(t).toLowerCase()} não tem ${q.n}: escolha uma destas ${P.TEC[t].c.length} ou decida com a loja.</p>`;

 V.assento=c=>{const o=mod(c);
  if(o.k===1)return[[P.MOLB,'b'],[P.MOLE,'e']].map(([m,v])=>op('ass',v,m.n,`Pillow top ${m.pt} cm · ${dif(m.add*c.m)}`)).join('');
  return o.as.map((a,i)=>op('ass',i,esc(a[0]),dif(a[1]))).join('')};
 V.base=c=>{const o=mod(c);
  if(o.bs)return o.bs.map((b,i)=>op('base',i,esc(b[0]),o.bs.length>1?dif(b[1]):'já vem no preço')).join('');
  return op('base',0,'Pés','incluso')+(o.k===1||o.rod?op('base',1,P.ROD.n,`+${brl(P.ROD.add*c.m)} · ${brl(P.ROD.add)} por módulo`):'')};

 // braço: as quatro larguras sempre à vista e iguais. Só ao tocar numa que não fecha a medida ela fica vermelha,
 // "Indisponível", e abre o painel com as medidas em que cabe; a medida só muda se a pessoa escolher (dono, 14/12/2026)
 const irPara=(c,a,x,act)=>`<button type="button" class="chip" data-act="${act}" data-v="${a}" data-cm="${x.cm}" data-m="${x.m}">${mt(x.cm)}${K.modulos(mod(c),x.cm).length>1?`, ${x.m} módulos`:''} <small>${brl(K.preco(K.acerta({...c,pa:a,cm:x.cm,pm:x.m})).pix)}</small></button>`;
 V.bracos=(c,aberto)=>{const o=mod(c);if(o.k!==1)return'';const ok=K.bracos(o,c.cm,c.m);
  return P.BR.map(a=>{if(o.rd&&K.redondo(c)&&a!==o.rd)return'';const on=aberto===a;
   return ok.includes(a)?op('arm',a,a+' cm',o.rd===a?'arredondado':''):`<button type="button" class="op ind${on?' on':''}" data-act="ind" data-v="${a}" aria-expanded="${on}" aria-controls="oArmP"><span><b>${a} cm</b>${on?'<small>Indisponível</small>':''}</span></button>`}).join('')};
 V.painelBraco=(c,a)=>{const o=mod(c);if(o.k!==1||!a||K.bracos(o,c.cm,c.m).includes(a))return'';const p=K.perto(c,a);
  return`<p>Com braço de ${a} cm, o sofá fica com ${p.map(x=>mt(x.cm)).join(' ou ')}.</p><p class="ir">${p.map(x=>irPara(c,a,x,'braco')).join('')}</p>`};
 V.notaBraco=c=>{const o=mod(c);return o.rd&&K.redondo(c)?`O ${o.n} tem braço arredondado, só de ${o.rd} cm.`:''};
 V.babados=()=>P.BAB.map(b=>op('bab',b[0],esc(b[1]))).join('');

 const babado=c=>P.BAB.find(b=>b[0]===c.bab)[1].toLowerCase();
 const cinta=c=>c.mod==='monaco'?'tira de couro':'cinta de couro';
 V.resumoAcab=c=>mod(c).k===1?`Braço de ${c.arm} cm, ${babado(c)}, ${c.cap?'com':'sem'} capitonê, ${c.cin?'com':'sem'} ${cinta(c)}`:'';

 /* ---------- o pedido ---------- */
 V.linhas=c=>{const o=mod(c),p=K.preco(c),q=cor(c),L=[];const l=(k,v,r='')=>L.push(`<tr><th scope="row">${k}</th><td>${v}</td><td>${r}</td></tr>`);
  l('Medida',mt(c.cm)+(o.k===1?`, ${c.m} módulos`:''),brl(p.b));
  l('Tecido',tec(c.tec),mais(p.t));
  l('Cor',q?`${esc(q.n)} <small>${q.cod}</small>`:'a decidir com a loja');
  if(o.k===1){const M=c.mol?P.MOLE:P.MOLB;l('Assento',`${M.n}, pillow top de ${M.pt} cm`,mais(p.s))}else l('Assento',maiusc(minusc(esc(o.as[c.as][0])).replace(/^assento /,'')),mais(p.s));
  l('Base',o.bs?esc(o.bs[c.bs][0]):c.rod?P.ROD.n:'Pés',mais(p.r));
  if(o.k===1){l('Braço',`${c.arm} cm${o.rd?K.redondo(c)?', arredondado':', quadrado':''}`);l('Acabamento',`${maiusc(babado(c))}, ${c.cap?'com':'sem'} capitonê, ${c.cin?'com':'sem'} ${cinta(c)}`)}
  l('Frete e montagem','','grátis');
  return L.join('')};
 V.sofa=c=>`${mt(c.cm)}, ${c.cod?cor(c).n:tec(c.tec).toLowerCase()}`;
 V.pix=c=>brl(K.preco(c).pix);
 V.cartao=c=>noCartao(K.preco(c),P.NP);
 V.sobre=c=>`em ${mt(c.cm)}, ${tec(c.tec).toLowerCase()}${c.cod?' '+cor(c).n:''}`;
 V.link=(c,tocouCor=true)=>`${DOM}/sofa-${c.mod}${K.paraLink(c,!tocouCor)}`;
 // a mensagem da loja: formato aprovado pelo dono (12/12/2026). Acréscimos: total do cartão, link do sofá e cidade
 V.mensagem=(c,tocouCor=true,parede=0)=>{const p=K.preco(c),o=mod(c),q=cor(c),L=[],it=(k,v)=>L.push(`*${k}:* ${v}`);
  it('Modelo',o.n);it('Medida',mt(c.cm));
  if(o.k===1){it('Módulos',''+c.m);it('Braços',`${c.arm} cm${o.rd?K.redondo(c)?', arredondados':', quadrados':''}`)}
  it('Tecido',tec(c.tec));it('Cor',q?`${q.n} (${q.cod})${tocouCor?'':(c.cod===K.inicio(c.mod).cod?', a da foto':'')+'. Quero confirmar'}`:'quero decidir com a loja. Podem me mandar fotos?');
  if(o.k===1){const M=c.mol?P.MOLE:P.MOLB;it('Assento',M.n);it('Pillow top',M.pt+' cm');
   it('Acabamento',`${babado(c)}, ${c.cap?'com':'sem'} capitonê no assento, ${c.cin?'com':'sem'} cintas laterais`)}
  else{const a=o.as[c.as][0],z=a.match(/^(.+?) e pillow top de (\d+) cm$/i);
   if(z){it('Assento',maiusc(z[1]));it('Pillow top',z[2]+' cm')}else it('Assento',maiusc(a.replace(/^Assento /,'')))}
  it('Base',o.bs?o.bs[c.bs][0]:c.rod?P.ROD.n:'Pés');
  return`Olá, Panda Móveis! 🐼\n\nPersonalizei meu sofá pelo site e gostaria de confirmar meu orçamento.\n\n${L.join('\n')}\n\n*Valor à vista:* ${brl(p.pix,1)}\n*Cartão:* ${P.NP}x de ${brl(p.parc,1)} (total ${brl(p.card,1)})\n\nFrete e montagem grátis.\n\nGostaria de confirmar os detalhes e o prazo de entrega para minha cidade.\n\n*Ver este sofá:* ${V.link(c,tocouCor)}\n${parede?`*Minha parede tem:* ${mt(parede)}\n`:''}*Minha cidade:* `};
 V.paraAlguem=(c,tocouCor=true)=>`Olha este sofá da Panda Móveis: ${nome(c.mod)}, ${V.sofa(c)}, ${V.pix(c)} no Pix ou dinheiro.\n${V.link(c,tocouCor)}`;

 /* ---------- "Cabe na sua sala?" ---------- */
 V.cabe=(c,parede,frente)=>{const o=mod(c),n=o.n;
  const l=K.cabe(c,parede);
  if(!l.length)return`<p>O menor ${n} tem ${mt(o.lo)}, e a sua parede, ${mt(parede)}. Chame a loja para ver o que dá para fazer.</p>`;
  // primeiro os que têm sobra: sofá encostado dos dois lados não perdoa rodapé nem erro de trena
  const justo=l.filter(x=>x.sobra<5),folga=l.filter(x=>x.sobra>=5);
  const li=x=>`<li><button type="button" class="chip" data-act="medida" data-cm="${x.cm}" aria-pressed="${x.cm===c.cm}">${mt(x.cm)}</button><span>${x.sobra<5?'encosta nos dois lados: confira rodapé e tomada':`sobram ${x.sobra>=100?mt(x.sobra):x.sobra+' cm'} na parede`}</span><b>${brl(x.pix)}</b></li>`;
  const p=conteudo(c.mod).prof;let r=`<ul>${folga.concat(justo).map(li).join('')}</ul>`;
  if(frente&&p){const s=frente-p[1];r+=`<p>${s>=0?`Aberto, o ${n} tem ${mt(p[1])} de profundidade: sobram ${s>=100?mt(s):s+' cm'} até o móvel da frente.`:`Aberto, o ${n} tem ${mt(p[1])} de profundidade: faltam ${-s} cm para abrir inteiro.`}</p>`}
  return r+'<p class="mini">Antes de fechar o pedido, a loja confere a medida com você.</p>'};

 /* ---------- o desenho de cima ---------- */
 V.planta=()=>{const A=15,MW=95,W=2*A+2*MW,D=100,Y=40,r=(x,y,w,h,k,q)=>`<rect class="${q}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${k}"/>`;
  let s=r(0,0,A,D,5,'pc')+r(W-A,0,A,D,5,'pc')+r(A,0,W-2*A,14,3,'pc');
  for(let i=0;i<2;i++){const x=A+i*MW,x0=x+1,x1=x+MW-1,lx=i?W+20:-20;
   s+=`<g class="mo${i}">${r(x0,14,x1-x0,D-14,4,'gav')}${r(x0,14,x1-x0,D-14,4,'pc')}${r(x+5,17,MW-10,19,8,'pe')}`+
    `<g transform="translate(${lx} 0)"><path class="cl" d="M0 0V${D+Y}"/><path class="ct" d="M-6 0H6"/><path class="ct ctb" d="M-6 ${D}H6"/><text x="${i?9:-9}" y="${D/2+4}" text-anchor="${i?'start':'end'}"><tspan class="t0">1,00 m</tspan><tspan class="t1" x="${i?9:-9}">1,40 m</tspan></text></g></g>`}
  return`<svg class="planta" viewBox="-72 -8 364 158" role="img" aria-label="Desenho do sofá visto de cima: cada módulo vai de 1,00 m fechado para 1,40 m aberto">${s}</svg>`};

 // qual opção está escolhida em cada grupo
 V.marcados=c=>{const o=mod(c),r={tec:c.tec,cor:c.cod||'',ass:o.k===1?(c.mol?'e':'b'):''+c.as,base:''+(o.bs?c.bs:+c.rod)};
  if(o.k===1)Object.assign(r,{mods:''+c.m,arm:''+c.arm,bab:c.bab,cap:''+ +c.cap,cin:''+ +c.cin});return r};
 return Object.assign(V,{esc,img,ILUS,legenda,codFoto,fotoDaCor,retalho,amostra,zap,op,nome,tec,mais,cor,conteudo,minusc})}
const DADOS={"loja":{"whatsapp":"5522996175259","whatsappTexto":"(22) 99617-5259"},"pagamento":{"parcelas":12,"fatorCartao":1.14},"condicoes":{"prazoDiasUteis":20,"garantiaMeses":6},"tabela":{"2":{"150":2399,"160":2399,"170":2399,"180":2399,"190":2399,"200":2399,"210":2499,"220":2599,"230":2699,"240":2799,"250":2899,"260":2999,"270":3099,"280":3199},"3":{"280":3499,"290":3499,"300":3499,"310":3699,"320":3699,"330":3699,"340":4099,"350":4099,"360":4099,"370":4499,"380":4499,"390":4499,"400":4499}},"modulos":{"larguraMinimaCm":60,"larguraMaximaCm":120},"bracos":{"impar":[5,15],"par":[10,20],"nomes":{"5":"bem fino","10":"fino","15":"médio","20":"largo"}},"molas":{"bonel":{"nome":"Molas bonel","acrescimoPorModulo":0,"pillowTopCm":14},"ensacadas":{"nome":"Molas ensacadas","acrescimoPorModulo":200,"pillowTopCm":18}},"tecidos":{"linho":{"nome":"Linho","acrescimoPorModulo":0,"maisPedido":true,"descricao":"Dá para ver a trama do fio. Toque natural.","cores":[{"nome":"Caramelo","hex":"#986e46","cod":"LI-01"},{"nome":"Cinza escuro","hex":"#5c6266","cod":"LI-02"},{"nome":"Marinho","hex":"#3b4960","cod":"LI-03"},{"nome":"Cinza","hex":"#bfb9b0","cod":"LI-04"},{"nome":"Grafite","hex":"#7d7a74","cod":"LI-05"},{"nome":"Cinza claro","hex":"#b3b3ad","cod":"LI-06"},{"nome":"Marrom claro","hex":"#9d9082","cod":"LI-07"},{"nome":"Off White","hex":"#ece6da","cod":"LI-08"},{"nome":"Areia","hex":"#e0cfa8","cod":"LI-09"}]},"boucle":{"nome":"Bouclê","acrescimoPorModulo":200,"maisPedido":true,"descricao":"Fio enroladinho, fofo na mão.","cores":[{"nome":"Terracota","hex":"#d48049","cod":"BO-01"},{"nome":"Gelo","hex":"#d2cecc","cod":"BO-02"},{"nome":"Azul claro","hex":"#909a95","cod":"BO-03"},{"nome":"Verde menta","hex":"#a5ae91","cod":"BO-04"},{"nome":"Cinza","hex":"#adaaab","cod":"BO-05"},{"nome":"Marrom claro","hex":"#a79482","cod":"BO-06"},{"nome":"Mostarda","hex":"#d2a365","cod":"BO-07"},{"nome":"Off White","hex":"#ece6da","cod":"BO-08"},{"nome":"Marrom","hex":"#ad9782","cod":"BO-09"}]},"suede":{"nome":"Suede aveludado","acrescimoPorModulo":0,"maisPedido":false,"descricao":"Macio como veludo, com um brilho leve.","cores":[{"nome":"Preto","hex":"#2a292a","cod":"SU-01"},{"nome":"Verde oliva","hex":"#40493d","cod":"SU-02"},{"nome":"Azul","hex":"#3c4f7a","cod":"SU-03"},{"nome":"Cinza","hex":"#9b9a9e","cod":"SU-04"},{"nome":"Terracota","hex":"#e07a3c","cod":"SU-05"},{"nome":"Gelo","hex":"#e2e2e3","cod":"SU-06"},{"nome":"Off White","hex":"#ece6d9","cod":"SU-07"},{"nome":"Areia","hex":"#e4d6c3","cod":"SU-08"},{"nome":"Café","hex":"#614e3f","cod":"SU-09"}]},"linhao":{"nome":"Linhão","acrescimoPorModulo":200,"maisPedido":false,"descricao":"Trama grossa e marcada, com cara de tecido natural.","cores":[{"nome":"Verde musgo","hex":"#424b3a","cod":"LH-01"},{"nome":"Caramelo","hex":"#b47033","cod":"LH-02"},{"nome":"Grafite","hex":"#5d5a58","cod":"LH-03"},{"nome":"Azul escuro","hex":"#555b74","cod":"LH-04"},{"nome":"Cinza claro","hex":"#c7c4c2","cod":"LH-05"},{"nome":"Off White","hex":"#ece6d9","cod":"LH-06"}]}},"ordemTecidos":{"configurador":["linho","suede","boucle","linhao"],"vitrine":["linho","boucle","suede","linhao"]},"babados":[{"id":"sem","nome":"Sem babado","cm":0},{"id":"vivo","nome":"Vivo 0,5 cm","cm":0},{"id":"b1","nome":"Babado 1 cm","cm":1},{"id":"b3","nome":"Babado 3 cm","cm":3},{"id":"b5","nome":"Babado 5 cm","cm":5}],"modelos":[{"id":"agata","nome":"Ágata","desc":"Braço quadrado, assento liso e babado de 5 cm, também no braço","capa":{"tecido":"linho","cor":"Off White"},"babado":"b5","capitone":false,"cintas":false},{"id":"monique","nome":"Monique","desc":"Braço arredondado, capitonê no assento, cintas de couro e babado de 5 cm","capa":{"tecido":"boucle","cor":"Terracota"},"babado":"b5","capitone":true,"cintas":true,"bracoArredondado":10},{"id":"monaco","nome":"Mônaco","desc":"Capitonê no assento, tira de couro com costura em X e babado de 3 cm","capa":{"tecido":"linho","cor":"Cinza escuro"},"babado":"b3","capitone":true,"cintas":true},{"id":"saturno","nome":"Saturno","desc":"Todo liso: sem babado, sem capitonê e sem cintas","capa":{"tecido":"boucle","cor":"Gelo"},"babado":"sem","capitone":false,"cintas":false},{"id":"genova","nome":"Genova","desc":"Vivo de 0,5 cm, capitonê no assento e cintas de couro","capa":{"tecido":"linho","cor":"Marinho"},"babado":"vivo","capitone":true,"cintas":true},{"id":"lagos","nome":"Lagos","desc":"Só o vivo de 0,5 cm, com assento liso","capa":{"tecido":"linho","cor":"Areia"},"babado":"vivo","capitone":false,"cintas":false}],"rodape":{"nome":"Rodapé de madeira maciça","porModulo":230},"tabelasProprias":[{"id":"norte","nome":"Norte","desc":"Retrátil e reclinável Zero Caixa. Opcional: molas ensacadas e pillow top de 20 cm","capa":{"tecido":"boucle","cor":"Off White"},"faixas":[[150,200,3240],[210,220,3570],[230,240,3720],[250,270,3899],[280,300,4240],[310,320,4460],[330,350,5320],[360,400,5640]],"assento":[{"nome":"Assento padrão","valor":0},{"nome":"Molas ensacadas e pillow top de 20 cm","valor":800}],"tecidoComoAgata":true,"rodapeComoAgata":true},{"id":"ice","nome":"Ice Confort","desc":"Retrátil, com 1,20 m de fundo fechado e 1,55 m aberto. Já vem com molas ensacadas, pillow top de 20 cm e base de madeira","capa":{"tecido":"boucle","cor":"Off White"},"faixas":[[150,200,4195],[210,220,4499],[230,240,4629],[250,270,4919],[280,300,5410],[310,320,6010],[330,360,6280],[370,400,6599]],"assento":[{"nome":"Molas ensacadas e pillow top de 20 cm","valor":0},{"nome":"Molas bonel e pillow top de 14 cm","valor":-600}],"base":[{"nome":"Base de madeira","valor":0}],"tecidoComoAgata":true,"rodapeComoAgata":false},{"id":"catarina","nome":"Catarina","desc":"Retrátil. Opcional: molas ensacadas e pillow top de 20 cm","capa":{"tecido":"linho","cor":"Off White"},"faixas":[[150,200,3240],[210,220,3570],[230,240,3720],[250,270,3899],[280,300,4240],[310,320,4460],[330,350,5320],[360,400,5640]],"assento":[{"nome":"Assento padrão","valor":0},{"nome":"Molas ensacadas e pillow top de 20 cm","valor":800}],"tecidoComoAgata":true,"rodapeComoAgata":true},{"id":"rio","nome":"Rio","desc":"Fixo, não é retrátil, com moldura e base de madeira tauari","capa":{"tecido":"boucle","cor":"Verde menta"},"faixas":[[200,200,3180],[210,210,3280],[220,220,3380],[230,230,3580],[240,240,3740],[250,250,3780],[260,260,3890],[270,270,4090],[280,280,4190],[290,290,4390],[300,300,4540],[310,310,4690],[320,320,4850],[330,330,4950],[340,340,5150],[350,350,5250]],"assento":[{"nome":"Assento padrão","valor":0},{"nome":"Molas ensacadas e pillow top de 20 cm","valor":1200}],"base":[{"nome":"Base de madeira tauari","valor":0},{"nome":"Sem a base de madeira","valor":-600}],"tecidoComoAgata":true,"rodapeComoAgata":false}],"padrao":{"cm":200,"braco":10,"molas":"bonel"}};
const X={"dominio":"https://pandamoveis.com.br","modelos":[{"id":"agata","prof":[100,140],"fotos":[{"n":"agata-offwhite","w":[480,800,1200],"t":"linho","c":"Off White","leg":"O da foto tem capitonê no assento. Com ou sem, o preço é o mesmo.","alt":"Sofá Ágata em linho off-white, de frente, diante de uma parede cinza"},{"n":"agata-suede","w":[480,800,1200],"t":"suede","c":"Café","leg":"Na casa de um cliente.","alt":"Sofá Ágata em suede café, com as almofadas na mesma cor, na sala de um cliente"},{"n":"agata-bege","w":[480,800,1200],"t":"linho","c":"Areia","leg":"","alt":"Sofá Ágata em linho areia, numa sala clara","ilus":true},{"n":"agata-cinza","w":[480,800,1200],"t":"linho","c":"Cinza claro","leg":"","alt":"Sofá Ágata em linho cinza-claro, numa sala com piso de madeira","ilus":true},{"n":"agata-grafite","w":[480,800,1200],"t":"linho","c":"Cinza escuro","leg":"","alt":"Sofá Ágata em linho cinza-escuro sobre um tapete claro","ilus":true},{"n":"agata-verde","w":[480,800,1200],"t":"boucle","c":"Verde menta","leg":"","alt":"Sofá Ágata em bouclê verde-menta, numa sala clara","ilus":true},{"n":"agata-offwhite-fundo","w":[480,800,1200],"t":"linho","c":"Off White","leg":"Na foto, um lado aberto.","alt":"Sofá Ágata em linho off-white com um lado aberto, numa sala com janelas para o jardim","ilus":true,"pos":1},{"n":"perto","w":[480,800,1200],"t":"boucle","c":"Off White","leg":"","alt":"Sofá Ágata em bouclê off-white, numa sala de parede verde","ilus":true},{"n":"agata-azul","w":[480,800,1200],"t":"suede","c":"Azul","leg":"","alt":"Sofá Ágata em suede azul, numa sala clara com cortina","ilus":true}]},{"id":"ice","prof":[120,155],"fotos":[{"n":"modelo-ice","w":[480,800,1200],"t":"boucle","c":"Off White","leg":"Na loja.","alt":"Sofá Ice Confort em bouclê off-white, fechado, com base de madeira, na loja","antes":"Na foto, em off-white."},{"n":"ice-um-lado","w":[480,800,1200],"t":"boucle","c":"Off White","leg":"Na loja, com um lado aberto.","alt":"Sofá Ice Confort em bouclê off-white com um lado aberto e base de madeira, na loja","antes":"Na foto, em off-white.","pos":1}]},{"id":"norte","fotos":[{"n":"modelo-norte-offwhite","w":[480,800,1200],"t":"boucle","c":"Off White","leg":"","alt":"Sofá Norte em bouclê off-white com almofadas redondas, diante de uma parede verde","ilus":true},{"n":"norte-um-lado","w":[480,800,1200],"t":"boucle","c":"Off White","leg":"Na foto, um lado aberto.","alt":"Sofá Norte em bouclê off-white com um lado aberto e almofadas redondas","ilus":true,"pos":1},{"n":"modelo-norte-azul","w":[480,800,1051],"t":"boucle","c":"Azul claro","leg":"Na casa de um cliente, com um lado aberto.","alt":"Sofá Norte em bouclê azul-claro com um lado aberto, na sala de um cliente","pos":1}]},{"id":"monique","prof":[100,140],"fotos":[{"n":"modelo-monique","w":[480,800,1200],"t":"boucle","c":"Terracota","leg":"","alt":"Sofá Monique em bouclê terracota, fechado, numa sala de parede verde-clara","pos":0},{"n":"monique-um-lado","w":[480,800,1200],"t":"boucle","c":"Terracota","leg":"Na foto, um lado aberto.","alt":"Sofá Monique em bouclê terracota com um lado aberto","pos":1},{"n":"monique-aberto","w":[480,800,1200],"t":"boucle","c":"Terracota","leg":"Na foto, os dois lados abertos.","alt":"Sofá Monique em bouclê terracota com os dois lados abertos","pos":2},{"n":"pers-monique","w":[480,800,1200],"t":"linho","c":"Off White","leg":"Na casa de um cliente, com molas ensacadas.","alt":"Sofá Monique em linho off-white com braço arredondado, na sala de um cliente"},{"n":"modelo-monique-cinza","w":[480,800,1200],"t":"linho","c":"Cinza claro","leg":"","alt":"Sofá Monique em linho cinza-claro, numa sala clara","ilus":true}]},{"id":"genova","prof":[100,140],"fotos":[{"n":"modelo-genova","w":[480,800,1200],"t":"linho","c":"Marinho","leg":"Na foto, um lado aberto.","alt":"Sofá Genova em linho marinho com um lado aberto e cintas de couro nos braços","ilus":true,"pos":1},{"n":"modelo-genova-bege","w":[480,800,1200],"t":"linho","c":"Areia","leg":"Na foto, um lado aberto.","alt":"Sofá Genova em linho areia com um lado aberto","ilus":true,"pos":1},{"n":"pers-genova-3m","w":[480,800,1200],"t":"linho","c":"Off White","leg":"Na casa de um cliente: três módulos, sem as cintas e com molas ensacadas.","alt":"Sofá Genova de três módulos em linho off-white, sem cintas, na sala de um cliente"}]},{"id":"catarina","fotos":[{"n":"modelo-catarina","w":[480,800,1200],"t":"linho","c":"Off White","leg":"Na loja.","alt":"Sofá Catarina em linho off-white com almofadas estampadas, na loja","pos":0},{"n":"catarina-um-lado","w":[480,800,1200],"t":"linho","c":"Off White","leg":"Na loja, com um lado aberto.","alt":"Sofá Catarina em linho off-white com um lado aberto, na loja","pos":1},{"n":"catarina-aberto","w":[480,800,1200],"t":"linho","c":"Off White","leg":"Na loja, com os dois lados abertos.","alt":"Sofá Catarina em linho off-white com os dois lados abertos, na loja","pos":2}]},{"id":"monaco","prof":[100,140],"fotos":[{"n":"modelo-monaco","w":[480,800,1200],"t":"linho","c":"Cinza escuro","leg":"Na loja, com um lado aberto e sem a tira de couro.","alt":"Sofá Mônaco em linho cinza-escuro com um lado aberto, na loja","pos":1},{"n":"monaco-almofadas","w":[480,800,1200],"t":"linho","c":"Cinza escuro","leg":"Na loja, com os dois lados abertos e sem as cintas.","alt":"Sofá Mônaco em linho cinza-escuro com os dois lados abertos, na loja","pos":2},{"n":"monaco-aberto","w":[480,800,1200],"t":"linho","c":"Cinza escuro","leg":"Na loja, aberto, sem as almofadas decorativas e sem as cintas.","alt":"Sofá Mônaco em linho cinza-escuro aberto, sem as almofadas, na loja","pos":2}]},{"id":"saturno","prof":[100,140],"fotos":[{"n":"modelo-saturno","w":[480,800,1200],"t":"boucle","c":"Gelo","leg":"Na loja.","alt":"Sofá Saturno em bouclê gelo, todo liso, na loja"},{"n":"modelo-cinza-claro","w":[480,800,1200],"t":"linho","c":"Cinza claro","leg":"","alt":"Sofá Saturno em linho cinza-claro, numa sala clara","ilus":true},{"n":"modelo-saturno-cinza","w":[480,800,1200],"t":"linho","c":"Cinza","leg":"Na foto, um lado aberto.","alt":"Sofá Saturno em linho cinza com um lado aberto, em fundo branco","pos":1}]},{"id":"lagos","prof":[100,140],"fotos":[{"n":"modelo-lagos","w":[480,800,1135],"t":"linho","c":"Areia","leg":"Na foto, um lado aberto.","alt":"Sofá Lagos em linho areia com um lado aberto, numa sala de parede verde-clara","pos":1},{"n":"lagos-fechado","w":[480,800],"t":null,"c":null,"leg":"Na imagem, fechado.","alt":"Sofá Lagos claro, fechado, com vivo na borda do assento, em fundo branco","ilus":true,"pos":0},{"n":"lagos-um-lado","w":[480,800],"t":null,"c":null,"leg":"Na imagem, um lado aberto.","alt":"Sofá Lagos claro com um lado aberto, em fundo branco","ilus":true,"pos":1},{"n":"lagos-aberto","w":[480,800],"t":null,"c":null,"leg":"Na imagem, os dois lados abertos.","alt":"Sofá Lagos claro com os dois lados abertos, em fundo branco","ilus":true,"pos":2}]},{"id":"rio","fotos":[{"n":"modelo-rio","w":[480,738],"t":"boucle","c":"Verde menta","leg":"Na loja.","alt":"Sofá Rio em bouclê verde-menta, com moldura e base de madeira, na loja"}]}],"msgModelo":"Olá, Panda Móveis! Vi no site o sofá {n} e quero um orçamento na minha medida.\n\n*Minha parede tem:* \n*Minha cidade:* "};
const P=preparar(DADOS),K=contas(P,X.modelos.map(m=>m.id)),V=vistas(P,K,X);
// O que roda na página: ouve os toques, atualiza o sofá e os links. As contas estão no regras.js; os textos, no vistas.js.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calma=matchMedia('(prefers-reduced-motion: reduce)'),larga=matchMedia('(min-width: 901px)');
const acao={}; // data-act="nome" → acao.nome(elemento, evento)
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&acao[b.dataset.act])acao[b.dataset.act](b,e)});
const tarde=(f,ms)=>{let t;return()=>{clearTimeout(t);t=setTimeout(f,ms)}};

// o vídeo só baixa depois do toque
acao.vid=()=>{const v=document.createElement('video');Object.assign(v,{src:'img/retratil-abrindo.mp4',poster:'img/retratil-capa-720.webp',muted:true,playsInline:true,controls:true,autoplay:true,width:720,height:900});
 v.setAttribute('aria-label','Vídeo: uma pessoa abre o sofá retrátil, um lado de cada vez');$('#vid').textContent='';$('#vid').appendChild(v);v.focus();const p=v.play();if(p)p.catch(()=>{})};

/* ================= página inicial ================= */
if($('#cena')){
 $('#corre').addEventListener('click',e=>e.currentTarget.classList.toggle('pausa'));
 // abertura: o vídeo do Ágata, sem som e em volta contínua, entra por cima da primeira imagem dele depois que a página carregou.
 // Com "reduzir movimento" ou economia de dados, ou se o aparelho não deixa tocar sozinho, fica a foto e o botão de tocar. Fora da tela, para.
 (()=>{const cena=$('#cena'),b=$('[data-act=cenav]');let v=null,quer=false,visto=true;
  const marca=()=>{const on=!!v&&!v.paused;b.classList.toggle('parado',!on);b.setAttribute('aria-label',on?'Pausar o vídeo':'Tocar o vídeo')};
  const toca=()=>{if(!v){v=document.createElement('video');Object.assign(v,{muted:true,loop:true,playsInline:true,src:matchMedia('(min-width:901px)').matches?'img/entrada-agata.mp4':'img/entrada-agata-cel.mp4',width:1080,height:2336});
    // no final verde, com o panda e o nome da loja (de 9,1 a 12,1 s: tools/entrada.py), some o que é do sofá: a etiqueta e o escurecido
    v.addEventListener('timeupdate',()=>cena.parentNode.classList.toggle('fim',v.currentTime>9&&v.currentTime<11.9));
    v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.tabIndex=-1;
    v.addEventListener('playing',()=>{v.classList.add('on');marca()});v.addEventListener('pause',marca);cena.appendChild(v)}
   const p=v.play();if(p)p.catch(()=>{quer=false;marca()})};
  acao.cenav=()=>{if(v&&!v.paused){quer=false;v.pause()}else{quer=true;toca()}};
  const comeca=()=>{b.hidden=false;marca();const c=navigator.connection;if(calma.matches||(c&&c.saveData))return;quer=true;if(visto)toca()};
  if(document.readyState==='complete')comeca();else addEventListener('load',comeca,{once:true});
  new IntersectionObserver(es=>{visto=es[es.length-1].isIntersecting;if(visto){if(quer)toca()}else if(v)v.pause()}).observe(cena)})();

 // o desenho de cima
 acao.rt=b=>{$('#planta').className='pl a'+b.dataset.v;$$('[data-act=rt]').forEach(x=>x.setAttribute('aria-pressed',x===b))};

 // tecidos: a amostra grande, com um sofá naquela cor quando a loja tem foto. Sem <dialog> no navegador, o link leva direto ao Ágata na cor.
 const fl=$('#folha');
 acao.cor=(b,e)=>{if(!fl.showModal||e.ctrlKey||e.metaKey)return;e.preventDefault();const cod=b.dataset.cod,q=K.COR[cod],t=P.TEC[q.t],m=X.modelos.find(m=>V.fotoDaCor(m.id,cod)>=0),id=m?m.id:'agata',n=V.nome(id);
  const c=K.acerta({...K.inicio(id),cod}),f=m&&m.fotos[V.fotoDaCor(id,cod)],cor=t.n+' '+q.n;
  $('#fl-c').innerHTML=`<div class="pn-q${f?' com':''}">${f?`<span class="pn-f">${V.img(f,'360px')}${f.ilus?V.ILUS:''}</span>`:''}<span class="pn-a" style="background:${q.hex}"><img src="${V.amostra(cod,1)}" alt="Amostra de ${V.esc(cor)}" width="480" height="480"></span></div><h2 id="fl-t">${V.esc(cor)}</h2><p class="mini">Código ${cod}. ${t.add?cola(`Soma ${brl(t.add)} por módulo.`):'Sem acréscimo no preço.'} ${f?`Na foto, o ${n}.`:'Ainda não temos foto de um sofá nesta cor.'}</p>`+
   `<p class="bts"><a class="btn b-bam" href="sofa-${id}.html${K.paraLink(c)}">Montar o ${n} nesta cor</a><a class="btn b-lin" href="${V.esc(V.zap(`Olá, Panda Móveis! Vi no site a cor ${cor} (${cod}). Vocês têm foto de um sofá nela?`))}" target="_blank" rel="noopener">Pedir foto desta cor</a></p>`;
  fl.showModal();try{history.pushState({folha:1},'')}catch(_){}};
 // o "voltar" do celular fecha a amostra, e não o site
 const some=()=>{if(fl.open)fl.close()};
 acao.fecha=()=>{some()};
 fl.addEventListener('click',e=>{if(e.target===fl)some()});
 fl.addEventListener('close',()=>{if(history.state&&history.state.folha)history.back()});
 addEventListener('popstate',some);
 // quem foi ao modelo pela amostra e voltou: tira do caminho o "voltar" que só fecharia a amostra
 if(history.state&&history.state.folha)history.back();

 // carrossel dos clientes: anda sozinho, devagar (dono, 14/12/2026: cerca de 34 px por segundo), e só enquanto está à vista
 // As cópias que fecham a volta ficam fora do teclado e do leitor de tela, mas o botão delas funciona no toque.
 (()=>{const box=$('#car'),t=$('#carT'),ctl=$('.ctl'),orig=[...t.children],n=orig.length;
  for(const li of orig.slice(0,8)){const k=li.cloneNode(true);k.setAttribute('aria-hidden','true');$$('a',k).forEach(a=>a.tabIndex=-1);t.append(k)}
  ctl.hidden=false;const pb=$('[data-act=carp]');
  let parado=calma.matches,ocupado=false,visto=false,grade=false,mexeu=0,pos=0,ult=0,quadro=0,meu=0;
  const passo=()=>t.children[1].offsetLeft-t.children[0].offsetLeft,ciclo=()=>n*passo();
  const poe=x=>{meu=performance.now();t.scrollLeft=x};
  const marca=()=>{ctl.classList.toggle('parado',parado);pb.setAttribute('aria-pressed',parado);pb.setAttribute('aria-label',parado?'Continuar passando as fotos':'Pausar as fotos')};
  const corre=now=>{quadro=0;if(!visto||parado||grade){ult=0;return}
   const dt=Math.min(64,now-(ult||now));ult=now;
   if(!ocupado&&performance.now()-mexeu>2500){if(Math.abs(pos-t.scrollLeft)>2)pos=t.scrollLeft;pos+=34*dt/1000;if(pos>=ciclo())pos-=ciclo();poe(pos)}
   quadro=requestAnimationFrame(corre)};
  const liga=()=>{if(!quadro&&visto&&!parado&&!grade)quadro=requestAnimationFrame(corre)};
  // todas as fotos de uma vez, em grade; de novo, volta ao carrossel
  const bt=$('[data-act=todas]'),rot=bt.textContent;bt.hidden=false;
  acao.todas=()=>{grade=!grade;box.classList.toggle('todas',grade);ctl.hidden=grade;bt.setAttribute('aria-expanded',grade);bt.textContent=grade?'Voltar ao carrossel':rot;poe(0);pos=0;$('#personalizados').scrollIntoView({block:'start'});liga()};
  acao.carp=()=>{parado=!parado;mexeu=0;marca();liga()};
  acao.car=b=>{mexeu=performance.now();const d=+b.dataset.v;let i=Math.round(t.scrollLeft/passo());if(d<0&&i===0){poe(ciclo());i=n}else if(d>0&&i>=n){poe(t.scrollLeft-ciclo());i-=n}
   t.scrollTo({left:(i+d)*passo(),behavior:calma.matches?'auto':'smooth'})};
  box.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')ocupado=true});box.addEventListener('pointerleave',()=>{ocupado=false});
  box.addEventListener('focusin',()=>{ocupado=true});box.addEventListener('focusout',()=>{ocupado=false});
  for(const ev of['touchstart','touchmove','wheel'])t.addEventListener(ev,()=>{mexeu=performance.now()},{passive:true});
  t.addEventListener('scroll',()=>{if(performance.now()-meu<120)return;mexeu=performance.now();if(t.scrollLeft>=ciclo()+passo())poe(t.scrollLeft-ciclo())},{passive:true});
  new IntersectionObserver(es=>{visto=es[es.length-1].isIntersecting;liga()},{threshold:.2}).observe(box);
  marca()})();
}

/* ================= página de um modelo ================= */
if(document.body.dataset.mod){
 const ID=document.body.dataset.mod,o=K.MOD[ID],k1=o.k===1,M=V.conteudo(ID);
 let c=K.inicio(ID),tocou=false,tocouCor=false,alvo=c.cod,indisp=0,avCor='';
 // rede lenta: o que a pessoa marcou antes de este arquivo chegar (aplicado no fim)
 const m0=V.marcados(c),cedo=$$('.montar input[type=radio]').filter(r=>r.checked&&m0[r.name]!==r.value).map(r=>[r.name,r.value]).sort((a,b)=>(b[0]==='cor')-(a[0]==='cor')),cedoCm=+$('#cm').value;
 const visto={}; // o que já está escrito em cada pedaço (a página chega pronta com o sofá inicial)
 const pedacos=()=>({tPix:V.pix(c),tSob:V.sobre(c),tCard:V.cartao(c),cmOut:mt(c.cm),cmFx:V.faixa(c),cmAv:V.aviso(c),corAv:avCor,pCor:V.painel(c),oTec:V.tecidos(c),oCor:V.cores(c),corN:V.quantas(c),oAss:V.assento(c),oBase:V.base(c),
  acR:V.resumoAcab(c),oArmN:V.notaBraco(c),oArm:V.bracos(c,indisp),oArmP:V.painelBraco(c,indisp),pLin:V.linhas(c),pPix:V.pix(c),pCard:V.cartao(c),bSof:V.sofa(c),bPix:V.pix(c)});
 Object.assign(visto,pedacos());
 const el={};for(const k in visto)el[k]=document.getElementById(k);
 const reg=$('#regua'),cm=$('#cm'),cbP=$('#cbP'),cbF=$('#cbF'),menos=$('[data-act=menos]'),mais=$('[data-act=mais]'),oMod=$('#oMod'),zP=$('#pZap'),zB=$('#bZap');

 function pinta(){
  // o foco fica onde está quando o grupo é redesenhado
  const f=document.activeElement,fn=f&&f.name&&f.type==='radio'?[f.name,f.value]:null,fi=f&&f.dataset&&f.dataset.act==='ind'?f.dataset.v:null;
  const p=pedacos();for(const k in p)if(el[k]&&visto[k]!==p[k]){visto[k]=p[k];el[k].innerHTML=cola(p[k])}
  if(oMod){const h=V.modulos(c);oMod.hidden=!h;const d=oMod.lastElementChild;if(d.dataset.h!==h){d.dataset.h=h;d.innerHTML=cola(h)}}
  const q=V.marcados(c);for(const r of $$('.montar input[type=radio]'))r.checked=q[r.name]===r.value;
  if(fn&&document.activeElement!==f){const n=$$(`input[name="${fn[0]}"]`).find(x=>x.checked);if(n)n.focus({preventScroll:true})}
  if(fi&&document.activeElement!==f){const n=$(`[data-act=ind][data-v="${fi}"]`);if(n)n.focus({preventScroll:true})}
  reg.style.setProperty('--p',V.posicao(c)+'%');cm.value=c.cm;cm.setAttribute('aria-valuetext',mt(c.cm));
  menos.setAttribute('aria-disabled',c.cm<=o.lo);mais.setAttribute('aria-disabled',c.cm>=o.hi);
  if(k1){const cam=$('#cam');cam.classList.toggle('ens',c.mol);$('[data-v=pt]',cam).textContent=(c.mol?P.MOLE:P.MOLB).pt}
  const pa=parede(),z=V.zap(V.mensagem(c,tocouCor,pa));zP.href=z;$('#deNovo').href=z;
  // quem só olhou não manda "personalizei" com uma lista que não escolheu
  zB.href=tocou?z:V.zap(X.msgModelo.replace('{n}',o.n).replace('*Minha parede tem:* ',t=>pa?t+mt(pa):t));$('#bTx').textContent='Solicitar orçamento';
  $('#omTx').hidden=!tocou;
  // modelo parecido: leva o que a pessoa escolheu. Cor que ela não tocou fica aqui, e o outro abre na cor da foto dele
  $$('.cat .card').forEach(a=>{const id=a.id.replace('modelo-',''),l=tocou?K.paraLink(K.trocaModelo(c,id)):'',q=tocouCor||c.cod!==K.inicio(ID).cod?l:l.replace(/&[ct]=[^&]*/,'');a.setAttribute('href',`sofa-${id}.html${q}${q||pa?`${q?'&':'?'}p=${pa||0}`:''}`)});
  $('#depois').hidden=$('#socorro').hidden=true;$('#copiado').innerHTML='';
 }
 const parede=()=>K.lerMedida(cbP.value)||0; // a parede que a pessoa digitou vai junto na mensagem
 const endereco=tarde(()=>{try{history.replaceState({meu:1,cor:tocouCor,parede:cbP.value,frente:cbF?cbF.value:''},'',location.pathname+(tocou?K.paraLink(c,!tocouCor):''))}catch(_){}},300);
 const fala=tarde(()=>{$('#voz').textContent=`${V.sobre(c)}: ${V.pix(c)} no Pix. ${el.cmAv?el.cmAv.textContent:''}`},700);
 function muda(novo,cor){c=K.acerta({...c,...novo});tocou=true;if(cor)tocouCor=true;if(indisp&&K.bracos(o,c.cm,c.m).includes(indisp))indisp=0;pinta();legenda();endereco();fala();conta()}

 const escolhe={
  tec:v=>{const r=K.trocaTecido(c,v,alvo);
   // cor que não existe no tecido novo: a página pede outra; se a pessoa voltar ao tecido de antes, a cor dela volta
   avCor=r.como==='nenhuma'&&r.de?V.avisoCor(v,r.de):'';muda({tec:v,cod:r.c.cod});naGaleria()},
  cor:v=>{avCor='';alvo=v||'';muda({cod:v||null},true);naGaleria()},
  mods:v=>muda({pm:+v}),ass:v=>muda(k1?{mol:v==='e'}:{as:+v}),base:v=>muda(o.bs?{bs:+v}:{rod:v==='1'}),
  arm:v=>{indisp=0;muda({pa:+v})},bab:v=>muda({bab:v}),cap:v=>muda({cap:v==='1'}),cin:v=>muda({cin:v==='1'})};
 $('.montar').addEventListener('change',e=>{const t=e.target;if(t.type==='radio'&&escolhe[t.name])escolhe[t.name](t.value)});
 // tocar na cor que já vem marcada também é escolher (o rádio não avisa, porque nada muda)
 $('#oCor').addEventListener('click',e=>{const t=e.target;if(t.type==='radio'&&t.checked&&!tocouCor)escolhe.cor(t.value)});
 // o mesmo para as outras opções: quem toca no que já vem marcado escolheu este sofá
 $('.montar').addEventListener('click',e=>{const t=e.target;if(t.type==='radio'&&t.name!=='cor'&&!tocou&&V.marcados(c)[t.name]===t.value)muda({})});
 // No celular, a régua ocupa a largura toda: quem só rola a página passa o dedo por cima dela. O navegador já muda o valor ao encostar,
 // então a medida só vale quando o dedo anda para o lado ou toca num ponto com a página parada. Se a página rolou (pointercancel),
 // ou se o toque foi para parar o embalo dela, volta o que estava. Navegador antigo ainda manda um "input" depois de cancelar: vai fora.
 let dedo=null,rolou=0;const mede=()=>{if(+cm.value!==c.cm)muda({cm:+cm.value})},volta=()=>{cm.value=c.cm};
 addEventListener('scroll',()=>{rolou=Date.now()},{passive:true});
 cm.addEventListener('pointerdown',e=>{dedo=e.pointerType==='mouse'?null:{x:e.clientX,y:e.clientY,embalo:Date.now()-rolou<150}});
 cm.addEventListener('pointermove',e=>{if(!dedo||dedo.vale||dedo.fim)return;const x=Math.abs(e.clientX-dedo.x);if(x>6&&x>Math.abs(e.clientY-dedo.y)){dedo.vale=true;mede()}});
 cm.addEventListener('pointerup',()=>{if(!dedo)return;const d=dedo;dedo=null;if(d.embalo&&!d.vale)volta();else mede()});
 cm.addEventListener('pointercancel',()=>{if(dedo&&!dedo.vale){volta();dedo.fim=true}else dedo=null});
 for(const ev of['touchend','touchcancel','change','keydown'])cm.addEventListener(ev,()=>{if(dedo&&dedo.fim){dedo=null;volta()}});
 cm.addEventListener('input',()=>{if(!dedo||dedo.vale)mede();else if(dedo.fim)volta()});
 acao.menos=()=>{if(c.cm>o.lo)muda({cm:c.cm-10})};acao.mais=()=>{if(c.cm<o.hi)muda({cm:c.cm+10})};
 acao.medida=b=>{muda({cm:+b.dataset.cm,...(b.dataset.m?{pm:+b.dataset.m}:{})});if(!document.contains(b))($(`#cbR [data-cm="${b.dataset.cm}"]`)||cm).focus({preventScroll:true})};
 acao.ind=b=>{const v=+b.dataset.v;indisp=indisp===v?0:v;pinta()};
 acao.braco=b=>{const v=+b.dataset.v;indisp=0;const cm=+b.dataset.cm;muda({pa:v,cm,...(K.modulos(o,cm).length>1?{pm:+b.dataset.m}:{})});const r=$(`input[name=arm][value="${v}"]`);if(r)r.focus({preventScroll:true})};
 acao.zera=()=>{c=K.inicio(ID);tocou=tocouCor=false;alvo=c.cod;indisp=0;avCor='';pinta();naGaleria();conta();endereco();$('#chegou').hidden=true;document.documentElement.classList.remove('com');$('#bMedida').scrollIntoView({block:'start'})};

 // "Quanto mede a sua parede?"
 function conta(){const v=cbP.value.trim();$$('.cbF').forEach(x=>x.hidden=!parede());if(!v){$('#cbR').innerHTML='';return}const p=K.lerMedida(v),f=cbF&&cbF.value.trim()?K.lerMedida(cbF.value):0;
  $('#cbR').innerHTML=p?cola(V.cabe(c,p,f||0)):'<p>Escreva em metros, como 2,80.</p>'}
 const contaJa=tarde(()=>{conta();pinta();endereco()},350);[cbP,cbF].forEach(x=>x&&x.addEventListener('input',contaJa));

 /* fotos: rolagem do próprio navegador; aqui só a legenda, o contador e as setas */
 const fs=$('#fotos'),nF=M.fotos.length;let iF=0;
 // a foto pode ser de um tecido mais caro: o botão diz quanto muda, antes do toque
 const usar=cod=>{const d=K.preco(K.acerta({...c,cod})).pix-K.preco(c).pix;return d?`Usar este tecido (${cola(V.mais(d))})`:'Usar esta cor'};
 const legenda=()=>{const f=M.fotos[iF],cod=V.codFoto(f);$('#leg').innerHTML=`<span>${cola(V.legenda(f))}</span>${cod&&cod!==c.cod?` <button type="button" class="usar" data-act="usar" data-cod="${cod}">${usar(cod)}</button>`:''}`;
  const q=$('#conta');if(q)q.textContent=`${iF+1} de ${nF}`;$$('.mins button').forEach((b,i)=>i===iF?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))};
 const passo=()=>nF>1?fs.children[1].offsetLeft-fs.children[0].offsetLeft:fs.clientWidth;
 const vai=(i,ja)=>{i=(i+nF)%nF;fs.scrollTo({left:i*passo(),behavior:ja||calma.matches||Math.abs(i-iF)>1?'auto':'smooth'});iF=i;legenda()};
 const parou=tarde(()=>{const i=Math.round(fs.scrollLeft/passo());if(i!==iF&&i>=0&&i<nF){iF=i;legenda()}},90);
 fs.addEventListener('scroll',parou,{passive:true});
 fs.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();vai(iF+(e.key==='ArrowRight'?1:-1))}});
 // girar o aparelho muda a largura da foto: fica na mesma
 let lf=fs.clientWidth;addEventListener('resize',()=>{if(fs.clientWidth!==lf){lf=fs.clientWidth;vai(iF,true)}});
 acao.foto=b=>vai(iF+ +b.dataset.v);acao.ir=b=>vai(+b.dataset.v);
 acao.usar=b=>{escolhe.cor(b.dataset.cod);legenda();$('#leg').insertAdjacentHTML('beforeend',` <b class="ok">Cor escolhida: ${V.pix(c)}</b>`);$('#leg').focus({preventScroll:true})};
 const naGaleria=()=>{const i=c.cod&&V.codFoto(M.fotos[iF])!==c.cod?V.fotoDaCor(ID,c.cod):-1;if(i>=0)vai(i,true);else legenda()};

 /* mandar, copiar */
 zP.addEventListener('click',()=>setTimeout(()=>{$('#depois').hidden=false},900));
 // na barra, o socorro só aparece se a página continuou na tela: sinal de que o WhatsApp não abriu
 zB.addEventListener('click',()=>setTimeout(()=>{if(document.visibilityState!=='visible')return;const s=$('#socorro');s.innerHTML='Não abriu? <button type="button" class="lk" data-act="copiab">Copiar o texto</button>';s.hidden=false},1200));
 const copia=(t,ok,d=$('#copiado'))=>{const bom=()=>{d.innerHTML=`<p>${ok}</p>`},ruim=()=>{d.innerHTML='<p>Não deu para copiar sozinho. Copie daqui:</p><textarea readonly aria-label="Texto para copiar"></textarea>';const a=$('textarea',d);a.value=t;a.focus();a.select()};
  const velho=()=>{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;top:0;opacity:0';document.body.append(a);a.select();let r=false;try{r=document.execCommand('copy')}catch(_){}a.remove();r?bom():ruim()};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(bom,velho);else velho()};
 acao.copia=()=>copia(V.mensagem(c,tocouCor,parede()),'Orçamento copiado. É só colar na conversa.');
 acao.copiab=()=>{$('#socorro').focus({preventScroll:true});copia(decodeURIComponent(zB.href.split('text=')[1]),`Copiado. Cole na conversa com a loja: <span class="nw">${P.ZAPTXT}</span>.`,$('#socorro'))};
 acao.manda=()=>{const t=V.paraAlguem(c,tocouCor),link=()=>copia(t,'Link copiado, com o sofá do jeito que você montou. É só colar na conversa.');
  if(!navigator.share)return link();try{navigator.share({text:t}).catch(e=>{if(e.name!=='AbortError')link()})}catch(_){link()}};

 // a barra some quando o botão do pedido está na tela
 new IntersectionObserver(es=>{$('#barra').classList.toggle('fora',es[es.length-1].isIntersecting)},{rootMargin:'0px 0px -40px'}).observe(zP);

 // endereço com o sofá montado (?m=240&c=BO-03…): abre igual para quem recebeu
 const veio=K.doLink(location.search,ID),meu=history.state&&history.state.meu?history.state:null,pq=/[?&]p=(\d{1,4})(?=&|$)/.exec(location.search);
 // a parede acompanha a pessoa ao recarregar, ao voltar e de um modelo para outro. O "p" só existe nos links entre modelos (p=0: sem parede)
 if(meu){cbP.value=meu.parede||'';if(cbF)cbF.value=meu.frente||''}else if(pq&&+pq[1])cbP.value=mt(+pq[1]).replace(/\s?m$/,'');
 if(veio){c=veio;tocou=true;const comCor=/[?&]c=/.test(location.search);tocouCor=meu?!!meu.cor:comCor;if(c.cod)alvo=c.cod;pinta();naGaleria();
  if(!meu){const g=$('#chegou'),daqui=!!pq,semFoto=c.cod&&V.fotoDaCor(ID,c.cod)<0?` Ainda não temos foto do ${o.n} nesta cor: as fotos mostram outras.`:'';g.hidden=false;
   // de um modelo para outro, o aviso só fala do que a pessoa escolheu
   g.innerHTML=cola(daqui?`<b>Começamos pelo que você já tinha escolhido:</b> ${mt(c.cm)}${comCor?`, ${V.tec(c.tec).toLowerCase()} ${K.COR[c.cod].n}`:''}.${semFoto}`:`<b>Este link traz um sofá montado.</b> ${o.n} ${V.sobre(c)}: ${V.pix(c)} no Pix.${semFoto}`)}}
 else{document.documentElement.classList.remove('com');if(!meu){if(cedoCm!==c.cm)muda({cm:cedoCm});for(const[k,v]of cedo)if(escolhe[k])escolhe[k](v)}pinta();legenda()}
 if(cbP.value){conta();pinta()}
 // o iPhone esvazia estes campos quando a página volta da memória: a lista ficava certa e o campo, em branco
 addEventListener('pageshow',e=>{const h=history.state;if(e.persisted&&h&&h.meu)setTimeout(()=>{cbP.value=h.parede||'';if(cbF)cbF.value=h.frente||''},0)});
 if(pq)endereco();
}
})();
