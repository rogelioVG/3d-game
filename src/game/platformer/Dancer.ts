/**
 * AI-EDITABLE: Dancer NPC
 *
 * This file contains the dancer NPC logic that dances in sync with other dancers.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';

export class Dancer {
  private engine: Engine;
  private mesh: THREE.Mesh;
  private position: THREE.Vector3;
  private basePosition: THREE.Vector3;
  private time: number = 0;

  // Dance settings
  private readonly danceRadius = 2;
  private readonly danceSpeed = 2;

  constructor(engine: Engine, position: THREE.Vector3, color: number = 0x4ecdc4) {
    this.engine = engine;
    this.basePosition = position.clone();
    this.position = position.clone();

    // Create dancer mesh (capsule)
    const dancerGeometry = new THREE.CapsuleGeometry(0.4, 0.8, 8, 16);
    const dancerMaterial = new THREE.MeshStandardMaterial({ color });
    this.mesh = new THREE.Mesh(dancerGeometry, dancerMaterial);
    this.mesh.castShadow = true;
    engine.scene.add(this.mesh);

    console.log('[Dancer] Created at', position);
  }

  update(deltaTime: number, globalTime: number): void {
    // All dancers use the same globalTime to dance in sync
    this.time = globalTime;

    // Dance pattern: circular movement synchronized with all dancers
    const angle = this.time * this.danceSpeed;
    const offsetX = Math.cos(angle) * this.danceRadius;
    const offsetZ = Math.sin(angle) * this.danceRadius;

    // Update position with dance movement
    this.position.x = this.basePosition.x + offsetX;
    this.position.z = this.basePosition.z + offsetZ;

    // Rotate dancer to face movement direction
    const rotationAngle = angle + Math.PI / 2;
    this.mesh.rotation.y = rotationAngle;

    // Update mesh position
    this.mesh.position.copy(this.position);
  }

  getPosition(): THREE.Vector3 {
    return this.position.clone();
  }

  dispose(): void {
    this.engine.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    console.log('[Dancer] Disposed');
  }
}
