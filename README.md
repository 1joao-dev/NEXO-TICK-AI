# NEXO TICK AI

**Inteligência em cada tick.** Projeto independente de pesquisa de dados R_100 — não é afiliado à PlayDolar ou Deriv.

## Primeira versão
- Dashboard responsivo na identidade grafite/ciano/violeta, com motion leve e suporte a movimento reduzido.
- Conexão somente de leitura ao WebSocket público da Deriv; histórico de ticks e distribuição de dígitos.
- Modelo experimental de regressão logística (sem IA paga), com janela de 30 dígitos e separação cronológica 60% treino, 20% validação, 20% teste.
- Hipóteses acima de 60% de probabilidade estimada são avaliadas uma única vez, sem gale. WIN/LOSS são resultados simulados, não operações realizadas. Amostra vazia não recebe precisão artificial.
- Baseline da classe majoritária de treino, cobertura, intervalo Wilson de 95%, critério experimental de validação e teste. Intervalo pressupõe observações aproximadamente independentes; não demonstra lucro nem garante generalização.
- Suporte ao Telegram para `/start`, `/status` e `/relatorio`, com webhook autenticado e chat autorizado. O relatório consulta histórico real sob demanda.

## Executar
Node.js 22+. Sem dependências externas.

```sh
npm test
npm run dev
```

Abra http://localhost:3000. Use **Simular dados aleatórios** para testar sem conexão; use **Conectar dados Deriv** para a origem real. O relatório de teste é congelado no momento em que o histórico é carregado; a distribuição dos dígitos continua atualizando enquanto a aba está aberta.

## Vercel
Importe o repositório. A configuração usa `public` como saída e uma função Node em `api/telegram.js`.

## Telegram (configuração privada)
Crie o bot no BotFather e configure as variáveis de produção na Vercel:
- `TELEGRAM_BOT_TOKEN`: token privado do BotFather.
- `TELEGRAM_SETUP_SECRET`: chave privada forte (32 caracteres ou mais), usada somente na tela de ativação.
- `TELEGRAM_WEBHOOK_SECRET`: segredo aleatório independente (32–256 caracteres alfanuméricos, hífen ou sublinhado).
- `PUBLIC_URL`: origem HTTPS de produção.

Faça um redeploy; abra `/telegram-setup.html`, digite a chave de ativação e registre o webhook. No chat **privado** com o bot, envie `/id` e copie o identificador retornado para `TELEGRAM_ALLOWED_CHAT_ID` na Vercel. Faça outro redeploy. Sem essa variável, o bot só permite `/id` em chat privado; depois, responde apenas ao chat autorizado. O token nunca é enviado ao navegador ou ao GitHub.

Alternativamente, registre o webhook com `npm run telegram:webhook`, usando variáveis privadas no ambiente local. Não é necessário token Deriv para leitura de dados públicos.

A integração 24/7 ainda não está implementada: funções Vercel não são um processo permanente. O bot responde sob demanda e a página monitora enquanto conectada. Para monitoramento contínuo será necessário um worker persistente, armazenamento e deduplicação de eventos, sem executar operações financeiras.

## Limites
Não garante 90–98% de acerto, não executa apostas/contratos e não utiliza contas de negociação. Dados aleatórios podem gerar padrões aparentes; resultados históricos não garantem desempenho futuro. O projeto é exclusivamente experimental.

Documentação: https://developers.deriv.com/docs/data/ticks-history/ · https://developers.deriv.com/docs/options/ws-public/ · https://core.telegram.org/bots/api#setwebhook
