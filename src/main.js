import './style.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const app = document.querySelector('#app')

app.innerHTML = `
  <canvas id="wedding-canvas"></canvas>
  <section class="hud">
    <div class="hud__header">
      <h1>Boda Mexicana</h1>
      <p class="status" data-status>Explora el salón de eventos</p>
    </div>
    <p data-tip>Usa el mouse para explorar la escena. Observa la pista de baile y el grupo versátil.</p>
    <ul class="actions">
      <li><strong>Mouse</strong> Rotar cámara</li>
      <li><strong>Rueda</strong> Acercar/Alejar</li>
      <li><strong>Click + Arrastrar</strong> Mover vista</li>
    </ul>
  </section>
`

const canvas = document.getElementById('wedding-canvas')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x1a0f0a)
scene.fog = new THREE.Fog(0x1a0f0a, 30, 80)

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  200
)
camera.position.set(15, 12, 15)

const controls = new OrbitControls(camera, renderer.domElement)
controls.target.set(0, 3, 0)
controls.enableDamping = true
controls.maxPolarAngle = Math.PI / 1.8
controls.minDistance = 5
controls.maxDistance = 40

// Iluminación cálida para el salón
const ambientLight = new THREE.AmbientLight(0xfff5e1, 0.4)
scene.add(ambientLight)

// Luces principales del salón
const mainLight = new THREE.DirectionalLight(0xfff5e1, 0.8)
mainLight.position.set(0, 15, 0)
mainLight.castShadow = true
mainLight.shadow.mapSize.set(2048, 2048)
mainLight.shadow.camera.left = -25
mainLight.shadow.camera.right = 25
mainLight.shadow.camera.top = 25
mainLight.shadow.camera.bottom = -25
mainLight.shadow.camera.near = 0.1
mainLight.shadow.camera.far = 50
scene.add(mainLight)

// Luces de color para ambiente festivo
const redLight = new THREE.PointLight(0xff4444, 0.6, 20)
redLight.position.set(-8, 8, -8)
scene.add(redLight)

const greenLight = new THREE.PointLight(0x44ff44, 0.6, 20)
greenLight.position.set(8, 8, 8)
scene.add(greenLight)

const whiteLight = new THREE.PointLight(0xffffff, 0.8, 15)
whiteLight.position.set(0, 10, 0)
scene.add(whiteLight)

// Crear el salón de eventos
const hallSize = 40
const wallHeight = 12
const wallThickness = 0.5

// Piso del salón
const floorMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x3a2a1f,
  roughness: 0.7,
  metalness: 0.1
})
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(hallSize, hallSize),
  floorMaterial
)
floor.rotation.x = -Math.PI / 2
floor.receiveShadow = true
scene.add(floor)

// Pista de baile central (el centro de la escena)
const danceFloorSize = 12
const danceFloorMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x2a1a0f,
  roughness: 0.3,
  metalness: 0.2
})
const danceFloor = new THREE.Mesh(
  new THREE.CircleGeometry(danceFloorSize / 2, 32),
  danceFloorMaterial
)
danceFloor.rotation.x = -Math.PI / 2
danceFloor.position.y = 0.01
danceFloor.receiveShadow = true
scene.add(danceFloor)

// Patrón de pista de baile (tablones de madera)
for (let i = 0; i < 8; i++) {
  const plank = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.02, danceFloorSize),
    new THREE.MeshStandardMaterial({ color: 0x1a0f0a })
  )
  plank.rotation.x = -Math.PI / 2
  plank.position.set((i - 3.5) * 0.3, 0.02, 0)
  scene.add(plank)
}

// Paredes del salón
const wallMaterial = new THREE.MeshStandardMaterial({ 
  color: 0xf5e6d3,
  roughness: 0.8
})

// Pared frontal (donde está el escenario)
const frontWall = new THREE.Mesh(
  new THREE.BoxGeometry(hallSize, wallHeight, wallThickness),
  wallMaterial
)
frontWall.position.set(0, wallHeight / 2, -hallSize / 2)
frontWall.receiveShadow = true
scene.add(frontWall)

