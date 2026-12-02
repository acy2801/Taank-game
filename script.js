// Game State
let game = {
    moles: 0,
    totalMolesEarned: 0,
    clickPower: 1,
    costScalingMultiplier: 1.20,
    buildings: [
        { id: 'pipette', name: 'Auto-Pipette', baseCost: 50, cps: 0.1, owned: 0, visual: '🧪' },
        { id: 'interns', name: 'Caffeinated Interns', baseCost: 500, cps: 1, owned: 0, visual: '☕' },
        { id: 'bunsen', name: 'Bunsen Array', baseCost: 7500, cps: 8, owned: 0, visual: '🔥' },
        { id: 'vat', name: 'Hydroponic Vat', baseCost: 100000, cps: 47, owned: 0, visual: '🦠' }
    ],
    upgrades: [
        // Click Upgrades
        { id: 'u1', name: 'Ergonomic Clicking', cost: 500, desc: 'Clicking is x2 efficient.', purchased: false, req: () => game.totalMolesEarned >= 100, visual: '🖱️' },
        { id: 'u2', name: 'Ambidextrous Setup', cost: 5000, desc: 'Clicking is x2 efficient.', purchased: false, req: () => game.totalMolesEarned >= 1000, visual: '🖱️' },
        // Building Upgrades (Costs ~10x base building cost, unlocks at 1 building)
        { id: 'u3', name: 'Silicon Tips', cost: 500, desc: 'Pipettes are x2 efficient.', purchased: false, req: () => game.buildings[0].owned >= 1, visual: '🧪' },
        { id: 'u4', name: 'Espresso Machines', cost: 5000, desc: 'Interns are x2 efficient.', purchased: false, req: () => game.buildings[1].owned >= 1, visual: '☕' },
        { id: 'u5', name: 'Plasma Blue Flame', cost: 75000, desc: 'Bunsens are x2 efficient.', purchased: false, req: () => game.buildings[2].owned >= 1, visual: '🔥' }
    ]
};

function getBuildingCost(index) {
    return Math.floor(game.buildings[index].baseCost * Math.pow(game.costScalingMultiplier, game.buildings[index].owned));
}

function getTotalCpS() {
    return game.buildings.reduce((total, b) => total + (b.cps * b.owned), 0);
}

// ---------------------------
// CORE INTERACTIONS
// ---------------------------
function clickBlackHole(event) {
    game.moles += game.clickPower;
    game.totalMolesEarned += game.clickPower;
    
    // Floating Text Creation
    if (event) {
        const float = document.createElement('div');
        float.className = 'floating-text';
        float.innerText = `+${formatNumber(game.clickPower)}`;
        // Offset slightly so it spawns right at the cursor
        float.style.left = `${event.clientX - 10}px`;
        float.style.top = `${event.clientY - 20}px`;
        document.body.appendChild(float);
        
        // Remove element after animation completes (1 second)
        setTimeout(() => float.remove(), 1000);
    }
    updateUI();
}

function buyBuilding(index) {
    let cost = getBuildingCost(index);
    if (game.moles >= cost) {
        game.moles -= cost;
        game.buildings[index].owned++;
        addOrbitVisual(game.buildings[index].visual);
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
        
        // Apply logic
        if (u.id === 'u1' || u.id === 'u2') game.clickPower *= 2;
        if (u.id === 'u3') game.buildings[0].cps *= 2;
        if (u.id === 'u4') game.buildings[1].cps *= 2;
        if (u.id === 'u5') game.buildings[2].cps *= 2;
        
        renderUpgrades();
        renderStore();
        updateUI();
    }
}

// ---------------------------
// GOLDEN ISOTOPE (Test Spawn)
// ---------------------------
function spawnGoldenIsotope() {
    const container = document.getElementById('center-panel');
    const isotope = document.createElement('div');
    isotope.className = 'golden-isotope';
    isotope.innerText = '✨'; // Visual placeholder for the Isotope
    
    // Spawn within safe bounds of the center panel
    const maxX = container.clientWidth - 60;
    const maxY = container.clientHeight - 60;
    isotope.style.left = `${Math.max(20, Math.random() * maxX)}px`;
    isotope.style.top = `${Math.max(100, Math.random() * maxY)}px`; // Keep it below settings bar
    
    isotope.onclick = function(e) {
        // Stop click from bleeding through to canvas
        e.stopPropagation(); 
        
        // Reward: 15 minutes of CpS OR a chunk based on click power (whichever is higher)
        let reward = Math.max(game.clickPower * 100, getTotalCpS() * 60 * 15);
        if (reward === 0) reward = 500; // Base failsafe if CpS and Click Power are 0
        
        game.moles += reward;
        game.totalMolesEarned += reward;
        
        // Golden Floating Text
        const float = document.createElement('div');
        float.className = 'floating-text golden-text';
        float.innerText = `+${formatNumber(reward)}`;
        float.style.left = `${e.clientX}px`;
        float.style.top = `${e.clientY}px`;
        document.body.appendChild(float);
        setTimeout(() => float.remove(), 1000);
        
        isotope.remove();
        updateUI();
    };
    
    container.appendChild(isotope);
    
    // Despawn after 13 seconds if not clicked
    setTimeout(() => {
        if (document.body.contains(isotope)) isotope.remove();
    }, 13000);
}

