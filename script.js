// Game State
let game = {
    moles: 0,
    totalMolesEarned: 0,
    clickPower: 1,
    costScalingMultiplier: 1.15, // Standardized scaling
    buyMode: 1, // 1, 10, 100, or -1 (Max)
    buffs: {
        frenzy: 1,
        clickFrenzy: 1
    },
    buildings: [
        { id: 'pipette', name: 'Auto-Pipette', baseCost: 15, cps: 0.1, owned: 0, visual: '🧪' },
        { id: 'interns', name: 'Caffeinated Interns', baseCost: 100, cps: 1, owned: 0, visual: '☕' },
        { id: 'bunsen', name: 'Bunsen Array', baseCost: 1100, cps: 8, owned: 0, visual: '🔥' },
        { id: 'vat', name: 'Hydroponic Vat', baseCost: 12000, cps: 47, owned: 0, visual: '🦠' },
        { id: 'centrifuge', name: 'Centrifuge', baseCost: 130000, cps: 260, owned: 0, visual: '⚙️' },
        { id: 'accelerator', name: 'Particle Accelerator', baseCost: 1400000, cps: 1400, owned: 0, visual: '⚛️' },
        { id: 'quantum', name: 'Quantum Synthesizer', baseCost: 20000000, cps: 7800, owned: 0, visual: '🌌' },
        { id: 'dyson', name: 'Dyson Swarm', baseCost: 330000000, cps: 44000, owned: 0, visual: '☀️' }
    ],
    upgrades: [
        // Click Upgrades
        { id: 'u1', name: 'Ergonomic Clicking', cost: 500, desc: 'Clicking is x2 efficient.', purchased: false, req: () => game.totalMolesEarned >= 100, visual: '🖱️' },
        { id: 'u2', name: 'Ambidextrous Setup', cost: 5000, desc: 'Clicking is x2 efficient.', purchased: false, req: () => game.totalMolesEarned >= 1000, visual: '🖱️' },
        { id: 'u_mouse3', name: 'Macro Programming', cost: 50000, desc: 'Clicking is x2 efficient.', purchased: false, req: () => game.totalMolesEarned >= 10000, visual: '🖱️' },
        
        // Building Upgrades
        { id: 'u3', name: 'Silicon Tips', cost: 150, desc: 'Pipettes are x2 efficient.', purchased: false, req: () => game.buildings[0].owned >= 1, visual: '🧪' },
        { id: 'u_pip2', name: 'Multi-Channel Pipettes', cost: 1500, desc: 'Pipettes are x2 efficient.', purchased: false, req: () => game.buildings[0].owned >= 10, visual: '🧪' },
        { id: 'u4', name: 'Espresso Machines', cost: 1000, desc: 'Interns are x2 efficient.', purchased: false, req: () => game.buildings[1].owned >= 1, visual: '☕' },
        { id: 'u_int2', name: 'Unpaid Overtime', cost: 10000, desc: 'Interns are x2 efficient.', purchased: false, req: () => game.buildings[1].owned >= 10, visual: '☕' },
        { id: 'u5', name: 'Plasma Blue Flame', cost: 11000, desc: 'Bunsens are x2 efficient.', purchased: false, req: () => game.buildings[2].owned >= 1, visual: '🔥' },
        { id: 'u_bun2', name: 'Methane Gas Lines', cost: 110000, desc: 'Bunsens are x2 efficient.', purchased: false, req: () => game.buildings[2].owned >= 10, visual: '🔥' },
        { id: 'u6', name: 'Nutrient Mix V2', cost: 120000, desc: 'Vats are x2 efficient.', purchased: false, req: () => game.buildings[3].owned >= 1, visual: '🦠' },
        { id: 'u7', name: 'Carbon Fiber Rotors', cost: 1300000, desc: 'Centrifuges are x2 efficient.', purchased: false, req: () => game.buildings[4].owned >= 1, visual: '⚙️' },
        { id: 'u8', name: 'Superconducting Magnets', cost: 14000000, desc: 'Accelerators are x2 efficient.', purchased: false, req: () => game.buildings[5].owned >= 1, visual: '⚛️' },
        { id: 'u9', name: 'Entanglement Field', cost: 200000000, desc: 'Quantum Synthesizers x2.', purchased: false, req: () => game.buildings[6].owned >= 1, visual: '🌌' },
        { id: 'u10', name: 'Solar Sails', cost: 3300000000, desc: 'Dyson Swarms x2.', purchased: false, req: () => game.buildings[7].owned >= 1, visual: '☀️' }
    ]
};

