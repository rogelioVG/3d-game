import './style.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const app = document.querySelector('#app')

app.innerHTML = `
  <canvas id="ranch-canvas"></canvas>
  <section class="hud">
    <div class="hud__header">
      <h1>Rancho del Desierto de Sonora</h1>
      <p class="status" data-status>Explora el rancho. Haz clic en un caballo para montarlo.</p>
    </div>
    <p data-tip>Usa el mouse para explorar. Presiona <kbd>Esc</kbd> para bajar del caballo.</p>
    <ul class="actions">
      <li><strong>W / ↑</strong> Avanza</li>
      <li><strong>S / ↓</strong> Retrocede</li>
      <li><strong>A / ←</strong> Gira izquierda</li>
      <li><strong>D / →</strong> Gira derecha</li>
      <li><strong>Espacio</strong> Galope rápido</li>
    </ul>
  </section>
`

const canvas = document.getElementById('ranch-canvas')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)

const scene = new THREE.Scene()
// Cielo del desierto de Sonora - azul claro con tonos cálidos
scene.background = new THREE.Color(0xd4af7a)
scene.fog = new THREE.Fog(0xd4af7a, 50, 200)

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  400
)
camera.position.set(30, 20, 30)

const controls = new OrbitControls(camera, renderer.domElement)
controls.target.set(0, 2, 0)
controls.enableDamping = true
controls.maxPolarAngle = Math.PI / 2.1

// Iluminación del desierto - sol intenso
const hemiLight = new THREE.HemisphereLight(0xfff8e1, 0xd4af7a, 0.9)
scene.add(hemiLight)

const sun = new THREE.DirectionalLight(0xfff4c1, 1.3)
sun.position.set(40, 60, 30)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera.left = -80
sun.shadow.camera.right = 80
sun.shadow.camera.top = 80
sun.shadow.camera.bottom = -80
scene.add(sun)

// Suelo del desierto - arena y tierra seca
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: 0xd2b48c, roughness: 0.9 })
)
ground.rotation.x = -Math.PI / 2
ground.receiveShadow = true
scene.add(ground)

// Cactus dispersos
const createCactus = (x, z, scale = 1) => {
  const cactusGroup = new THREE.Group()
  const cactusMat = new THREE.MeshStandardMaterial({ color: 0x4a7c59 })
  
  // Cuerpo principal
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8 * scale, 1 * scale, 3 * scale, 8),
    cactusMat
  )
  body.position.y = 1.5 * scale
  body.castShadow = true
  cactusGroup.add(body)
  
  // Brazos del cactus
  const arm1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4 * scale, 0.5 * scale, 1.5 * scale, 8),
    cactusMat
  )
  arm1.position.set(1.2 * scale, 2.5 * scale, 0)
  arm1.rotation.z = -0.3
  arm1.castShadow = true
  cactusGroup.add(arm1)
  
  const arm2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4 * scale, 0.5 * scale, 1.2 * scale, 8),
    cactusMat
  )
  arm2.position.set(-1 * scale, 2.2 * scale, 0.8 * scale)
  arm2.rotation.z = 0.4
  arm2.castShadow = true
  cactusGroup.add(arm2)
  
  cactusGroup.position.set(x, 0, z)
  scene.add(cactusGroup)
  return cactusGroup
}

// Crear varios cactus
createCactus(-25, 15, 1.2)
createCactus(28, -20, 0.9)
createCactus(-30, -15, 1.1)
createCactus(22, 18, 0.8)
createCactus(-18, 25, 1.0)
createCactus(35, 10, 1.3)

