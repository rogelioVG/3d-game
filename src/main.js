import './style.css'
import * as THREE from 'three'

const TOTAL_LAPS = 3
const TRACK_WIDTH = 10
// Start line is at the top of the track (t=0.25, which is at z=35)
const START_LINE_X = 0
const START_LINE_Z = 35

// Track path definition - complex oval with turns
const getTrackCenterPoint = (t) => {
  // t goes from 0 to 1 around the track
  // Create an oval with sharp turns and curves
  const a = 50 // semi-major axis
  const b = 35 // semi-minor axis
  
  // Add variation for more interesting turns
  const variation = Math.sin(t * Math.PI * 4) * 8
  
  const angle = t * Math.PI * 2
  const x = Math.cos(angle) * (a + variation)
  const z = Math.sin(angle) * (b + variation * 0.5)
  
  return new THREE.Vector3(x, 0, z)
}

const getTrackNormal = (t) => {
  const epsilon = 0.01
  const p1 = getTrackCenterPoint(t - epsilon)
  const p2 = getTrackCenterPoint(t + epsilon)
  const tangent = p2.clone().sub(p1).normalize()
  return new THREE.Vector3(-tangent.z, 0, tangent.x) // Perpendicular to tangent
}

const app = document.querySelector('#app')

app.innerHTML = `
  <canvas id="race-canvas"></canvas>
  <section class="hud">
    <div class="hud__header">
      <h1>Neon Circuit Sprint</h1>
      <p class="status" data-status>Tap accelerate to roll off the grid.</p>
    </div>
    <div class="hud__stats">
      <div class="stat speedometer">
        <span>Speed</span>
        <strong data-speed>0 km/h</strong>
      </div>
      <div class="stat">
        <span>Lap</span>
        <strong data-lap>1 / ${TOTAL_LAPS}</strong>
      </div>
      <div class="stat">
        <span>Time</span>
        <strong data-time>0.0 s</strong>
      </div>
    </div>
    <p class="hud__tip" data-tip>Hold Space to trigger a drift boost once it recharges.</p>
    <ul class="hud__actions">
      <li><strong>W / ↑</strong><span>Accelerate</span></li>
      <li><strong>S / ↓</strong><span>Brake & reverse</span></li>
      <li><strong>A / ←</strong><span>Turn left</span></li>
      <li><strong>D / →</strong><span>Turn right</span></li>
      <li><strong>Space</strong><span>Pulse boost</span></li>
      <li><strong>R</strong><span>Reset kart</span></li>
    </ul>
  </section>
`

const canvas = document.getElementById('race-canvas')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x040818)
scene.fog = new THREE.Fog(0x040818, 60, 160)

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  400
)
camera.position.set(0, 16, 40)

const hemiLight = new THREE.HemisphereLight(0x7ec9ff, 0x04060f, 0.8)
scene.add(hemiLight)

const sun = new THREE.DirectionalLight(0xfdf8ff, 1)
sun.position.set(-40, 60, 50)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera.left = -80
sun.shadow.camera.right = 80
sun.shadow.camera.top = 80
sun.shadow.camera.bottom = -80
scene.add(sun)

const neonMaterials = []
const floatingObjects = []

const clock = new THREE.Clock()

const createGlowRing = (inner, outer, color, height = 0.04, opacity = 0.5) => {
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.6,
    roughness: 0.4,
    metalness: 0.2,
    side: THREE.DoubleSide,
    transparent: true,
    opacity
  })
  const geometry = new THREE.RingGeometry(inner, outer, 180)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = height
  neonMaterials.push(material)
  return mesh
}