// TEMPORARY: Spawn Golden Isotope every 15 seconds for testing
setInterval(spawnGoldenIsotope, 15000);


// ---------------------------
// UI & RENDERING
// ---------------------------
function formatNumber(num) {
    if (num < 1000) return Math.floor(num * 10) / 10;
    const suffixes = ["", "k", " Million", " Billion", " Trillion"];
    const suffixNum = Math.floor(("" + Math.floor(num)).length / 3);
    let shortValue = parseFloat((suffixNum != 0 ? (num / Math.pow(1000, suffixNum)) : num).toPrecision(3));
    if (shortValue % 1 != 0) shortValue = shortValue.toFixed(1);
    return shortValue + suffixes[suffixNum];
}

function renderStore() {
    const storeContainer = document.getElementById('store-container');
    storeContainer.innerHTML = '';
    game.buildings.forEach((b, index) => {
        let cost = getBuildingCost(index);
        let isAffordable = game.moles >= cost;
        let itemDiv = document.createElement('div');
        itemDiv.className = `store-item ${isAffordable ? 'affordable' : 'locked'}`;
        itemDiv.onclick = () => buyBuilding(index);
        itemDiv.innerHTML = `
            <div>
                <h3 style="color:#fff;">${b.name}</h3>
                <div style="color:#ff5722; font-weight:bold;">${formatNumber(cost)} Moles</div>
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
            // Add to Stats Bar if purchased
            let icon = document.createElement('div');
            icon.className = 'purchased-icon';
            icon.title = `${u.name}\n${u.desc}`;
            icon.innerText = u.visual;
            statsContainer.appendChild(icon);
        } else if (u.req()) {
            // Show in Shop if requirements met and not purchased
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
    
    document.querySelectorAll('.store-item').forEach((item, index) => {
        if (game.moles >= getBuildingCost(index)) item.classList.replace('locked', 'affordable');
        else item.classList.replace('affordable', 'locked');
    });
    renderUpgrades();
}

function toggleSettings() {
    const menu = document.getElementById('settings-menu');
    menu.classList.toggle('hidden');
}

function toggleStats() {
    const menu = document.getElementById('stats-menu');
    // Close settings if it's open to prevent overlap
    document.getElementById('settings-menu').classList.add('hidden');
    menu.classList.toggle('hidden');
}

// Update the existing toggleSettings to close stats if open
function toggleSettings() {
    const menu = document.getElementById('settings-menu');
    document.getElementById('stats-menu').classList.add('hidden');
    menu.classList.toggle('hidden');
}


// ---------------------------
// VISUAL EFFECTS (Orbits & Space)
// ---------------------------
function addOrbitVisual(emojiOrImage) {
    const orbitContainer = document.getElementById('orbit-container');
    const ring = document.createElement('div');
    ring.className = 'orbit-ring';
    
    const orbitDuration = 10 + Math.random() * 20; 
    const startAngle = Math.random() * 360;
    const distance = 160 + Math.random() * 60; 

    ring.style.animationDuration = `${orbitDuration}s`;
    ring.style.transform = `rotate(${startAngle}deg)`;

    const item = document.createElement('div');
    item.className = 'orbit-item';
    item.innerText = emojiOrImage; 
    item.style.transform = `translate(${distance}px, 0) rotate(-${startAngle}deg)`;

    ring.appendChild(item);
    orbitContainer.appendChild(ring);
}

const canvas = document.getElementById('space-canvas');
const ctx = canvas.getContext('2d');
let stars = [], meteors = [];
const colors = ['rgba(255, 204, 0, 0.1)', 'rgba(255, 51, 51, 0.1)', 'rgba(51, 153, 255, 0.1)', 'rgba(255, 153, 51, 0.1)', 'rgba(255, 102, 204, 0.1)'];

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
        ctx.beginPath();
        if(s.r > 1) {
            let gradient = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 40);
            gradient.addColorStop(0, s.galaxyColor);
            gradient.addColorStop(1, 'transparent');
            ctx.fillStyle = gradient;
            ctx.arc(s.x, s.y, 40, 0, Math.PI*2);
            ctx.fill();
        }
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