// Crear vaquero (personaje principal)
const createCowboy = () => {
  const cowboy = new THREE.Group()
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdbcb4 })
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x2c1810 })
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 })
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a })
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1a0d00 })
  
  // Cuerpo
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 1.2, 0.6),
    shirtMat
  )
  body.position.y = 1.2
  body.castShadow = true
  cowboy.add(body)
  
  // Cabeza
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 16, 16),
    skinMat
  )
  head.position.y = 2.1
  head.castShadow = true
  cowboy.add(head)
  
  // Sombrero
  const hatBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.1, 16),
    hatMat
  )
  hatBrim.position.y = 2.3
  hatBrim.castShadow = true
  cowboy.add(hatBrim)
  
  const hatTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.4, 0.4, 16),
    hatMat
  )
  hatTop.position.y = 2.6
  hatTop.castShadow = true
  cowboy.add(hatTop)
  
  // Piernas
  const leg1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.8, 0.25),
    pantsMat
  )
  leg1.position.set(-0.15, 0.4, 0)
  leg1.castShadow = true
  cowboy.add(leg1)
  
  const leg2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.8, 0.25),
    pantsMat
  )
  leg2.position.set(0.15, 0.4, 0)
  leg2.castShadow = true
  cowboy.add(leg2)
  
  // Botas
  const boot1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.3, 0.4),
    bootMat
  )
  boot1.position.set(-0.15, 0.05, 0.05)
  boot1.castShadow = true
  cowboy.add(boot1)
  
  const boot2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.3, 0.4),
    bootMat
  )
  boot2.position.set(0.15, 0.05, 0.05)
  boot2.castShadow = true
  cowboy.add(boot2)
  
  // Brazos
  const arm1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.6, 0.2),
    shirtMat
  )
  arm1.position.set(-0.5, 1.1, 0)
  arm1.castShadow = true
  cowboy.add(arm1)
  
  const arm2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.6, 0.2),
    shirtMat
  )
  arm2.position.set(0.5, 1.1, 0)
  arm2.castShadow = true
  cowboy.add(arm2)
  
  return cowboy
}

const cowboy = createCowboy()
cowboy.position.set(0, 0, 0)
scene.add(cowboy)

// Crear corral para las vacas
const createCorral = (x, z, width, depth) => {
  const corralGroup = new THREE.Group()
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x8b7355 })
  
  const postHeight = 2
  const postWidth = 0.3
  const railHeight = 1.5
  const railThickness = 0.15
  
  // Postes verticales
  const postPositions = []
  const spacing = 2
  for (let i = -width/2; i <= width/2; i += spacing) {
    postPositions.push([x + i, z - depth/2])
    postPositions.push([x + i, z + depth/2])
  }
  for (let i = -depth/2; i <= depth/2; i += spacing) {
    postPositions.push([x - width/2, z + i])
    postPositions.push([x + width/2, z + i])
  }
  
  postPositions.forEach(([px, pz]) => {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(postWidth, postHeight, postWidth),
      fenceMat
    )
    post.position.set(px, postHeight/2, pz)
    post.castShadow = true
    corralGroup.add(post)
  })
  
  // Rieles horizontales
  const topRail = new THREE.Mesh(
    new THREE.BoxGeometry(width + postWidth, railThickness, postWidth),
    fenceMat
  )
  topRail.position.set(x, railHeight, z - depth/2)
  topRail.castShadow = true
  corralGroup.add(topRail)
  
  const bottomRail = topRail.clone()
  bottomRail.position.z = z + depth/2
  corralGroup.add(bottomRail)
  
  const leftRail = new THREE.Mesh(
    new THREE.BoxGeometry(postWidth, railThickness, depth + postWidth),
    fenceMat
  )
  leftRail.position.set(x - width/2, railHeight, z)
  leftRail.castShadow = true
  corralGroup.add(leftRail)
  
  const rightRail = leftRail.clone()
  rightRail.position.x = x + width/2
  corralGroup.add(rightRail)
  
  scene.add(corralGroup)
  return corralGroup
}

const corral = createCorral(-15, -10, 12, 10)

