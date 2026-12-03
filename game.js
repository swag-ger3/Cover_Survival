
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menu = document.getElementById("menu");
const gameScreen = document.getElementById("gameScreen");
const gameOverScreen = document.getElementById("gameOver");

const healthDisplay = document.getElementById("health");
const scoreDisplay = document.getElementById("score");
const waveDisplay = document.getElementById("wave");
const finalScoreDisplay = document.getElementById("finalScore");

let width, height;
let running = false;
let lastTime = 0;

let player;
let zombies = [];
let bullets = [];
let score = 0;
let wave = 1;
let spawnTimer = 0;
let keys = {};
let mouse = { x: 0, y: 0 };
let shooting = false;

function resizeCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// Joueur
function createPlayer() {
    return {
        x: width / 2,
        y: height / 2,
        radius: 16,
        speed: 220,
        health: 100,
        angle: 0,
        cooldown: 0
    };
}

// Contrôles clavier
window.addEventListener("keydown", event => {
    keys[event.key.toLowerCase()] = true;
});

window.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});

// Contrôles souris
canvas.addEventListener("mousemove", event => {
    const rect = canvas.getBoundingClientRect();

    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
});

canvas.addEventListener("mousedown", event => {
    if (event.button === 0) shooting = true;
});

window.addEventListener("mouseup", () => {
    shooting = false;
});

// Création des zombies
function spawnZombie() {
    const side = Math.floor(Math.random() * 4);

    let x, y;

    if (side === 0) {
        x = Math.random() * width;
        y = -30;
    } else if (side === 1) {
        x = width + 30;
        y = Math.random() * height;
    } else if (side === 2) {
        x = Math.random() * width;
        y = height + 30;
    } else {
        x = -30;
        y = Math.random() * height;
    }

    zombies.push({
        x,
        y,
        radius: 15,
        speed: 45 + wave * 4,
        health: 2,
        walkTime: Math.random() * Math.PI * 2,
        damageTimer: 0
    });
}

// Tir du joueur
function shoot() {
    const angle = player.angle;
    const speed = 550;

    bullets.push({
        x: player.x + Math.cos(angle) * 22,
        y: player.y + Math.sin(angle) * 22,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 5,
        life: 1.2
    });
}

