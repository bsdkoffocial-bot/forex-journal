// Forex Trading Journal - Complete with Advanced Analysis
let trades = [];

// Load from localStorage
function loadTrades() {
    const saved = localStorage.getItem('forexJournal');
    if (saved) {
        trades = JSON.parse(saved);
    }
    renderAll();
    updateAnalysis();
}

// Save to localStorage
function saveTrades() {
    localStorage.setItem('forexJournal', JSON.stringify(trades));
}

// Calculate pips for a trade
function calculatePips(entry, exit, pair, tradeType) {
    let pipValue = 0.0001;
    if (pair === 'USD/JPY') pipValue = 0.01;
    if (pair === 'XAU/USD') pipValue = 0.1;
    
    const diff = exit - entry;
    let pips = diff / pipValue;
    
    if (tradeType === 'Sell') pips = -pips;
    
    return parseFloat(pips.toFixed(1));
}

// Calculate profit in pips * lot size
function calculateTotalPips(pips, lotSize) {
    return parseFloat((pips * lotSize).toFixed(1));
}

// Add new trade
function addTrade(event) {
    event.preventDefault();
    
    const date = document.getElementById('date').value;
    const time = document.getElementById('time').value;
    const pair = document.getElementById('pair').value;
    const tradeType = document.getElementById('tradeType').value;
    const entryPrice = parseFloat(document.getElementById('entryPrice').value);
    const exitPrice = parseFloat(document.getElementById('exitPrice').value);
    const stopLoss = document.getElementById('stopLoss').value ? parseFloat(document.getElementById('stopLoss').value) : null;
    const takeProfit = document.getElementById('takeProfit').value ? parseFloat(document.getElementById('takeProfit').value) : null;
    const lotSize = parseFloat(document.getElementById('lotSize').value);
    const accountBalance = document.getElementById('accountBalance').value ? parseFloat(document.getElementById('accountBalance').value) : null;
    const setup = document.getElementById('setup').value;
    const emotion = document.getElementById('emotion').value;
    const session = document.getElementById('session').value;
    const notes = document.getElementById('notes').value;
    
    if (!date || !pair || !entryPrice || !exitPrice) {
        alert('Please fill required fields: Date, Pair, Entry, Exit');
        return;
    }
    
    const pips = calculatePips(entryPrice, exitPrice, pair, tradeType);
    const totalPipsValue = calculateTotalPips(pips, lotSize);
    const isWin = pips > 0;
    
    // Calculate R:R
    let riskReward = null;
    if (stopLoss && takeProfit && tradeType === 'Buy') {
        const risk = entryPrice - stopLoss;
        const reward = takeProfit - entryPrice;
        if (risk > 0) riskReward = parseFloat((reward / risk).toFixed(2));
    } else if (stopLoss && takeProfit && tradeType === 'Sell') {
        const risk = stopLoss - entryPrice;
        const reward = entryPrice - takeProfit;
        if (risk > 0) riskReward = parseFloat((reward / risk).toFixed(2));
    }
    
    const trade = {
        id: Date.now(),
        date, time, pair, tradeType,
        entryPrice, exitPrice, stopLoss, takeProfit,
        lotSize, accountBalance, setup, emotion, session, notes,
        pips, totalPipsValue, isWin, riskReward
    };
    
    trades.unshift(trade);
    saveTrades();
    renderAll();
    updateAnalysis();
    event.target.reset();
    document.getElementById('date').valueAsDate = new Date();
}

// Delete single trade
function deleteTrade(id) {
    trades = trades.filter(t => t.id !== id);
    saveTrades();
    renderAll();
    updateAnalysis();
}

// Clear all trades
function clearAll() {
    if (confirm('⚠️ Delete ALL trades? This cannot be undone.')) {
        trades = [];
        saveTrades();
        renderAll();
        updateAnalysis();
    }
}

