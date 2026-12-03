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
    particlesEnabled: true,
    buffs: {
        frenzyTime: 0,
        clickFrenzyTime: 0,
        gardenCpS: 1,
        gardenClick: 1
    },
    isotopeConfig: {
        spawnTimeBase: 300000,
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
        plots: [null, null, null, null, null, null, null, null, null]
    }
};

let availableUpgrades = [];
let isotopeTimer = null;
let lastTick = Date.now();

// =========================================
// NUMBER FORMATTING (Fixed Million+ Scaling)
// =========================================
function formatNumber(num, allowDecimalUnderMillion = false) {
    if (!isFinite(num) || isNaN(num)) return "0";
    if (num < 1000000) {
        if (allowDecimalUnderMillion && num > 0 && num < 100) {
            return num.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        }
        return Math.floor(num).toLocaleString('en-US');
    }

    const suffixes = [
        "", " Thousand", " Million", " Billion", " Trillion",
        " Quadrillion", " Quintillion", " Sextillion", " Septillion",
        " Octillion", " Nonillion", " Decillion", " Undecillion",
        " Duodecillion", " Tredecillion", " Quattuordecillion", " Quindecillion"
    ];

    const tier = Math.floor((Math.log10(num) + 1e-12) / 3);
    if (tier >= suffixes.length) return num.toExponential(3);

    const scaled = num / Math.pow(1000, tier);
    return scaled.toFixed(3) + suffixes[tier];
}

// =========================================
// PROCEDURAL UPGRADE GENERATOR (Up to Tredecillion+)
// =========================================
function initUpgrades() {
    availableUpgrades = [];

    // Clicking Upgrades (Scaling all the way to Tredecillion)
    const clickReqs = [100, 1000, 10000, 1e5, 1e6, 1e8, 1e10, 1e13, 1e16, 1e20, 1e24, 1e28, 1e33, 1e38];
    const clickCosts = [500, 5000, 50000, 5e5, 5e6, 5e8, 5e10, 5e13, 5e16, 5e20, 5e24, 5e28, 5e33, 5e38];
    clickReqs.forEach((req, i) => {
        availableUpgrades.push({
            id: `click_t${i}`,
            name: `Catalytic Clicks ${i + 1}`,
            cost: clickCosts[i],
            desc: "Clicking is <strong>twice</strong> as efficient.",
            visual: '🖱️',
            type: 'click',
            req: () => game.totalMolesEarned >= req
        });
    });

    // Special Golden Isotope Upgrades
    availableUpgrades.push({
        id: 'iso_time1',
        name: 'Isotope Tracker',
        cost: 1e6,
        desc: 'Golden Isotopes spawn <strong>20% faster</strong>.',
        visual: '✨',
        type: 'iso_time',
        req: () => game.isotopesClicked >= 1
    });
    availableUpgrades.push({
        id: 'iso_time2',
        name: 'Isotope Magnet',
        cost: 1e8,
        desc: 'Golden Isotopes spawn <strong>30% faster</strong>.',
        visual: '🧲',
        type: 'iso_time',
        req: () => game.isotopesClicked >= 8
    });
    availableUpgrades.push({
        id: 'iso_time3',
        name: 'Isotope Accelerator',
        cost: 1e11,
        desc: 'Golden Isotopes spawn <strong>50% faster</strong> (~55s average).',
        visual: '💫',
        type: 'iso_time',
        req: () => game.isotopesClicked >= 20
    });
    availableUpgrades.push({
        id: 'iso_dur',
        name: 'Stable Half-Life',
        cost: 5e9,
        desc: 'Frenzy and Click Frenzy effects last <strong>twice as long</strong>.',
        visual: '⏳',
        type: 'iso_dur',
        req: () => game.isotopesClicked >= 5
    });
    availableUpgrades.push({
        id: 'iso_life',
        name: 'Luminescent Decay',
        cost: 5e7,
        desc: 'Golden Isotopes stay on screen <strong>twice as long</strong>.',
        visual: '👁️',
        type: 'iso_life',
        req: () => game.isotopesClicked >= 2
    });

    // Procedural Building Upgrades (Doubles CpS per tier, scaling past Tredecillion)
    const buildThresholds = [1, 5, 10, 25, 50, 100, 150, 200, 250, 300, 400, 500];
    const costMults = [10, 50, 250, 2500, 50000, 2.5e6, 2.5e8, 5e10, 1e13, 5e15, 1e19, 1e24];

    game.buildings.forEach((b, bIdx) => {
        buildThresholds.forEach((amount, tIdx) => {
            availableUpgrades.push({
                id: `${b.id}_t${tIdx}`,
                name: `${b.name} Mastery ${tIdx + 1}`,
                cost: b.baseCost * costMults[tIdx],
                desc: `${b.name}s are <strong>twice</strong> as efficient.`,
                visual: b.visual,
                type: 'building',
                req: () => game.buildings[bIdx].owned >= amount
            });
        });
    });

    // Sort upgrades from cheapest to most expensive like Cookie Clicker
    availableUpgrades.sort((a, b) => a.cost - b.cost);
}

