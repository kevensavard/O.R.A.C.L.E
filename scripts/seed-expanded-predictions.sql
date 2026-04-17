-- ORACLE — Expanded Predictions (50+ covering all major regions)
-- Run this in Supabase SQL Editor AFTER running schema.sql
-- This adds predictions to any already existing ones

INSERT INTO predictions (title, category, confidence, timeframe, status, locations, key_signals) VALUES

-- ==================== UNITED STATES ====================
('Federal Reserve Emergency Rate Cut (>50bps)', 'economic', 28, 'within 6 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["CPI prints","unemployment spike","recession signals","Fed meeting minutes"]'),

('Trump Executive Order Triggering Constitutional Crisis', 'geopolitical', 31, 'within 9 months', 'active',
 '{"UNITED STATES"}',
 '["Court challenges to executive orders","Congressional opposition","DOJ pushback","Supreme Court rulings"]'),

('US Stock Market Correction >20% (Bear Market)', 'economic', 38, 'within 12 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["P/E ratios","earnings guidance","credit spreads","VIX spikes","Fed policy"]'),

('Major US Infrastructure Attack (Cyber or Physical)', 'geopolitical', 12, 'within 12 months', 'active',
 '{"UNITED STATES"}',
 '["DHS threat bulletins","CISA advisories","grid vulnerability reports","state-sponsored hacking"]'),

('US Withdrawal from NATO or Major Alliance Shift', 'geopolitical', 19, 'within 12 months', 'active',
 '{"UNITED STATES","EUROPE","WORLDWIDE"}',
 '["Trump NATO statements","Congressional pushback","European defense spending","US troop movements"]'),

('US Dollar Loses Reserve Currency Status (IMF basket shift)', 'economic', 8, 'within 24 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["BRICS currency announcements","central bank gold purchases","USD share in reserves","IMF SDR changes"]'),

('Assassination Attempt on US Political Figure', 'geopolitical', 16, 'within 12 months', 'active',
 '{"UNITED STATES"}',
 '["Threat assessment reports","extremist activity","Secret Service incidents","political violence trends"]'),

('US Debt Ceiling Crisis / Government Default', 'economic', 22, 'within 12 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["Debt ceiling negotiations","Treasury X-date warnings","CDS spreads on US debt","Congressional standoffs"]'),

('Major US Tech Antitrust Breakup (Google/Meta/Apple)', 'economic', 24, 'within 18 months', 'active',
 '{"UNITED STATES"}',
 '["DOJ antitrust filings","court rulings","Congressional tech hearings","EU regulatory actions"]'),

('US Mass Casualty Event (>50 deaths) from Domestic Terror', 'social', 34, 'within 6 months', 'active',
 '{"UNITED STATES"}',
 '["FBI threat bulletins","extremist forum activity","hate crime statistics","social media monitoring"]'),

-- ==================== CANADA ====================
('Canada Federal Election — Liberal Party Loss', 'geopolitical', 61, 'within 6 months', 'active',
 '{"CANADA"}',
 '["Poll aggregates","party leadership changes","economic discontent","housing crisis sentiment"]'),

('Canada-US Trade War Escalation (25%+ tariffs)', 'economic', 44, 'within 6 months', 'active',
 '{"CANADA","UNITED STATES"}',
 '["Trump tariff announcements","Canadian retaliation measures","CUSMA renegotiation","trade deficit data"]'),

('Canada Housing Market Crash (>25% price decline in major cities)', 'economic', 31, 'within 18 months', 'active',
 '{"CANADA"}',
 '["Toronto/Vancouver price indices","BoC rate decisions","mortgage renewal cliff","foreign buyer rules"]'),

('Major Quebec Sovereignty Referendum Movement', 'geopolitical', 14, 'within 24 months', 'active',
 '{"CANADA"}',
 '["Bloc Québécois poll numbers","provincial election results","federal-provincial tensions","PQ leadership"]'),

-- ==================== EUROPE ====================
('France Political Collapse / Snap Election', 'geopolitical', 36, 'within 9 months', 'active',
 '{"EUROPE"}',
 '["Macron approval ratings","National Rally poll numbers","parliament no-confidence votes","street protests"]'),

