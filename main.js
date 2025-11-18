import * as THREE from 'three';

// Game state
const gameState = {
    player: {
        position: new THREE.Vector3(0, 2, 0),
        velocity: new THREE.Vector3(0, 0, 0),
        speed: 0.1,
        jumpForce: 0.4,
        onGround: false,
        rotation: 0
    },
    camera: {
        distance: 8,
        height: 4,
        rotationY: 0,
        rotationX: 0.3
    },
    keys: {},
    gravity: -0.015,
    pointerLocked: false
};

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 30, 150);

// Camera setup
const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

// Renderer setup
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(10, 20, 10);
directionalLight.castShadow = true;
directionalLight.shadow.camera.left = -60;
directionalLight.shadow.camera.right = 60;
directionalLight.shadow.camera.top = 60;
directionalLight.shadow.camera.bottom = -60;
directionalLight.shadow.mapSize.width = 2048;
directionalLight.shadow.mapSize.height = 2048;
scene.add(directionalLight);

// Infinite ground - using a plane that extends infinitely
const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x4a7c59,
    roughness: 0.8
});
const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(10000, 10000),
    groundMaterial
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0;
ground.receiveShadow = true;
scene.add(ground);

// Platforms system - Procedurally generates platforms as player explores infinite floor
const platforms = [];
const generatedChunks = new Set(); // Track which chunks have been generated
const CHUNK_SIZE = 20; // Size of each chunk
const GENERATION_RADIUS = 3; // Generate chunks within this radius of player
const CLEANUP_DISTANCE = 60; // Remove platforms beyond this distance
const PLATFORMS_PER_CHUNK = 3; // Number of platforms per chunk

// Simple seeded random number generator for consistent procedural generation
function seededRandom(seed) {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
}

function hash(x, z) {
    return `${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`;
}

function createPlatform(x, y, z, width, height, depth, color = 0x8b4513) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
    const platform = new THREE.Mesh(geometry, material);
    platform.position.set(x, y, z);
    platform.castShadow = true;
    platform.receiveShadow = true;
    scene.add(platform);
    platforms.push({
        mesh: platform,
        bounds: {
            minX: x - width / 2,
            maxX: x + width / 2,
            minY: y - height / 2,
            maxY: y + height / 2,
            minZ: z - depth / 2,
            maxZ: z + depth / 2
        }
    });
    return platform;
}

function generateChunk(chunkX, chunkZ) {
    const chunkKey = hash(chunkX * CHUNK_SIZE, chunkZ * CHUNK_SIZE);
    if (generatedChunks.has(chunkKey)) {
        return; // Already generated
    }
    generatedChunks.add(chunkKey);

    const baseX = chunkX * CHUNK_SIZE;
    const baseZ = chunkZ * CHUNK_SIZE;
    
    // Use chunk coordinates as seed for consistent generation
    const seed = chunkX * 73856093 + chunkZ * 19349663;
    
    for (let i = 0; i < PLATFORMS_PER_CHUNK; i++) {
        const platformSeed = seed + i * 83492791;
        
        // Random position within chunk
        const x = baseX + (seededRandom(platformSeed) - 0.5) * CHUNK_SIZE;
        const z = baseZ + (seededRandom(platformSeed + 1) - 0.5) * CHUNK_SIZE;
        
        // Random height (1 to 4 units)
        const y = 1 + seededRandom(platformSeed + 2) * 3;
        
        // Random size
        const width = 3 + seededRandom(platformSeed + 3) * 4;
        const depth = 3 + seededRandom(platformSeed + 4) * 4;
        const height = 0.5;
        
        // Random color variation
        const colorVariation = seededRandom(platformSeed + 5);
        const color = colorVariation < 0.5 ? 0x8b4513 : 0xa0522d;
        
        createPlatform(x, y, z, width, height, depth, color);
    }
}

function updateProceduralGeneration() {
    const playerX = gameState.player.position.x;
    const playerZ = gameState.player.position.z;
    
    // Generate chunks around player as they explore the infinite floor
    const playerChunkX = Math.floor(playerX / CHUNK_SIZE);
    const playerChunkZ = Math.floor(playerZ / CHUNK_SIZE);
    
    for (let dx = -GENERATION_RADIUS; dx <= GENERATION_RADIUS; dx++) {
        for (let dz = -GENERATION_RADIUS; dz <= GENERATION_RADIUS; dz++) {
            const chunkX = playerChunkX + dx;
            const chunkZ = playerChunkZ + dz;
            generateChunk(chunkX, chunkZ);
        }
    }
    
    // Clean up platforms that are too far away (but protect the ground)
    const cleanupDistanceSq = CLEANUP_DISTANCE * CLEANUP_DISTANCE;
    for (let i = platforms.length - 1; i >= 0; i--) {
        const platform = platforms[i];
        
        // Skip ground platform - it should never be removed (it's the infinite floor)
        if (platform.mesh === ground) continue;
        
        const dx = platform.mesh.position.x - playerX;
        const dz = platform.mesh.position.z - playerZ;
        const distanceSq = dx * dx + dz * dz;
        
        if (distanceSq > cleanupDistanceSq) {
            // Remove chunk from generated set so it can be regenerated if player returns
            const chunkX = Math.floor(platform.mesh.position.x / CHUNK_SIZE);
            const chunkZ = Math.floor(platform.mesh.position.z / CHUNK_SIZE);
            const chunkKey = hash(chunkX * CHUNK_SIZE, chunkZ * CHUNK_SIZE);
            generatedChunks.delete(chunkKey);
            
            // Clean up mesh resources
            scene.remove(platform.mesh);
            platform.mesh.geometry.dispose();
            platform.mesh.material.dispose();
            platforms.splice(i, 1);
        }
    }
}

