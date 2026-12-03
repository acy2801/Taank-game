// =========================================
// ENGINE CONFIG & DATA
// =========================================
let game = {
    labName: "My Laboratory",
    moles: 0,
    totalMolesEarned: 0,
    clickMolesEarned: 0,
    isotopesClicked: 0,
    playtime: 0,
    clickPower: 1,
    costScalingMultiplier: 1.15,
    buyMode: 1,
    buffs: {
        frenzy: 1,
        clickFrenzy: 1,
        gardenCpS: 1,
        gardenClick: 1
    },
    isotopeConfig: {
        spawnTimeBase: 300000, // 5 mins
        durationMult: 1,
        lifespanMult: 1
    },
    purchasedUpgrades: [], 
    buildings: [
        { id: 'pipette', name: 'Auto-Pipette', baseCost: 15, cps: 0.1, owned: 0, visual: '🧪' },
        { id: 'interns', name: 'Interns', baseCost: 100, cps: 1, owned: 0, visual: '☕' },
        { id: 'bunsen', name: 'Bunsen Array', baseCost: 1100, cps: 8, owned: 0, visual: '🔥' },
        { id: 'vat', name: 'Hydroponic Vat', baseCost: 12000, cps: 47, owned: 0, visual: '🦠' },
        { id: 'centrifuge', name: 'Centrifuge', baseCost: 130000, cps: 260, owned: 0, visual: '⚙️' },
        { id: 'accelerator', name: 'Accelerator', baseCost: 1400000, cps: 1400, owned: 0, visual: '⚛️' },
        { id: 'quantum', name: 'Quantum Synth', baseCost: 20000000, cps: 7800, owned: 0, visual: '🌌' },
        { id: 'dyson', name: 'Dyson Swarm', baseCost: 330000000, cps: 44000, owned: 0, visual: '☀️' },
        { id: 'galaxy', name: 'Galaxy Converter', baseCost: 5100000000, cps: 260000, owned: 0, visual: '🌀' },
        { id: 'universe', name: 'Universal Matrix', baseCost: 75000000000, cps: 1600000, owned: 0, visual: '♾️' }
    ],
    garden: {
        unlocked: false,
        plots: [null, null, null, null, null, null, null, null, null] // 9 plots
    }
};

let availableUpgrades = [];
let isotopeTimer = null;
let lastTick = Date.now();

// =========================================
// NUMBER FORMATTING (Cookie Clicker Style)
// =========================================
function formatNumber(num) {
    if (num < 1000000) {
        // Truncate decimals and add commas for under 1 million
        return Math.floor(num).toLocaleString('en-US');
    }
    const suffixes = ["", "", " Million", " Billion", " Trillion", " Quadrillion", " Quintillion", " Sextillion", " Septillion", " Octillion", " Nonillion", " Decillion", " Undecillion", " Duodecillion", " Tredecillion", " Quattuordecillion"];
    const suffixNum = Math.floor(("" + Math.floor(num)).length / 3);
    if (suffixNum >= suffixes.length) return num.toExponential(3); // Fallback for absurdly high
    let shortValue = parseFloat((num / Math.pow(1000, suffixNum)).toPrecision(4));
    return shortValue + suffixes[suffixNum];
}

