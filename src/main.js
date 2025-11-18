import './style.css'
import * as THREE from 'three'

// Estado del juego
const gameState = {
    isPlaying: false,
    isGameOver: false,
    score: 0,
    lives: 3,
    groundHits: 0,
    speed: 0.02
}

// Escena
const canvas = document.getElementById('game-canvas')
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x87ceeb) // Cielo azul
scene.fog = new THREE.Fog(0x87ceeb, 10, 100)

// Cámara
const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
)
camera.position.set(0, 3, 8)
camera.lookAt(0, 2, 0)

// Renderer
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap

// Iluminación
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
directionalLight.position.set(5, 10, 5)
directionalLight.castShadow = true
directionalLight.shadow.camera.left = -20
directionalLight.shadow.camera.right = 20
directionalLight.shadow.camera.top = 20
directionalLight.shadow.camera.bottom = -20
directionalLight.shadow.mapSize.width = 2048
directionalLight.shadow.mapSize.height = 2048
scene.add(directionalLight)

// Suelo
const groundGeometry = new THREE.PlaneGeometry(200, 200)
const groundMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x4a7c59,
    roughness: 0.8
})
const ground = new THREE.Mesh(groundGeometry, groundMaterial)
ground.rotation.x = -Math.PI / 2
ground.position.y = 0
ground.receiveShadow = true
scene.add(ground)

// Pájaro
const birdGroup = new THREE.Group()

// Cuerpo del pájaro
const bodyGeometry = new THREE.SphereGeometry(0.3, 16, 16)
const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xffd700 })
const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
body.castShadow = true
birdGroup.add(body)

// Pico
const beakGeometry = new THREE.ConeGeometry(0.1, 0.3, 8)
const beakMaterial = new THREE.MeshStandardMaterial({ color: 0xff6b35 })
const beak = new THREE.Mesh(beakGeometry, beakMaterial)
beak.position.set(0.3, 0, 0)
beak.rotation.z = Math.PI / 2
birdGroup.add(beak)

// Alas
const wingGeometry = new THREE.BoxGeometry(0.4, 0.1, 0.2)
const wingMaterial = new THREE.MeshStandardMaterial({ color: 0xffaa00 })
const leftWing = new THREE.Mesh(wingGeometry, wingMaterial)
leftWing.position.set(0, 0, -0.2)
leftWing.castShadow = true
birdGroup.add(leftWing)

const rightWing = leftWing.clone()
rightWing.position.set(0, 0, 0.2)
birdGroup.add(rightWing)

birdGroup.position.set(0, 3, 0)
scene.add(birdGroup)