// =========================================
// MATH, BUFF MULTIPLIERS & COST LOGIC
// =========================================
function getBuildingMult(id) {
    let mult = 1;
    game.purchasedUpgrades.forEach(upId => {
        if (upId.startsWith(id + '_t')) mult *= 2;
    });
    return mult;
}

function getFrenzyMult() {
    return game.buffs.frenzyTime > 0 ? 5 : 1;
}

function getClickFrenzyMult() {
    return game.buffs.clickFrenzyTime > 0 ? 777 : 1;
}

function updateEngineStats() {
    let cPower = 1;
    game.purchasedUpgrades.forEach(upId => {
        if (upId.startsWith('click_t')) cPower *= 2;
    });
    game.clickPower = cPower;

    let spawnBase = 300000;
    if (game.purchasedUpgrades.includes('iso_time1')) spawnBase *= 0.8;
    if (game.purchasedUpgrades.includes('iso_time2')) spawnBase *= 0.7;
    if (game.purchasedUpgrades.includes('iso_time3')) spawnBase *= 0.5;
    game.isotopeConfig.spawnTimeBase = spawnBase;
    game.isotopeConfig.durationMult = game.purchasedUpgrades.includes('iso_dur') ? 2 : 1;
    game.isotopeConfig.lifespanMult = game.purchasedUpgrades.includes('iso_life') ? 2 : 1;

    if (game.buildings[2].owned >= 1 && !game.garden.unlocked) {
        game.garden.unlocked = true;
        rebuildVisuals();
    }
}

function getBaseCpS() {
    return game.buildings.reduce((total, b) => total + (b.cps * b.owned * getBuildingMult(b.id)), 0);
}

function getTotalCpS() {
    return getBaseCpS() * getFrenzyMult() * game.buffs.gardenCpS;
}

