import {timingSafeEqual} from 'node:crypto';
import {backtest} from '../public/model.js';
import {getHistory} from '../public/deriv.js';
const pct=n=>n===null?'sem amostra':`${(n*100).toFixed(1).replace('.',',')}%`;
function safeEqual(a,b){if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export function reportText(report){const t=report.test;return `NEXO TICK AI · RELATÓRIO EXPERIMENTAL\nR_100 | PAR / ÍMPAR | Sem gale\n\nTreino: ${report.trainEnd} ticks\nValidação: ${report.validation.samples} ticks\nTeste final: ${t.samples} ticks\nWIN: ${t.wins} | LOSS: ${t.losses}\nAcerto nas hipóteses: ${pct(t.accuracy)}\nCobertura: ${pct(t.coverage)}\nBaseline: ${pct(t.baselineAccuracy)}\nIC 95%: ${t.interval?`${pct(t.interval.lower)}–${pct(t.interval.upper)}`:'sem amostra'}\n\n${report.qualified?'Critério experimental atingido neste histórico. Não garante acerto futuro.':'Sem vantagem estatística demonstrada.'}\nModo simulação: não são sinais de entrada real.`;}
export default async function handler(req,res){
  if(req.method!=='POST')return res.status(405).json({error:'Método não permitido'});
  const token=process.env.TELEGRAM_BOT_TOKEN, secret=process.env.TELEGRAM_WEBHOOK_SECRET, allowed=process.env.TELEGRAM_ALLOWED_CHAT_ID;
  if(!token||!secret||!allowed)return res.status(503).json({error:'Bot ainda não configurado'});
  if(!safeEqual(req.headers['x-telegram-bot-api-secret-token'],secret))return res.status(401).json({error:'Não autorizado'});
  const m=req.body?.message;if(!m?.chat||!m?.text||String(m.chat.id)!==allowed)return res.status(200).json({ok:true});
  const cmd=m.text.trim().split(/\s+/)[0].split('@')[0].toLowerCase();
  let text='NEXO TICK AI\n/start — ajuda\n/status — modo e estado do bot\n/relatorio — teste histórico experimental (R_100).\nSem gale. Não executa operações.';
  if(cmd==='/status')text='NEXO TICK AI · online\nModo pesquisa/simulação\nSem gale · sem execução financeira\nUse /relatorio para testar o histórico público.';
  if(cmd==='/relatorio'){try{const h=await getHistory();text=reportText(backtest(h.ticks.map(t=>t.digit)));}catch{text='Não foi possível consultar dados suficientes da Deriv. Nenhum resultado foi inventado.';}}
  try{const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:m.chat.id,text}),signal:AbortSignal.timeout(7000)});const result=await r.json();if(!r.ok||!result.ok)throw new Error('Telegram indisponível');return res.status(200).json({ok:true});}catch{return res.status(502).json({error:'Falha de entrega ao Telegram'});}
}
