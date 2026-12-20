const {TELEGRAM_BOT_TOKEN:token,TELEGRAM_WEBHOOK_SECRET:secret,PUBLIC_URL:url}=process.env;
if(!token||!secret||!url)throw new Error('Configure TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET e PUBLIC_URL em ambiente privado.');
if(!/^[A-Za-z0-9_-]{32,256}$/.test(secret))throw new Error('Use um segredo aleatório de 32 a 256 caracteres válidos.');
const target=new URL('/api/telegram',url);if(target.protocol!=='https:')throw new Error('PUBLIC_URL precisa usar HTTPS.');
try{const r=await fetch(`https://api.telegram.org/bot${token}/setWebhook`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:target.href,secret_token:secret,allowed_updates:['message']}),signal:AbortSignal.timeout(10000)});const json=await r.json();if(!r.ok||!json.ok)throw new Error('Falha');console.log('Webhook registrado.');}catch{console.error('Não foi possível registrar o webhook. Verifique as configurações privadas.');process.exitCode=1;}
