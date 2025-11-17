import './style.css'
import * as THREE from 'three'

const app = document.querySelector('#app')

app.innerHTML = `
  <canvas id="starfox-canvas" aria-label="Arwing cockpit view"></canvas>
  <section class="hud">
    <header class="hud__header">
      <div>
        <p class="hud__badge">Corneria Flight Ops</p>
        <h1>Asteroid Run</h1>
      </div>
      <p class="hud__mission" data-mission>
        Slippy's scouting route is under siege. Slice through the asteroid field and keep the lane clear.
      </p>
    </header>
    <div class="hud__stats">
      <div class="stat">
        <span>Score</span>
        <strong data-score>000000</strong>
      </div>
      <div class="stat">
        <span>Shield</span>
        <strong data-shield>100%</strong>
      </div>
      <div class="stat">
        <span>Speed</span>
        <strong data-speed>000 u/s</strong>
      </div>
    </div>
    <ul class="hud__controls">
      <li><strong>W / S</strong> climb / dive</li>
      <li><strong>A / D</strong> strafe</li>
      <li><strong>Q / E</strong> yaw trim</li>
      <li><strong>Space / Click</strong> twin lasers</li>
      <li><strong>Shift</strong> boost to ramming speed</li>
      <li><strong>R</strong> restart if things go south</li>
    </ul>
  </section>
  <div class="reticle" aria-hidden="true"></div>
`

const canvas = document.getElementById('starfox-canvas')
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
})
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x01030a)
scene.fog = new THREE.Fog(0x01030a, 120, 520)

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  1500
)
camera.position.set(0, 2.5, 8)

const ambient = new THREE.AmbientLight(0x6cbaff, 0.4)
scene.add(ambient)

const keyLight = new THREE.DirectionalLight(0xffffff, 1.2)
keyLight.position.set(25, 50, 18)
keyLight.castShadow = true
scene.add(keyLight)

const rimLight = new THREE.PointLight(0x4cc1ff, 0.8, 120)
rimLight.position.set(-40, -10, 20)
scene.add(rimLight)

const nebula = new THREE.Mesh(
  new THREE.SphereGeometry(900, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0x050f24, side: THREE.BackSide })
)
scene.add(nebula)

const starCount = 2400
const starGeometry = new THREE.BufferGeometry()
const starPositions = new Float32Array(starCount * 3)
const starDepth = 720

for (let i = 0; i < starCount; i += 1) {
  const index = i * 3
  starPositions[index] = THREE.MathUtils.randFloatSpread(180)
  starPositions[index + 1] = THREE.MathUtils.randFloatSpread(180)
  starPositions[index + 2] = THREE.MathUtils.randFloat(-starDepth, 80)
}

starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
const starMaterial = new THREE.PointsMaterial({
  color: 0x9bdfff,
  size: 0.6,
  transparent: true,
  opacity: 0.9,
  depthWrite: false
})
const starField = new THREE.Points(starGeometry, starMaterial)
scene.add(starField)

const ship = createArwing()
ship.position.set(0, 0, -30)
scene.add(ship)

const shipBounds = { x: 36, y: 18 }
ship.userData.colliderRadius = 2

const hud = {
  score: document.querySelector('[data-score]'),
  shield: document.querySelector('[data-shield]'),
  speed: document.querySelector('[data-speed]'),
  mission: document.querySelector('[data-mission]')
}

const keys = new Set()
const lasers = []
const asteroids = []
const clock = new THREE.Clock()

let score = 0
let shield = 100
let baseSpeed = 95
let boostSpeed = 155
let currentSpeed = baseSpeed
let lastShotTime = 0
let gameOver = false
let shakeStrength = 0

const cameraOffset = new THREE.Vector3(0, 2.2, 8)
const lookOffset = new THREE.Vector3(0, 0, -14)

