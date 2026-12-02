// Game State
let game = {
    moles: 0,
    totalMolesEarned: 0,
    clickPower: 1,
    costScalingMultiplier: 1.20,
    buildings: [
        { id: 'pipette', name: 'Auto-Pipette', baseCost: 50, cps: 0.1, owned: 0 },
        { id: 'interns', name: 'Caffeinated Interns', baseCost: 500, cps: 1, owned: 0 },
        { id: 'bunsen', name: 'Bunsen Array', baseCost: 7500, cps: 8, owned: 0 },
        { id: 'vat', name: 'Hydroponic Vat', baseCost: 100000, cps: 47, owned: 0 }
    ],
    upgrades: [
        // Click Upgrades
        { id: 'u1', name: 'Ergonomic Clicking', cost: 250, desc: 'Clicking is twice as efficient.', purchased: false, req: () => game.totalMolesEarned >= 100 },
        { id: 'u2', name: 'Ambidextrous Setup', cost: 2500, desc: 'Clicking is twice as efficient.', purchased: false, req: () => game.totalMolesEarned >= 1000 },
        // Building Upgrades
        { id: 'u3', name: 'Silicon Tips', cost: 500, desc: 'Auto-Pipettes are twice as efficient.', purchased: false, req: () => game.buildings[0].owned >= 1 },
        { id: 'u4', name: 'Espresso Machines', cost: 5000, desc: 'Caffeinated Interns are twice as efficient.', purchased: false, req: () => game.buildings[1].owned >= 1 }
    ]
};

// Core Click Function
function clickBlackHole() {
    game.moles += game.clickPower;
    game.totalMolesEarned += game.clickPower;
    updateUI();
}

function getBuildingCost(index) {
    let b = game.buildings[index];
    return Math.floor(b.baseCost * Math.pow(game.costScalingMultiplier, b.owned));
}

function getTotalCpS() {
    let total = 0;
    game.buildings.forEach(b => total += b.cps * b.owned);
    return total;
}

function buyBuilding(index) {
    let cost = getBuildingCost(index);
    if (game.moles >= cost) {
        game.moles -= cost;
        game.buildings[index].owned++;
        renderStore();
        renderUpgrades();
        updateUI();
    }
}

// Upgrade Logic
function buyUpgrade(index) {
    let u = game.upgrades[index];
    if (game.moles >= u.cost && !u.purchased) {
        game.moles -= u.cost;
        u.purchased = true;
        
        // Apply upgrade effects
        if (u.id === 'u1' || u.id === 'u2') game.clickPower *= 2;
        if (u.id === 'u3') game.buildings[0].cps *= 2;
        if (u.id === 'u4') game.buildings[1].cps *= 2;

        renderUpgrades(); // Remove purchased upgrade from list
        renderStore(); // Update store text in case building CpS changed
        updateUI();
    }
}

function formatNumber(num) {
    if (num < 1000) return Math.floor(num * 10) / 10;
    const suffixes = ["", "k", " Million", " Billion", " Trillion"];
    const suffixNum = Math.floor(("" + Math.floor(num)).length / 3);
    let shortValue = parseFloat((suffixNum != 0 ? (num / Math.pow(1000, suffixNum)) : num).toPrecision(3));
    if (shortValue % 1 != 0) shortValue = shortValue.toFixed(1);
    return shortValue + suffixes[suffixNum];
}

// Render Store UI
function renderStore() {
    const storeContainer = document.getElementById('store-container');
    storeContainer.innerHTML = '';
    
    game.buildings.forEach((b, index) => {
        let currentCost = getBuildingCost(index);
        let isAffordable = game.moles >= currentCost;
        
        let itemDiv = document.createElement('div');
        itemDiv.className = `store-item ${isAffordable ? 'affordable' : 'locked'}`;
        itemDiv.onclick = () => buyBuilding(index);

        itemDiv.innerHTML = `
            <div class="item-info">
                <h3>${b.name}</h3>
                <div class="item-cost">${formatNumber(currentCost)} Moles</div>
                <div class="item-cps">+${formatNumber(b.cps)} CpS</div>
            </div>
            <div class="item-count">${b.owned}</div>
        `;
        storeContainer.appendChild(itemDiv);
    });
}

// Render Upgrades UI
function renderUpgrades() {
    const upgradeContainer = document.getElementById('upgrade-container');
    upgradeContainer.innerHTML = '';

    game.upgrades.forEach((u, index) => {
        // Only show if not purchased AND requirement is met
        if (!u.purchased && u.req()) {
            let isAffordable = game.moles >= u.cost;
            let upDiv = document.createElement('div');
            upDiv.className = `upgrade-item ${isAffordable ? 'affordable' : 'locked'}`;
            upDiv.onclick = () => buyUpgrade(index);

            upDiv.innerHTML = `
                <div class="upgrade-info">
                    <h4>${u.name}</h4>
                    <div class="upgrade-desc">${u.desc}</div>
                </div>
                <div class="upgrade-cost">${formatNumber(u.cost)} Moles</div>
            `;
            upgradeContainer.appendChild(upDiv);
        }
    });
}

// Real-Time UI Updater
function updateUI() {
    document.getElementById('moles-count').innerText = formatNumber(game.moles);
    document.getElementById('total-moles-count').innerText = formatNumber(game.totalMolesEarned);
    document.getElementById('cps-count').innerText = formatNumber(getTotalCpS());
    
    // Update Store Affordability Visually
    const storeItems = document.querySelectorAll('.store-item');
    game.buildings.forEach((b, index) => {
        let cost = getBuildingCost(index);
        if (game.moles >= cost) {
            storeItems[index].classList.replace('locked', 'affordable');
        } else {
            storeItems[index].classList.replace('affordable', 'locked');
        }
    });

    // Update Upgrades Affordability Visually
    renderUpgrades(); // Re-running ensures new upgrades appear instantly when totalMolesEarned ticks up
}

// Game Tick Loop (10 times a second)
setInterval(() => {
    let tickYield = getTotalCpS() / 10;
    game.moles += tickYield;
    game.totalMolesEarned += tickYield;
    updateUI();
}, 100);

// Initialize
renderStore();
renderUpgrades();
updateUI();