function setBuyMode(mode) {
    game.buyMode = mode;
    document.querySelectorAll('.buy-btn').forEach(btn => btn.classList.remove('active'));
    if (mode === 1) document.getElementById('buy-1').classList.add('active');
    if (mode === 10) document.getElementById('buy-10').classList.add('active');
    if (mode === 100) document.getElementById('buy-100').classList.add('active');
    if (mode === -1) document.getElementById('buy-max').classList.add('active');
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
// TOOLTIP ENGINE (Cookie Clicker Style)
// =========================================
const tooltip = document.getElementById('tooltip');

function showTooltip(e, name, cost, desc) {
    tooltip.innerHTML = `
        <div class="tt-name">${name}</div>
        ${cost !== null ? `<div class="tt-cost">${formatNumber(cost)} Moles</div>` : ''}
        <div class="tt-desc">${desc}</div>
    `;
    tooltip.classList.remove('hidden');
    if (e && e.clientX !== undefined) moveTooltip(e);
}

function hideTooltip() {
    tooltip.classList.add('hidden');
}

function moveTooltip(e) {
    if (tooltip.classList.contains('hidden')) return;
    let x = e.clientX + 18;
    let y = e.clientY + 18;
    if (x + 260 > window.innerWidth) x = e.clientX - 270;
    if (y + 120 > window.innerHeight) y = e.clientY - 125;
    tooltip.style.left = `${Math.max(10, x)}px`;
    tooltip.style.top = `${Math.max(10, y)}px`;
}
window.addEventListener('mousemove', moveTooltip);

// =========================================
// CORE INTERACTIONS
// =========================================
function clickBlackHole(event) {
    if (event && event.cancelable) event.preventDefault();

    let clickYield = game.clickPower * getClickFrenzyMult() * game.buffs.gardenClick;
    game.moles += clickYield;
    game.totalMolesEarned += clickYield;
    game.clickMolesEarned += clickYield;

    if (event) {
        spawnFloatingText(`+${formatNumber(clickYield)}`, event.clientX - 10, event.clientY - 20, false);
    }
    renderUpgrades();
    updateUI();
}

function spawnFloatingText(text, x, y, isGolden = false) {
    const float = document.createElement('div');
    float.className = isGolden ? 'floating-text golden-text' : 'floating-text';
    float.innerText = text;
    float.style.left = `${Math.max(10, Math.min(window.innerWidth - 220, x))}px`;
    float.style.top = `${Math.max(10, y)}px`;
    document.body.appendChild(float);
    setTimeout(() => float.remove(), isGolden ? 3200 : 1100);
}

function buyBuilding(index) {
    let info = getPurchaseInfo(index);
    let b = game.buildings[index];

    if (game.moles >= info.cost && info.amount > 0) {
        game.moles -= info.cost;

        let visualsToAdd = Math.min(info.amount, 50);
        for (let i = 0; i < visualsToAdd; i++) {
            if (b.id === 'pipette') addOrbitVisual(b.visual);
            else addCenterVisual(b.id, b.visual);
        }

        b.owned += info.amount;
        updateEngineStats();
        hideTooltip();
        renderStore();
        renderUpgrades();
        updateUI();
    }
}

function buyUpgrade(id) {
    let u = availableUpgrades.find(x => x.id === id);
    if (!u) return;
    if (game.moles >= u.cost && !game.purchasedUpgrades.includes(id)) {
        game.moles -= u.cost;
        game.purchasedUpgrades.push(id);

        updateEngineStats();
        hideTooltip();
        renderUpgrades();
        renderStore();
        updateUI();
    }
}

// =========================================
// MINIGAME: REACTION MATRIX (Bunsen Array)
// =========================================
const SEEDS = {
    oxidation: {
        name: "Oxidation",
        costMult: 10,
        ticksToMature: 6,
        lifespan: 15,
        visual: "💨",
        effectDesc: "+5% CpS",
        apply: () => { game.buffs.gardenCpS += 0.05; }
    },
    catalyst: {
        name: "Catalyst",
        costMult: 50,
        ticksToMature: 3,
        lifespan: 10,
        visual: "⚡",
        effectDesc: "+20% Click Power",
        apply: () => { game.buffs.gardenClick += 0.20; }
    },
    synthesis: {
        name: "Polymer Synthesis",
        costMult: 200,
        ticksToMature: 12,
        lifespan: 30,
        visual: "🧪",
        effectDesc: "+15% CpS",
        apply: () => { game.buffs.gardenCpS += 0.15; }
    },
    fusion: {
        name: "Cold Fusion",
        costMult: 600,
        ticksToMature: 18,
        lifespan: 40,
        visual: "⚛️",
        effectDesc: "+30% CpS & +15% Click",
        apply: () => { game.buffs.gardenCpS += 0.30; game.buffs.gardenClick += 0.15; }
    }
};
let selectedSeed = 'oxidation';

function toggleMinigame() {
    const menu = document.getElementById('minigame-menu');
    const wasHidden = menu.classList.contains('hidden');
    closeAllOverlays();
    if (wasHidden) {
        menu.classList.remove('hidden');
        renderGarden();
    }
}

function selectSeed(id) {
    selectedSeed = id;
    renderGardenUI();
}

function plantSeed(index) {
    let cost = Math.max(100, getBaseCpS() * SEEDS[selectedSeed].costMult);
    if (game.moles >= cost && !game.garden.plots[index]) {
        game.moles -= cost;
        game.garden.plots[index] = { id: selectedSeed, age: 0 };
        renderGarden();
        updateUI();
    }
}

function harvestPlant(index) {
    game.garden.plots[index] = null;
    hideTooltip();
    recalcGardenBuffs();
    renderGarden();
}

function tickGarden() {
    if (!game.garden.unlocked) return;
    let changed = false;
    for (let i = 0; i < 9; i++) {
        let p = game.garden.plots[i];
        if (p) {
            p.age++;
            let s = SEEDS[p.id];
            if (p.age > s.lifespan) {
                game.garden.plots[i] = null;
                changed = true;
            } else if (p.age === s.ticksToMature) {
                changed = true;
            }
        }
    }
    if (changed) {
        recalcGardenBuffs();
        if (!document.getElementById('minigame-menu').classList.contains('hidden')) {
            renderGarden();
        }
    }
}
setInterval(tickGarden, 10000);

function recalcGardenBuffs() {
    game.buffs.gardenCpS = 1;
    game.buffs.gardenClick = 1;
    game.garden.plots.forEach(p => {
        if (p && p.age >= SEEDS[p.id].ticksToMature) SEEDS[p.id].apply();
    });

    let parts = [];
    if (game.buffs.gardenCpS > 1) parts.push(`+${Math.round((game.buffs.gardenCpS - 1) * 100)}% CpS`);
    if (game.buffs.gardenClick > 1) parts.push(`+${Math.round((game.buffs.gardenClick - 1) * 100)}% Clicks`);
    document.getElementById('garden-buffs').innerText = `Active Matrix Buff: ${parts.length > 0 ? parts.join(' | ') : 'None'}`;
}

function renderGardenUI() {
    const sel = document.getElementById('seed-selector');
    sel.innerHTML = '';
    Object.keys(SEEDS).forEach(k => {
        let cost = Math.max(100, getBaseCpS() * SEEDS[k].costMult);
        let btn = document.createElement('div');
        btn.id = `seed-${k}`;
        btn.className = `seed-btn ${selectedSeed === k ? 'active' : ''} ${game.moles >= cost ? 'affordable' : ''}`;
        btn.innerText = `${SEEDS[k].visual} ${SEEDS[k].name}`;

        btn.onclick = () => selectSeed(k);
        btn.onmouseenter = (e) => showTooltip(e, SEEDS[k].name, cost, `${SEEDS[k].effectDesc}<br>Matures: ${SEEDS[k].ticksToMature * 10}s | Decays: ${SEEDS[k].lifespan * 10}s`);
        btn.onmouseleave = hideTooltip;
        sel.appendChild(btn);
    });
}

function renderGarden() {
    const grid = document.getElementById('garden-grid');
    grid.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        let p = game.garden.plots[i];
        let plotDiv = document.createElement('div');
        plotDiv.className = 'garden-plot';

        if (p) {
            let s = SEEDS[p.id];
            let isMature = p.age >= s.ticksToMature;
            if (isMature) plotDiv.classList.add('mature');
            plotDiv.innerHTML = `
                <div class="plant-emoji" style="opacity: ${isMature ? 1 : 0.5}">${s.visual}</div>
                <div class="progress-bar" style="width: ${Math.min(100, (p.age / s.ticksToMature) * 100)}%"></div>
            `;

            plotDiv.onclick = () => harvestPlant(i);
            plotDiv.onmouseenter = (e) => showTooltip(
                e,
                s.name,
                null,
                isMature
                    ? `Mature! Granting <strong>${s.effectDesc}</strong>.<br>Click to clear chamber.`
                    : `Reacting... (${p.age}/${s.ticksToMature} ticks).<br>Click to clear chamber.`
            );
            plotDiv.onmouseleave = hideTooltip;
        } else {
            plotDiv.onclick = () => plantSeed(i);
            plotDiv.onmouseenter = (e) => {
                let cost = Math.max(100, getBaseCpS() * SEEDS[selectedSeed].costMult);
                showTooltip(e, "Empty Reaction Chamber", cost, `Click to synthesize <strong>${SEEDS[selectedSeed].name}</strong>.`);
            };
            plotDiv.onmouseleave = hideTooltip;
        }
        grid.appendChild(plotDiv);
    }
    renderGardenUI();
}