// Pared trasera
const backWall = new THREE.Mesh(
  new THREE.BoxGeometry(hallSize, wallHeight, wallThickness),
  wallMaterial
)
backWall.position.set(0, wallHeight / 2, hallSize / 2)
backWall.receiveShadow = true
scene.add(backWall)

// Pared izquierda
const leftWall = new THREE.Mesh(
  new THREE.BoxGeometry(wallThickness, wallHeight, hallSize),
  wallMaterial
)
leftWall.position.set(-hallSize / 2, wallHeight / 2, 0)
leftWall.receiveShadow = true
scene.add(leftWall)

// Pared derecha
const rightWall = new THREE.Mesh(
  new THREE.BoxGeometry(wallThickness, wallHeight, hallSize),
  wallMaterial
)
rightWall.position.set(hallSize / 2, wallHeight / 2, 0)
rightWall.receiveShadow = true
scene.add(rightWall)

// Techo
const ceilingMaterial = new THREE.MeshStandardMaterial({ 
  color: 0xe8dcc8,
  roughness: 0.9
})
const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(hallSize, hallSize),
  ceilingMaterial
)
ceiling.rotation.x = Math.PI / 2
ceiling.position.y = wallHeight
ceiling.receiveShadow = true
scene.add(ceiling)

// Escenario para el grupo versátil (frente a la pista de baile)
const stageWidth = 8
const stageDepth = 3
const stageHeight = 0.3
const stageMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x8b4513,
  roughness: 0.6
})

const stage = new THREE.Mesh(
  new THREE.BoxGeometry(stageWidth, stageHeight, stageDepth),
  stageMaterial
)
stage.position.set(0, stageHeight / 2, -danceFloorSize / 2 - stageDepth / 2 - 2)
stage.castShadow = true
stage.receiveShadow = true
scene.add(stage)

// Borde del escenario
const stageBorder = new THREE.Mesh(
  new THREE.BoxGeometry(stageWidth + 0.2, 0.1, stageDepth + 0.2),
  new THREE.MeshStandardMaterial({ color: 0x654321 })
)
stageBorder.position.set(0, stageHeight + 0.05, stage.position.z)
scene.add(stageBorder)

// Crear grupo versátil (músicos)
const createMusician = (x, instrumentColor = 0x4a4a4a) => {
  const group = new THREE.Group()
  
  // Cuerpo
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 1.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x2c2c2c })
  )
  body.position.y = 0.6
  body.castShadow = true
  group.add(body)
  
  // Cabeza
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xffdbac })
  )
  head.position.y = 1.5
  head.castShadow = true
  group.add(head)
  
  // Instrumento (guitarra o teclado)
  const instrument = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.05, 0.3),
    new THREE.MeshStandardMaterial({ color: instrumentColor })
  )
  instrument.position.set(0.4, 0.8, 0)
  instrument.castShadow = true
  group.add(instrument)
  
  group.position.set(x, stageHeight, stage.position.z)
  return group
}

// Crear varios músicos
const musicians = []
const musicianPositions = [-2.5, -0.8, 0.8, 2.5]
const instrumentColors = [0x8b4513, 0x2c2c2c, 0x654321, 0x4a4a4a]

musicianPositions.forEach((x, i) => {
  const musician = createMusician(x, instrumentColors[i])
  musicians.push(musician)
  scene.add(musician)
})

// Micrófonos en el escenario
const createMicrophone = (x) => {
  const micGroup = new THREE.Group()
  
  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x333333 })
  )
  stand.position.y = 0.75
  micGroup.add(stand)
  
  const mic = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a })
  )
  mic.position.y = 1.5
  micGroup.add(mic)
  
  micGroup.position.set(x, stageHeight, stage.position.z - 0.5)
  return micGroup
}

const mic1 = createMicrophone(-1.2)
const mic2 = createMicrophone(1.2)
scene.add(mic1)
scene.add(mic2)

// Altavoces en el escenario
const createSpeaker = (x, side) => {
  const speaker = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 1.2, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a })
  )
  speaker.position.set(x, stageHeight + 0.6, stage.position.z + side * 0.3)
  speaker.castShadow = true
  return speaker
}

scene.add(createSpeaker(-3.5, -1))
scene.add(createSpeaker(3.5, -1))