// =========================================
// PROCEDURAL UPGRADE GENERATOR
// =========================================
function initUpgrades() {
    availableUpgrades = [];
    
    // Core Clicking Upgrades
    const clickThresholds = [100, 1000, 10000, 100000, 1e6, 1e7, 1e8, 1e9];
    const clickCosts = [500, 5000, 50000, 5e5, 5e6, 5e7, 5e8, 5e9];
    clickThresholds.forEach((req, i) => {
        availableUpgrades.push({
            id: `click_t${i}`, name: `Clicking Tier ${i+1}`, cost: clickCosts[i],
            desc: "Clicking is twice as efficient.",
            visual: '🖱️', type: 'click',
            req: () => game.totalMolesEarned >= req
        });
    });

    // Special Isotope Upgrades
    availableUpgrades.push({ id: 'iso_time1', name: 'Isotope Tracker', cost: 1e6, desc: 'Isotopes spawn 20% faster.', visual: '✨', type: 'iso_time', req: () => game.isotopesClicked >= 1, mult: 0.8 });
    availableUpgrades.push({ id: 'iso_time2', name: 'Isotope Magnet', cost: 1e8, desc: 'Isotopes spawn 30% faster.', visual: '✨', type: 'iso_time', req: () => game.isotopesClicked >= 10, mult: 0.7 });
    availableUpgrades.push({ id: 'iso_time3', name: 'Isotope Generator', cost: 1e11, desc: 'Isotopes spawn 50% faster (Approx 55s).', visual: '✨', type: 'iso_time', req: () => game.isotopesClicked >= 25, mult: 0.5 });
    availableUpgrades.push({ id: 'iso_dur', name: 'Stable Isotopes', cost: 5e9, desc: 'Golden Buffs last twice as long.', visual: '⏳', type: 'iso_dur', req: () => game.isotopesClicked >= 5 });
    availableUpgrades.push({ id: 'iso_life', name: 'Luminescent Decay', cost: 5e7, desc: 'Isotopes stay on screen twice as long.', visual: '👁️', type: 'iso_life', req: () => game.isotopesClicked >= 2 });

    // Procedural Building Upgrades (Doubles CpS at thresholds: 1, 10, 50, 100, 250, 500)
    const buildThresholds = [1, 10, 50, 100, 250, 500];
    const costMults = [10, 100, 10000, 1e6, 1e9, 1e14];
    
    game.buildings.forEach((b, bIdx) => {
        buildThresholds.forEach((amount, tIdx) => {
            availableUpgrades.push({
                id: `${b.id}_t${tIdx}`,
                name: `${b.name} Mastery ${tIdx+1}`,
                cost: b.baseCost * costMults[tIdx],
                desc: `${b.name}s are twice as efficient.`,
                visual: b.visual,
                type: 'building', target: b.id,
                req: () => game.buildings[bIdx].owned >= amount
            });
        });
    });
}

// =========================================
// MATH & COST LOGIC
// =========================================
function getBuildingMult(id) {
    let mult = 1;
    game.purchasedUpgrades.forEach(upId => {
        if (upId.startsWith(id + '_t')) mult *= 2;
    });
    return mult;
}

function updateEngineStats() {
    // Recalculate Click Power
    let cPower = 1;
    game.purchasedUpgrades.forEach(upId => { if (upId.startsWith('click_t')) cPower *= 2; });
    game.clickPower = cPower;

    // Isotope logic
    let spawnBase = 300000;
    if (game.purchasedUpgrades.includes('iso_time1')) spawnBase *= 0.8;
    if (game.purchasedUpgrades.includes('iso_time2')) spawnBase *= 0.7;
    if (game.purchasedUpgrades.includes('iso_time3')) spawnBase *= 0.5;
    game.isotopeConfig.spawnTimeBase = spawnBase;
    game.isotopeConfig.durationMult = game.purchasedUpgrades.includes('iso_dur') ? 2 : 1;
    game.isotopeConfig.lifespanMult = game.purchasedUpgrades.includes('iso_life') ? 2 : 1;

    // Check Minigame Unlock
    if (game.buildings[2].owned >= 1 && !game.garden.unlocked) {
        game.garden.unlocked = true;
        document.getElementById('minigame-btn').classList.remove('hidden');
    }
}

function getBaseCpS() {
    return game.buildings.reduce((total, b) => total + (b.cps * b.owned * getBuildingMult(b.id)), 0);
}

function getTotalCpS() {
    return getBaseCpS() * game.buffs.frenzy * game.buffs.gardenCpS;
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

    if (amount === -1) {
        let maxN = Math.floor(Math.log((game.moles * (R - 1)) / (b.baseCost * Math.pow(R, k)) + 1) / Math.log(R));
        amount = maxN > 0 ? maxN : 1; 
    }

    let cost = amount === 1 
        ? b.baseCost * Math.pow(R, k) 
        : b.baseCost * Math.pow(R, k) * (Math.pow(R, amount) - 1) / (R - 1);

    return { amount: amount, cost: Math.ceil(cost) };
}