const createTrack = () => {
  // Large apron/base
  const apron = new THREE.Mesh(
    new THREE.CircleGeometry(120, 128),
    new THREE.MeshStandardMaterial({ color: 0x050912, roughness: 1 })
  )
  apron.rotation.x = -Math.PI / 2
  apron.receiveShadow = true
  scene.add(apron)

  // Create track surface using a shape
  const trackShape = new THREE.Shape()
  const segments = 200
  const innerPoints = []
  const outerPoints = []
  
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const center = getTrackCenterPoint(t)
    const normal = getTrackNormal(t)
    
    const innerPoint = center.clone().add(normal.clone().multiplyScalar(-TRACK_WIDTH / 2))
    const outerPoint = center.clone().add(normal.clone().multiplyScalar(TRACK_WIDTH / 2))
    
    innerPoints.push(new THREE.Vector2(innerPoint.x, innerPoint.z))
    outerPoints.push(new THREE.Vector2(outerPoint.x, outerPoint.z))
  }
  
  // Create shape from points
  trackShape.moveTo(outerPoints[0].x, outerPoints[0].y)
  for (let i = 1; i < outerPoints.length; i++) {
    trackShape.lineTo(outerPoints[i].x, outerPoints[i].y)
  }
  
  // Add inner hole
  const innerHole = new THREE.Path()
  innerHole.moveTo(innerPoints[0].x, innerPoints[0].y)
  for (let i = 1; i < innerPoints.length; i++) {
    innerHole.lineTo(innerPoints[i].x, innerPoints[i].y)
  }
  innerHole.lineTo(innerPoints[0].x, innerPoints[0].y)
  trackShape.holes.push(innerHole)
  
  const trackGeometry = new THREE.ShapeGeometry(trackShape)
  const trackMaterial = new THREE.MeshStandardMaterial({
    color: 0x11131c,
    roughness: 0.85,
    metalness: 0.2
  })
  const trackMesh = new THREE.Mesh(trackGeometry, trackMaterial)
  trackMesh.rotation.x = -Math.PI / 2
  trackMesh.receiveShadow = true
  scene.add(trackMesh)

  // Infield
  const infieldShape = new THREE.Shape()
  infieldShape.moveTo(innerPoints[0].x, innerPoints[0].y)
  for (let i = 1; i < innerPoints.length; i++) {
    infieldShape.lineTo(innerPoints[i].x, innerPoints[i].y)
  }
  infieldShape.lineTo(innerPoints[0].x, innerPoints[0].y)
  
  const infieldGeometry = new THREE.ShapeGeometry(infieldShape)
  const infieldMaterial = new THREE.MeshStandardMaterial({
    color: 0x070b17,
    roughness: 1,
    metalness: 0.05
  })
  const infieldMesh = new THREE.Mesh(infieldGeometry, infieldMaterial)
  infieldMesh.rotation.x = -Math.PI / 2
  infieldMesh.receiveShadow = true
  scene.add(infieldMesh)

  // Glow rings along track edges
  for (let i = 0; i < segments; i += 20) {
    const t = i / segments
    const center = getTrackCenterPoint(t)
    const normal = getTrackNormal(t)
    
    const innerPos = center.clone().add(normal.clone().multiplyScalar(-TRACK_WIDTH / 2 - 0.2))
    const outerPos = center.clone().add(normal.clone().multiplyScalar(TRACK_WIDTH / 2 + 0.2))
    
    const innerGlow = new THREE.Mesh(
      new THREE.RingGeometry(0.1, 0.3, 16),
      new THREE.MeshStandardMaterial({
        color: 0x01dbff,
        emissive: 0x01dbff,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.5
      })
    )
    innerGlow.rotation.x = -Math.PI / 2
    innerGlow.position.set(innerPos.x, 0.04, innerPos.z)
    scene.add(innerGlow)
    
    const outerGlow = new THREE.Mesh(
      new THREE.RingGeometry(0.1, 0.3, 16),
      new THREE.MeshStandardMaterial({
        color: 0xff47d1,
        emissive: 0xff47d1,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.45
      })
    )
    outerGlow.rotation.x = -Math.PI / 2
    outerGlow.position.set(outerPos.x, 0.05, outerPos.z)
    scene.add(outerGlow)
  }

  // Start line at START_LINE_X, START_LINE_Z
  const startLine = new THREE.Group()
  const base = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 3),
    new THREE.MeshStandardMaterial({
      color: 0x0c0d12,
      roughness: 0.4,
      metalness: 0.3
    })
  )
  base.rotation.x = -Math.PI / 2
  base.position.y = 0.02
  startLine.add(base)

  for (let i = 0; i < 8; i++) {
    const tile = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 1.4),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0xffffff : 0x050505,
        metalness: 0.1,
        roughness: 0.6
      })
    )
    tile.rotation.x = -Math.PI / 2
    tile.position.set(-4.2 + i * 1.2, 0.03, 0.4)
    startLine.add(tile)
  }

  // Position start line at the top of the track, perpendicular to track direction
  const startT = 0.25 // Top of track (z is maximum)
  const startCenter = getTrackCenterPoint(startT)
  const startNormal = getTrackNormal(startT)
  startLine.position.set(startCenter.x, 0, startCenter.z)
  // Rotate to be perpendicular to track (along the normal)
  startLine.rotation.y = Math.atan2(startNormal.x, startNormal.z)
  scene.add(startLine)
}