const laserGeometry = new THREE.CylinderGeometry(0.12, 0.12, 3.6, 8)
laserGeometry.rotateX(Math.PI / 2)
const laserMaterial = new THREE.MeshBasicMaterial({
  color: 0x7dfbff,
  transparent: true,
  opacity: 0.95
})
const gunOffsets = [
  new THREE.Vector3(0.7, -0.2, -1.2),
  new THREE.Vector3(-0.7, -0.2, -1.2)
]

const asteroidMaterial = new THREE.MeshStandardMaterial({
  color: 0x8f8375,
  metalness: 0.15,
  roughness: 0.9,
  flatShading: true
})

const asteroidBaseGeometry = new THREE.IcosahedronGeometry(1, 1)

const asteroidPoolSize = 52
for (let i = 0; i < asteroidPoolSize; i += 1) {
  const mesh = new THREE.Mesh(asteroidBaseGeometry.clone(), asteroidMaterial.clone())
  mesh.castShadow = true
  mesh.receiveShadow = true
  scene.add(mesh)

  const data = {
    mesh,
    speed: THREE.MathUtils.randFloat(25, 65),
    spin: new THREE.Vector3(
      THREE.MathUtils.randFloat(-0.6, 0.6),
      THREE.MathUtils.randFloat(-0.6, 0.6),
      THREE.MathUtils.randFloat(-0.6, 0.6)
    )
  }
  resetAsteroid(data, true)
  asteroids.push(data)
}

updateHud()

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase()
  const controllable = [
    'w',
    'a',
    's',
    'd',
    'q',
    'e',
    'arrowup',
    'arrowdown',
    'arrowleft',
    'arrowright',
    ' ',
    'shift'
  ]

  if (controllable.includes(key)) {
    event.preventDefault()
  }

  if (key === 'r') {
    if (gameOver) {
      resetGame()
    }
    return
  }

  keys.add(key)

  if ((key === ' ' || key === 'enter') && !gameOver) {
    fireLasers()
  }
})

window.addEventListener('keyup', (event) => {
  keys.delete(event.key.toLowerCase())
})

window.addEventListener('mousedown', () => {
  if (!gameOver) {
    fireLasers()
  }
})

window.addEventListener(
  'touchstart',
  (event) => {
    event.preventDefault()
    if (!gameOver) {
      fireLasers()
    }
  },
  { passive: false }
)

const resizeObserver = () => {
  const { innerWidth, innerHeight } = window
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
}

window.addEventListener('resize', resizeObserver)

renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), 0.05)
  const elapsed = clock.elapsedTime
  handleInput(delta)
  updateStars(delta)
  updateAsteroids(delta)
  updateLasers(delta)
  updateCamera(delta)
  animateNebula(elapsed)

  if (shakeStrength > 0.001) {
    camera.position.x += (Math.random() - 0.5) * shakeStrength
    camera.position.y += (Math.random() - 0.5) * shakeStrength * 0.6
    shakeStrength = THREE.MathUtils.lerp(shakeStrength, 0, delta * 3.5)
  }

  renderer.render(scene, camera)
})

function createArwing() {
  const group = new THREE.Group()

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xd6e6ff,
    metalness: 0.35,
    roughness: 0.2
  })

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x4e63ff,
    emissive: 0x1a3cff,
    emissiveIntensity: 0.4,
    metalness: 0.5,
    roughness: 0.3
  })

  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x13294b,
    transparent: true,
    opacity: 0.8,
    metalness: 0.1,
    roughness: 0.05
  })

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3.8, 12), hullMat)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 0, -1.4)
  group.add(nose)

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 4.6, 10), hullMat)
  fuselage.rotation.x = Math.PI / 2
  group.add(fuselage)

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 16), canopyMat)
  canopy.scale.set(1, 0.7, 1.2)
  canopy.position.set(0, 0.4, 0.3)
  group.add(canopy)

  const wingGeometry = new THREE.BoxGeometry(4.4, 0.15, 0.9)
  const leftWing = new THREE.Mesh(wingGeometry, accentMat)
  leftWing.position.set(-2.4, 0, 0.6)
  leftWing.rotation.z = 0.15
  group.add(leftWing)

  const rightWing = leftWing.clone()
  rightWing.position.x = 2.4
  rightWing.rotation.z = -0.15
  group.add(rightWing)

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 1.8), hullMat)
  fin.position.set(0, 0.7, 1.1)
  group.add(fin)

  const engineGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 0.4, 16),
    new THREE.MeshBasicMaterial({ color: 0x66f2ff })
  )
  engineGlow.position.set(0, -0.2, 2.3)
  engineGlow.rotation.x = Math.PI / 2
  group.add(engineGlow)

  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true
      child.receiveShadow = true
    }
  })

  return group
}