('Germany Recession Deepens — DAX Falls 30%+', 'economic', 29, 'within 12 months', 'active',
 '{"EUROPE","WORLDWIDE"}',
 '["German PMI readings","industrial output","energy costs","automotive sector layoffs","ECB policy"]'),

('EU Fragmentation — Member State Threatens Exit', 'geopolitical', 17, 'within 18 months', 'active',
 '{"EUROPE"}',
 '["Eurosceptic party poll numbers","EU budget disputes","immigration policy conflicts","Hungary-Poland tensions"]'),

('Major European Terrorism Event (>30 casualties)', 'social', 22, 'within 9 months', 'active',
 '{"EUROPE"}',
 '["Europol threat reports","extremist cell disruptions","border security incidents","radicalization indicators"]'),

('ECB Emergency Rate Cut — Eurozone Deflation Risk', 'economic', 27, 'within 9 months', 'active',
 '{"EUROPE","WORLDWIDE"}',
 '["Eurozone CPI","ECB meeting minutes","bond spread widening","German 10yr yields","southern Europe debt"]'),

('Ukraine Peace Deal Signed (Territorial Concessions)', 'geopolitical', 33, 'within 12 months', 'active',
 '{"UKRAINE","RUSSIA","EUROPE","WORLDWIDE"}',
 '["Trump-Zelensky calls","Russian negotiation signals","territorial map changes","ceasefire violations","NATO response"]'),

-- ==================== RUSSIA ====================
('Putin Health Crisis / Succession Crisis', 'geopolitical', 21, 'within 18 months', 'active',
 '{"RUSSIA","WORLDWIDE"}',
 '["Putin public appearance frequency","medical speculation","FSB internal reports","oligarch activity"]'),

('Russia Economy Collapses — Ruble Crisis (>200 RUB/USD)', 'economic', 18, 'within 12 months', 'active',
 '{"RUSSIA","WORLDWIDE"}',
 '["Ruble exchange rate","CBR interest rate","oil price","sanction enforcement","shadow fleet disruption"]'),

('Russian Nuclear Weapon Use in Ukraine', 'geopolitical', 9, 'within 12 months', 'active',
 '{"RUSSIA","UKRAINE","EUROPE","WORLDWIDE"}',
 '["Russian military losses","tactical nuke deployment rhetoric","Zapad exercises","NATO Article 5 warnings"]'),

('Major Wagner/Military Coup Attempt in Russia', 'geopolitical', 14, 'within 18 months', 'active',
 '{"RUSSIA"}',
 '["Military dissatisfaction reports","oligarch defections","regional governor tensions","FSB vs military friction"]'),

-- ==================== MIDDLE EAST ====================
('Saudi Arabia Normalizes Relations with Israel', 'geopolitical', 42, 'within 12 months', 'active',
 '{"MIDDLE EAST","ISRAEL","WORLDWIDE"}',
 '["MBS statements","US diplomatic shuttle","Palestinian state demands","normalization framework talks"]'),

('Iran Nuclear Breakout — Weapons-Grade Enrichment', 'geopolitical', 37, 'within 9 months', 'active',
 '{"IRAN","MIDDLE EAST","WORLDWIDE"}',
 '["IAEA inspection reports","centrifuge counts","enrichment percentages","Iranian government statements"]'),

('Yemen Houthi Escalation — Red Sea Shipping Collapse', 'economic', 31, 'within 6 months', 'active',
 '{"MIDDLE EAST","WORLDWIDE"}',
 '["Houthi attack frequency","Suez Canal traffic","shipping insurance rates","US/UK strike operations"]'),

('Palestinian State Formally Recognized by UN Security Council', 'geopolitical', 28, 'within 12 months', 'active',
 '{"ISRAEL","MIDDLE EAST","WORLDWIDE"}',
 '["UN vote counts","US veto signals","EU recognition momentum","Israeli settlement activity"]'),