// Crear vacas
const createCow = () => {
  const cow = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff })
  const spotsMat = new THREE.MeshStandardMaterial({ color: 0x000000 })
  const headMat = new THREE.MeshStandardMaterial({ color: 0xf5f5dc })
  
  // Cuerpo
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2, 1.2, 1.5),
    bodyMat
  )
  body.position.y = 1
  body.castShadow = true
  cow.add(body)
  
  // Manchas negras
  const spot1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 8, 8),
    spotsMat
  )
  spot1.position.set(0.5, 1.2, 0.3)
  cow.add(spot1)
  
  const spot2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 8, 8),
    spotsMat
  )
  spot2.position.set(-0.6, 1.1, -0.2)
  cow.add(spot2)
  
  // Cabeza
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.8, 0.8),
    headMat
  )
  head.position.set(1.3, 1.2, 0)
  head.castShadow = true
  cow.add(head)
  
  // Orejas
  const ear1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.3, 0.1),
    headMat
  )
  ear1.position.set(1.5, 1.4, 0.3)
  cow.add(ear1)
  
  const ear2 = ear1.clone()
  ear2.position.z = -0.3
  cow.add(ear2)
  
  // Patas
  const legGeo = new THREE.BoxGeometry(0.25, 0.8, 0.25)
  const legMat = new THREE.MeshStandardMaterial({ color: 0xffffff })
  const legPositions = [
    [-0.7, 0.4, -0.5],
    [0.7, 0.4, -0.5],
    [-0.7, 0.4, 0.5],
    [0.7, 0.4, 0.5]
  ]
  
  legPositions.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, legMat)
    leg.position.set(x, y, z)
    leg.castShadow = true
    cow.add(leg)
  })
  
  return cow
}

// Agregar vacas al corral
const cows = []
for (let i = 0; i < 4; i++) {
  const cow = createCow()
  const angle = (i / 4) * Math.PI * 2
  const radius = 3
  cow.position.set(
    -15 + Math.cos(angle) * radius,
    0,
    -10 + Math.sin(angle) * radius
  )
  cow.rotation.y = angle + Math.PI / 2
  scene.add(cow)
  cows.push(cow)
}

// Crear establo
const createStable = (x, z) => {
  const stableGroup = new THREE.Group()
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b6f47 })
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x654321 })
  
  // Paredes
  const wallWidth = 8
  const wallDepth = 6
  const wallHeight = 3
  
  const frontWall = new THREE.Mesh(
    new THREE.BoxGeometry(wallWidth, wallHeight, 0.3),
    woodMat
  )
  frontWall.position.set(x, wallHeight/2, z - wallDepth/2)
  frontWall.castShadow = true
  frontWall.receiveShadow = true
  stableGroup.add(frontWall)
  
  const backWall = frontWall.clone()
  backWall.position.z = z + wallDepth/2
  stableGroup.add(backWall)
  
  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, wallHeight, wallDepth),
    woodMat
  )
  leftWall.position.set(x - wallWidth/2, wallHeight/2, z)
  leftWall.castShadow = true
  leftWall.receiveShadow = true
  stableGroup.add(leftWall)
  
  const rightWall = leftWall.clone()
  rightWall.position.x = x + wallWidth/2
  stableGroup.add(rightWall)
  
  // Techo
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(wallWidth * 0.8, 2, 4),
    roofMat
  )
  roof.rotation.y = Math.PI / 4
  roof.position.set(x, wallHeight + 1, z)
  roof.castShadow = true
  stableGroup.add(roof)
  
  // Suelo del establo
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(wallWidth - 0.2, 0.2, wallDepth - 0.2),
    new THREE.MeshStandardMaterial({ color: 0x6b5b47 })
  )
  floor.position.set(x, 0.1, z)
  floor.receiveShadow = true
  stableGroup.add(floor)
  
  stableGroup.position.set(0, 0, 0)
  scene.add(stableGroup)
  return stableGroup
}

const stable = createStable(15, 5)