// Mise à jour du jeu
function update(dt) {
    if (!running) return;

    // Déplacement
    let dx = 0;
    let dy = 0;

    if (keys["z"] || keys["w"] || keys["arrowup"]) dy--;
    if (keys["s"] || keys["arrowdown"]) dy++;
    if (keys["q"] || keys["a"] || keys["arrowleft"]) dx--;
    if (keys["d"] || keys["arrowright"]) dx++;

    const length = Math.hypot(dx, dy);

    if (length > 0) {
        dx /= length;
        dy /= length;
    }

    player.x += dx * player.speed * dt;
    player.y += dy * player.speed * dt;

    // Limites de l'arène
    player.x = Math.max(player.radius, Math.min(width - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(height - player.radius, player.y));

    // Direction du joueur
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    // Tir automatique
    player.cooldown -= dt;

    if (shooting && player.cooldown <= 0) {
        shoot();
        player.cooldown = 0.22;
    }

    // Apparition des zombies
    spawnTimer -= dt;

    if (spawnTimer <= 0) {
        spawnZombie();
        spawnTimer = Math.max(0.25, 1.2 - wave * 0.05);
    }

    // Déplacement des zombies
    for (const zombie of zombies) {
        zombie.walkTime += dt * 8;
        
        const angle = Math.atan2(
            player.y - zombie.y,
            player.x - zombie.x
        );

        zombie.x += Math.cos(angle) * zombie.speed * dt;
        zombie.y += Math.sin(angle) * zombie.speed * dt;

        // Collision avec le joueur
        const distance = Math.hypot(
            player.x - zombie.x,
            player.y - zombie.y
        );

        zombie.damageTimer -= dt;

        if (distance < player.radius + zombie.radius) {
            if (zombie.damageTimer <= 0) {
                player.health -= 10;
                zombie.damageTimer = 0.7;
            }
        }
    }

    // Déplacement des balles
    for (const bullet of bullets) {
        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;
        bullet.life -= dt;
    }

    // Collision entre balles et zombies
    for (const bullet of bullets) {
        for (const zombie of zombies) {
            if (zombie.health <= 0) continue;

            const distance = Math.hypot(
                bullet.x - zombie.x,
                bullet.y - zombie.y
            );

            if (distance < bullet.radius + zombie.radius) {
                zombie.health--;
                bullet.life = 0;

                if (zombie.health <= 0) {
                    score += 10;
                }

                break;
            }
        }
    }

    // Nettoyage
    zombies = zombies.filter(zombie => zombie.health > 0);

    bullets = bullets.filter(bullet =>
        bullet.life > 0 &&
        bullet.x > -20 &&
        bullet.x < width + 20 &&
        bullet.y > -20 &&
        bullet.y < height + 20
    );

    // Progression des vagues
    wave = Math.floor(score / 100) + 1;

    // Interface
    healthDisplay.textContent = Math.max(0, player.health);
    scoreDisplay.textContent = score;
    waveDisplay.textContent = wave;

    if (player.health <= 0) {
        endGame();
    }
}

// Dessin
function draw() {
    ctx.clearRect(0, 0, width, height);

    // Sol
    ctx.fillStyle = "#202920";
    ctx.fillRect(0, 0, width, height);

    // Grille
    ctx.strokeStyle = "#2b382b";
    ctx.lineWidth = 1;

    for (let x = 0; x < width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
    }

    for (let y = 0; y < height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
    }

    // Joueur
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    ctx.fillStyle = "#b7ff76";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();

    // Arme
    ctx.fillStyle = "#444";
    ctx.fillRect(5, -5, 25, 10);

    ctx.restore();

    // Zombies
    // Zombies améliorés
for (const zombie of zombies) {

    ctx.save();
    ctx.translate(zombie.x, zombie.y);

    // Ombre
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.ellipse(2, 8, 15, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bras
    ctx.strokeStyle = "#547d37";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(-7, -2);
    ctx.lineTo(-17, 5);
    ctx.moveTo(7, -2);
    ctx.lineTo(17, 5);
    ctx.stroke();

    // Corps
    ctx.fillStyle = "#526c42";
    ctx.beginPath();
    ctx.ellipse(0, 2, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tête
    ctx.fillStyle = "#91a85b";
    ctx.beginPath();
    ctx.arc(0, -12, 9, 0, Math.PI * 2);
    ctx.fill();

    // Yeux
    ctx.fillStyle = "#d92727";
    ctx.beginPath();
    ctx.arc(-3, -14, 2, 0, Math.PI * 2);
    ctx.arc(3, -14, 2, 0, Math.PI * 2);
    ctx.fill();

    // Bouche
    ctx.strokeStyle = "#29251d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.lineTo(4, -7);
    ctx.stroke();

    ctx.restore();
}

    // Balles
    ctx.fillStyle = "#ffe66d";

    for (const bullet of bullets) {
        ctx.beginPath();
        ctx.arc(
            bullet.x,
            bullet.y,
            bullet.radius,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }
}

// Boucle du jeu
function gameLoop(timestamp) {
    if (!running) return;

    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

// Démarrer une partie
function startGame() {
    resizeCanvas();

    player = createPlayer();
    zombies = [];
    bullets = [];

    score = 0;
    wave = 1;
    spawnTimer = 0;

    keys = {};
    shooting = false;

    menu.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");

    running = true;
    lastTime = performance.now();

    requestAnimationFrame(gameLoop);
}

// Fin de partie
function endGame() {
    running = false;

    finalScoreDisplay.textContent = score;

    gameScreen.classList.add("hidden");
    gameOverScreen.classList.remove("hidden");
}

document.getElementById("startButton").addEventListener("click", startGame);
document.getElementById("restartButton").addEventListener("click", startGame);
