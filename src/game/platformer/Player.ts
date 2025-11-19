/**
 * AI-EDITABLE: Player Controller
 *
 * This file contains the player character logic including movement,
 * camera controls, jumping, and collision detection.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import type { Platform } from './Platform';

export class Player {
  private engine: Engine;
  private mesh: THREE.Group;
  private indicator: THREE.Mesh;

  // Player state
  private position: THREE.Vector3;
  private velocity: THREE.Vector3;
  private rotation: number = 0;
  private onGround: boolean = false;

  // Player settings
  private readonly speed = 0.1;
  private readonly jumpForce = 0.4;
  private readonly gravity = -0.015;

  // Camera settings
  private cameraDistance = 8;
  private cameraHeight = 4;
  private cameraRotationY = 0;
  private cameraRotationX = 0.3;

  constructor(engine: Engine) {
    this.engine = engine;
    this.position = new THREE.Vector3(0, 2, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);

    // Create hamburger player mesh (layered burger)
    const burgerGroup = new THREE.Group();
    
    // Bottom bun (brown)
    const bottomBunGeometry = new THREE.CylinderGeometry(0.6, 0.6, 0.3, 16);
    const bunMaterial = new THREE.MeshStandardMaterial({ color: 0xd4a574 });
    const bottomBun = new THREE.Mesh(bottomBunGeometry, bunMaterial);
    bottomBun.position.y = -0.5;
    bottomBun.castShadow = true;
    burgerGroup.add(bottomBun);
    
    // Patty (brown)
    const pattyGeometry = new THREE.CylinderGeometry(0.55, 0.55, 0.2, 16);
    const pattyMaterial = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
    const patty = new THREE.Mesh(pattyGeometry, pattyMaterial);
    patty.position.y = -0.3;
    patty.castShadow = true;
    burgerGroup.add(patty);
    
    // Cheese (yellow)
    const cheeseGeometry = new THREE.CylinderGeometry(0.55, 0.55, 0.1, 16);
    const cheeseMaterial = new THREE.MeshStandardMaterial({ color: 0xffd700 });
    const cheese = new THREE.Mesh(cheeseGeometry, cheeseMaterial);
    cheese.position.y = -0.15;
    cheese.castShadow = true;
    burgerGroup.add(cheese);
    
    // Lettuce (green)
    const lettuceGeometry = new THREE.CylinderGeometry(0.6, 0.5, 0.15, 16);
    const lettuceMaterial = new THREE.MeshStandardMaterial({ color: 0x90ee90 });
    const lettuce = new THREE.Mesh(lettuceGeometry, lettuceMaterial);
    lettuce.position.y = -0.05;
    lettuce.castShadow = true;
    burgerGroup.add(lettuce);
    
    // Tomato (red)
    const tomatoGeometry = new THREE.CylinderGeometry(0.5, 0.5, 0.1, 16);
    const tomatoMaterial = new THREE.MeshStandardMaterial({ color: 0xff6347 });
    const tomato = new THREE.Mesh(tomatoGeometry, tomatoMaterial);
    tomato.position.y = 0.05;
    tomato.castShadow = true;
    burgerGroup.add(tomato);
    
    // Top bun (brown, slightly domed)
    const topBunGeometry = new THREE.CylinderGeometry(0.6, 0.5, 0.3, 16);
    const topBun = new THREE.Mesh(topBunGeometry, bunMaterial);
    topBun.position.y = 0.25;
    topBun.castShadow = true;
    burgerGroup.add(topBun);
    
    this.mesh = burgerGroup;
    this.mesh.castShadow = true;
    engine.scene.add(this.mesh);

    // Create direction indicator (yellow cone) - sesame seed on top bun
    const indicatorGeometry = new THREE.ConeGeometry(0.15, 0.2, 8);
    const indicatorMaterial = new THREE.MeshStandardMaterial({ color: 0xf5deb3 });
    this.indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
    this.indicator.rotation.x = Math.PI / 2;
    this.indicator.position.z = 0.5;
    this.indicator.position.y = 0.35;
    this.mesh.add(this.indicator);

    console.log('[Player] Created');
  }

  update(deltaTime: number, platforms: Platform[], globalTime: number = 0): void {
    this.handleInput(globalTime);
    this.applyPhysics();
    this.checkCollisions(platforms);
    this.updateMesh();
    this.updateCamera();
  }

  private handleInput(globalTime: number = 0): void {
    const input = this.engine.input;
    const mobileInput = this.engine.mobileInput;
    const isMobile = mobileInput.isMobileControlsActive();

    const moveDirection = new THREE.Vector3();

    // Get movement input (keyboard or mobile joystick)
    if (isMobile) {
      // Mobile joystick input
      const joystick = mobileInput.getJoystickVector();
      moveDirection.x = joystick.x;
      moveDirection.z = joystick.y;
    } else {
      // Keyboard input
      const wPressed = input.isKeyPressed('KeyW');
      const sPressed = input.isKeyPressed('KeyS');
      const aPressed = input.isKeyPressed('KeyA');
      const dPressed = input.isKeyPressed('KeyD');

      // Check if all four keys are pressed simultaneously (cross pattern)
      const allKeysPressed = wPressed && sPressed && aPressed && dPressed;

      if (allKeysPressed) {
        // Cross pattern: follow the dancers' circular movement pattern
        // This creates a synchronized dance movement
        const danceSpeed = 2; // Same as dancers
        const angle = globalTime * danceSpeed;
        moveDirection.x = Math.cos(angle);
        moveDirection.z = Math.sin(angle);
      } else {
        // Normal movement
        if (wPressed) moveDirection.z += 1;
        if (sPressed) moveDirection.z -= 1;
        if (aPressed) moveDirection.x -= 1;
        if (dPressed) moveDirection.x += 1;
      }
    }

    // Apply movement
    if (moveDirection.length() > 0) {
      moveDirection.normalize();

      // Calculate movement relative to camera direction
      const angle = this.cameraRotationY;
      const forward = new THREE.Vector3(-Math.sin(angle), 0, -Math.cos(angle));
      const right = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));

      const worldMoveDirection = new THREE.Vector3();
      worldMoveDirection.addScaledVector(forward, moveDirection.z);
      worldMoveDirection.addScaledVector(right, moveDirection.x);
      worldMoveDirection.normalize();

      // Move player
      this.position.x += worldMoveDirection.x * this.speed;
      this.position.z += worldMoveDirection.z * this.speed;

      // Rotate player to face movement direction
      this.rotation = Math.atan2(worldMoveDirection.x, worldMoveDirection.z);
    }

    // Jump (keyboard or mobile button)
    const shouldJump = isMobile
      ? mobileInput.isJumpPressed()
      : input.isKeyPressed('Space');

    if (shouldJump && this.onGround) {
      this.velocity.y = this.jumpForce;
      this.onGround = false;
    }

    // Camera control (mouse or touch)
    if (isMobile) {
      // Mobile touch camera
      const touchDelta = mobileInput.getCameraDelta();
      this.cameraRotationY -= touchDelta.x * 0.005;
      this.cameraRotationX -= touchDelta.y * 0.005;
      this.cameraRotationX = Math.max(
        -Math.PI / 3,
        Math.min(Math.PI / 3, this.cameraRotationX)
      );
    } else if (input.isPointerLocked()) {
      // Mouse camera
      const mouseDelta = input.getMouseDelta();
      this.cameraRotationY -= mouseDelta.x * 0.002;
      this.cameraRotationX -= mouseDelta.y * 0.002;
      this.cameraRotationX = Math.max(
        -Math.PI / 3,
        Math.min(Math.PI / 3, this.cameraRotationX)
      );
    }
  }

  private applyPhysics(): void {
    // Apply gravity
    this.velocity.y += this.gravity;
    this.position.y += this.velocity.y;

    // Reset to spawn if fallen off the world
    if (this.position.y < -10) {
      this.position.set(0, 5, 0);
      this.velocity.set(0, 0, 0);
    }
  }

  private checkCollisions(platforms: Platform[]): void {
    this.onGround = false;

    for (const platform of platforms) {
      const bounds = platform.getBounds();
      const playerBottom = this.position.y - 1;
      const playerRadius = 0.5;

      // Check horizontal overlap
      if (
        this.position.x + playerRadius > bounds.min.x &&
        this.position.x - playerRadius < bounds.max.x &&
        this.position.z + playerRadius > bounds.min.z &&
        this.position.z - playerRadius < bounds.max.z
      ) {
        // Check vertical collision (landing on platform)
        if (
          playerBottom <= bounds.max.y &&
          playerBottom >= bounds.min.y &&
          this.velocity.y <= 0
        ) {
          this.position.y = bounds.max.y + 1;
          this.velocity.y = 0;
          this.onGround = true;
        }
      }
    }
  }

  private updateMesh(): void {
    // Update position for Group
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotation;
  }

  private updateCamera(): void {
    const camera = this.engine.camera;
    const cameraOffset = new THREE.Vector3();

    cameraOffset.x =
      Math.sin(this.cameraRotationY) *
      Math.cos(this.cameraRotationX) *
      this.cameraDistance;
    cameraOffset.y =
      Math.sin(this.cameraRotationX) * this.cameraDistance + this.cameraHeight;
    cameraOffset.z =
      Math.cos(this.cameraRotationY) *
      Math.cos(this.cameraRotationX) *
      this.cameraDistance;

    camera.position.copy(this.position).add(cameraOffset);

    // Prevent camera from going below ground
    if (camera.position.y < 0.5) {
      camera.position.y = 0.5;
    }

    camera.lookAt(this.position);
  }

  getPosition(): THREE.Vector3 {
    return this.position.clone();
  }

  dispose(): void {
    this.engine.scene.remove(this.mesh);
    
    // Dispose all burger parts
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (child.material instanceof THREE.Material) {
          child.material.dispose();
        }
      }
    });
    
    this.indicator.geometry.dispose();
    (this.indicator.material as THREE.Material).dispose();
    console.log('[Player] Disposed');
  }
}