// Add ground as a platform for collision detection
platforms.push({
    mesh: ground,
    bounds: {
        minX: -5000,
        maxX: 5000,
        minY: -1,
        maxY: 0,
        minZ: -5000,
        maxZ: 5000
    }
});

// Generate initial platforms around starting position
updateProceduralGeneration();

// Player
const playerGeometry = new THREE.CapsuleGeometry(0.5, 1, 8, 16);
const playerMaterial = new THREE.MeshStandardMaterial({ color: 0xff6b6b });
const player = new THREE.Mesh(playerGeometry, playerMaterial);
player.castShadow = true;
scene.add(player);

// Player direction indicator
const indicatorGeometry = new THREE.ConeGeometry(0.3, 0.6, 8);
const indicatorMaterial = new THREE.MeshStandardMaterial({ color: 0xffff00 });
const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
indicator.rotation.x = Math.PI / 2;
indicator.position.z = 0.8;
player.add(indicator);

// Input handling
window.addEventListener('keydown', (e) => {
    gameState.keys[e.code] = true;
    if (e.code === 'Space' && gameState.player.onGround) {
        gameState.player.velocity.y = gameState.player.jumpForce;
        gameState.player.onGround = false;
    }
});

window.addEventListener('keyup', (e) => {
    gameState.keys[e.code] = false;
});

// Pointer lock
renderer.domElement.addEventListener('click', () => {
    renderer.domElement.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
    gameState.pointerLocked = document.pointerLockElement === renderer.domElement;
});

document.addEventListener('mousemove', (e) => {
    if (gameState.pointerLocked) {
        gameState.camera.rotationY -= e.movementX * 0.002;
        gameState.camera.rotationX -= e.movementY * 0.002;
        gameState.camera.rotationX = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, gameState.camera.rotationX));
    }
});

// Collision detection
function checkCollisions() {
    gameState.player.onGround = false;

    for (const platform of platforms) {
        const playerBottom = gameState.player.position.y - 1;
        const playerTop = gameState.player.position.y + 1;
        const playerRadius = 0.5;

        // Check if player is within platform bounds horizontally
        if (gameState.player.position.x + playerRadius > platform.bounds.minX &&
            gameState.player.position.x - playerRadius < platform.bounds.maxX &&
            gameState.player.position.z + playerRadius > platform.bounds.minZ &&
            gameState.player.position.z - playerRadius < platform.bounds.maxZ) {

            // Check vertical collision
            if (playerBottom <= platform.bounds.maxY &&
                playerBottom >= platform.bounds.minY &&
                gameState.player.velocity.y <= 0) {
                gameState.player.position.y = platform.bounds.maxY + 1;
                gameState.player.velocity.y = 0;
                gameState.player.onGround = true;
            }
        }
    }
}

// Update camera position
function updateCamera() {
    const cameraOffset = new THREE.Vector3();
    const distance = gameState.camera.distance;

    cameraOffset.x = Math.sin(gameState.camera.rotationY) * Math.cos(gameState.camera.rotationX) * distance;
    cameraOffset.y = Math.sin(gameState.camera.rotationX) * distance + gameState.camera.height;
    cameraOffset.z = Math.cos(gameState.camera.rotationY) * Math.cos(gameState.camera.rotationX) * distance;

    camera.position.copy(gameState.player.position).add(cameraOffset);

    // Prevent camera from going below ground level (y = 0)
    const minCameraHeight = 0.5;
    if (camera.position.y < minCameraHeight) {
        camera.position.y = minCameraHeight;
    }

    camera.lookAt(gameState.player.position);
}

// Game loop
function animate() {
    requestAnimationFrame(animate);

    // Movement - relative to camera direction
    const moveDirection = new THREE.Vector3();

    if (gameState.keys['KeyW']) moveDirection.z += 1;  // Forward
    if (gameState.keys['KeyS']) moveDirection.z -= 1;  // Backward
    if (gameState.keys['KeyA']) moveDirection.x -= 1;  // Left
    if (gameState.keys['KeyD']) moveDirection.x += 1;  // Right

    if (moveDirection.length() > 0) {
        moveDirection.normalize();

        // Use camera's Y rotation to determine forward direction
        const angle = gameState.camera.rotationY;

        // Calculate forward and right vectors based on camera rotation
        const forward = new THREE.Vector3(-Math.sin(angle), 0, -Math.cos(angle));
        const right = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));

        // Calculate movement in world space
        const worldMoveDirection = new THREE.Vector3();
        worldMoveDirection.addScaledVector(forward, moveDirection.z);
        worldMoveDirection.addScaledVector(right, moveDirection.x);
        worldMoveDirection.normalize();

        // Apply movement
        gameState.player.position.x += worldMoveDirection.x * gameState.player.speed;
        gameState.player.position.z += worldMoveDirection.z * gameState.player.speed;

        // Rotate player to face movement direction
        gameState.player.rotation = Math.atan2(worldMoveDirection.x, worldMoveDirection.z);
    }

    // Apply gravity
    gameState.player.velocity.y += gameState.gravity;
    gameState.player.position.y += gameState.player.velocity.y;

    // Check collisions
    checkCollisions();

    // Update procedural generation
    updateProceduralGeneration();

    // Prevent falling through the world
    if (gameState.player.position.y < -10) {
        gameState.player.position.set(0, 5, 0);
        gameState.player.velocity.set(0, 0, 0);
    }

    // Update player mesh
    player.position.copy(gameState.player.position);
    player.rotation.y = gameState.player.rotation;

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

// Start game
animate();
