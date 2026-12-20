import {digitFromQuote} from './model.js';
export const ENDPOINT='wss://api.derivws.com/trading/v1/options/ws/public';
export const SYMBOL='R_100';
export function parseHistory(data) {
  if(!data?.history?.prices?.length||!Array.isArray(data.history.times)||data.history.times.length!==data.history.prices.length) throw new Error('Histórico incompleto.');
  const precision=data.pip_size;
  const ticks=data.history.prices.map((quote,i)=>({digit:digitFromQuote(quote,precision),quote:Number(quote),epoch:Number(data.history.times[i])}));
  if(ticks.some((t,i)=>!Number.isFinite(t.epoch)||(i>0&&t.epoch<=ticks[i-1].epoch))) throw new Error('Histórico fora de sequência.');
  return {ticks,precision};
}
export function getHistory(count=2000, timeout=12000) {
  return new Promise((resolve,reject)=>{
    let done=false; const ws=new WebSocket(ENDPOINT);
    const finish=(error,data)=>{if(done)return;done=true;clearTimeout(timer);ws.close();error?reject(error):resolve(data);};
    const timer=setTimeout(()=>finish(new Error('Tempo de conexão excedido.')),timeout);
    ws.onopen=()=>ws.send(JSON.stringify({ticks_history:SYMBOL,end:'latest',style:'ticks',count}));
    ws.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.error)throw new Error(d.error.message);if(d.msg_type==='history')finish(null,parseHistory(d));}catch(err){finish(err);}};
    ws.onerror=()=>finish(new Error('Conexão com Deriv indisponível.'));
    ws.onclose=()=>finish(new Error('Conexão encerrada.'));
  });
}
