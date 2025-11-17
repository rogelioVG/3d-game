import * as THREE from 'three';

// Game state
const gameState = {
    started: false,
    gameOver: false,
    score: 0,
    health: 100,
    railPosition: 0, // Forward position on the rail
    railSpeed: 0.5,
    enemies: [],
    bullets: [],
    enemyBullets: [],
    lastEnemySpawn: 0,
    lastShot: 0,
    shotCooldown: 150, // milliseconds
    particles: []
};

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

// Camera setup - third person following ship
const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    10000
);

// Renderer setup
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// Create starfield
function createStarfield() {
    const starsGeometry = new THREE.BufferGeometry();
    const starsMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 2,
        sizeAttenuation: false
    });

    const starsVertices = [];
    for (let i = 0; i < 10000; i++) {
        const x = (Math.random() - 0.5) * 2000;
        const y = (Math.random() - 0.5) * 2000;
        const z = (Math.random() - 0.5) * 2000;
        starsVertices.push(x, y, z);
    }

    starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
    const stars = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(stars);
    return stars;
}

const starfield = createStarfield();

// Lighting
const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(0, 10, 5);
scene.add(directionalLight);

// Create player spaceship (Arwing-style)
function createSpaceship() {
    const shipGroup = new THREE.Group();

    // Main body
    const bodyGeometry = new THREE.ConeGeometry(0.3, 1.5, 8);
    const bodyMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x00aaff,
        emissive: 0x004488,
        metalness: 0.8,
        roughness: 0.2
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.rotation.x = Math.PI;
    body.position.y = 0.75;
    shipGroup.add(body);

    // Wings
    const wingGeometry = new THREE.BoxGeometry(0.1, 0.5, 1.2);
    const wingMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x0088ff,
        emissive: 0x002244,
        metalness: 0.8,
        roughness: 0.2
    });
    
    const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
    leftWing.position.set(-0.6, 0.3, 0);
    leftWing.rotation.z = -0.3;
    shipGroup.add(leftWing);

    const rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
    rightWing.position.set(0.6, 0.3, 0);
    rightWing.rotation.z = 0.3;
    shipGroup.add(rightWing);

    // Cockpit
    const cockpitGeometry = new THREE.SphereGeometry(0.25, 16, 16);
    const cockpitMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x88ccff,
        emissive: 0x224466,
        transparent: true,
        opacity: 0.7
    });
    const cockpit = new THREE.Mesh(cockpitGeometry, cockpitMaterial);
    cockpit.position.set(0, 1.2, 0);
    shipGroup.add(cockpit);

    // Engine glow
    const engineGeometry = new THREE.CylinderGeometry(0.15, 0.2, 0.3, 8);
    const engineMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xff6600,
        emissive: 0xff3300
    });
    const engine = new THREE.Mesh(engineGeometry, engineMaterial);
    engine.position.set(0, -0.1, 0);
    shipGroup.add(engine);

    shipGroup.castShadow = true;
    return shipGroup;
}

const playerShip = createSpaceship();
playerShip.position.set(0, 0, 0);
scene.add(playerShip);

// Player movement bounds
const playerBounds = {
    minX: -8,
    maxX: 8,
    minY: -4,
    maxY: 4
};

// Create enemy ship
function createEnemyShip(type = 'basic') {
    const enemyGroup = new THREE.Group();
    
    const bodyGeometry = new THREE.ConeGeometry(0.25, 1, 6);
    const bodyMaterial = new THREE.MeshStandardMaterial({ 
        color: type === 'basic' ? 0xff4444 : 0xff8844,
        emissive: type === 'basic' ? 0x440000 : 0x442200,
        metalness: 0.6,
        roughness: 0.4
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.rotation.x = Math.PI;
    body.position.y = 0.5;
    enemyGroup.add(body);

    // Wings
    const wingGeometry = new THREE.BoxGeometry(0.08, 0.3, 0.8);
    const wingMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xcc2222,
        emissive: 0x330000
    });
    
    const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
    leftWing.position.set(-0.4, 0.2, 0);
    leftWing.rotation.z = -0.2;
    enemyGroup.add(leftWing);

    const rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
    rightWing.position.set(0.4, 0.2, 0);
    rightWing.rotation.z = 0.2;
    enemyGroup.add(rightWing);

    enemyGroup.userData = {
        type: type,
        health: type === 'basic' ? 1 : 3,
        speed: type === 'basic' ? 0.3 : 0.2,
        lastShot: 0,
        shotCooldown: type === 'basic' ? 2000 : 1500
    };

    return enemyGroup;
}

// Create bullet
function createBullet(isPlayer = true) {
    const bulletGeometry = new THREE.SphereGeometry(0.1, 8, 8);
    const bulletMaterial = new THREE.MeshStandardMaterial({ 
        color: isPlayer ? 0x00ffff : 0xff0000,
        emissive: isPlayer ? 0x0088ff : 0xff0000
    });
    const bullet = new THREE.Mesh(bulletGeometry, bulletMaterial);
    bullet.userData = {
        isPlayer: isPlayer,
        speed: isPlayer ? 2 : 1.5
    };
    return bullet;
}