// =========================================
// GOLDEN ISOTOPES, STACKING FRENZIES & NAPALM STORM
// =========================================
function triggerNapalmStorm() {
    let spawned = 0;
    const totalStormIsotopes = 30;
    const stormInterval = setInterval(() => {
        spawnStormIsotope();
        spawned++;
        if (spawned >= totalStormIsotopes) {
            clearInterval(stormInterval);
        }
    }, 250);
}

function spawnStormIsotope() {
    const container = document.getElementById('center-panel');
    const isotope = document.createElement('div');
    isotope.className = 'golden-isotope storm-isotope';
    isotope.innerText = '☄️';

    const maxX = Math.max(60, container.clientWidth - 65);
    const maxY = Math.max(120, container.clientHeight - 75);
    isotope.style.left = `${Math.max(15, Math.random() * maxX)}px`;
    isotope.style.top = `${Math.max(65, Math.random() * maxY)}px`;

    isotope.onpointerdown = function(e) {
        e.stopPropagation();
        game.isotopesClicked++;

        let reward = Math.max(25, getBaseCpS() * 60);
        game.moles += reward;
        game.totalMolesEarned += reward;

        spawnFloatingText(`+${formatNumber(reward)}`, e.clientX - 20, e.clientY - 20, true);
        isotope.remove();
        renderUpgrades();
        updateUI();
    };

    container.appendChild(isotope);
    setTimeout(() => {
        if (document.body.contains(isotope)) isotope.remove();
    }, 4500);
}