// Update Analysis Report
function updateAnalysis() {
    const total = trades.length;
    if (total === 0) {
        document.getElementById('analysisTotalTrades').innerText = '0';
        document.getElementById('analysisWinRate').innerText = '0%';
        document.getElementById('analysisNetProfit').innerText = '0';
        document.getElementById('analysisTotalLots').innerText = '0';
        document.getElementById('avgPipsPerTrade').innerText = '0';
        document.getElementById('analysisAvgRR').innerText = '0';
        document.getElementById('profitFactor').innerText = '0';
        document.getElementById('expectancy').innerText = '0';
        document.getElementById('largestWin').innerText = '0';
        document.getElementById('largestLoss').innerText = '0';
        document.getElementById('maxConsecutiveWins').innerText = '0';
        document.getElementById('maxConsecutiveLosses').innerText = '0';
        document.getElementById('strategyBreakdown').innerHTML = '<div class="breakdown-row">No data available</div>';
        document.getElementById('pairBreakdown').innerHTML = '<div class="breakdown-row">No data available</div>';
        document.getElementById('emotionBreakdown').innerHTML = '<div>No data available</div>';
        document.getElementById('sessionBreakdown').innerHTML = '<div>No data available</div>';
        document.getElementById('monthlyBreakdown').innerHTML = '<div>No data available</div>';
        document.getElementById('recommendations').innerHTML = '<div class="recommendation-item">Add trades to see personalized recommendations</div>';
        return;
    }
    
    const wins = trades.filter(t => t.isWin).length;
    const winRate = (wins / total * 100).toFixed(1);
    const netProfit = trades.reduce((sum, t) => sum + t.totalPipsValue, 0).toFixed(1);
    const totalLots = trades.reduce((sum, t) => sum + t.lotSize, 0).toFixed(2);
    const avgPips = (trades.reduce((sum, t) => sum + t.pips, 0) / total).toFixed(1);
    
    const tradesWithRR = trades.filter(t => t.riskReward !== null);
    const avgRR = tradesWithRR.length > 0 
        ? (tradesWithRR.reduce((sum, t) => sum + t.riskReward, 0) / tradesWithRR.length).toFixed(2)
        : 'N/A';
    
    const totalWins = trades.filter(t => t.isWin).reduce((sum, t) => sum + t.totalPipsValue, 0);
    const totalLosses = Math.abs(trades.filter(t => !t.isWin).reduce((sum, t) => sum + t.totalPipsValue, 0));
    const profitFactor = totalLosses > 0 ? (totalWins / totalLosses).toFixed(2) : totalWins > 0 ? '∞' : '0';
    
    const expectancy = (totalWins - totalLosses / total).toFixed(1);
    const largestWin = Math.max(...trades.map(t => t.totalPipsValue)).toFixed(1);
    const largestLoss = Math.min(...trades.map(t => t.totalPipsValue)).toFixed(1);
    
    // Consecutive wins/losses
    let maxWins = 0, maxLosses = 0, currentWins = 0, currentLosses = 0;
    trades.slice().reverse().forEach(t => {
        if (t.isWin) {
            currentWins++;
            currentLosses = 0;
            maxWins = Math.max(maxWins, currentWins);
        } else {
            currentLosses++;
            currentWins = 0;
            maxLosses = Math.max(maxLosses, currentLosses);
        }
    });
    
    document.getElementById('analysisTotalTrades').innerText = total;
    document.getElementById('analysisWinRate').innerText = `${winRate}%`;
    document.getElementById('analysisNetProfit').innerText = netProfit;
    document.getElementById('analysisTotalLots').innerText = totalLots;
    document.getElementById('avgPipsPerTrade').innerText = avgPips;
    document.getElementById('analysisAvgRR').innerText = avgRR === 'N/A' ? '0' : avgRR;
    document.getElementById('profitFactor').innerText = profitFactor;
    document.getElementById('expectancy').innerText = expectancy;
    document.getElementById('largestWin').innerText = largestWin;
    document.getElementById('largestLoss').innerText = largestLoss;
    document.getElementById('maxConsecutiveWins').innerText = maxWins;
    document.getElementById('maxConsecutiveLosses').innerText = maxLosses;
    
    // Strategy breakdown
    const strategyMap = new Map();
    trades.forEach(t => {
        if (!strategyMap.has(t.setup)) {
            strategyMap.set(t.setup, { total: 0, wins: 0, pips: 0 });
        }
        const s = strategyMap.get(t.setup);
        s.total++;
        if (t.isWin) s.wins++;
        s.pips += t.totalPipsValue;
    });
    const strategyHTML = Array.from(strategyMap.entries()).map(([name, data]) => `
        <div class="breakdown-row">
            <span><strong>${name}</strong></span>
            <span>${data.total} trades | ${((data.wins/data.total)*100).toFixed(0)}% win | ${data.pips.toFixed(1)} pips</span>
        </div>
    `).join('');
    document.getElementById('strategyBreakdown').innerHTML = `<div class="breakdown-row header"><span>Strategy</span><span>Performance</span></div>${strategyHTML}`;
    
    // Pair breakdown
    const pairMap = new Map();
    trades.forEach(t => {
        if (!pairMap.has(t.pair)) {
            pairMap.set(t.pair, { total: 0, wins: 0, pips: 0 });
        }
        const p = pairMap.get(t.pair);
        p.total++;
        if (t.isWin) p.wins++;
        p.pips += t.totalPipsValue;
    });
    const pairHTML = Array.from(pairMap.entries()).map(([name, data]) => `
        <div class="breakdown-row">
            <span><strong>${name}</strong></span>
            <span>${data.total} trades | ${((data.wins/data.total)*100).toFixed(0)}% win | ${data.pips.toFixed(1)} pips</span>
        </div>
    `).join('');
    document.getElementById('pairBreakdown').innerHTML = `<div class="breakdown-row header"><span>Currency Pair</span><span>Performance</span></div>${pairHTML}`;
    
    // Emotion breakdown
    const emotionMap = new Map();
    trades.forEach(t => {
        if (!emotionMap.has(t.emotion)) {
            emotionMap.set(t.emotion, { total: 0, wins: 0 });
        }
        const e = emotionMap.get(t.emotion);
        e.total++;
        if (t.isWin) e.wins++;
    });
    const emotionHTML = Array.from(emotionMap.entries()).map(([name, data]) => `
        <div class="breakdown-row">
            <span>${name}</span>
            <span>${data.total} trades | ${((data.wins/data.total)*100).toFixed(0)}% win rate</span>
        </div>
    `).join('');
    document.getElementById('emotionBreakdown').innerHTML = `<div class="breakdown-table">${emotionHTML}</div>`;
    
    // Session breakdown
    const sessionMap = new Map();
    trades.forEach(t => {
        if (!sessionMap.has(t.session)) {
            sessionMap.set(t.session, { total: 0, wins: 0, pips: 0 });
        }
        const s = sessionMap.get(t.session);
        s.total++;
        if (t.isWin) s.wins++;
        s.pips += t.totalPipsValue;
    });
    const sessionHTML = Array.from(sessionMap.entries()).map(([name, data]) => `
        <div class="breakdown-row">
            <span>${name}</span>
            <span>${data.total} trades | ${((data.wins/data.total)*100).toFixed(0)}% win | ${data.pips.toFixed(1)} pips</span>
        </div>
    `).join('');
    document.getElementById('sessionBreakdown').innerHTML = `<div class="breakdown-table">${sessionHTML}</div>`;
    
    // Monthly breakdown
    const monthlyMap = new Map();
    trades.forEach(t => {
        const month = t.date.substring(0, 7);
        if (!monthlyMap.has(month)) {
            monthlyMap.set(month, { pips: 0, trades: 0 });
        }
        const m = monthlyMap.get(month);
        m.pips += t.totalPipsValue;
        m.trades++;
    });
    const monthlyHTML = Array.from(monthlyMap.entries()).map(([month, data]) => `
        <div class="month-card">
            <div class="month-name">${month}</div>
            <div class="month-pnl ${data.pips >= 0 ? 'positive' : 'negative'}">${data.pips >= 0 ? '+' : ''}${data.pips.toFixed(1)} pips</div>
            <div style="font-size:0.7rem">${data.trades} trades</div>
        </div>
    `).join('');
    document.getElementById('monthlyBreakdown').innerHTML = monthlyHTML;
    
    // Recommendations
    const recommendations = [];
    if (winRate < 50) recommendations.push('📉 Your win rate is below 50%. Focus on quality setups over quantity.');
    if (profitFactor !== '∞' && parseFloat(profitFactor) < 1.5) recommendations.push('⚖️ Profit factor below 1.5. Work on improving risk:reward ratio.');
    if (maxLosses > 3) recommendations.push('⚠️ You have consecutive losses. Consider reducing lot size or taking a break after 2 losses.');
    if (avgRR !== 'N/A' && parseFloat(avgRR) < 1.5) recommendations.push('🎯 Average R:R is low. Aim for minimum 1:2 risk:reward.');
    
    const bestEmotion = Array.from(emotionMap.entries()).sort((a,b) => (b[1].wins/b[1].total) - (a[1].wins/a[1].total))[0];
    if (bestEmotion) recommendations.push(`🧠 Your best trading emotion is "${bestEmotion[0]}" with ${((bestEmotion[1].wins/bestEmotion[1].total)*100).toFixed(0)}% win rate.`);
    
    const bestSession = Array.from(sessionMap.entries()).sort((a,b) => (b[1].wins/b[1].total) - (a[1].wins/a[1].total))[0];
    if (bestSession) recommendations.push(`⏰ Your most profitable session is ${bestSession[0]}. Consider trading more during this time.`);
    
    if (recommendations.length === 0) {
        recommendations.push('✅ Great job! Your metrics look solid. Keep following your trading plan!');
    }
    
    document.getElementById('recommendations').innerHTML = recommendations.map(r => `<div class="recommendation-item">${r}</div>`).join('');
    document.getElementById('reportDate').innerText = new Date().toLocaleString();
}