// Física del pájaro
const birdPhysics = {
    position: new THREE.Vector3(0, 3, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    gravity: -0.015,
    jumpForce: 0.25,
    minY: 0.3, // Altura mínima antes de tocar el suelo
    groundLevel: 0.3
}

// Obstáculos (tubos)
const pipes = []
const pipeGap = 4 // Espacio entre tubos
const pipeSpacing = 8 // Distancia entre pares de tubos
let nextPipeX = 15

function createPipe(x, gapCenter) {
    const pipeGroup = new THREE.Group()
    const pipeWidth = 1.5
    const pipeColor = 0x2ecc71
    
    // Tubo superior
    const topPipeGeometry = new THREE.BoxGeometry(pipeWidth, 20, pipeWidth)
    const topPipeMaterial = new THREE.MeshStandardMaterial({ color: pipeColor })
    const topPipe = new THREE.Mesh(topPipeGeometry, topPipeMaterial)
    topPipe.position.y = gapCenter + pipeGap / 2 + 10
    topPipe.castShadow = true
    topPipe.receiveShadow = true
    pipeGroup.add(topPipe)
    
    // Tubo inferior
    const bottomPipe = topPipe.clone()
    bottomPipe.position.y = gapCenter - pipeGap / 2 - 10
    pipeGroup.add(bottomPipe)
    
    pipeGroup.position.x = x
    scene.add(pipeGroup)
    
    pipes.push({
        group: pipeGroup,
        x: x,
        gapCenter: gapCenter,
        passed: false,
        topBounds: {
            minY: gapCenter + pipeGap / 2,
            maxY: 100
        },
        bottomBounds: {
            minY: -100,
            maxY: gapCenter - pipeGap / 2
        }
    })
    
    return pipeGroup
}

// Generar obstáculos iniciales
for (let i = 0; i < 10; i++) {
    const gapCenter = Math.random() * 3 - 1.5 // Entre -1.5 y 1.5
    createPipe(nextPipeX, gapCenter)
    nextPipeX += pipeSpacing
}

// UI Elements
const scoreElement = document.getElementById('score')
const livesElement = document.getElementById('lives')
const startScreen = document.getElementById('start-screen')
const gameOverScreen = document.getElementById('game-over-screen')
const finalScoreElement = document.getElementById('final-score')
const startBtn = document.getElementById('start-btn')
const restartBtn = document.getElementById('restart-btn')

function updateUI() {
    scoreElement.textContent = gameState.score
    livesElement.textContent = gameState.lives - gameState.groundHits
}

function startGame() {
    gameState.isPlaying = true
    gameState.isGameOver = false
    gameState.score = 0
    gameState.groundHits = 0
    gameState.speed = 0.02
    
    birdPhysics.position.set(0, 3, 0)
    birdPhysics.velocity.set(0, 0, 0)
    
    // Resetear obstáculos
    pipes.forEach(pipe => {
        scene.remove(pipe.group)
        pipe.group.traverse(child => {
            if (child.geometry) child.geometry.dispose()
            if (child.material) child.material.dispose()
        })
    })
    pipes.length = 0
    nextPipeX = 15
    
    for (let i = 0; i < 10; i++) {
        const gapCenter = Math.random() * 3 - 1.5
        createPipe(nextPipeX, gapCenter)
        nextPipeX += pipeSpacing
    }
    
    startScreen.classList.add('hidden')
    gameOverScreen.classList.add('hidden')
    updateUI()
}

function gameOver() {
    gameState.isPlaying = false
    gameState.isGameOver = true
    finalScoreElement.textContent = gameState.score
    gameOverScreen.classList.remove('hidden')
}

function checkCollisions() {
    const birdY = birdPhysics.position.y
    const birdRadius = 0.3
    
    // Colisión con el suelo
    if (birdY <= birdPhysics.groundLevel) {
        birdPhysics.position.y = birdPhysics.groundLevel
        birdPhysics.velocity.y = 0
        
        if (!gameState.isGameOver) {
            gameState.groundHits++
            updateUI()
            
            if (gameState.groundHits >= 3) {
                gameOver()
                return
            }
        }
    }
    
    // Colisión con obstáculos
    if (gameState.isPlaying && !gameState.isGameOver) {
        for (const pipe of pipes) {
            const pipeX = pipe.group.position.x
            const distanceX = Math.abs(pipeX - birdPhysics.position.x)
            
            if (distanceX < 0.9) { // Dentro del rango del tubo
                // Verificar si está en el espacio libre
                const inGap = birdY > pipe.gapCenter - pipeGap / 2 && 
                             birdY < pipe.gapCenter + pipeGap / 2
                
                if (!inGap) {
                    gameOver()
                    return
                }
                
                // Incrementar puntuación al pasar el tubo
                if (!pipe.passed && pipeX < birdPhysics.position.x - 0.5) {
                    pipe.passed = true
                    gameState.score++
                    updateUI()
                }
            }
        }
    }
}

// Controles
let isFlapping = false

function flap() {
    if (!gameState.isPlaying || gameState.isGameOver) return
    birdPhysics.velocity.y = birdPhysics.jumpForce
    isFlapping = true
    
    // Animación de las alas
    const wings = [leftWing, rightWing]
    wings.forEach(wing => {
        wing.rotation.x = -Math.PI / 4
    })
    
    setTimeout(() => {
        wings.forEach(wing => {
            wing.rotation.x = 0
        })
        isFlapping = false
    }, 150)
}

window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault()
        if (!gameState.isPlaying && !gameState.isGameOver) {
            startGame()
        } else {
            flap()
        }
    }
})

window.addEventListener('click', () => {
    if (!gameState.isPlaying && !gameState.isGameOver) {
        startGame()
    } else if (gameState.isPlaying) {
        flap()
    }
})

startBtn.addEventListener('click', startGame)
restartBtn.addEventListener('click', startGame)

// Animación
const clock = new THREE.Clock()

function animate() {
    requestAnimationFrame(animate)
    
    const delta = clock.getDelta()
    
    if (gameState.isPlaying && !gameState.isGameOver) {
        // Aplicar gravedad
        birdPhysics.velocity.y += birdPhysics.gravity
        birdPhysics.position.y += birdPhysics.velocity.y
        
        // Limitar velocidad máxima hacia abajo
        birdPhysics.velocity.y = Math.max(birdPhysics.velocity.y, -0.5)
        
        // Rotación del pájaro basada en velocidad
        const rotation = Math.min(Math.max(birdPhysics.velocity.y * 2, -Math.PI / 3), Math.PI / 3)
        birdGroup.rotation.x = rotation
        
        // Mover obstáculos hacia el pájaro
        pipes.forEach(pipe => {
            pipe.group.position.x -= gameState.speed * 60 * delta
            
            // Si el tubo sale de la pantalla, eliminarlo
            if (pipe.group.position.x < -20) {
                scene.remove(pipe.group)
                pipe.group.traverse(child => {
                    if (child.geometry) child.geometry.dispose()
                    if (child.material) child.material.dispose()
                })
                const index = pipes.indexOf(pipe)
                if (index > -1) pipes.splice(index, 1)
            }
        })
        
        // Generar nuevos obstáculos
        const lastPipe = pipes[pipes.length - 1]
        if (!lastPipe || lastPipe.group.position.x < 10) {
            const gapCenter = Math.random() * 3 - 1.5
            createPipe(nextPipeX, gapCenter)
            nextPipeX += pipeSpacing
        }
        
        // Aumentar velocidad gradualmente
        gameState.speed += 0.00001
    }
    
    // Actualizar posición del pájaro
    birdGroup.position.copy(birdPhysics.position)
    
    // Verificar colisiones
    checkCollisions()
    
    // Actualizar cámara para seguir al pájaro
    camera.position.x = birdPhysics.position.x
    camera.position.y = birdPhysics.position.y + 2
    camera.position.z = 8
    camera.lookAt(birdPhysics.position.x, birdPhysics.position.y, birdPhysics.position.z)
    
    renderer.render(scene, camera)
}

animate()

// Manejar redimensionamiento
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(window.innerWidth, window.innerHeight)
})