const createLightTowers = () => {
  const towerMaterial = new THREE.MeshStandardMaterial({
    color: 0x191c24,
    metalness: 0.7,
    roughness: 0.4
  })

  const towerGeometry = new THREE.CylinderGeometry(0.6, 0.8, 14, 8)
  const lampGeometry = new THREE.BoxGeometry(0.8, 0.6, 3.6)
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0x10121c,
    emissive: 0x61f4ff,
    emissiveIntensity: 0.8,
    roughness: 0.2
  })

  // Place towers around the track
  const positions = [
    [60, 0],
    [-60, 0],
    [0, 45],
    [0, -45]
  ]

  positions.forEach(([x, z]) => {
    const tower = new THREE.Mesh(towerGeometry, towerMaterial)
    tower.position.set(x, 7, z)
    tower.castShadow = true
    scene.add(tower)

    const lamp = new THREE.Mesh(lampGeometry, lampMaterial)
    lamp.position.set(x, 13, z)
    lamp.castShadow = true
    scene.add(lamp)

    const spot = new THREE.SpotLight(0x7ef2ff, 1.3, 120, Math.PI / 4.4, 0.4, 1)
    spot.position.set(x, 13, z)
    spot.target.position.set(0, 0, 0)
    spot.castShadow = true
    scene.add(spot)
    scene.add(spot.target)
  })
}

const createBillboards = () => {
  const material = new THREE.MeshStandardMaterial({
    color: 0x090b19,
    emissive: 0x4f9bff,
    emissiveIntensity: 0.5,
    metalness: 0.3
  })

  const geometry = new THREE.BoxGeometry(0.5, 5, 12)
  const positions = [
    [0, -50],
    [0, 50],
    [65, 0],
    [-65, 0]
  ]

  positions.forEach(([x, z], index) => {
    const board = new THREE.Mesh(geometry, material.clone())
    board.position.set(x, 3, z)
    if (index < 2) {
      board.rotation.y = Math.PI / 2
    }
    board.castShadow = true
    neonMaterials.push(board.material)
    scene.add(board)
  })
}

const createArrows = () => {
  const arrowGeometry = new THREE.BoxGeometry(1.6, 0.2, 0.6)
  const arrowMaterial = new THREE.MeshStandardMaterial({
    color: 0x00ffc4,
    emissive: 0x00ffa0,
    emissiveIntensity: 1.2,
    roughness: 0.2
  })

  // Place arrows along the track
  for (let i = 0; i < 8; i++) {
    const t = i / 8
    const center = getTrackCenterPoint(t)
    const normal = getTrackNormal(t)
    const innerPos = center.clone().add(normal.clone().multiplyScalar(-TRACK_WIDTH / 2 - 2))
    
    const arrow = new THREE.Mesh(arrowGeometry, arrowMaterial.clone())
    arrow.position.set(innerPos.x, 0.7, innerPos.z)
    arrow.rotation.y = Math.atan2(normal.z, normal.x) + Math.PI / 2
    scene.add(arrow)
    floatingObjects.push({
      mesh: arrow,
      baseY: arrow.position.y,
      amplitude: 0.4,
      speed: 1 + Math.random(),
      phase: Math.random() * Math.PI * 2
    })
  }
}