// ---------------------------
// MATH & COST LOGIC
// ---------------------------
function getBaseCpS() {
    return game.buildings.reduce((total, b) => total + (b.cps * b.owned), 0);
}

function getTotalCpS() {
    return getBaseCpS() * game.buffs.frenzy;
}

function setBuyMode(mode) {
    game.buyMode = mode;
    document.querySelectorAll('.buy-btn').forEach(btn => btn.classList.remove('active'));
    
    if(mode === 1) document.getElementById('buy-1').classList.add('active');
    if(mode === 10) document.getElementById('buy-10').classList.add('active');
    if(mode === 100) document.getElementById('buy-100').classList.add('active');
    if(mode === -1) document.getElementById('buy-max').classList.add('active');
    
    renderStore();
}

function getPurchaseInfo(index) {
    let b = game.buildings[index];
    let amount = game.buyMode;
    let R = game.costScalingMultiplier;
    let k = b.owned;

    // Calculate Max Affordable
    if (amount === -1) {
        let maxN = Math.floor(Math.log((game.moles * (R - 1)) / (b.baseCost * Math.pow(R, k)) + 1) / Math.log(R));
        amount = maxN > 0 ? maxN : 1; 
    }

    // Cumulative Cost Formula
    let cost = amount === 1 
        ? b.baseCost * Math.pow(R, k) 
        : b.baseCost * Math.pow(R, k) * (Math.pow(R, amount) - 1) / (R - 1);

    return { amount: amount, cost: Math.ceil(cost) };
}


// ---------------------------
// CORE INTERACTIONS
// ---------------------------
function clickBlackHole(event) {
    if (event && event.cancelable) event.preventDefault();

    let clickYield = game.clickPower * game.buffs.clickFrenzy;
    game.moles += clickYield;
    game.totalMolesEarned += clickYield;
    
    if (event) {
        const float = document.createElement('div');
        float.className = 'floating-text';
        float.innerText = `+${formatNumber(clickYield)}`;
        float.style.left = `${event.clientX - 10}px`;
        float.style.top = `${event.clientY - 20}px`;
        document.body.appendChild(float);
        setTimeout(() => float.remove(), 1000);
    }
    updateUI();
}

function buyBuilding(index) {
    let info = getPurchaseInfo(index);
    let b = game.buildings[index];
    
    // Only buy if we can afford the full chunk
    if (game.moles >= info.cost && info.amount > 0 && !(game.buyMode === -1 && game.moles < info.cost)) {
        game.moles -= info.cost;
        
        // Add visuals (Cap visual appending at 100 at a time to prevent lag spikes on huge max buys)
        let visualsToAdd = Math.min(info.amount, 100); 
        for(let i = 0; i < visualsToAdd; i++){
            if (b.id === 'pipette') addOrbitVisual(b.visual);
            else addCenterVisual(b.id, b.visual);
        }
        
        b.owned += info.amount;
        renderStore();
        renderUpgrades();
        updateUI();
    }
}

function buyUpgrade(index) {
    let u = game.upgrades[index];
    if (game.moles >= u.cost && !u.purchased) {
        game.moles -= u.cost;
        u.purchased = true;
        
        if (u.id.includes('u1') || u.id.includes('u2') || u.id.includes('u_mouse')) game.clickPower *= 2;
        if (u.id === 'u3' || u.id === 'u_pip2') game.buildings[0].cps *= 2;
        if (u.id === 'u4' || u.id === 'u_int2') game.buildings[1].cps *= 2;
        if (u.id === 'u5' || u.id === 'u_bun2') game.buildings[2].cps *= 2;
        if (u.id === 'u6') game.buildings[3].cps *= 2;
        if (u.id === 'u7') game.buildings[4].cps *= 2;
        if (u.id === 'u8') game.buildings[5].cps *= 2;
        if (u.id === 'u9') game.buildings[6].cps *= 2;
        if (u.id === 'u10') game.buildings[7].cps *= 2;
        
        renderUpgrades();
        updateUI();
    }
}

