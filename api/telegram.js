import {safeEqual,telegramCall} from '../lib/telegram.js';
import {backtest} from '../public/model.js';
import {getHistory} from '../public/deriv.js';
export function descriptiveReport(ticks){
  const counts=Array(10).fill(0), minutes=new Map();
  let longest=0,run=0,last=-1,even=0;
  for(const {digit,epoch} of ticks){
    if(!Number.isInteger(digit)||digit<0||digit>9||!Number.isFinite(epoch))throw new Error('Tick inválido');
    counts[digit]++;const p=digit%2;even+=Number(p===0);
    run=p===last?run+1:1;last=p;longest=Math.max(longest,run);
    const minute=Math.floor(epoch/60)*60;
    const row=minutes.get(minute)||[0,0];row[p]++;minutes.set(minute,row);
  }
  const recent=[...minutes].slice(-5).map(([m,[e,o]])=>new Date(m*1000).toISOString().slice(11,16)+' UTC: '+e+' par / '+o+' ímpar');
  return ['NEXO TICK AI · ESTATÍSTICAS HISTÓRICAS','R_100 · Deriv','Amostra: '+ticks.length+' ticks','Par: '+even+' | Ímpar: '+(ticks.length-even),'Frequência por dígito:',counts.map((n,i)=>i+': '+n).join(' | '),'Maior sequência de mesma paridade: '+longest,'Últimos minutos observados:',...recent,'Dados descritivos, não previsão nem sinal de aposta.'].join('\n');
}
const pct=n=>n===null?'sem amostra':`${(n*100).toFixed(1).replace('.',',')}%`;
export function reportText(report){const t=report.test;return `NEXO TICK AI · RELATÓRIO EXPERIMENTAL\nR_100 | PAR / ÍMPAR | Sem gale\n\nTreino: ${report.trainEnd} ticks\nValidação: ${report.validation.samples} ticks\nTeste final: ${t.samples} ticks\nWIN: ${t.wins} | LOSS: ${t.losses}\nAcerto nas hipóteses: ${pct(t.accuracy)}\nCobertura: ${pct(t.coverage)}\nBaseline: ${pct(t.baselineAccuracy)}\nIC 95%: ${t.interval?`${pct(t.interval.lower)}–${pct(t.interval.upper)}`:'sem amostra'}\n\n${report.qualified?'Critério experimental atingido neste histórico. Não garante acerto futuro.':'Sem vantagem estatística demonstrada.'}\nModo simulação: não são sinais de entrada real.`;}
export default async function handler(req,res){
  if(req.method!=='POST')return res.status(405).json({error:'Método não permitido'});
  const token=process.env.TELEGRAM_BOT_TOKEN, secret=process.env.TELEGRAM_WEBHOOK_SECRET, allowed=process.env.TELEGRAM_ALLOWED_CHAT_ID;
  if(!token||!secret)return res.status(503).json({error:'Bot ainda não configurado'});
  if(!safeEqual(req.headers['x-telegram-bot-api-secret-token'],secret))return res.status(401).json({error:'Não autorizado'});
  const m=req.body?.message;if(!m?.chat||typeof m?.text!=='string')return res.status(200).json({ok:true});
  const cmd=m.text.trim().split(/\s+/)[0].split('@')[0].toLowerCase();
  const isAuthorized=Boolean(allowed)&&String(m.chat.id)===allowed;
  if(!isAuthorized){
    if(!allowed&&m.chat.type==='private'&&cmd==='/id'){try{await telegramCall(token,'sendMessage',{chat_id:m.chat.id,text:`Seu ID de chat: ${m.chat.id}\nConfigure TELEGRAM_ALLOWED_CHAT_ID na Vercel.`});}catch{return res.status(502).json({error:'Falha de entrega ao Telegram'});}}
    return res.status(200).json({ok:true});
  }
  let text='NEXO TICK AI\n/start — ajuda\n/status — modo e estado do bot\n/relatorio — teste histórico experimental (R_100).\n/estatisticas — frequências e sequências históricas.\nSem gale. Não executa operações.';
  if(cmd==='/id')text=`Seu ID de chat: ${m.chat.id}`;
  if(cmd==='/status')text='NEXO TICK AI · online\nModo pesquisa/simulação\nSem gale · sem execução financeira\nUse /relatorio para testar o histórico público.';
  if(cmd==='/estatisticas'){try{const h=await getHistory();text=descriptiveReport(h.ticks);}catch{text='Histórico indisponível. Nenhum dado foi inventado.';}}
  if(cmd==='/relatorio'){try{const h=await getHistory();text=reportText(backtest(h.ticks.map(t=>t.digit)));}catch{text='Não foi possível consultar dados suficientes da Deriv. Nenhum resultado foi inventado.';}}
  try{await telegramCall(token,'sendMessage',{chat_id:m.chat.id,text});return res.status(200).json({ok:true});}catch{return res.status(502).json({error:'Falha de entrega ao Telegram'});}
}
