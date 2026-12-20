import {timingSafeEqual} from 'node:crypto';
export function safeEqual(a,b){if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export function webhookTarget(publicUrl){const url=new URL(publicUrl);if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw new Error('PUBLIC_URL inválida.');return new URL('/api/telegram',url).href;}
export async function telegramCall(token,method,body={}){
  const r=await fetch(`https://api.telegram.org/bot${token}/${method}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(7000)});
  const data=await r.json();if(!r.ok||!data.ok)throw new Error('Telegram indisponível');return data.result;
}