('Turkey-Greece Military Incident in Aegean', 'geopolitical', 16, 'within 12 months', 'active',
 '{"EUROPE","MIDDLE EAST"}',
 '["Aegean airspace violations","Greek/Turkish naval movements","Erdogan rhetoric","NATO mediation efforts"]'),

-- ==================== CHINA ====================
('China Property Market Full Collapse (Evergrande Cascade)', 'economic', 33, 'within 12 months', 'active',
 '{"CHINA","WORLDWIDE"}',
 '["Evergrande bond defaults","Vanke/Country Garden financials","local government debt","PBOC bailout signals"]'),

('China Deflation Crisis — CPI Below -2%', 'economic', 24, 'within 9 months', 'active',
 '{"CHINA","WORLDWIDE"}',
 '["China CPI monthly data","consumer spending","industrial overcapacity","export price deflation"]'),

('Xi Jinping Announces Taiwan Reunification Timeline', 'geopolitical', 26, 'within 12 months', 'active',
 '{"CHINA","TAIWAN","ASIA","WORLDWIDE"}',
 '["CCP Party Congress statements","PLA budget increases","Taiwan Strait military exercises","Xi speech analysis"]'),

('US-China Tech Decoupling Accelerates — Full Chip Export Ban', 'economic', 47, 'within 9 months', 'active',
 '{"CHINA","UNITED STATES","WORLDWIDE"}',
 '["BIS export control rules","TSMC compliance","Huawei chip investigations","Congress tech bills"]'),

('China Currency Devaluation >10% Against USD', 'economic', 19, 'within 12 months', 'active',
 '{"CHINA","WORLDWIDE"}',
 '["PBOC fixing rate","capital outflow data","trade surplus","US Treasury manipulation watch list"]'),

-- ==================== ASIA ====================
('India-Pakistan Military Conflict Escalation', 'geopolitical', 24, 'within 9 months', 'active',
 '{"ASIA","WORLDWIDE"}',
 '["Kashmir incident frequency","LoC violations","nuclear rhetoric","bilateral diplomatic status"]'),

('Japan Economic Crisis — Yen at 200+/USD', 'economic', 22, 'within 12 months', 'active',
 '{"ASIA","WORLDWIDE"}',
 '["BOJ yield curve control","JGB market","yen carry trade unwind","Japanese debt/GDP ratio"]'),

('South Korea-North Korea Military Incident', 'geopolitical', 31, 'within 9 months', 'active',
 '{"NORTH KOREA","ASIA"}',
 '["DMZ incident reports","Kim Jong-un military visits","North Korean missile tests","South Korean response drills"]'),

('Myanmar Civil War Spreads to Thailand/Bangladesh Border', 'geopolitical', 19, 'within 12 months', 'active',
 '{"ASIA"}',
 '["ARSA/PDF offensive reports","Thai border incidents","refugee flows","regional military responses"]'),

-- ==================== AFRICA ====================
('Sudan Famine — UN Declares Level 5 Catastrophe', 'social', 44, 'within 6 months', 'active',
 '{"AFRICA","WORLDWIDE"}',
 '["WFP food security reports","SAF/RSF conflict status","aid access corridors","IPC famine phase data"]'),

('South Africa Power Grid Failure — Economic Collapse Risk', 'economic', 37, 'within 9 months', 'active',
 '{"AFRICA"}',
 '["Eskom load-shedding stages","ANC coalition stability","Rand exchange rate","Moody-S/P downgrades"]'),

('Nigeria Debt Crisis / IMF Bailout', 'economic', 28, 'within 12 months', 'active',
 '{"AFRICA"}',
 '["Naira exchange rate","Nigeria FX reserves","fuel subsidy costs","debt service ratio","IMF Article IV"]'),

-- ==================== LATIN AMERICA ====================
('Mexico Cartel Violence Triggers US Military Response', 'geopolitical', 21, 'within 12 months', 'active',
 '{"LATIN AMERICA","UNITED STATES"}',
 '["US fentanyl seizure data","cartel designation status","Mexican government cooperation","DEA operations"]'),