// Create explosion particles
function createExplosion(position) {
    const particleCount = 20;
    const particles = [];
    
    for (let i = 0; i < particleCount; i++) {
        const particleGeometry = new THREE.SphereGeometry(0.05, 4, 4);
        const particleMaterial = new THREE.MeshStandardMaterial({ 
            color: new THREE.Color().setHSL(Math.random(), 1, 0.5),
            emissive: new THREE.Color().setHSL(Math.random(), 1, 0.5)
        });
        const particle = new THREE.Mesh(particleGeometry, particleMaterial);
        particle.position.copy(position);
        particle.userData = {
            velocity: new THREE.Vector3(
                (Math.random() - 0.5) * 0.5,
                (Math.random() - 0.5) * 0.5,
                (Math.random() - 0.5) * 0.5
            ),
            life: 1.0
        };
        scene.add(particle);
        particles.push(particle);
    }
    
    return particles;
}

// Input handling
const keys = {};

window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    
    if (e.code === 'KeyR' && gameState.gameOver) {
        restartGame();
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

// Start game on click
renderer.domElement.addEventListener('click', () => {
    if (!gameState.started && !gameState.gameOver) {
        gameState.started = true;
        document.getElementById('startScreen').style.display = 'none';
    }
});

// Spawn enemies
function spawnEnemy() {
    const now = Date.now();
    if (now - gameState.lastEnemySpawn < 2000) return; // Spawn every 2 seconds
    
    const enemy = createEnemyShip(Math.random() > 0.7 ? 'advanced' : 'basic');
    
    // Spawn at random position ahead
    enemy.position.set(
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 10,
        gameState.railPosition + 50 + Math.random() * 30
    );
    
    scene.add(enemy);
    gameState.enemies.push(enemy);
    gameState.lastEnemySpawn = now;
}

// Player shooting
function playerShoot() {
    const now = Date.now();
    if (now - gameState.lastShot < gameState.shotCooldown) return;
    
    const bullet = createBullet(true);
    bullet.position.copy(playerShip.position);
    bullet.position.z += 1;
    scene.add(bullet);
    gameState.bullets.push(bullet);
    gameState.lastShot = now;
}

// Enemy shooting
function enemyShoot(enemy) {
    const now = Date.now();
    if (now - enemy.userData.lastShot < enemy.userData.shotCooldown) return;
    
    const bullet = createBullet(false);
    bullet.position.copy(enemy.position);
    bullet.position.z -= 0.5;
    scene.add(bullet);
    gameState.enemyBullets.push(bullet);
    enemy.userData.lastShot = now;
}

// Collision detection
function checkCollisions() {
    // Player bullets vs enemies
    for (let i = gameState.bullets.length - 1; i >= 0; i--) {
        const bullet = gameState.bullets[i];
        
        for (let j = gameState.enemies.length - 1; j >= 0; j--) {
            const enemy = gameState.enemies[j];
            const distance = bullet.position.distanceTo(enemy.position);
            
            if (distance < 1) {
                // Hit!
                enemy.userData.health--;
                
                // Remove bullet
                scene.remove(bullet);
                gameState.bullets.splice(i, 1);
                
                if (enemy.userData.health <= 0) {
                    // Enemy destroyed
                    const particles = createExplosion(enemy.position);
                    gameState.particles.push(...particles);
                    
                    scene.remove(enemy);
                    gameState.enemies.splice(j, 1);
                    gameState.score += enemy.userData.type === 'basic' ? 10 : 30;
                    updateHUD();
                }
                break;
            }
        }
    }
    
    // Enemy bullets vs player
    for (let i = gameState.enemyBullets.length - 1; i >= 0; i--) {
        const bullet = gameState.enemyBullets[i];
        const distance = bullet.position.distanceTo(playerShip.position);
        
        if (distance < 0.8) {
            // Player hit!
            gameState.health -= 10;
            updateHUD();
            
            const particles = createExplosion(bullet.position);
            gameState.particles.push(...particles);
            
            scene.remove(bullet);
            gameState.enemyBullets.splice(i, 1);
            
            if (gameState.health <= 0) {
                gameOver();
            }
        }
    }
    
    // Enemy vs player collision
    for (let i = gameState.enemies.length - 1; i >= 0; i--) {
        const enemy = gameState.enemies[i];
        const distance = enemy.position.distanceTo(playerShip.position);
        
        if (distance < 1.5) {
            // Collision!
            gameState.health -= 20;
            updateHUD();
            
            const particles = createExplosion(enemy.position);
            gameState.particles.push(...particles);
            
            scene.remove(enemy);
            gameState.enemies.splice(i, 1);
            
            if (gameState.health <= 0) {
                gameOver();
            }
        }
    }
}

// Update HUD
function updateHUD() {
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('health').textContent = Math.max(0, gameState.health);
    document.getElementById('enemies').textContent = gameState.enemies.length;
}

// Game over
function gameOver() {
    gameState.gameOver = true;
    gameState.started = false;
    document.getElementById('gameOver').style.display = 'block';
}

// Restart game
function restartGame() {
    // Clear enemies
    gameState.enemies.forEach(enemy => scene.remove(enemy));
    gameState.enemies = [];
    
    // Clear bullets
    gameState.bullets.forEach(bullet => scene.remove(bullet));
    gameState.bullets = [];
    gameState.enemyBullets.forEach(bullet => scene.remove(bullet));
    gameState.enemyBullets = [];
    
    // Clear particles
    gameState.particles.forEach(particle => scene.remove(particle));
    gameState.particles = [];
    
    // Reset state
    gameState.score = 0;
    gameState.health = 100;
    gameState.railPosition = 0;
    gameState.gameOver = false;
    gameState.started = false;
    
    // Reset player position
    playerShip.position.set(0, 0, 0);
    
    // Reset UI
    document.getElementById('gameOver').style.display = 'none';
    document.getElementById('startScreen').style.display = 'block';
    updateHUD();
}

// Update camera
function updateCamera() {
    // Third-person camera following the ship
    const cameraOffset = new THREE.Vector3(0, 3, 8);
    camera.position.copy(playerShip.position).add(cameraOffset);
    camera.lookAt(playerShip.position);
}

// Game loop
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    
    if (!gameState.started || gameState.gameOver) {
        renderer.render(scene, camera);
        return;
    }
    
    const delta = clock.getDelta();
    
    // Update rail position (forward movement)
    gameState.railPosition += gameState.railSpeed;
    
    // Player movement
    const moveSpeed = 0.3;
    if (keys['ArrowLeft'] || keys['KeyA']) {
        playerShip.position.x = Math.max(playerBounds.minX, playerShip.position.x - moveSpeed);
        playerShip.rotation.z = Math.min(0.3, playerShip.rotation.z + 0.05);
    } else if (keys['ArrowRight'] || keys['KeyD']) {
        playerShip.position.x = Math.min(playerBounds.maxX, playerShip.position.x + moveSpeed);
        playerShip.rotation.z = Math.max(-0.3, playerShip.rotation.z - 0.05);
    } else {
        playerShip.rotation.z *= 0.9; // Return to neutral
    }
    
    if (keys['ArrowUp'] || keys['KeyW']) {
        playerShip.position.y = Math.min(playerBounds.maxY, playerShip.position.y + moveSpeed);
    } else if (keys['ArrowDown'] || keys['KeyS']) {
        playerShip.position.y = Math.max(playerBounds.minY, playerShip.position.y - moveSpeed);
    }
    
    // Player shooting
    if (keys['Space']) {
        playerShoot();
    }
    
    // Update bullets
    for (let i = gameState.bullets.length - 1; i >= 0; i--) {
        const bullet = gameState.bullets[i];
        bullet.position.z += bullet.userData.speed;
        
        if (bullet.position.z > gameState.railPosition + 100) {
            scene.remove(bullet);
            gameState.bullets.splice(i, 1);
        }
    }
    
    // Update enemy bullets
    for (let i = gameState.enemyBullets.length - 1; i >= 0; i--) {
        const bullet = gameState.enemyBullets[i];
        bullet.position.z -= bullet.userData.speed;
        
        if (bullet.position.z < gameState.railPosition - 10) {
            scene.remove(bullet);
            gameState.enemyBullets.splice(i, 1);
        }
    }
    
    // Update enemies
    for (let i = gameState.enemies.length - 1; i >= 0; i--) {
        const enemy = gameState.enemies[i];
        
        // Move enemy towards player
        const direction = new THREE.Vector3();
        direction.subVectors(playerShip.position, enemy.position);
        direction.normalize();
        direction.multiplyScalar(enemy.userData.speed * delta);
        enemy.position.add(direction);
        
        // Enemy shooting
        if (enemy.position.z < gameState.railPosition + 30) {
            enemyShoot(enemy);
        }
        
        // Remove enemies that are too far behind
        if (enemy.position.z < gameState.railPosition - 20) {
            scene.remove(enemy);
            gameState.enemies.splice(i, 1);
        }
    }
    
    // Update particles
    for (let i = gameState.particles.length - 1; i >= 0; i--) {
        const particle = gameState.particles[i];
        particle.position.add(particle.userData.velocity);
        particle.userData.life -= delta * 2;
        particle.material.opacity = particle.userData.life;
        
        if (particle.userData.life <= 0) {
            scene.remove(particle);
            gameState.particles.splice(i, 1);
        }
    }
    
    // Spawn enemies
    spawnEnemy();
    
    // Check collisions
    checkCollisions();
    
    // Update starfield (move backwards to simulate forward movement)
    starfield.rotation.z += 0.0001;
    
    // Update camera
    updateCamera();
    
    // Render
    renderer.render(scene, camera);
}

// Handle window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Initialize HUD
updateHUD();

// Start game loop
animate();