// Mesas alrededor de la pista de baile
const createTable = (x, z) => {
  const tableGroup = new THREE.Group()
  
  // Mesa
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.2, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0x8b4513 })
  )
  tableTop.position.y = 0.75
  tableTop.castShadow = true
  tableTop.receiveShadow = true
  tableGroup.add(tableTop)
  
  // Base de la mesa
  const tableBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.2, 0.7, 8),
    new THREE.MeshStandardMaterial({ color: 0x654321 })
  )
  tableBase.position.y = 0.35
  tableBase.castShadow = true
  tableGroup.add(tableBase)
  
  // Mantel decorativo (colores mexicanos)
  const tablecloth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 0.02, 16),
    new THREE.MeshStandardMaterial({ 
      color: Math.random() > 0.5 ? 0xff0000 : 0x00ff00,
      roughness: 0.9
    })
  )
  tablecloth.position.y = 0.72
  tableGroup.add(tablecloth)
  
  // Centro de mesa (flores)
  const centerpiece = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.3, 8),
    new THREE.MeshStandardMaterial({ color: 0xffd700 })
  )
  centerpiece.position.y = 0.9
  centerpiece.castShadow = true
  tableGroup.add(centerpiece)
  
  // Pétalos de flores
  for (let i = 0; i < 6; i++) {
    const petal = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshStandardMaterial({ 
        color: Math.random() > 0.5 ? 0xff1493 : 0xff6347 
      })
    )
    const angle = (i / 6) * Math.PI * 2
    petal.position.set(
      Math.cos(angle) * 0.2,
      0.95,
      Math.sin(angle) * 0.2
    )
    tableGroup.add(petal)
  }
  
  tableGroup.position.set(x, 0, z)
  return tableGroup
}

// Crear mesas alrededor de la pista
const tablePositions = [
  [-8, 6], [0, 6], [8, 6],
  [-8, -6], [0, -6], [8, -6],
  [-10, 0], [10, 0]
]

tablePositions.forEach(([x, z]) => {
  const table = createTable(x, z)
  scene.add(table)
})

// Sillas alrededor de las mesas
const createChair = (x, z, rotation) => {
  const chairGroup = new THREE.Group()
  
  // Asiento
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.1, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x654321 })
  )
  seat.position.y = 0.4
  seat.castShadow = true
  chairGroup.add(seat)
  
  // Respaldo
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.6, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x654321 })
  )
  back.position.set(0, 0.7, -0.2)
  back.castShadow = true
  chairGroup.add(back)
  
  // Patas
  const legGeometry = new THREE.BoxGeometry(0.05, 0.4, 0.05)
  const legMaterial = new THREE.MeshStandardMaterial({ color: 0x4a2f1b })
  const legPositions = [
    [-0.2, 0.2, -0.2],
    [0.2, 0.2, -0.2],
    [-0.2, 0.2, 0.2],
    [0.2, 0.2, 0.2]
  ]
  
  legPositions.forEach(([px, py, pz]) => {
    const leg = new THREE.Mesh(legGeometry, legMaterial)
    leg.position.set(px, py, pz)
    leg.castShadow = true
    chairGroup.add(leg)
  })
  
  chairGroup.position.set(x, 0, z)
  chairGroup.rotation.y = rotation
  return chairGroup
}

// Agregar sillas alrededor de cada mesa
tablePositions.forEach(([tx, tz]) => {
  const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2]
  angles.forEach((angle, i) => {
    const distance = 1.5
    const chairX = tx + Math.cos(angle) * distance
    const chairZ = tz + Math.sin(angle) * distance
    const chair = createChair(chairX, chairZ, angle + Math.PI)
    scene.add(chair)
  })
})

// Decoraciones de papel picado (banderines mexicanos)
const createPapelPicado = (startX, endX, y, z, color) => {
  const group = new THREE.Group()
  const count = 8
  const step = (endX - startX) / count
  
  for (let i = 0; i < count; i++) {
    const x = startX + i * step
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.6),
      new THREE.MeshStandardMaterial({ 
        color: color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      })
    )
    flag.position.set(x, y, z)
    flag.rotation.y = Math.PI / 2
    group.add(flag)
  }
  
  return group
}

