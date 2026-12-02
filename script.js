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
        { id: 'u1', name: 'Ergonomic Clicking', cost: 250, desc: 'Clicking is x2 efficient.', purchased: false, req: () => game.totalMolesEarned >= 100 },
        { id: 'u3', name: 'Silicon Tips', cost: 500, desc: 'Pipettes are x2 efficient.', purchased: false, req: () => game.buildings[0].owned >= 1 }
    ]
};

// Core Math
function getBuildingCost(index) {
    return Math.floor(game.buildings[index].baseCost * Math.pow(game.costScalingMultiplier, game.buildings[index].owned));
}
function getTotalCpS() {
    return game.buildings.reduce((total, b) => total + (b.cps * b.owned), 0);
}

// Interactions
function clickBlackHole() {
    game.moles += game.clickPower;
    game.totalMolesEarned += game.clickPower;
    updateUI();
}

function buyBuilding(index) {
    let cost = getBuildingCost(index);
    if (game.moles >= cost) {
        game.moles -= cost;
        game.buildings[index].owned++;
        addOrbitVisual(game.buildings[index].visual); // Spawn Visual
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
        if (u.id === 'u1') game.clickPower *= 2;
        if (u.id === 'u3') game.buildings[0].cps *= 2;
        renderUpgrades();
        renderStore();
        updateUI();
    }
}

// Orbiting Visuals Logic
function addOrbitVisual(emojiOrImage) {
    const orbitContainer = document.getElementById('orbit-container');
    const ring = document.createElement('div');
    ring.className = 'orbit-ring';
    
    // Randomize orbit properties so they don't overlap perfectly
    const orbitDuration = 10 + Math.random() * 20; // 10s to 30s
    const startAngle = Math.random() * 360;
    const distance = 160 + Math.random() * 60; // Distance from center

    ring.style.animationDuration = `${orbitDuration}s`;
    ring.style.transform = `rotate(${startAngle}deg)`;

    const item = document.createElement('div');
    item.className = 'orbit-item';
    item.innerText = emojiOrImage; // Replace innerText with an <img> tag later
    item.style.transform = `translate(${distance}px, 0) rotate(-${startAngle}deg)`; // Counter-rotate to stay upright (optional)

    ring.appendChild(item);
    orbitContainer.appendChild(ring);
}

// Format & UI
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
    upgradeContainer.innerHTML = '';
    game.upgrades.forEach((u, index) => {
        if (!u.purchased && u.req()) {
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

// Background Canvas Logic (Stars, Galaxies, Meteors)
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
    
    // Draw Stars & Faint Galaxies
    stars.forEach(s => {
        ctx.beginPath();
        // Faint galaxy glow around some stars
        if(s.r > 1) {
            let gradient = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 40);
            gradient.addColorStop(0, s.galaxyColor);
            gradient.addColorStop(1, 'transparent');
            ctx.fillStyle = gradient;
            ctx.arc(s.x, s.y, 40, 0, Math.PI*2);
            ctx.fill();
        }
        // Sharp star
        ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
        ctx.fill();
        
        s.alpha += (Math.random() - 0.5) * 0.05; // Twinkle
        if(s.alpha < 0) s.alpha = 0;
        if(s.alpha > 1) s.alpha = 1;
    });

    // Spawn Meteors/Asteroids slowly
    if (Math.random() < 0.005) {
        meteors.push({
            x: Math.random() * canvas.width,
            y: -10,
            size: Math.random() * 3 + 1,
            speedX: (Math.random() - 0.5) * 0.5,
            speedY: Math.random() * 1 + 0.2
        });
    }

    // Draw and move meteors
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
setTimeout(() => { resizeCanvas(); drawSpace(); }, 100); // Init after layout

// Game Loop
setInterval(() => {
    let tickYield = getTotalCpS() / 10;
    game.moles += tickYield;
    game.totalMolesEarned += tickYield;
    updateUI();
}, 100);

renderStore();
renderUpgrades();
updateUI();