function spawnGoldenIsotope() {
    const container = document.getElementById('center-panel');
    const isotope = document.createElement('div');
    isotope.className = 'golden-isotope';
    isotope.innerText = '✨';

    const maxX = Math.max(60, container.clientWidth - 75);
    const maxY = Math.max(120, container.clientHeight - 85);
    isotope.style.left = `${Math.max(20, Math.random() * maxX)}px`;
    isotope.style.top = `${Math.max(70, Math.random() * maxY)}px`;

    isotope.onpointerdown = function(e) {
        e.stopPropagation();
        game.isotopesClicked++;

        let roll = Math.random();
        let floatText = "";
        let durMult = game.isotopeConfig.durationMult;

        if (roll < 0.02) {
            // 2% Chance: Napalm Storm
            floatText = "☄️ NAPALM STORM! Isotopes Everywhere!";
            triggerNapalmStorm();
        } else if (roll < 0.12) {
            // 10% Chance: Click Frenzy (Stacks duration!)
            let addedSec = 30 * durMult;
            game.buffs.clickFrenzyTime += addedSec;
            floatText = `Click Frenzy! x777 Clicks (+${addedSec}s)!`;
        } else if (roll < 0.42) {
            // 30% Chance: Frenzy (Stacks duration!)
            let addedSec = 60 * durMult;
            game.buffs.frenzyTime += addedSec;
            floatText = `Frenzy! x5 Production (+${addedSec}s)!`;
        } else {
            // 58% Chance: Lucky
            let maxReward = Math.max(500, getBaseCpS() * 3600);
            let reward = Math.max(100, Math.min(game.moles * 0.15, maxReward));
            game.moles += reward;
            game.totalMolesEarned += reward;
            floatText = `Lucky! +${formatNumber(reward)} Moles!`;
        }

        spawnFloatingText(floatText, e.clientX - 60, e.clientY - 25, true);

        isotope.remove();
        updateEngineStats();
        renderUpgrades();
        updateUI();
        queueIsotope();
    };

    container.appendChild(isotope);
    setTimeout(() => {
        if (document.body.contains(isotope)) {
            isotope.remove();
            queueIsotope();
        }
    }, 13000 * game.isotopeConfig.lifespanMult);
}

function queueIsotope() {
    if (isotopeTimer) clearTimeout(isotopeTimer);
    let variance = game.isotopeConfig.spawnTimeBase * 0.4 * (Math.random() - 0.5);
    isotopeTimer = setTimeout(spawnGoldenIsotope, game.isotopeConfig.spawnTimeBase + variance);
}

// =========================================
// UI, STORE & REAL-TIME UPDATES
// =========================================
function renameLab() {
    let newName = prompt("Enter a new name for your laboratory:", game.labName);
    if (newName && newName.trim().length > 0) {
        game.labName = newName.trim().substring(0, 22);
        document.getElementById('lab-title').innerText = game.labName;
        document.getElementById('settings-lab-name').innerText = game.labName;
    }
}