// Crear caballos
const createHorse = () => {
  const group = new THREE.Group()
  const coat = new THREE.MeshStandardMaterial({ color: 0x8d5524 })
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x2f1b0c })
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x3c3b3d })
  
  const body = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 0.9), coat)
  body.position.y = 1.7
  body.castShadow = true
  group.add(body)
  
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.7), coat)
  neck.position.set(1.7, 2.2, 0)
  neck.rotation.z = -0.2
  neck.castShadow = true
  group.add(neck)
  
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.6), coat)
  head.position.set(2.4, 2.5, 0)
  head.castShadow = true
  group.add(head)
  
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.5), saddleMat)
  muzzle.position.set(2.8, 2.3, 0)
  muzzle.castShadow = true
  group.add(muzzle)
  
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 0.8), maneMat)
  mane.position.set(1.1, 2.5, 0)
  mane.castShadow = true
  group.add(mane)
  
  const tail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.4, 2, 8),
    maneMat
  )
  tail.position.set(-1.5, 1.4, 0)
  tail.rotation.x = Math.PI / 10
  tail.castShadow = true
  group.add(tail)
  
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.25, 0.9), saddleMat)
  saddle.position.set(0.2, 2.4, 0)
  saddle.castShadow = true
  group.add(saddle)
  
  const stirrupGeo = new THREE.TorusGeometry(0.2, 0.05, 8, 12)
  const stirrupMat = new THREE.MeshStandardMaterial({ color: 0xdfe4ea })
  const stirrupL = new THREE.Mesh(stirrupGeo, stirrupMat)
  stirrupL.rotation.x = Math.PI / 2
  stirrupL.position.set(0.4, 1.7, 0.55)
  group.add(stirrupL)
  const stirrupR = stirrupL.clone()
  stirrupR.position.z = -0.55
  group.add(stirrupR)
  
  const legGeometry = new THREE.BoxGeometry(0.35, 1.6, 0.35)
  const legPositions = [
    [1, 0.8, 0.3],
    [-0.8, 0.8, 0.3],
    [1, 0.8, -0.3],
    [-0.8, 0.8, -0.3]
  ]
  
  legPositions.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeometry, coat)
    leg.position.set(x, y, z)
    leg.castShadow = true
    group.add(leg)
  })
  
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true
      child.receiveShadow = child.receiveShadow ?? false
    }
  })
  
  return group
}

// Crear varios caballos en el establo
const horses = []
const horsePositions = [
  [12, 5],
  [18, 5],
  [15, 2],
  [15, 8]
]

horsePositions.forEach(([x, z]) => {
  const horse = createHorse()
  horse.position.set(x, 0, z)
  horse.rotation.y = Math.random() * Math.PI * 2
  scene.add(horse)
  horses.push(horse)
})

// Crear gallinero
const createChickenCoop = (x, z) => {
  const coopGroup = new THREE.Group()
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xa0826d })
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 })
  
  const width = 5
  const depth = 4
  const height = 2
  
  // Paredes
  const frontWall = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.2),
    woodMat
  )
  frontWall.position.set(x, height/2, z - depth/2)
  frontWall.castShadow = true
  frontWall.receiveShadow = true
  coopGroup.add(frontWall)
  
  const backWall = frontWall.clone()
  backWall.position.z = z + depth/2
  coopGroup.add(backWall)
  
  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, height, depth),
    woodMat
  )
  leftWall.position.set(x - width/2, height/2, z)
  leftWall.castShadow = true
  leftWall.receiveShadow = true
  coopGroup.add(leftWall)
  
  const rightWall = leftWall.clone()
  rightWall.position.x = x + width/2
  coopGroup.add(rightWall)
  
  // Techo inclinado
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.5, 0.3, depth + 0.5),
    roofMat
  )
  roof.rotation.x = -0.2
  roof.position.set(x, height + 0.3, z)
  roof.castShadow = true
  coopGroup.add(roof)
  
  // Suelo
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.2, 0.1, depth - 0.2),
    new THREE.MeshStandardMaterial({ color: 0x8b7355 })
  )
  floor.position.set(x, 0.05, z)
  floor.receiveShadow = true
  coopGroup.add(floor)
  
  scene.add(coopGroup)
  return coopGroup
}