('Argentina Economic Collapse — Peso Hyperinflation >500%', 'economic', 29, 'within 9 months', 'active',
 '{"LATIN AMERICA","WORLDWIDE"}',
 '["Argentina inflation prints","peso black market rate","Milei reform progress","IMF loan compliance"]'),

('Brazil Amazon Deforestation Crisis — International Sanctions', 'climate', 18, 'within 12 months', 'active',
 '{"LATIN AMERICA","WORLDWIDE"}',
 '["INPE deforestation data","EU deforestation regulation","Lula policy reversals","forest fire frequency"]'),

-- ==================== GLOBAL ====================
('Global Pandemic — New Pathogen Declared PHEIC', 'health', 23, 'within 18 months', 'active',
 '{"WORLDWIDE"}',
 '["WHO surveillance alerts","novel pathogen reports","R0 estimates","air travel patterns","vaccine stockpiles"]'),

('Global Food Crisis — FAO Index at Historic High', 'economic', 31, 'within 12 months', 'active',
 '{"WORLDWIDE"}',
 '["FAO food price index","wheat/corn futures","El Nino crop damage","Black Sea grain deal","export bans"]'),

('Major Undersea Cable Sabotage — Internet Disruption', 'geopolitical', 24, 'within 12 months', 'active',
 '{"WORLDWIDE"}',
 '["Baltic cable incidents","TeleGeography damage reports","shipping anomalies near cables","state actor attribution"]'),

('AI Model Causes Major Real-World Harm — Global Regulation Push', 'tech', 36, 'within 12 months', 'active',
 '{"WORLDWIDE","UNITED STATES","EUROPE","CHINA"}',
 '["AI incident reports","EU AI Act enforcement","US executive orders","major AI lab safety incidents"]'),

('Magnitude 8.0+ Earthquake — Cascadia or San Andreas', 'climate', 19, 'within 6 months', 'active',
 '{"UNITED STATES"}',
 '["PNSN seismic cluster data","GPS crustal movement","foreshock sequences","USGS fault stress models"]'),

('Atlantic Hurricane Season — Record 20+ Named Storms', 'climate', 38, 'within 5 months', 'active',
 '{"UNITED STATES","LATIN AMERICA"}',
 '["SST anomalies","La Nina forecast","NOAA seasonal outlook","ACE index projections","wind shear patterns"]'),

('Global Debt Crisis — Sovereign Default Wave (5+ countries)', 'economic', 22, 'within 18 months', 'active',
 '{"WORLDWIDE"}',
 '["EM sovereign CDS spreads","IMF debt sustainability reports","USD strength","commodity price falls"]'),

-- ==================== FINANCIAL MARKETS ====================
('S&P 500 Reaches All-Time High Above 7,000', 'economic', 54, 'within 9 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["Fed rate cut signals","earnings season beats","AI sector growth","VIX compression","fund inflows"]'),

('Global Bond Market Crisis — 10yr Yields Spike Above 6%', 'economic', 31, 'within 12 months', 'active',
 '{"WORLDWIDE"}',
 '["US 10yr treasury yield","fiscal deficit widening","BoJ yield control exit","pension fund selling","inflation persistence"]'),

('Oil Price Collapse Below $50/barrel', 'economic', 27, 'within 12 months', 'active',
 '{"WORLDWIDE","MIDDLE EAST"}',
 '["OPEC+ production quotas","US shale output","China demand signals","strategic reserve releases","EV adoption rate"]'),

('Gold Breaks $4,000/oz — Safe Haven Surge', 'economic', 43, 'within 9 months', 'active',
 '{"WORLDWIDE"}',
 '["Central bank gold purchases","USD weakness","real yield compression","geopolitical risk premium","ETF inflows"]'),

('US Commercial Real Estate Collapse — Regional Bank Contagion', 'economic', 38, 'within 12 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["CRE loan delinquency rates","office vacancy rates","regional bank CRE exposure","CMBS spreads","FDIC watch list"]'),

('Federal Reserve Cuts Rates to 3% or Below', 'economic', 47, 'within 12 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["FOMC dot plot","PCE inflation readings","unemployment rate","Fed Chair statements","CME FedWatch tool"]'),