// ---------------------------
// GOLDEN ISOTOPES
// ---------------------------
function spawnGoldenIsotope() {
    const container = document.getElementById('center-panel');
    const isotope = document.createElement('div');
    isotope.className = 'golden-isotope';
    isotope.innerText = '✨'; 
    
    const maxX = container.clientWidth - 80;
    const maxY = container.clientHeight - 80;
    isotope.style.left = `${Math.max(20, Math.random() * maxX)}px`;
    isotope.style.top = `${Math.max(100, Math.random() * maxY)}px`; 
    
    isotope.onpointerdown = function(e) {
        e.stopPropagation(); 
        let roll = Math.random();
        let floatText = "";

        if (roll < 0.1) {
            // Click Frenzy (10%)
            game.buffs.clickFrenzy = 777;
            floatText = "Click Frenzy! x777 Clicks for 30s!";
            setTimeout(() => { game.buffs.clickFrenzy = 1; updateUI(); }, 30000);
        } else if (roll < 0.4) {
            // Frenzy (30%)
            game.buffs.frenzy = 5;
            floatText = "Frenzy! x5 Production for 60s!";
            setTimeout(() => { game.buffs.frenzy = 1; updateUI(); }, 60000);
        } else {
            // Lucky (60%) - 10% of bank, capped at 1hr of base CpS
            let maxReward = getBaseCpS() * 3600;
            let reward = Math.max(100, Math.min(game.moles * 0.10, maxReward));
            
            game.moles += reward;
            game.totalMolesEarned += reward;
            floatText = `Lucky! +${formatNumber(reward)} Moles!`;
        }
        
        const float = document.createElement('div');
        float.className = 'floating-text golden-text';
        float.innerText = floatText;
        float.style.left = `${e.clientX - 50}px`;
        float.style.top = `${e.clientY - 20}px`;
        document.body.appendChild(float);
        setTimeout(() => float.remove(), 2500);
        
        isotope.remove();
        updateUI();
    };
    
    container.appendChild(isotope);
    setTimeout(() => { if (document.body.contains(isotope)) isotope.remove(); }, 13000);
}
// Automatically spawn every 5 minutes (300,000 ms)
setInterval(spawnGoldenIsotope, 300000);

// ---------------------------
// UI & RENDERING
// ---------------------------
function formatNumber(num) {
    if (num < 1000) return Math.floor(num * 10) / 10;
    const suffixes = ["", "k", " Million", " Billion", " Trillion", " Quadrillion"];
    const suffixNum = Math.floor(("" + Math.floor(num)).length / 3);
    let shortValue = parseFloat((suffixNum != 0 ? (num / Math.pow(1000, suffixNum)) : num).toPrecision(3));
    if (shortValue % 1 != 0) shortValue = shortValue.toFixed(1);
    return shortValue + suffixes[suffixNum];
}

function renderStore() {
    const storeContainer = document.getElementById('store-container');
    storeContainer.innerHTML = '';
    game.buildings.forEach((b, index) => {
        let info = getPurchaseInfo(index);
        let isAffordable = game.moles >= info.cost && !(game.buyMode === -1 && game.moles < info.cost);
        
        let itemDiv = document.createElement('div');
        itemDiv.className = `store-item ${isAffordable ? 'affordable' : 'locked'}`;
        itemDiv.onclick = () => buyBuilding(index);
        itemDiv.innerHTML = `
            <div>
                <h3 style="color:#fff;">${b.name} <span style="font-size:0.8rem; color:#888;">(+${info.amount})</span></h3>
                <div style="color:#ff5722; font-weight:bold;">${formatNumber(info.cost)} Moles</div>
            </div>
            <div class="item-count">${b.owned}</div>
        `;
        storeContainer.appendChild(itemDiv);
    });
}

function renderUpgrades() {
    const upgradeContainer = document.getElementById('upgrade-container');
    const statsContainer = document.getElementById('purchased-upgrades-container');
    
    upgradeContainer.innerHTML = '';
    statsContainer.innerHTML = '';

    game.upgrades.forEach((u, index) => {
        if (u.purchased) {
            let icon = document.createElement('div');
            icon.className = 'purchased-icon';
            icon.title = `${u.name}\n${u.desc}`;
            icon.innerText = u.visual;
            statsContainer.appendChild(icon);
        } else if (u.req()) {
            let isAffordable = game.moles >= u.cost;
            let upDiv = document.createElement('div');
            upDiv.className = `upgrade-item ${isAffordable ? 'affordable' : 'locked'}`;
            upDiv.onclick = () => buyUpgrade(index);
            upDiv.innerHTML = `<h4 style="color:#fff">${u.name}</h4><div style="color:#ff5722; align-self:flex-end;">${formatNumber(u.cost)}</div>`;
            upgradeContainer.appendChild(upDiv);
        }
    });
}

