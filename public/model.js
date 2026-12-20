// Experimental binary classifier. It never connects to an account or places orders.
export const WINDOW = 30;
export const THRESHOLD = .60;
export const MIN_TICKS = 600;
const finite = v => Number.isFinite(v);
export function digitFromQuote(quote, precision) {
  const n = Number(quote);
  if (!finite(n) || !Number.isInteger(precision) || precision < 0 || precision > 10) throw new Error('Precisão do preço indisponível.');
  const digit = Number(n.toFixed(precision).slice(-1));
  if (!Number.isInteger(digit)) throw new Error('Preço inválido.');
  return digit;
}
export const parity = digit => digit % 2;
export function features(digits, end = digits.length) {
  if (end < WINDOW) throw new Error('Histórico insuficiente.');
  const d = digits.slice(end-WINDOW,end);
  const prev = d.map(parity);
  const mean = n => 2 * prev.slice(-n).reduce((a,b)=>a+b,0)/n - 1;
  const last = prev.at(-1);
  let streak = 1;
  for(let i=prev.length-2;i>=0 && prev[i]===last;i--) streak++;
  const histogram = Array(10).fill(0);
  for(const n of d) histogram[n]++;
  return [1,...prev.slice(-8).map(n=>2*n-1),mean(5),mean(10),mean(30),(last*2-1)*Math.min(streak,10)/10,...histogram.map(n=>n/WINDOW-.1)];
}
const sigmoid = z => 1/(1+Math.exp(-Math.max(-30,Math.min(30,z))));
export function predict(weights, input) {
  return sigmoid(weights.reduce((sum,w,i)=>sum+w*input[i],0));
}
export function train(digits, end) {
  const items = [];
  for(let i=WINDOW;i<end;i++) items.push([features(digits,i),parity(digits[i])]);
  const weights = new Array(items[0][0].length).fill(0);
  for(let epoch=0;epoch<65;epoch++) {
    const grad = weights.map(()=>0);
    for(const [x,y] of items) { const err = predict(weights,x)-y; for(let j=0;j<grad.length;j++) grad[j]+=err*x[j]; }
    for(let j=0;j<weights.length;j++) weights[j]-=.3*(grad[j]/items.length+(j ? .03*weights[j] : 0));
  }
  return weights;
}
export function wilson(wins,n) {
  if(!n) return null;
  const z=1.96,p=wins/n, denom=1+z*z/n;
  return {lower:(p+z*z/(2*n)-z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/denom,upper:(p+z*z/(2*n)+z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/denom};
}
export function evaluate(digits, weights, start, end, baseline) {
  let wins=0, total=0, losses=0, allWins=0, baselineWins=0, baselineOnSelections=0;
  const events=[];
  for(let i=start;i<end;i++) {
    const p=predict(weights,features(digits,i));
    const expected=Number(p>=.5), actual=parity(digits[i]), confidence=Math.max(p,1-p);
    allWins+=Number(expected===actual); baselineWins+=Number(baseline===actual);
    if(confidence<THRESHOLD) continue;
    total++; const win=expected===actual; wins+=Number(win); losses+=Number(!win); baselineOnSelections+=Number(baseline===actual);
    events.push({index:i,digit:digits[i],expected,confidence,win});
  }
  const samples=end-start;
  return {wins,losses,total,samples,accuracy:total?wins/total:null,coverage:samples?total/samples:0,allAccuracy:allWins/samples,baselineAccuracy:baselineWins/samples,baselineSelected:total?baselineOnSelections/total:null,interval:wilson(wins,total),events};
}
export function backtest(digits) {
  if(!Array.isArray(digits)||digits.length<MIN_TICKS||digits.some(n=>!Number.isInteger(n)||n<0||n>9)) throw new Error(`São necessários ao menos ${MIN_TICKS} dígitos válidos.`);
  const trainEnd=Math.floor(digits.length*.6), validationEnd=Math.floor(digits.length*.8);
  const baseline=Number(digits.slice(0,trainEnd).reduce((a,n)=>a+parity(n),0)>=trainEnd/2);
  const weights=train(digits,trainEnd);
  const validation=evaluate(digits,weights,trainEnd,validationEnd,baseline);
  const test=evaluate(digits,weights,validationEnd,digits.length,baseline);
  const meets=s=>s.total>=100&&s.interval?.lower>Math.max(.5,s.baselineSelected)+.02;
  return {weights,validation,test,trainEnd,validationEnd,baseline,qualified:Boolean(meets(validation)&&meets(test))};
}
export function sampleDigits(count=2000) {
  const digits=[]; while(digits.length<count) { const bytes=new Uint8Array(Math.min(4096,count-digits.length+100)); crypto.getRandomValues(bytes); for(const b of bytes){if(b<250)digits.push(b%10);if(digits.length===count)break;} } return digits;
}