('Nasdaq Drops 30%+ — Tech Valuation Reset', 'economic', 33, 'within 12 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["AI stock P/E ratios","rate sensitivity","earnings revision cycle","Mag-7 guidance cuts","options skew"]'),

('Copper Price Surges 50% — Green Energy Supercycle', 'economic', 29, 'within 18 months', 'active',
 '{"WORLDWIDE"}',
 '["EV battery demand","grid infrastructure spending","Chile/Peru mine output","LME inventory levels","China imports"]'),

('Major Hedge Fund Collapse — Systemic Risk Event', 'economic', 19, 'within 12 months', 'active',
 '{"WORLDWIDE","UNITED STATES"}',
 '["Leverage ratios in HF industry","prime brokerage margin calls","crowded trade unwinds","VIX spike events","SEC 13F filings"]'),

-- ==================== CRYPTO ====================
('Bitcoin Reaches $200,000', 'economic', 41, 'within 12 months', 'active',
 '{"WORLDWIDE"}',
 '["BTC ETF inflows","halving cycle timing","institutional adoption","on-chain supply metrics","macro liquidity"]'),

('Bitcoin ETF Daily Inflows Exceed $1 Billion', 'economic', 52, 'within 6 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["BlackRock/Fidelity ETF flow data","retail sentiment","BTC spot price momentum","TradFi adoption pace"]'),

('Ethereum Flips Bitcoin by Market Cap', 'economic', 18, 'within 18 months', 'active',
 '{"WORLDWIDE"}',
 '["ETH/BTC ratio","staking yield","layer-2 TVL growth","ETH ETF approval","Ethereum burn rate"]'),

('Crypto Market Cap Exceeds $10 Trillion', 'economic', 26, 'within 18 months', 'active',
 '{"WORLDWIDE"}',
 '["Total crypto market cap","BTC dominance","altcoin season index","stablecoin supply","DeFi TVL"]'),

('Major Crypto Exchange Collapse (Top-5)', 'economic', 22, 'within 12 months', 'active',
 '{"WORLDWIDE"}',
 '["Exchange proof-of-reserves","withdrawal volumes","regulatory actions","counterparty exposure","stablecoin de-peg risk"]'),

('US Spot Ethereum ETF Reaches $50B AUM', 'economic', 35, 'within 12 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["ETH ETF daily flow data","SEC regulatory stance","institutional ETH demand","staking yield inclusion","BlackRock filing"]'),

('Stablecoin De-Peg Crisis — USDT or USDC Breaks $0.95', 'economic', 14, 'within 12 months', 'active',
 '{"WORLDWIDE"}',
 '["Tether reserve audit","Circle liquidity","stablecoin legislation","bank counterparty risk","redemption pressure"]'),

('Bitcoin Mining Difficulty Hits All-Time High', 'economic', 67, 'within 6 months', 'active',
 '{"WORLDWIDE"}',
 '["Hashrate growth","ASIC hardware shipments","energy costs","miner revenue post-halving","network congestion"]'),

('G20 Coordinated Crypto Regulation Framework Adopted', 'geopolitical', 31, 'within 18 months', 'active',
 '{"WORLDWIDE"}',
 '["FSB crypto recommendations","FATF travel rule enforcement","EU MiCA rollout","US crypto legislation progress","OECD CARF framework"]'),

('Solana Surpasses Ethereum in Daily Transaction Volume', 'economic', 44, 'within 9 months', 'active',
 '{"WORLDWIDE"}',
 '["Solana TPS metrics","DEX volume on Solana","ETH gas fees","L2 fragmentation","memecoin activity"]'),

('Central Bank Digital Currency (CBDC) Launched by G7 Nation', 'geopolitical', 38, 'within 18 months', 'active',
 '{"WORLDWIDE","EUROPE","UNITED STATES"}',
 '["ECB digital euro timeline","Bank of England CBDC pilots","Fed CBDC research","China e-CNY expansion","BIS project results"]');