createTrack()
createLightTowers()
createBillboards()
createArrows()

const statusLabel = document.querySelector('[data-status]')
const tipLabel = document.querySelector('[data-tip]')
const speedLabel = document.querySelector('[data-speed]')
const lapLabel = document.querySelector('[data-lap]')
const timeLabel = document.querySelector('[data-time]')

const pressedKeys = new Set()
const upAxis = new THREE.Vector3(0, 1, 0)
const cameraOffset = new THREE.Vector3(0, 7, -15) // Behind kart (negative Z = behind when kart faces +X)
const lookOffset = new THREE.Vector3(0, 2.4, 0)

const kart = new THREE.Group()

const createKart = () => {
  const chassisMaterial = new THREE.MeshStandardMaterial({
    color: 0xff3b6c,
    metalness: 0.6,
    roughness: 0.3,
    emissive: 0x250310,
    emissiveIntensity: 0.5
  })
  const accentMaterial = new THREE.MeshStandardMaterial({
    color: 0x00d9ff,
    metalness: 0.4,
    roughness: 0.3,
    emissive: 0x0044ff,
    emissiveIntensity: 0.7
  })
  const darkMaterial = new THREE.MeshStandardMaterial({
    color: 0x0c0c10,
    metalness: 0.3,
    roughness: 0.6
  })

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 2), chassisMaterial)
  body.position.y = 1
  body.castShadow = true
  kart.add(body)

  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 1.6), accentMaterial)
  nose.position.set(2.1, 0.95, 0)
  nose.castShadow = true
  kart.add(nose)

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 1.2), darkMaterial)
  seat.position.set(-0.2, 1.2, 0)
  kart.add(seat)

  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 1.8), accentMaterial)
  spoiler.position.set(-1.9, 1.5, 0)
  kart.add(spoiler)

  const wheelGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1.2, 18)
  wheelGeometry.rotateZ(Math.PI / 2)
  const wheelPositions = [
    [1.8, 0.6, 1],
    [-1.6, 0.6, 1],
    [1.8, 0.6, -1],
    [-1.6, 0.6, -1]
  ]
  wheelPositions.forEach(([x, y, z]) => {
    const wheel = new THREE.Mesh(wheelGeometry, darkMaterial.clone())
    wheel.position.set(x, y, z)
    wheel.castShadow = true
    kart.add(wheel)
  })

  return kart
}

scene.add(createKart())

const state = {
  heading: 0, // Will be set to match track direction at start
  speed: 0,
  lap: 1,
  finished: false
}

const boostState = {
  active: false,
  timer: 0,
  cooldown: 0
}

let raceElapsed = 0
let raceStarted = false
let hasLeftStartZone = false
const previousPosition = new THREE.Vector3()

const resetKart = () => {
  state.heading = 0 // Kart points along +X initially (nose direction)
  state.speed = 0
  state.lap = 1
  state.finished = false
  raceElapsed = 0
  raceStarted = false
  hasLeftStartZone = false
  boostState.active = false
  boostState.cooldown = 0
  boostState.timer = 0
  // Position kart at start line, slightly behind it
  const startT = 0.25
  const startCenter = getTrackCenterPoint(startT)
  const startNormal = getTrackNormal(startT)
  const startTangent = new THREE.Vector3(-startNormal.z, 0, startNormal.x)
  kart.position.copy(startCenter).add(startTangent.clone().multiplyScalar(-0.5))
  kart.position.y = 0.6
  // Set heading to match track direction (tangent direction)
  state.heading = Math.atan2(startTangent.z, startTangent.x)
  kart.rotation.y = state.heading
  previousPosition.copy(kart.position)
  statusLabel?.classList.remove('status--finished')
  statusLabel && (statusLabel.textContent = 'Tap accelerate to roll off the grid.')
  updateHud()
}

