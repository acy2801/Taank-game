// Game State
let game = {
    moles: 0,
    totalMolesEarned: 0,
    clickPower: 1,
    costScalingMultiplier: 1.20, // Increased from 1.15 to dramatically slow down progression
    buildings: [
        // Base costs significantly increased for a 1-month grind
        { id: 'pipette', name: 'Auto-Pipette', baseCost: 50, cps: 0.1, owned: 0 },
        { id: 'interns', name: 'Caffeinated Interns', baseCost: 500, cps: 1, owned: 0 },
        { id: 'bunsen', name: 'Bunsen Array', baseCost: 7500, cps: 8, owned: 0 },
        { id: 'vat', name: 'Hydroponic Vat', baseCost: 100000, cps: 47, owned: 0 },
        { id: 'exchange', name: 'Isotope Exchange', baseCost: 1500000, cps: 260, owned: 0 },
        { id: 'altar', name: 'Alchemical Altar', baseCost: 20000000, cps: 1400, owned: 0 },
        { id: 'tower', name: 'Titration Tower', baseCost: 350000000, cps: 7800, owned: 0 },
        { id: 'centrifuge', name: 'Hyper-Centrifuge', baseCost: 5000000000, cps: 44000, owned: 0 },
        { id: 'foundry', name: 'Transmutation Foundry', baseCost: 85000000000, cps: 260000, owned: 0 },
        { id: 'collider', name: 'Particle Collider', baseCost: 1500000000000, cps: 1600000, owned: 0 }
        // Remaining Tiers 11-16 can be added as arrays expand in development
    ]
};

// Core Click Function
function clickBlackHole() {
    game.moles += game.clickPower;
    game.totalMolesEarned += game.clickPower;
    updateUI();
}

// Calculate Current Building Cost
function getBuildingCost(index) {
    let b = game.buildings[index];
    return Math.floor(b.baseCost * Math.pow(game.costScalingMultiplier, b.owned));
}

// Calculate Total CpS
function getTotalCpS() {
    let total = 0;
    game.buildings.forEach(b => {
        total += b.cps * b.owned;
    });
    return total;
}

// Buy Building Function
function buyBuilding(index) {
    let cost = getBuildingCost(index);
    if (game.moles >= cost) {
        game.moles -= cost;
        game.buildings[index].owned++;
        renderStore(); // Re-render to update costs and counts
        updateUI();
    }
}

// Format Large Numbers
function formatNumber(num) {
    if (num < 1000) return Math.floor(num * 10) / 10;
    const suffixes = ["", "k", " Million", " Billion", " Trillion", " Quadrillion"];
    const suffixNum = Math.floor(("" + Math.floor(num)).length / 3);
    let shortValue = parseFloat((suffixNum != 0 ? (num / Math.pow(1000, suffixNum)) : num).toPrecision(3));
    if (shortValue % 1 != 0) { shortValue = shortValue.toFixed(1); }
    return shortValue + suffixes[suffixNum];
}

// Initialize and Render Store
function renderStore() {
    const storeContainer = document.getElementById('store-container');
    storeContainer.innerHTML = ''; // Clear current store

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

// Update UI Text
function updateUI() {
    document.getElementById('moles-count').innerText = formatNumber(game.moles);
    document.getElementById('cps-count').innerText = formatNumber(getTotalCpS());
    
    // Efficiently update store affordability colors without re-rendering everything
    const storeItems = document.querySelectorAll('.store-item');
    game.buildings.forEach((b, index) => {
        let cost = getBuildingCost(index);
        if (game.moles >= cost) {
            storeItems[index].classList.remove('locked');
            storeItems[index].classList.add('affordable');
        } else {
            storeItems[index].classList.add('locked');
            storeItems[index].classList.remove('affordable');
        }
    });
}

// Game Loop (Runs 10 times a second for smooth generation)
setInterval(() => {
    let cps = getTotalCpS();
    let tickYield = cps / 10;
    game.moles += tickYield;
    game.totalMolesEarned += tickYield;
    updateUI();
}, 100);

// Initial Load
renderStore();
updateUI();