// =========================================
// CORE INTERACTIONS
// =========================================
function clickBlackHole(event) {
    if (event && event.cancelable) event.preventDefault();

    let clickYield = game.clickPower * game.buffs.clickFrenzy * game.buffs.gardenClick;
    game.moles += clickYield;
    game.totalMolesEarned += clickYield;
    game.clickMolesEarned += clickYield;
    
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
    
    if (game.moles >= info.cost && info.amount > 0 && !(game.buyMode === -1 && game.moles < info.cost)) {
        game.moles -= info.cost;
        
        let visualsToAdd = Math.min(info.amount, 50); 
        for(let i = 0; i < visualsToAdd; i++){
            if (b.id === 'pipette') addOrbitVisual(b.visual);
            else addCenterVisual(b.id, b.visual);
        }
        
        b.owned += info.amount;
        updateEngineStats();
        renderStore();
        renderUpgrades();
        updateUI();
    }
}

function buyUpgrade(id) {
    let u = availableUpgrades.find(x => x.id === id);
    if (game.moles >= u.cost && !game.purchasedUpgrades.includes(id)) {
        game.moles -= u.cost;
        game.purchasedUpgrades.push(id);
        
        updateEngineStats();
        renderUpgrades();
        renderStore();
        updateUI();
    }
}

// =========================================
// MINIGAME: REACTION MATRIX
// =========================================
const SEEDS = {
    oxidation: { name: "Oxidation", costMult: 10, ticksToMature: 6, lifespan: 15, visual: "💨", effectDesc: "+5% CpS", apply: () => game.buffs.gardenCpS += 0.05 },
    catalyst: { name: "Catalyst", costMult: 50, ticksToMature: 3, lifespan: 10, visual: "⚡", effectDesc: "+20% Click", apply: () => game.buffs.gardenClick += 0.20 },
    synthesis: { name: "Synthesis", costMult: 200, ticksToMature: 12, lifespan: 30, visual: "🧪", effectDesc: "+15% CpS", apply: () => game.buffs.gardenCpS += 0.15 }
};
let selectedSeed = 'oxidation';

function toggleMinigame() {
    document.getElementById('stats-menu').classList.add('hidden');
    document.getElementById('settings-menu').classList.add('hidden');
    document.getElementById('minigame-menu').classList.toggle('hidden');
    renderGarden();
}

function selectSeed(id) {
    selectedSeed = id;
    renderGardenUI();
}

function plantSeed(index) {
    let seed = SEEDS[selectedSeed];
    let cost = getBaseCpS() * seed.costMult; // Cost is based on seconds of raw production
    if (cost < 100) cost = 100;
    
    if (game.moles >= cost && !game.garden.plots[index]) {
        game.moles -= cost;
        game.garden.plots[index] = { id: selectedSeed, age: 0 };
        renderGarden();
        updateUI();
    }
}

function harvestPlant(index) {
    game.garden.plots[index] = null;
    recalcGardenBuffs();
    renderGarden();
}

function tickGarden() {
    if (!game.garden.unlocked) return;
    let changed = false;
    for(let i=0; i<9; i++) {
        let p = game.garden.plots[i];
        if (p) {
            p.age++;
            let s = SEEDS[p.id];
            if (p.age > s.lifespan) {
                game.garden.plots[i] = null; // Died
                changed = true;
            } else if (p.age === s.ticksToMature) {
                changed = true; // Just matured
            }
        }
    }
    if(changed) {
        recalcGardenBuffs();
        renderGarden();
    }
}
setInterval(tickGarden, 10000); // 1 tick = 10 seconds