// Papel picado en colores mexicanos (verde, blanco, rojo)
const papelPicado1 = createPapelPicado(-hallSize/2 + 2, hallSize/2 - 2, 9, -hallSize/2 + 1, 0xff0000)
scene.add(papelPicado1)

const papelPicado2 = createPapelPicado(-hallSize/2 + 2, hallSize/2 - 2, 8.5, -hallSize/2 + 1, 0xffffff)
scene.add(papelPicado2)

const papelPicado3 = createPapelPicado(-hallSize/2 + 2, hallSize/2 - 2, 8, -hallSize/2 + 1, 0x00ff00)
scene.add(papelPicado3)

// Luces decorativas colgantes
const createHangingLight = (x, z, color) => {
  const group = new THREE.Group()
  
  // Cable
  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 2, 8),
    new THREE.MeshStandardMaterial({ color: 0x333333 })
  )
  cable.position.y = wallHeight - 1
  group.add(cable)
  
  // Lámpara
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 16, 16),
    new THREE.MeshStandardMaterial({ 
      color: color,
      emissive: color,
      emissiveIntensity: 0.5
    })
  )
  lamp.position.y = wallHeight - 2
  group.add(lamp)
  
  // Luz puntual
  const light = new THREE.PointLight(color, 0.5, 5)
  light.position.set(0, wallHeight - 2, 0)
  group.add(light)
  
  group.position.set(x, 0, z)
  return group
}

// Luces decorativas alrededor del salón
const lightPositions = [
  [-12, -12, 0xff4444],
  [12, -12, 0x44ff44],
  [-12, 12, 0xffff44],
  [12, 12, 0xff44ff],
  [0, -15, 0xffffff]
]

lightPositions.forEach(([x, z, color]) => {
  const light = createHangingLight(x, z, color)
  scene.add(light)
})

// Arreglos florales en las esquinas
const createFlowerArrangement = (x, z) => {
  const group = new THREE.Group()
  
  // Maceta
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.25, 0.4, 16),
    new THREE.MeshStandardMaterial({ color: 0x8b4513 })
  )
  pot.position.y = 0.2
  group.add(pot)
  
  // Tallos y flores
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x228b22 })
    )
    stem.position.set(
      Math.cos(angle) * 0.15,
      0.6,
      Math.sin(angle) * 0.15
    )
    group.add(stem)
    
    // Flor
    const flower = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 16, 16),
      new THREE.MeshStandardMaterial({ 
        color: Math.random() > 0.5 ? 0xff1493 : 0xff6347 
      })
    )
    flower.position.set(
      Math.cos(angle) * 0.15,
      1.0,
      Math.sin(angle) * 0.15
    )
    group.add(flower)
  }
  
  group.position.set(x, 0, z)
  return group
}

// Arreglos florales en las esquinas del salón
const flowerPositions = [
  [-hallSize/2 + 1, -hallSize/2 + 1],
  [hallSize/2 - 1, -hallSize/2 + 1],
  [-hallSize/2 + 1, hallSize/2 - 1],
  [hallSize/2 - 1, hallSize/2 - 1]
]

flowerPositions.forEach(([x, z]) => {
  const flowers = createFlowerArrangement(x, z)
  scene.add(flowers)
})

// Animación de los músicos (movimiento sutil)
const clock = new THREE.Clock()

const animateMusicians = (delta) => {
  musicians.forEach((musician, index) => {
    // Movimiento sutil de balanceo al ritmo de la música
    const time = clock.getElapsedTime()
    musician.rotation.z = Math.sin(time * 2 + index) * 0.05
    musician.position.y = stageHeight + Math.sin(time * 3 + index) * 0.1
  })
}

// Animación de las luces (parpadeo suave)
const animateLights = (delta) => {
  const time = clock.getElapsedTime()
  
  // Hacer que las luces de color pulsen suavemente
  redLight.intensity = 0.4 + Math.sin(time * 2) * 0.2
  greenLight.intensity = 0.4 + Math.sin(time * 2 + Math.PI / 2) * 0.2
  whiteLight.intensity = 0.6 + Math.sin(time * 1.5) * 0.2
}

const animate = () => {
  const delta = clock.getDelta()
  requestAnimationFrame(animate)
  
  animateMusicians(delta)
  animateLights(delta)
  
  controls.update()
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