// Render journal entries
function renderEntries() {
    const container = document.getElementById('entriesList');
    
    if (trades.length === 0) {
        container.innerHTML = '<div class="empty-state">✨ No trades yet. Add your first trade above!</div>';
        return;
    }
    
    container.innerHTML = trades.map(trade => `
        <div class="entry-item ${trade.isWin ? 'win' : 'loss'}">
            <div class="entry-header">
                <span class="entry-pair">${trade.pair} | ${trade.tradeType}</span>
                <span class="entry-pnl ${trade.isWin ? 'win' : 'loss'}">
                    ${trade.isWin ? '📈' : '📉'} ${trade.totalPipsValue > 0 ? '+' : ''}${trade.totalPipsValue} pips
                </span>
            </div>
            <div class="entry-details">
                <span>📅 ${trade.date} ${trade.time}</span>
                <span>💰 ${trade.lotSize} lots</span>
                <span>🎯 ${trade.setup || 'N/A'}</span>
                <span>🧠 ${trade.emotion}</span>
                <span>⏱️ ${trade.session}</span>
                ${trade.riskReward ? `<span>⚖️ 1:${trade.riskReward}</span>` : ''}
            </div>
            <div class="entry-details">
                <span>Entry: ${trade.entryPrice}</span>
                <span>Exit: ${trade.exitPrice}</span>
                <span>Pips: ${trade.pips}</span>
            </div>
            ${trade.notes ? `<div class="entry-notes">📝 ${trade.notes.substring(0, 100)}</div>` : ''}
            <div style="display: flex; justify-content: flex-end; margin-top: 8px;">
                <button class="delete-btn" data-id="${trade.id}">🗑️ Delete</button>
            </div>
        </div>
    `).join('');
    
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            deleteTrade(id);
        });
    });
}