function recalcGardenBuffs() {
    game.buffs.gardenCpS = 1;
    game.buffs.gardenClick = 1;
    game.garden.plots.forEach(p => {
        if (p && p.age >= SEEDS[p.id].ticksToMature) SEEDS[p.id].apply();
    });
    
    let text = `Matrix Buff: `;
    if (game.buffs.gardenCpS > 1) text += `+${Math.round((game.buffs.gardenCpS - 1)*100)}% CpS `;
    if (game.buffs.gardenClick > 1) text += `+${Math.round((game.buffs.gardenClick - 1)*100)}% Click`;
    if (game.buffs.gardenCpS === 1 && game.buffs.gardenClick === 1) text += "None";
    document.getElementById('garden-buffs').innerText = text;
}

function renderGardenUI() {
    const sel = document.getElementById('seed-selector');
    sel.innerHTML = '';
    Object.keys(SEEDS).forEach(k => {
        let btn = document.createElement('div');
        btn.className = `seed-btn ${selectedSeed === k ? 'active' : ''}`;
        btn.innerText = `${SEEDS[k].visual} ${SEEDS[k].name}`;
        
        let cost = Math.max(100, getBaseCpS() * SEEDS[k].costMult);
        btn.onclick = () => selectSeed(k);
        
        // Add tooltip for seed
        btn.onmouseover = (e) => showTooltip(e, SEEDS[k].name, cost, SEEDS[k].effectDesc + `<br>Matures: ${SEEDS[k].ticksToMature * 10}s | Dies: ${SEEDS[k].lifespan * 10}s`);
        btn.onmouseleave = hideTooltip;
        
        sel.appendChild(btn);
    });
}

function renderGarden() {
    const grid = document.getElementById('garden-grid');
    grid.innerHTML = '';
    for(let i=0; i<9; i++) {
        let p = game.garden.plots[i];
        let plotDiv = document.createElement('div');
        plotDiv.className = 'garden-plot';
        
        if (p) {
            let s = SEEDS[p.id];
            let isMature = p.age >= s.ticksToMature;
            if (isMature) plotDiv.classList.add('mature');
            
            plotDiv.innerHTML = `
                <div class="plant-emoji" style="opacity: ${isMature ? 1 : 0.5}">${s.visual}</div>
                <div class="progress-bar" style="width: ${Math.min(100, (p.age / s.ticksToMature)*100)}%"></div>
            `;
            plotDiv.onclick = () => harvestPlant(i);
            
            plotDiv.onmouseover = (e) => showTooltip(e, s.name, null, isMature ? `Mature! Generating ${s.effectDesc}. Click to uproot.` : `Growing... (${p.age}/${s.ticksToMature} ticks). Click to uproot.`);
            plotDiv.onmouseleave = hideTooltip;
            
        } else {
            plotDiv.onclick = () => plantSeed(i);
            plotDiv.onmouseover = (e) => {
                let cost = Math.max(100, getBaseCpS() * SEEDS[selectedSeed].costMult);
                showTooltip(e, "Empty Matrix Slot", null, `Click to plant ${SEEDS[selectedSeed].name}.<br>Cost: <span style="color:#ff5722">${formatNumber(cost)} Moles</span>`);
            };
            plotDiv.onmouseleave = hideTooltip;
        }
        grid.appendChild(plotDiv);
    }
    renderGardenUI();
}

// =========================================
// GOLDEN ISOTOPES
// =========================================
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
        game.isotopesClicked++;
        
        let roll = Math.random();
        let floatText = "";
        let durMult = game.isotopeConfig.durationMult;

        if (roll < 0.1) {
            game.buffs.clickFrenzy = 777;
            floatText = `Click Frenzy! x777 Clicks for ${30 * durMult}s!`;
            setTimeout(() => { game.buffs.clickFrenzy = 1; updateUI(); }, 30000 * durMult);
        } else if (roll < 0.4) {
            game.buffs.frenzy = 5;
            floatText = `Frenzy! x5 Production for ${60 * durMult}s!`;
            setTimeout(() => { game.buffs.frenzy = 1; updateUI(); }, 60000 * durMult);
        } else {
            let maxReward = getBaseCpS() * 3600;
            let reward = Math.max(100, Math.min(game.moles * 0.15, maxReward)); // 15% of bank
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
        setTimeout(() => float.remove(), 3500);
        
        isotope.remove();
        updateEngineStats();
        updateUI();
        queueIsotope();
    };
    
    container.appendChild(isotope);
    setTimeout(() => { if (document.body.contains(isotope)) isotope.remove(); queueIsotope(); }, 13000 * game.isotopeConfig.lifespanMult);
}