function handleInput(delta) {
  if (gameOver) return

  const left = keys.has('a') || keys.has('arrowleft')
  const right = keys.has('d') || keys.has('arrowright')
  const up = keys.has('w') || keys.has('arrowup')
  const down = keys.has('s') || keys.has('arrowdown')
  const yawLeft = keys.has('q')
  const yawRight = keys.has('e')
  const boost = keys.has('shift')

  const horizontal = (left ? -1 : 0) + (right ? 1 : 0)
  const vertical = (up ? 1 : 0) + (down ? -1 : 0)
  const yaw = (yawLeft ? -1 : 0) + (yawRight ? 1 : 0)

  const strafeSpeed = 38
  const climbSpeed = 32
  const yawSpeed = 14

  const targetSpeed = boost ? boostSpeed : baseSpeed
  currentSpeed = THREE.MathUtils.damp(currentSpeed, targetSpeed, 4, delta)
  document.body.classList.toggle('boosting', boost)

  ship.position.x += horizontal * strafeSpeed * delta
  ship.position.y += vertical * climbSpeed * delta
  ship.position.x = THREE.MathUtils.clamp(ship.position.x, -shipBounds.x, shipBounds.x)
  ship.position.y = THREE.MathUtils.clamp(ship.position.y, -shipBounds.y, shipBounds.y)
  ship.position.z -= currentSpeed * delta

  ship.rotation.z = THREE.MathUtils.damp(ship.rotation.z, -horizontal * 0.45, 6, delta)
  ship.rotation.x = THREE.MathUtils.damp(ship.rotation.x, vertical * 0.35, 6, delta)
  ship.rotation.y = THREE.MathUtils.damp(ship.rotation.y, yaw * 0.25, 4, delta)

  if (Math.abs(yaw) > 0.01) {
    ship.position.x += yaw * yawSpeed * delta
  }

  updateHud()
}

function fireLasers() {
  const now = clock.elapsedTime
  if (now - lastShotTime < 0.15) return
  lastShotTime = now

  gunOffsets.forEach((offset) => {
    const glow = new THREE.Mesh(laserGeometry, laserMaterial.clone())
    const worldOffset = offset.clone().applyQuaternion(ship.quaternion)
    glow.position.copy(ship.position).add(worldOffset)
    glow.userData.velocity = new THREE.Vector3(0, 0, -1)
      .applyQuaternion(ship.quaternion)
      .multiplyScalar(240)
    glow.userData.age = 0
    scene.add(glow)
    lasers.push(glow)
  })
}

function updateLasers(delta) {
  for (let i = lasers.length - 1; i >= 0; i -= 1) {
    const laser = lasers[i]
    laser.position.addScaledVector(laser.userData.velocity, delta)
    laser.userData.age += delta

    if (laser.userData.age > 2.4) {
      removeLaser(i)
      continue
    }

    checkLaserHits(laser, i)
  }
}

function removeLaser(index) {
  const laser = lasers[index]
  scene.remove(laser)
  laser.material.dispose?.()
  lasers.splice(index, 1)
}

function checkLaserHits(laser, index) {
  for (const asteroid of asteroids) {
    const distance = asteroid.mesh.position.distanceTo(laser.position)
    const radius = asteroid.mesh.userData.radius ?? 1.5
    if (distance < radius + 0.6) {
      score += 50
      hud.mission.textContent = 'Nice shot! Keep the lane open.'
      shakeStrength = Math.min(shakeStrength + 0.06, 0.2)
      updateHud()
      resetAsteroid(asteroid, false)
      removeLaser(index)
      return
    }
  }
}