const updateHud = () => {
  const kmh = Math.max(0, state.speed * 3.2)
  if (speedLabel) speedLabel.textContent = `${kmh.toFixed(0)} km/h`
  if (lapLabel) lapLabel.textContent = `${state.lap} / ${TOTAL_LAPS}`
  if (timeLabel) timeLabel.textContent = `${raceElapsed.toFixed(1)} s`
  if (tipLabel) {
    if (boostState.cooldown <= 0) {
      tipLabel.textContent = 'Boost ready – tap Space on exit!'
    } else {
      tipLabel.textContent = `Boost charging (${boostState.cooldown.toFixed(1)}s)`
    }
  }
  if (state.finished) {
    statusLabel?.classList.add('status--finished')
  } else {
    statusLabel?.classList.remove('status--finished')
  }
}

resetKart()

const clampToTrack = () => {
  // Find closest point on track centerline
  let closestT = 0
  let minDist = Infinity
  
  // Sample track to find closest point
  for (let i = 0; i <= 200; i++) {
    const t = i / 200
    const centerPoint = getTrackCenterPoint(t)
    const dist = kart.position.distanceTo(centerPoint)
    if (dist < minDist) {
      minDist = dist
      closestT = t
    }
  }
  
  const centerPoint = getTrackCenterPoint(closestT)
  const normal = getTrackNormal(closestT)
  const toKart = kart.position.clone().sub(centerPoint)
  const distanceFromCenter = toKart.dot(normal)
  
  const halfWidth = TRACK_WIDTH / 2
  const innerLimit = -halfWidth + 0.8
  const outerLimit = halfWidth - 1
  
  if (distanceFromCenter < innerLimit) {
    const push = innerLimit - distanceFromCenter
    kart.position.addScaledVector(normal, push)
    state.speed *= 0.7
  } else if (distanceFromCenter > outerLimit) {
    const push = distanceFromCenter - outerLimit
    kart.position.addScaledVector(normal, -push)
    state.speed *= 0.7
  }
}

const updateLapProgress = () => {
  // Check if kart has left start zone (moved forward from start line)
  const startCenter = new THREE.Vector3(START_LINE_X, 0, START_LINE_Z)
  const distFromStart = kart.position.distanceTo(startCenter)
  
  if (distFromStart > 8) {
    hasLeftStartZone = true
  }

  // Check if kart crossed start line (coming from behind and now in front)
  const prevDist = previousPosition.distanceTo(startCenter)
  const currDist = kart.position.distanceTo(startCenter)
  const prevBehind = previousPosition.z < START_LINE_Z
  const currAhead = kart.position.z >= START_LINE_Z
  
  const crossed = prevBehind && currAhead && Math.abs(kart.position.x - START_LINE_X) < 5 && distFromStart < 8

  if (crossed && hasLeftStartZone && !state.finished) {
    if (!raceStarted) {
      raceStarted = true
      statusLabel && (statusLabel.textContent = 'Lap 1 – full send!')
    } else if (state.lap < TOTAL_LAPS) {
      state.lap += 1
      statusLabel && (statusLabel.textContent = `Lap ${state.lap} / ${TOTAL_LAPS}`)
    } else {
      state.finished = true
      statusLabel && (statusLabel.textContent = 'Finish! 🍩')
    }
    hasLeftStartZone = false
  }

  previousPosition.copy(kart.position)
}