function queueIsotope() {
    if(isotopeTimer) clearTimeout(isotopeTimer);
    // Spawns between 0.8x and 1.2x of the base time
    let variance = game.isotopeConfig.spawnTimeBase * 0.4 * (Math.random() - 0.5); 
    isotopeTimer = setTimeout(spawnGoldenIsotope, game.isotopeConfig.spawnTimeBase + variance);
}

// =========================================
// UI, TOOLTIPS, RENAMING
// =========================================
function renameLab() {
    let newName = prompt("Enter a new name for your laboratory:", game.labName);
    if (newName && newName.trim().length > 0) {
        game.labName = newName.trim().substring(0, 20); // max 20 chars
        document.getElementById('lab-title').innerText = game.labName;
    }
}

const tooltip = document.getElementById('tooltip');
function showTooltip(e, name, cost, desc) {
    tooltip.innerHTML = `<h4>${name}</h4>`;
    if(cost !== null) tooltip.innerHTML += `<div class="cost">${formatNumber(cost)} Moles</div>`;
    tooltip.innerHTML += `<div class="desc">${desc}</div>`;
    tooltip.classList.remove('hidden');
    
    // Position tooltip slightly offset from mouse
    let x = e.clientX + 15;
    let y = e.clientY + 15;
    if (x + 220 > window.innerWidth) x = e.clientX - 235; // Flip to left if near edge
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
}
function hideTooltip() {
    tooltip.classList.add('hidden');
}
window.addEventListener('mousemove', (e) => {
    if (!tooltip.classList.contains('hidden')) {
        let x = e.clientX + 15;
        let y = e.clientY + 15;
        if (x + 220 > window.innerWidth) x = e.clientX - 235;
        tooltip.style.left = `${x}px`;
        tooltip.style.top = `${y}px`;
    }
});