function updateAsteroids(delta) {
  asteroids.forEach((asteroid) => {
    asteroid.mesh.position.z += (currentSpeed * 0.7 + asteroid.speed) * delta
    asteroid.mesh.rotation.x += asteroid.spin.x * delta
    asteroid.mesh.rotation.y += asteroid.spin.y * delta
    asteroid.mesh.rotation.z += asteroid.spin.z * delta

    if (asteroid.mesh.position.z > camera.position.z + 25) {
      resetAsteroid(asteroid, false)
    }

    if (!gameOver) {
      const distance = asteroid.mesh.position.distanceTo(ship.position)
      const hitRadius = (asteroid.mesh.userData.radius ?? 2) + ship.userData.colliderRadius
      if (distance < hitRadius) {
        handleShipImpact(asteroid)
      }
    }
  })
}

function resetAsteroid(asteroid, initial) {
  const scale = THREE.MathUtils.randFloat(0.8, 3.8)
  asteroid.mesh.scale.setScalar(scale)
  asteroid.mesh.userData.radius = scale * 0.8
  asteroid.mesh.position.set(
    THREE.MathUtils.randFloatSpread(60),
    THREE.MathUtils.randFloatSpread(28),
    ship.position.z - (initial ? THREE.MathUtils.randFloat(30, 520) : THREE.MathUtils.randFloat(160, 380))
  )
  asteroid.mesh.rotation.set(
    Math.random() * Math.PI,
    Math.random() * Math.PI,
    Math.random() * Math.PI
  )
}

function handleShipImpact(asteroid) {
  if (gameOver) return
  resetAsteroid(asteroid, false)
  shield -= 18
  shakeStrength = 0.65
  hud.mission.textContent = shield <= 0 ? 'Hull breached! Press R to retry.' : 'Shield hit! Thread the gap!'
  if (shield <= 0) {
    shield = 0
    gameOver = true
    document.body.classList.add('game-over')
  }
  updateHud()
}

function updateStars(delta) {
  for (let i = 0; i < starCount; i += 1) {
    const index = i * 3
    starPositions[index + 2] += currentSpeed * delta * 0.6
    if (starPositions[index + 2] > camera.position.z + 30) {
      starPositions[index] = THREE.MathUtils.randFloatSpread(180)
      starPositions[index + 1] = THREE.MathUtils.randFloatSpread(180)
      starPositions[index + 2] = ship.position.z - starDepth
    }
  }
  starGeometry.attributes.position.needsUpdate = true
}

function animateNebula(elapsed) {
  nebula.rotation.y = elapsed * 0.01
  nebula.rotation.x = Math.sin(elapsed * 0.05) * 0.02
}

function updateCamera(delta) {
  const desiredPosition = ship.position.clone().add(cameraOffset)
  camera.position.lerp(desiredPosition, 1 - Math.pow(0.001, delta))
  const target = ship.position.clone().add(lookOffset)
  camera.lookAt(target)
}

function updateHud() {
  if (hud.score) {
    hud.score.textContent = score.toString().padStart(6, '0')
  }
  if (hud.shield) {
    hud.shield.textContent = `${Math.max(0, Math.round(shield))}%`
  }
  if (hud.speed) {
    hud.speed.textContent = `${Math.round(currentSpeed).toString().padStart(3, '0')} u/s`
  }
}

function resetGame() {
  score = 0
  shield = 100
  currentSpeed = baseSpeed
  ship.position.set(0, 0, -30)
  ship.rotation.set(0, 0, 0)
  lasers.forEach((laser) => {
    scene.remove(laser)
    laser.material.dispose?.()
  })
  lasers.length = 0
  asteroids.forEach((asteroid) => resetAsteroid(asteroid, true))
  hud.mission.textContent = 'Asteroid belt ahead. Keep your sights forward!'
  document.body.classList.remove('game-over')
  gameOver = false
  updateHud()
}