const chickenCoop = createChickenCoop(-15, 10)

// Crear gallinas
const createChicken = (isChick = false) => {
  const chicken = new THREE.Group()
  const scale = isChick ? 0.4 : 1
  const bodyMat = new THREE.MeshStandardMaterial({ color: isChick ? 0xf4d03f : 0xffffff })
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xff8c00 })
  const combMat = new THREE.MeshStandardMaterial({ color: 0xff0000 })
  
  // Cuerpo
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.4 * scale, 12, 12),
    bodyMat
  )
  body.position.y = 0.4 * scale
  body.castShadow = true
  chicken.add(body)
  
  // Cabeza
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.25 * scale, 12, 12),
    bodyMat
  )
  head.position.set(0.5 * scale, 0.6 * scale, 0)
  head.castShadow = true
  chicken.add(head)
  
  // Pico
  const beak = new THREE.Mesh(
    new THREE.ConeGeometry(0.08 * scale, 0.15 * scale, 8),
    beakMat
  )
  beak.rotation.z = Math.PI / 2
  beak.position.set(0.7 * scale, 0.6 * scale, 0)
  chicken.add(beak)
  
  // Cresta (solo para gallinas adultas)
  if (!isChick) {
    const comb = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.15, 0.1),
      combMat
    )
    comb.position.set(0.5 * scale, 0.75 * scale, 0)
    chicken.add(comb)
  }
  
  // Patas
  const legMat = new THREE.MeshStandardMaterial({ color: 0xff8c00 })
  const leg1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05 * scale, 0.05 * scale, 0.3 * scale, 8),
    legMat
  )
  leg1.position.set(-0.15 * scale, 0.15 * scale, 0.1 * scale)
  leg1.castShadow = true
  chicken.add(leg1)
  
  const leg2 = leg1.clone()
  leg2.position.set(0.15 * scale, 0.15 * scale, 0.1 * scale)
  chicken.add(leg2)
  
  return chicken
}

// Agregar gallinas y pollitos al gallinero
const chickens = []
const chickenPositions = [
  [-16, 9],
  [-14, 9],
  [-15, 11],
  [-13, 10.5],
  [-16.5, 10.5]
]

chickenPositions.forEach(([x, z], i) => {
  const isChick = i >= 3 // Los últimos son pollitos
  const chicken = createChicken(isChick)
  chicken.position.set(x, 0, z)
  chicken.rotation.y = Math.random() * Math.PI * 2
  scene.add(chicken)
  chickens.push(chicken)
})

const statusLabel = document.querySelector('[data-status]')
const tipLabel = document.querySelector('[data-tip]')

let isMounted = false
let mountedHorse = null
const pressedKeys = new Set()
const clock = new THREE.Clock()
const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
const upAxis = new THREE.Vector3(0, 1, 0)
const cameraOffset = new THREE.Vector3(0, 4, 8)
const lookOffset = new THREE.Vector3(0, 2, 0)

const updateStatusText = () => {
  if (!statusLabel) return
  if (isMounted) {
    statusLabel.textContent = '¡Estás montando! Usa WASD o las flechas para cabalgar.'
    statusLabel.classList.add('status--mounted')
  } else {
    statusLabel.textContent = 'Explora el rancho. Haz clic en un caballo para montarlo.'
    statusLabel.classList.remove('status--mounted')
  }
}

const mountHorse = (horse) => {
  if (isMounted) return
  isMounted = true
  mountedHorse = horse
  document.body.classList.add('mounted')
  controls.enabled = false
  updateStatusText()
  if (tipLabel) tipLabel.textContent = 'Mantén presionado espacio para galopar. Presiona Esc para bajar.'
}

const dismountHorse = () => {
  if (!isMounted) return
  isMounted = false
  mountedHorse = null
  document.body.classList.remove('mounted')
  controls.enabled = true
  updateStatusText()
  if (tipLabel) {
    tipLabel.textContent = 'Explora libremente con el mouse o vuelve a subirte haciendo clic en un caballo.'
  }
}