// Render summary for history tab
function renderSummary() {
    const total = trades.length;
    if (total === 0) return;
    
    const wins = trades.filter(t => t.isWin).length;
    const winRate = (wins / total * 100).toFixed(1);
    const netProfit = trades.reduce((sum, t) => sum + t.totalPipsValue, 0).toFixed(1);
    
    // You can add a mini summary in history tab if desired
}

function renderAll() {
    renderEntries();
    renderSummary();
}

// Tab switching
function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(`${tabName}Tab`).classList.add('active');
    event.target.classList.add('active');
    
    if (tabName === 'analysis') {
        updateAnalysis();
    }
}

// Export as PDF
function exportAsPDF() {
    const element = document.getElementById('analysisReport');
    const opt = {
        margin: [10, 10, 10, 10],
        filename: `forex-journal-report-${new Date().toISOString().split('T')[0]}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, letterRendering: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(element).save();
}

// Print report
function printReport() {
    window.print();
}

// Set default date
function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('date');
    if (dateInput && !dateInput.value) {
        dateInput.value = today;
    }
}

// Initialize
function init() {
    loadTrades();
    setDefaultDate();
    document.getElementById('tradeForm').addEventListener('submit', addTrade);
    document.getElementById('clearAllBtn').addEventListener('click', clearAll);
    window.switchTab = switchTab;
    window.exportAsPDF = exportAsPDF;
    window.printReport = printReport;
}

window.addEventListener('DOMContentLoaded', init);