function renderStore() {
    const storeContainer = document.getElementById('store-container');
    storeContainer.innerHTML = '';
    game.buildings.forEach((b, index) => {
        let info = getPurchaseInfo(index);
        let isAffordable = game.moles >= info.cost && !(game.buyMode === -1 && game.moles < info.cost);
        
        let itemDiv = document.createElement('div');
        itemDiv.className = `store-item ${isAffordable ? 'affordable' : 'locked'}`;
        itemDiv.onclick = () => buyBuilding(index);
        
        // Tooltip
        itemDiv.onmouseover = (e) => showTooltip(e, b.name, info.cost, `Produces ${formatNumber(b.cps * getBuildingMult(b.id))} Moles/sec.<br>Buying ${info.amount}.`);
        itemDiv.onmouseleave = hideTooltip;

        itemDiv.innerHTML = `
            <div>
                <h3 style="color:#fff; margin:0 0 5px 0; text-shadow:0 0 5px #00ffcc;">${b.visual} ${b.name}</h3>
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

    // Render Purchased (Stats Menu)
    game.purchasedUpgrades.forEach(id => {
        let u = availableUpgrades.find(x => x.id === id);
        if(!u) return;
        let icon = document.createElement('div');
        icon.className = 'purchased-icon';
        icon.innerText = u.visual;
        
        icon.onmouseover = (e) => showTooltip(e, u.name, null, u.desc);
        icon.onmouseleave = hideTooltip;
        
        statsContainer.appendChild(icon);
    });

    // Render Available (Max 20 to prevent lag/clutter, cookie clicker style)
    let renderedCount = 0;
    availableUpgrades.forEach(u => {
        if (!game.purchasedUpgrades.includes(u.id) && u.req() && renderedCount < 25) {
            let isAffordable = game.moles >= u.cost;
            let upDiv = document.createElement('div');
            upDiv.className = `upgrade-icon ${isAffordable ? 'affordable' : 'locked'}`;
            upDiv.innerText = u.visual;
            upDiv.onclick = () => { hideTooltip(); buyUpgrade(u.id); };
            
            upDiv.onmouseover = (e) => showTooltip(e, u.name, u.cost, u.desc);
            upDiv.onmouseleave = hideTooltip;

            upgradeContainer.appendChild(upDiv);
            renderedCount++;
        }
    });
}

function updateUI() {
    document.getElementById('moles-count').innerText = formatNumber(game.moles);
    document.getElementById('cps-count').innerText = formatNumber(getTotalCpS());
    document.getElementById('lab-title').innerText = game.labName;
    
    // Stats Update
    document.getElementById('stat-total-moles').innerText = formatNumber(game.totalMolesEarned);
    document.getElementById('stat-clicks-moles').innerText = formatNumber(game.clickMolesEarned);
    document.getElementById('stat-isotopes').innerText = formatNumber(game.isotopesClicked);
    document.getElementById('stat-playtime').innerText = formatTime(game.playtime);
    
    // Buff Display
    const buffDiv = document.getElementById('buff-display');
    let texts = [];
    if (game.buffs.frenzy > 1) texts.push('FRENZY!');
    if (game.buffs.clickFrenzy > 1) texts.push('CLICK FRENZY!');
    if (game.buffs.gardenCpS > 1 || game.buffs.gardenClick > 1) texts.push('MATRIX BUFF!');
    
    if (texts.length > 0) {
        buffDiv.classList.remove('hidden');
        buffDiv.innerText = texts.join(' | ');
    } else {
        buffDiv.classList.add('hidden');
    }
    
    renderStore(); // Refresh colors
}

function toggleStats() {
    document.getElementById('settings-menu').classList.add('hidden');
    document.getElementById('minigame-menu').classList.add('hidden');
    document.getElementById('stats-menu').classList.toggle('hidden');
}

function toggleSettings() {
    document.getElementById('stats-menu').classList.add('hidden');
    document.getElementById('minigame-menu').classList.add('hidden');
    document.getElementById('settings-menu').classList.toggle('hidden');
}

function formatTime(secs) {
    let h = Math.floor(secs / 3600);
    let m = Math.floor((secs % 3600) / 60);
    let s = Math.floor(secs % 60);
    if(h>0) return `${h}h ${m}m ${s}s`;
    if(m>0) return `${m}m ${s}s`;
    return `${s}s`;
}

// =========================================
// VISUAL EFFECTS
// =========================================
function addOrbitVisual(emoji) {
    const orbitContainer = document.getElementById('orbit-container');
    const ring = document.createElement('div');
    ring.className = 'orbit-ring';
    const orbitDuration = 10 + Math.random() * 20; 
    const startAngle = Math.random() * 360;
    const distance = 250 + Math.random() * 80; 

    ring.style.animationDuration = `${orbitDuration}s`;
    ring.style.transform = `rotate(${startAngle}deg)`;

    const item = document.createElement('div');
    item.className = 'orbit-item';
    item.innerText = emoji; 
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
        area.appendChild(row);
    }
    
    // Hard cap visuals per row to prevent huge lag if max-buying millions
    if (row.childElementCount < 100) {
        let item = document.createElement('div');
        item.className = 'building-emoji';
        item.innerText = visual;
        item.style.transform = `rotate(${(Math.random() - 0.5) * 30}deg)`;
        row.appendChild(item);
        row.scrollLeft = row.scrollWidth;
    }
}

function rebuildVisuals() {
    document.getElementById('orbit-container').innerHTML = '';
    document.getElementById('building-display-area').innerHTML = '';
    game.buildings.forEach(b => {
        let renderCount = Math.min(b.owned, 100);
        for(let i=0; i<renderCount; i++) {
            if(b.id === 'pipette') addOrbitVisual(b.visual);
            else addCenterVisual(b.id, b.visual);
        }
    });
}

// =========================================
// SAVE & LOAD SYSTEM
// =========================================
function saveGame() {
    let saveObj = {
        labName: game.labName,
        moles: game.moles,
        totalMolesEarned: game.totalMolesEarned,
        clickMolesEarned: game.clickMolesEarned,
        isotopesClicked: game.isotopesClicked,
        playtime: game.playtime,
        purchasedUpgrades: game.purchasedUpgrades,
        buildings: game.buildings.map(b => ({ id: b.id, owned: b.owned })),
        garden: game.garden
    };
    localStorage.setItem('reactionClickerSave', JSON.stringify(saveObj));
    
    const float = document.createElement('div');
    float.className = 'floating-text';
    float.innerText = 'Game Saved!';
    float.style.left = '50%';
    float.style.top = '50%';
    document.body.appendChild(float);
    setTimeout(() => float.remove(), 1000);
}

function loadGame() {
    let savedStr = localStorage.getItem('reactionClickerSave');
    if (savedStr) {
        try {
            let saved = JSON.parse(savedStr);
            if(saved.labName) game.labName = saved.labName;
            if(saved.moles) game.moles = saved.moles;
            if(saved.totalMolesEarned) game.totalMolesEarned = saved.totalMolesEarned;
            if(saved.clickMolesEarned) game.clickMolesEarned = saved.clickMolesEarned;
            if(saved.isotopesClicked) game.isotopesClicked = saved.isotopesClicked;
            if(saved.playtime) game.playtime = saved.playtime;
            
            if(saved.purchasedUpgrades) game.purchasedUpgrades = saved.purchasedUpgrades;
            if(saved.garden) game.garden = saved.garden;
            
            if(saved.buildings) {
                saved.buildings.forEach(sb => {
                    let b = game.buildings.find(x => x.id === sb.id);
                    if (b) b.owned = sb.owned;
                });
            }
            updateEngineStats();
            rebuildVisuals();
            renderUpgrades();
            updateUI();
            
            if(game.garden.unlocked) document.getElementById('minigame-btn').classList.remove('hidden');
        } catch (e) {
            console.error("Save file corrupted.", e);
        }
    }
}

function wipeSave() {
    if (confirm("Are you sure you want to completely WIPE your save? This cannot be undone!")) {
        localStorage.removeItem('reactionClickerSave');
        location.reload();
    }
}

// Auto-save every 60 seconds
setInterval(saveGame, 60000);

// =========================================
// SPACE CANVAS SETUP
// =========================================
const canvas = document.getElementById('space-canvas');
const ctx = canvas.getContext('2d');
let stars = [], meteors = [];
const colors = ['rgba(0, 255, 204, 0.15)', 'rgba(102, 252, 241, 0.15)', 'rgba(255, 140, 0, 0.1)'];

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
            color: colors[Math.floor(Math.random() * colors.length)]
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

    if (Math.random() < 0.01) {
        meteors.push({
            x: Math.random() * canvas.width,
            y: -10,
            size: Math.random() * 2 + 1,
            speedX: (Math.random() - 0.5) * 1,
            speedY: Math.random() * 2 + 0.5
        });
    }

    meteors.forEach((m, i) => {
        ctx.fillStyle = '#00ffcc';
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

// =========================================
// INITIALIZATION & GAME LOOP
// =========================================
initUpgrades();
loadGame(); // Try to load first
queueIsotope(); // Start Golden Isotope timer

setTimeout(() => { resizeCanvas(); drawSpace(); }, 100); 

setInterval(() => {
    let now = Date.now();
    let delta = (now - lastTick) / 1000; // time since last tick in seconds
    lastTick = now;
    
    game.playtime += delta;
    
    // Earn CpS continuously (runs 10 times a second, so delta is roughly 0.1)
    let tickYield = getTotalCpS() * delta;
    game.moles += tickYield;
    game.totalMolesEarned += tickYield;
    
    updateUI();
}, 100);