updateStatusText()

const clampPosition = (vector, limit = 35) => {
  vector.x = THREE.MathUtils.clamp(vector.x, -limit, limit)
  vector.z = THREE.MathUtils.clamp(vector.z, -limit, limit)
}

const handlePointerDown = (event) => {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1

  raycaster.setFromCamera(pointer, camera)
  
  // Verificar si se hizo clic en algún caballo
  for (const horse of horses) {
    const intersects = raycaster.intersectObject(horse, true)
    if (intersects.length > 0) {
      mountHorse(horse)
      return
    }
  }
}

canvas.addEventListener('pointerdown', handlePointerDown)

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase()
  if (key === 'escape') {
    dismountHorse()
    return
  }

  const controlKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ']
  if (controlKeys.includes(key)) {
    event.preventDefault()
  }
  pressedKeys.add(key)
})

window.addEventListener('keyup', (event) => {
  pressedKeys.delete(event.key.toLowerCase())
})

const animateHorse = (delta) => {
  if (!isMounted || !mountedHorse) return

  const turnSpeed = 2.2
  const walkSpeed = 6
  const gallopSpeed = 12

  const left = pressedKeys.has('a') || pressedKeys.has('arrowleft')
  const right = pressedKeys.has('d') || pressedKeys.has('arrowright')
  const forward = pressedKeys.has('w') || pressedKeys.has('arrowup')
  const backward = pressedKeys.has('s') || pressedKeys.has('arrowdown')
  const gallop = pressedKeys.has(' ')

  if (left) {
    mountedHorse.rotation.y += turnSpeed * delta
  } else if (right) {
    mountedHorse.rotation.y -= turnSpeed * delta
  }

  let moveFactor = 0
  if (forward) moveFactor += 1
  if (backward) moveFactor -= 0.5

  if (moveFactor !== 0) {
    const speed = gallop ? gallopSpeed : walkSpeed
    const direction = new THREE.Vector3(
      Math.sin(mountedHorse.rotation.y),
      0,
      Math.cos(mountedHorse.rotation.y)
    )
    direction.multiplyScalar(moveFactor * speed * delta)
    mountedHorse.position.add(direction)
    clampPosition(mountedHorse.position, 33)
  }

  const desiredCamera = mountedHorse.position
    .clone()
    .add(cameraOffset.clone().applyAxisAngle(upAxis, mountedHorse.rotation.y))

  camera.position.lerp(desiredCamera, 1 - Math.pow(0.001, delta))
  const lookTarget = mountedHorse.position.clone().add(lookOffset)
  camera.lookAt(lookTarget)
}

// Animación simple para las vacas
const animateCows = (delta) => {
  cows.forEach((cow, index) => {
    const time = Date.now() * 0.001
    const baseAngle = (index / cows.length) * Math.PI * 2
    const radius = 3
    cow.position.x = -15 + Math.cos(baseAngle + time * 0.1) * radius
    cow.position.z = -10 + Math.sin(baseAngle + time * 0.1) * radius
    cow.rotation.y = baseAngle + time * 0.1 + Math.PI / 2
  })
}

// Animación simple para las gallinas
const animateChickens = (delta) => {
  chickens.forEach((chicken, index) => {
    const time = Date.now() * 0.001
    const baseX = chicken.position.x
    const baseZ = chicken.position.z
    chicken.position.x = baseX + Math.sin(time * 0.5 + index) * 0.3
    chicken.position.z = baseZ + Math.cos(time * 0.5 + index) * 0.3
  })
}

const animate = () => {
  const delta = clock.getDelta()
  requestAnimationFrame(animate)
  animateHorse(delta)
  animateCows(delta)
  animateChickens(delta)

  if (!isMounted) {
    controls.update()
  }

  renderer.render(scene, camera)
}

animate()

const handleResize = () => {
  const { innerWidth, innerHeight } = window
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
}

window.addEventListener('resize', handleResize)