function renderStore() {
    const storeContainer = document.getElementById('store-container');
    storeContainer.innerHTML = '';

    game.buildings.forEach((b, index) => {
        let info = getPurchaseInfo(index);
        let isAffordable = game.moles >= info.cost;

        let itemDiv = document.createElement('div');
        itemDiv.id = `store-item-${index}`;
        itemDiv.className = `store-item ${isAffordable ? 'affordable' : 'locked'}`;
        itemDiv.onclick = () => buyBuilding(index);

        itemDiv.onmouseenter = (e) => {
            let latestInfo = getPurchaseInfo(index);
            let eachCpS = b.cps * getBuildingMult(b.id) * getFrenzyMult() * game.buffs.gardenCpS;
            showTooltip(
                e,
                `${b.visual} ${b.name}`,
                latestInfo.cost,
                `Each produces <strong>${formatNumber(eachCpS, true)}</strong> Moles/sec.<br>Owned: ${b.owned} | Buying: <strong>${latestInfo.amount}</strong>`
            );
        };
        itemDiv.onmouseleave = hideTooltip;

        itemDiv.innerHTML = `
            <div>
                <h3 style="color:#fff; margin:0 0 4px 0; text-shadow:0 0 5px #00ffcc;">
                    ${b.visual} ${b.name} <span id="store-amt-${index}" style="font-size:0.8rem; color:#888;">(+${info.amount})</span>
                </h3>
                <div id="store-cost-${index}" style="color:#ff7043; font-weight:bold;">${formatNumber(info.cost)} Moles</div>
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

    // Render Purchased Upgrades in Stats Overlay
    game.purchasedUpgrades.forEach(id => {
        let u = availableUpgrades.find(x => x.id === id);
        if (!u) return;
        let icon = document.createElement('div');
        icon.className = 'purchased-icon';
        icon.innerText = u.visual;
        icon.onmouseenter = (e) => showTooltip(e, u.name, null, u.desc);
        icon.onmouseleave = hideTooltip;
        statsContainer.appendChild(icon);
    });

    document.getElementById('stat-upgrade-count').innerText = game.purchasedUpgrades.length;
    document.getElementById('stat-upgrade-total').innerText = availableUpgrades.length;

    // Render Available Upgrades as 46x46 Icon Grid (up to 24 visible)
    let renderedCount = 0;
    availableUpgrades.forEach(u => {
        if (!game.purchasedUpgrades.includes(u.id) && u.req() && renderedCount < 24) {
            let isAffordable = game.moles >= u.cost;
            let upDiv = document.createElement('div');
            upDiv.id = `upgrade-${u.id}`;
            upDiv.className = `upgrade-icon ${isAffordable ? 'affordable' : 'locked'}`;
            upDiv.innerText = u.visual;
            upDiv.onclick = () => buyUpgrade(u.id);

            upDiv.onmouseenter = (e) => showTooltip(e, u.name, u.cost, u.desc);
            upDiv.onmouseleave = hideTooltip;

            upgradeContainer.appendChild(upDiv);
            renderedCount++;
        }
    });
}

function updateAvailability() {
    // Live update Store affordability and Max mode costs
    game.buildings.forEach((b, index) => {
        let info = getPurchaseInfo(index);
        let isAffordable = game.moles >= info.cost;
        let el = document.getElementById(`store-item-${index}`);
        if (el) {
            if (isAffordable) {
                el.classList.add('affordable');
                el.classList.remove('locked');
            } else {
                el.classList.remove('affordable');
                el.classList.add('locked');
            }
            if (game.buyMode === -1) {
                let amtEl = document.getElementById(`store-amt-${index}`);
                let costEl = document.getElementById(`store-cost-${index}`);
                if (amtEl) amtEl.innerText = `(+${info.amount})`;
                if (costEl) costEl.innerText = `${formatNumber(info.cost)} Moles`;
            }
        }
    });

    // Live update Upgrade icons affordability
    let needsRerender = false;
    let visibleCount = document.getElementById('upgrade-container').children.length;

    availableUpgrades.forEach(u => {
        if (game.purchasedUpgrades.includes(u.id)) return;
        let el = document.getElementById(`upgrade-${u.id}`);
        if (el) {
            if (game.moles >= u.cost) {
                el.classList.add('affordable');
                el.classList.remove('locked');
            } else {
                el.classList.remove('affordable');
                el.classList.add('locked');
            }
        } else if (u.req() && visibleCount < 24) {
            needsRerender = true;
        }
    });

    if (needsRerender) {
        renderUpgrades();
    }
}

function updateUI() {
    document.getElementById('moles-count').innerText = formatNumber(game.moles);
    document.getElementById('cps-count').innerText = formatNumber(getTotalCpS(), true);
    document.getElementById('lab-title').innerText = game.labName;
    document.getElementById('settings-lab-name').innerText = game.labName;

    // Stats Overlay Values
    document.getElementById('stat-bank-moles').innerText = formatNumber(game.moles);
    document.getElementById('stat-total-moles').innerText = formatNumber(game.totalMolesEarned);
    document.getElementById('stat-clicks-moles').innerText = formatNumber(game.clickMolesEarned);
    document.getElementById('stat-click-power').innerText = formatNumber(game.clickPower * getClickFrenzyMult() * game.buffs.gardenClick);
    document.getElementById('stat-isotopes').innerText = formatNumber(game.isotopesClicked);
    document.getElementById('stat-playtime').innerText = formatTime(game.playtime);

    let globalMult = getFrenzyMult() * game.buffs.gardenCpS;
    let clickMult = game.clickPower * getClickFrenzyMult() * game.buffs.gardenClick;
    document.getElementById('stat-global-mult').innerText = `${globalMult.toFixed(2)}x`;
    document.getElementById('stat-click-mult').innerText = `${formatNumber(clickMult)}x`;
    document.getElementById('stat-iso-interval').innerText = formatTime(game.isotopeConfig.spawnTimeBase / 1000);

    // Buff Display with Stacking Timers & Combos
    const buffDiv = document.getElementById('buff-display');
    let buffTexts = [];
    if (game.buffs.frenzyTime > 0) {
        buffTexts.push(`🔥 FRENZY x5 (${Math.ceil(game.buffs.frenzyTime)}s)`);
    }
    if (game.buffs.clickFrenzyTime > 0) {
        buffTexts.push(`⚡ CLICK FRENZY x777 (${Math.ceil(game.buffs.clickFrenzyTime)}s)`);
    }
    if (game.buffs.gardenCpS > 1 || game.buffs.gardenClick > 1) {
        buffTexts.push(`🧪 MATRIX BUFF`);
    }

    if (buffTexts.length > 0) {
        buffDiv.classList.remove('hidden');
        buffDiv.innerText = buffTexts.join(' | ');
    } else {
        buffDiv.classList.add('hidden');
    }

    updateAvailability();
}

function closeAllOverlays() {
    document.getElementById('settings-menu').classList.add('hidden');
    document.getElementById('stats-menu').classList.add('hidden');
    document.getElementById('minigame-menu').classList.add('hidden');
    document.getElementById('nav-settings-btn').classList.remove('active-tab');
    document.getElementById('nav-stats-btn').classList.remove('active-tab');
    hideTooltip();
}

function toggleStats() {
    const menu = document.getElementById('stats-menu');
    const wasHidden = menu.classList.contains('hidden');
    closeAllOverlays();
    if (wasHidden) {
        menu.classList.remove('hidden');
        document.getElementById('nav-stats-btn').classList.add('active-tab');
    }
}

function toggleSettings() {
    const menu = document.getElementById('settings-menu');
    const wasHidden = menu.classList.contains('hidden');
    closeAllOverlays();
    if (wasHidden) {
        menu.classList.remove('hidden');
        document.getElementById('nav-settings-btn').classList.add('active-tab');
    }
}

function toggleParticles() {
    game.particlesEnabled = !game.particlesEnabled;
    document.getElementById('toggle-particles-btn').innerText = game.particlesEnabled ? "Enabled" : "Disabled";
}

function formatTime(secs) {
    let h = Math.floor(secs / 3600);
    let m = Math.floor((secs % 3600) / 60);
    let s = Math.floor(secs % 60);
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
}

// =========================================
// VISUAL EFFECTS & MINIGAME ROW BUTTON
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

        // Cookie Clicker Style Minigame Button directly inside the Bunsen Array row
        if (id === 'bunsen') {
            const mgBtn = document.createElement('button');
            mgBtn.className = 'row-minigame-btn';
            mgBtn.innerText = '🔥 Reaction Matrix';
            mgBtn.onclick = (e) => {
                e.stopPropagation();
                toggleMinigame();
            };
            row.appendChild(mgBtn);
        }

        area.appendChild(row);
    }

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
        for (let i = 0; i < renderCount; i++) {
            if (b.id === 'pipette') addOrbitVisual(b.visual);
            else addCenterVisual(b.id, b.visual);
        }
    });
}

// =========================================
// SAVE, LOAD, EXPORT & IMPORT SYSTEM
// =========================================
function getSavePayload() {
    return {
        labName: game.labName,
        moles: game.moles,
        totalMolesEarned: game.totalMolesEarned,
        clickMolesEarned: game.clickMolesEarned,
        isotopesClicked: game.isotopesClicked,
        playtime: game.playtime,
        particlesEnabled: game.particlesEnabled,
        purchasedUpgrades: game.purchasedUpgrades,
        buildings: game.buildings.map(b => ({ id: b.id, owned: b.owned })),
        garden: game.garden
    };
}

function saveGame() {
    localStorage.setItem('reactionClickerSave', JSON.stringify(getSavePayload()));
    spawnFloatingText('Game Saved!', window.innerWidth * 0.5 - 50, window.innerHeight * 0.45, false);
}

function applySaveData(saved) {
    if (saved.labName) game.labName = saved.labName;
    if (typeof saved.moles === 'number') game.moles = saved.moles;
    if (typeof saved.totalMolesEarned === 'number') game.totalMolesEarned = saved.totalMolesEarned;
    if (typeof saved.clickMolesEarned === 'number') game.clickMolesEarned = saved.clickMolesEarned;
    if (typeof saved.isotopesClicked === 'number') game.isotopesClicked = saved.isotopesClicked;
    if (typeof saved.playtime === 'number') game.playtime = saved.playtime;
    if (typeof saved.particlesEnabled === 'boolean') {
        game.particlesEnabled = saved.particlesEnabled;
        document.getElementById('toggle-particles-btn').innerText = game.particlesEnabled ? "Enabled" : "Disabled";
    }
    if (Array.isArray(saved.purchasedUpgrades)) game.purchasedUpgrades = saved.purchasedUpgrades;
    if (saved.garden) game.garden = saved.garden;
    if (Array.isArray(saved.buildings)) {
        saved.buildings.forEach(sb => {
            let b = game.buildings.find(x => x.id === sb.id);
            if (b) b.owned = sb.owned;
        });
    }
    updateEngineStats();
    recalcGardenBuffs();
    rebuildVisuals();
    renderStore();
    renderUpgrades();
    updateUI();
}

function loadGame(notify = false) {
    let savedStr = localStorage.getItem('reactionClickerSave');
    if (savedStr) {
        try {
            let saved = JSON.parse(savedStr);
            applySaveData(saved);
            if (notify) {
                spawnFloatingText('Save Loaded!', window.innerWidth * 0.5 - 50, window.innerHeight * 0.45, false);
            }
        } catch (e) {
            console.error("Save file corrupted.", e);
        }
    }
}

function exportSave() {
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(getSavePayload()))));
    prompt("Copy your save code below:", encoded);
}

function importSave() {
    const code = prompt("Paste your exported save code below:");
    if (!code) return;
    try {
        const decoded = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
        applySaveData(decoded);
        saveGame();
        spawnFloatingText('Save Imported!', window.innerWidth * 0.5 - 60, window.innerHeight * 0.45, true);
    } catch (e) {
        alert("Invalid save code.");
    }
}

function wipeSave() {
    if (confirm("Are you sure you want to completely WIPE your save? This cannot be undone!")) {
        localStorage.removeItem('reactionClickerSave');
        location.reload();
    }
}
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
    stars = [];
    meteors = [];
    for (let i = 0; i < 150; i++) {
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
    if (game.particlesEnabled) {
        stars.forEach(s => {
            ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
            s.alpha += (Math.random() - 0.5) * 0.05;
            if (s.alpha < 0) s.alpha = 0;
            if (s.alpha > 1) s.alpha = 1;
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
            ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
            ctx.fill();
            m.x += m.speedX;
            m.y += m.speedY;
            if (m.y > canvas.height) meteors.splice(i, 1);
        });
    }
    requestAnimationFrame(drawSpace);
}
window.addEventListener('resize', resizeCanvas);

// =========================================
// INITIALIZATION & GAME LOOP
// =========================================
initUpgrades();
loadGame(false);
renderStore();
renderUpgrades();
updateUI();
queueIsotope();
setTimeout(() => { resizeCanvas(); drawSpace(); }, 100);

setInterval(() => {
    let now = Date.now();
    let delta = (now - lastTick) / 1000;
    lastTick = now;
    game.playtime += delta;

    // Decrement active buff timers smoothly
    if (game.buffs.frenzyTime > 0) {
        game.buffs.frenzyTime = Math.max(0, game.buffs.frenzyTime - delta);
    }
    if (game.buffs.clickFrenzyTime > 0) {
        game.buffs.clickFrenzyTime = Math.max(0, game.buffs.clickFrenzyTime - delta);
    }

    let tickYield = getTotalCpS() * delta;
    game.moles += tickYield;
    game.totalMolesEarned += tickYield;
    updateUI();
}, 100);