const applyKartPhysics = (delta) => {
  const forward = pressedKeys.has('w') || pressedKeys.has('arrowup')
  const backward = pressedKeys.has('s') || pressedKeys.has('arrowdown')
  const left = pressedKeys.has('a') || pressedKeys.has('arrowleft')
  const right = pressedKeys.has('d') || pressedKeys.has('arrowright')
  const wantsBoost = pressedKeys.has(' ')

  const acceleration = 34
  const brakeForce = 42
  const maxSpeed = 46
  const reverseSpeed = 12
  const friction = state.speed > 0 ? 8 : 6
  const steerStrength = 2.6

  if (!state.finished) {
    if (forward) {
      state.speed += acceleration * delta
    } else if (!backward && state.speed > 0) {
      state.speed = Math.max(0, state.speed - 2 * delta)
    }

    if (backward) {
      if (state.speed > 0) {
        state.speed -= brakeForce * delta
      } else {
        state.speed -= acceleration * 0.5 * delta
      }
    }
  } else {
    state.speed = THREE.MathUtils.lerp(state.speed, 0, 1 - Math.pow(0.001, delta))
  }

  state.speed = THREE.MathUtils.clamp(state.speed, -reverseSpeed, state.finished ? maxSpeed : maxSpeed * 1.4)

  if (!forward && !backward && Math.abs(state.speed) > 0.01) {
    const direction = Math.sign(state.speed)
    state.speed = Math.max(0, Math.abs(state.speed) - friction * delta) * direction
  }

  if (Math.abs(state.speed) > 0.2) {
    const turnInput = Number(left) - Number(right)
    const speedFactor = THREE.MathUtils.clamp(Math.abs(state.speed) / maxSpeed, 0, 1)
    state.heading += turnInput * steerStrength * speedFactor * delta
  }

  boostState.cooldown = Math.max(0, boostState.cooldown - delta)
  if (
    wantsBoost &&
    !boostState.active &&
    boostState.cooldown <= 0 &&
    Math.abs(state.speed) > 6 &&
    !state.finished
  ) {
    boostState.active = true
    boostState.timer = 0.55
    boostState.cooldown = 2.6
    statusLabel && (statusLabel.textContent = 'Boost!')
  }

  if (boostState.active) {
    state.speed = Math.min(state.speed + 60 * delta, maxSpeed * 1.4)
    boostState.timer -= delta
    if (boostState.timer <= 0) {
      boostState.active = false
      statusLabel && !state.finished && (statusLabel.textContent = `Lap ${state.lap} / ${TOTAL_LAPS}`)
    }
  }

  // Forward vector: heading 0 = +X (nose direction), rotate around Y axis
  const forwardVector = new THREE.Vector3(Math.cos(state.heading), 0, Math.sin(state.heading))
  kart.position.addScaledVector(forwardVector, state.speed * delta)
  kart.rotation.y = state.heading

  clampToTrack()
  updateLapProgress()
}

const updateCamera = (delta) => {
  // Rotate camera offset around Y axis based on kart heading
  const offset = cameraOffset.clone().applyAxisAngle(upAxis, state.heading)
  const desired = kart.position.clone().add(offset)
  camera.position.lerp(desired, 1 - Math.pow(0.001, delta))
  // Look ahead of kart in the direction it's facing
  const lookAhead = new THREE.Vector3(Math.cos(state.heading), 0, Math.sin(state.heading)).multiplyScalar(5)
  camera.lookAt(kart.position.clone().add(lookOffset).add(lookAhead))
}

const updateDecorations = (delta) => {
  const elapsed = clock.elapsedTime
  neonMaterials.forEach((material, index) => {
    material.emissiveIntensity = 0.4 + Math.sin(elapsed * 1.3 + index) * 0.3
  })
  floatingObjects.forEach((item) => {
    const t = elapsed * item.speed + item.phase
    item.mesh.position.y = item.baseY + Math.sin(t) * item.amplitude
    item.mesh.rotation.y += 0.2 * delta
  })
}

const animate = () => {
  const delta = clock.getDelta()
  requestAnimationFrame(animate)

  applyKartPhysics(delta)

  if (raceStarted && !state.finished) {
    raceElapsed += delta
  }

  updateDecorations(delta)
  updateCamera(delta)
  updateHud()

  renderer.render(scene, camera)
}

animate()

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase()
  const controlKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'r']
  if (controlKeys.includes(key)) {
    event.preventDefault()
    pressedKeys.add(key)
  }
  if (key === 'r') {
    pressedKeys.delete(key)
    resetKart()
  }
})

window.addEventListener('keyup', (event) => {
  pressedKeys.delete(event.key.toLowerCase())
})

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})
