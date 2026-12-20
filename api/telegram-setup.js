import {safeEqual,telegramCall,webhookTarget} from '../lib/telegram.js';
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'Método não permitido'});
  const token=process.env.TELEGRAM_BOT_TOKEN,setupSecret=process.env.TELEGRAM_SETUP_SECRET,secret=process.env.TELEGRAM_WEBHOOK_SECRET,publicUrl=process.env.PUBLIC_URL;
  if(!setupSecret||setupSecret.length<32)return res.status(503).json({error:'Configure TELEGRAM_SETUP_SECRET (32 caracteres ou mais) na Vercel e faça um novo deploy.'});
  if(!safeEqual(req.headers['x-nexo-setup-key'],setupSecret))return res.status(401).json({error:'Chave de ativação inválida.'});
  if(!token||!secret||!publicUrl)return res.status(503).json({error:'Configure as variáveis do Telegram na Vercel e faça um novo deploy.'});
  if(!/^[A-Za-z0-9_-]{32,256}$/.test(secret))return res.status(503).json({error:'Webhook sem segredo válido.'});
  try{
    const url=webhookTarget(publicUrl);
    const bot=await telegramCall(token,'getMe');
    await telegramCall(token,'setWebhook',{url,secret_token:secret,allowed_updates:['message']});
    const info=await telegramCall(token,'getWebhookInfo');
    if(info.url!==url)throw new Error('Webhook não confirmado');
    return res.status(200).json({ok:true,username:bot.username,chatConfigured:Boolean(process.env.TELEGRAM_ALLOWED_CHAT_ID)});
  }catch{return res.status(502).json({error:'Não foi possível ativar o webhook. Confira o token do BotFather e tente novamente.'});}
}