function updateUI() {
    document.getElementById('moles-count').innerText = formatNumber(game.moles);
    document.getElementById('total-moles-count').innerText = formatNumber(game.totalMolesEarned);
    document.getElementById('cps-count').innerText = formatNumber(getTotalCpS());
    
    // Buff Display
    const buffDiv = document.getElementById('buff-display');
    if (game.buffs.frenzy > 1 || game.buffs.clickFrenzy > 1) {
        buffDiv.classList.remove('hidden');
        let text = [];
        if (game.buffs.frenzy > 1) text.push('FRENZY Active!');
        if (game.buffs.clickFrenzy > 1) text.push('CLICK FRENZY Active!');
        buffDiv.innerText = text.join(' | ');
    } else {
        buffDiv.classList.add('hidden');
    }
    
    renderStore(); // Re-render store to update color locks
}

function toggleStats() {
    document.getElementById('settings-menu').classList.add('hidden');
    document.getElementById('stats-menu').classList.toggle('hidden');
}

function toggleSettings() {
    document.getElementById('stats-menu').classList.add('hidden');
    document.getElementById('settings-menu').classList.toggle('hidden');
}

// ---------------------------
// VISUAL EFFECTS
// ---------------------------
function addOrbitVisual(emojiOrImage) {
    const orbitContainer = document.getElementById('orbit-container');
    const ring = document.createElement('div');
    ring.className = 'orbit-ring';
    
    const orbitDuration = 10 + Math.random() * 20; 
    const startAngle = Math.random() * 360;
    const distance = 250 + Math.random() * 80; // Scaled up for larger black hole

    ring.style.animationDuration = `${orbitDuration}s`;
    ring.style.transform = `rotate(${startAngle}deg)`;

    const item = document.createElement('div');
    item.className = 'orbit-item';
    item.innerText = emojiOrImage; 
    item.style.transform = `translate(${distance}px, 0) rotate(-${startAngle}deg)`;

    ring.appendChild(item);
    orbitContainer.appendChild(ring);
}

function addCenterVisual(id, visual) {
    const area = document.getElementById('building-display-area');
    let row = document.getElementById(`row-${id}`);
    
    if (!row) {
        row = document.createElement('div');
        row.id = `row-${id}`;
        row.className = 'building-row';
        
        // Custom background colors for different tiers
        if (id === 'vat') row.style.background = 'rgba(40, 60, 40, 0.5)';
        if (id === 'centrifuge') row.style.background = 'rgba(60, 40, 60, 0.5)';
        if (id === 'accelerator') row.style.background = 'rgba(40, 40, 80, 0.5)';
        
        area.appendChild(row);
    }
    
    let item = document.createElement('div');
    item.className = 'building-emoji';
    item.innerText = visual;
    item.style.transform = `rotate(${(Math.random() - 0.5) * 30}deg)`;
    row.appendChild(item);
    
    // Auto scroll row to right when new item is added
    row.scrollLeft = row.scrollWidth;
}

// ---------------------------
// SPACE CANVAS SETUP
// ---------------------------
const canvas = document.getElementById('space-canvas');
const ctx = canvas.getContext('2d');
let stars = [], meteors = [];
const colors = ['rgba(255, 204, 0, 0.1)', 'rgba(255, 51, 51, 0.1)', 'rgba(51, 153, 255, 0.1)'];

function resizeCanvas() {
    canvas.width = document.getElementById('center-panel').clientWidth;
    canvas.height = document.getElementById('center-panel').clientHeight;
    initSpace();
}

function initSpace() {
    stars = []; meteors = [];
    for(let i=0; i<150; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: Math.random() * 1.5,
            alpha: Math.random(),
            galaxyColor: colors[Math.floor(Math.random() * colors.length)]
        });
    }
}

function drawSpace() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    stars.forEach(s => {
        ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
        ctx.fill();
        s.alpha += (Math.random() - 0.5) * 0.05;
        if(s.alpha < 0) s.alpha = 0;
        if(s.alpha > 1) s.alpha = 1;
    });

    if (Math.random() < 0.005) {
        meteors.push({
            x: Math.random() * canvas.width,
            y: -10,
            size: Math.random() * 3 + 1,
            speedX: (Math.random() - 0.5) * 0.5,
            speedY: Math.random() * 1 + 0.2
        });
    }

    meteors.forEach((m, i) => {
        ctx.fillStyle = '#888';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI*2);
        ctx.fill();
        m.x += m.speedX;
        m.y += m.speedY;
        if (m.y > canvas.height) meteors.splice(i, 1);
    });
    requestAnimationFrame(drawSpace);
}

window.addEventListener('resize', resizeCanvas);
setTimeout(() => { resizeCanvas(); drawSpace(); }, 100); 

// Game Tick Loop (10 times a second)
setInterval(() => {
    let tickYield = getTotalCpS() / 10;
    game.moles += tickYield;
    game.totalMolesEarned += tickYield;
    updateUI();
}, 100);

renderStore();
renderUpgrades();
updateUI();
