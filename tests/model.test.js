import test from 'node:test';import assert from 'node:assert/strict';
import {backtest,features,digitFromQuote,parity,train,evaluate,wilson,sampleDigits} from '../public/model.js';
import {parseHistory} from '../public/deriv.js';import {reportText} from '../api/telegram.js';
test('mantém zeros finais dos preços',()=>{assert.equal(digitFromQuote(123.4,2),0);assert.equal(digitFromQuote(123.47,2),7);assert.throws(()=>digitFromQuote(123,undefined));});
test('features não usam o próximo tick',()=>{const a=Array.from({length:100},(_,i)=>i%10);const b=[...a];b[80]=9;assert.deepEqual(features(a,80),features(b,80));});
test('treino não usa validação ou teste',()=>{const a=Array.from({length:600},(_,i)=>i%10);const b=a.map((n,i)=>i>=360?9-n:n);assert.deepEqual(train(a,360),train(b,360));});
test('acertos e erros contabilizados sem gale e sem duplicatas',()=>{const d=Array.from({length:1000},(_,i)=>i%10);const r=backtest(d);assert.equal(r.test.total,r.test.wins+r.test.losses);assert.equal(r.test.samples,200);assert.equal(new Set(r.test.events.map(e=>e.index)).size,r.test.total);assert.ok(r.test.events.every(e=>e.index>=800));});
test('ausência de hipóteses não vira 100% de acerto',()=>{const d=Array.from({length:100},(_,i)=>i%10);const r=evaluate(d,Array(features(d,80).length).fill(0),50,100,0);assert.equal(r.total,0);assert.equal(r.accuracy,null);assert.equal(r.interval,null);});
test('amostra insuficiente rejeitada',()=>assert.throws(()=>backtest([1,2,3])));
test('limites de confiança são válidos',()=>{const i=wilson(50,100);assert.ok(i.lower<.5&&i.upper>.5);assert.equal(wilson(0,0),null);});
test('histórico requer precisão e ordem',()=>{assert.deepEqual(parseHistory({pip_size:2,history:{prices:[123.4,123.47],times:[1,2]}}).ticks.map(t=>t.digit),[0,7]);assert.throws(()=>parseHistory({pip_size:2,history:{prices:[1,2],times:[2,1]}}));});
test('amostra sintética contém apenas dígitos',()=>{const d=sampleDigits(2000);assert.equal(d.length,2000);assert.ok(d.every(n=>Number.isInteger(n)&&n>=0&&n<=9));});
test('relatório identifica explicitamente modo simulação',()=>{const r=backtest(Array.from({length:600},(_,i)=>i%10));assert.match(reportText(r),/Modo simulação/);assert.match(reportText(r),/Sem gale/);});

test('webhook usa apenas o destino HTTPS de produção',async()=>{const {webhookTarget,safeEqual}=await import('../lib/telegram.js');assert.equal(webhookTarget('https://nexo-tick-ai.vercel.app'),'https://nexo-tick-ai.vercel.app/api/telegram');assert.throws(()=>webhookTarget('http://insecure.example'));assert.equal(safeEqual('secret','secret'),true);assert.equal(safeEqual('secret','other'),false);});
