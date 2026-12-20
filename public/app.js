import {backtest,sampleDigits,digitFromQuote} from './model.js';
import {ENDPOINT,SYMBOL,parseHistory} from './deriv.js';
const $=id=>document.getElementById(id);
const percent=n=>n===null?'—':`${(n*100).toFixed(1).replace('.',',')}%`;
let ws=null, timer=null, generation=0, digits=[], epochs=[], precision=null;
function setStatus(message,live=false){$('sourceStatus').textContent=message;const i=document.createElement('i');$('sourceStatus').prepend(i);$('sourceStatus').classList.toggle('live',live);}
function notice(message,error=false){$('notice').textContent=message;$('notice').classList.toggle('error',error);}
function setButtons(active){$('real').disabled=active;$('stop').disabled=!active;}
function renderDigits(){
  const freq=Array(10).fill(0);digits.forEach(n=>freq[n]++);const max=Math.max(1,...freq);
  $('count').textContent=`${digits.length.toLocaleString('pt-BR')} ticks`;
  $('bars').replaceChildren(...freq.map((n,i)=>{const item=document.createElement('div');item.className='barItem';const value=document.createElement('span');value.textContent=n;const track=document.createElement('div');track.className='barTrack';const fill=document.createElement('div');fill.className='barFill';fill.style.height=`${100*n/max}%`;track.append(fill);const label=document.createElement('b');label.textContent=i;item.append(value,track,label);return item;}));
  const nEven=digits.filter(n=>n%2===0).length;$('even').textContent=percent(digits.length?nEven/digits.length:null);$('odd').textContent=percent(digits.length?1-nEven/digits.length:null);
  $('digits').replaceChildren(...digits.slice(-20).map(n=>{const x=document.createElement('span');x.textContent=n;x.className=n%2?'odd':'';return x;}));
}
function renderReport(report,label){
  const t=report.test;
  $('accuracy').textContent=percent(t.accuracy);$('interval').textContent=t.interval?`IC 95%: ${percent(t.interval.lower)} – ${percent(t.interval.upper)}`:'Intervalo: amostra sem entradas';
  $('wins').textContent=t.wins;$('losses').textContent=t.losses;$('entries').textContent=`${t.total} de ${t.samples} ticks de teste`;
  $('coverage').textContent=percent(t.coverage);$('baseline').textContent=percent(t.baselineAccuracy);
  $('train').textContent=`${report.trainEnd} ticks`;$('validation').textContent=`${report.validation.samples} ticks · ${percent(report.validation.accuracy)}`;$('test').textContent=`${t.samples} ticks · ${percent(t.accuracy)}`;
  $('verdictTitle').textContent=report.qualified?'Critério experimental atingido':'Sem vantagem estatística demonstrada';
  $('verdictText').textContent=report.qualified?'A amostra passou pelo critério planejado. Isso não comprova previsão futura nem lucro.':'O modelo não demonstrou evidência suficiente para superar o baseline. Nenhum sinal real será gerado.';
  const rows=t.events.slice(-12).reverse();$('events').replaceChildren();
  if(!rows.length){const tr=document.createElement('tr');const td=document.createElement('td');td.colSpan=5;td.textContent='Nenhuma hipótese acima do limiar de 60% no teste.';tr.append(td);$('events').append(tr);}
  for(const event of rows){const tr=document.createElement('tr');const tickLabel=epochs[event.index]?new Date(epochs[event.index]*1000).toLocaleTimeString('pt-BR'):`#${event.index+1}`;const vals=[tickLabel,event.expected?'ÍMPAR':'PAR',event.digit,percent(event.confidence),event.win?'WIN':'LOSS'];vals.forEach((value,i)=>{const td=document.createElement('td');td.textContent=value;if(i===4)td.className=event.win?'green':'red';tr.append(td);});$('events').append(tr);}
  notice(`${label} · ${digits.length.toLocaleString('pt-BR')} ticks analisados. Resultados fixos do teste cronológico; não são sinais de negociação.`);
}
function stop(){generation++;clearTimeout(timer);if(ws){ws.close();ws=null;}setButtons(false);}
function demo(){stop();digits=sampleDigits(2000);epochs=[];precision=null;setStatus('Simulação aleatória');renderDigits();renderReport(backtest(digits),'Dados simulados independentes, sem relação com o mercado real');}
function connect(){stop();const id=generation;setButtons(true);setStatus('Conectando');notice('Consultando o histórico público R_100 da Deriv…');let loaded=false;
  try{ws=new WebSocket(ENDPOINT);}catch(e){setButtons(false);notice(e.message,true);return;}
  const fail=msg=>{if(id!==generation)return;stop();setStatus('Desconectado');notice(`${msg} Nenhum dado foi inventado; use a simulação se quiser testar a interface.`,true);};
  timer=setTimeout(()=>fail('A fonte pública não respondeu a tempo.'),15000);
  ws.onopen=()=>ws.send(JSON.stringify({ticks_history:SYMBOL,end:'latest',style:'ticks',count:2000,subscribe:1}));
  ws.onmessage=e=>{if(id!==generation)return;try{const data=JSON.parse(e.data);if(data.error)throw new Error(data.error.message);if(data.msg_type==='history'){
      const h=parseHistory(data);precision=h.precision;digits=h.ticks.map(t=>t.digit);epochs=h.ticks.map(t=>t.epoch);loaded=true;clearTimeout(timer);setStatus('Deriv · Ao vivo',true);renderDigits();renderReport(backtest(digits),'Histórico real da Deriv');
    }else if(data.msg_type==='tick'&&loaded){const t=data.tick;const epoch=Number(t.epoch);if(!Number.isFinite(epoch)||epoch<=epochs.at(-1))return;digits.push(digitFromQuote(t.quote,Number.isInteger(t.pip_size)?t.pip_size:precision));epochs.push(epoch);if(digits.length>2000){digits.shift();epochs.shift();}renderDigits();}
    }catch(err){fail(err.message);}};
  ws.onerror=()=>fail('Não foi possível abrir os dados da Deriv.');ws.onclose=()=>fail('O fluxo ao vivo foi encerrado.');
}
$('real').addEventListener('click',connect);$('demo').addEventListener('click',demo);$('stop').addEventListener('click',()=>{stop();setStatus('Desconectado');notice('Fluxo encerrado. Os últimos resultados continuam visíveis.');});window.addEventListener('pagehide',stop);renderDigits();
