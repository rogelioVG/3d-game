/**
 * AI-EDITABLE: Ingredient Collectible
 *
 * This file contains the ingredient collectible logic.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';

export type IngredientType = 'lettuce' | 'cheese' | 'bacon' | 'tomato' | 'patty' | 'pickles';

export class Ingredient {
  private engine: Engine;
  private mesh: THREE.Mesh;
  private position: THREE.Vector3;
  private collected: boolean = false;
  private rotationSpeed: number = 0.02;
  private bobSpeed: number = 0.003;
  private bobAmount: number = 0.2;
  private baseY: number;
  private time: number = 0;

  public readonly type: IngredientType;

  constructor(engine: Engine, position: THREE.Vector3, type: IngredientType) {
    this.engine = engine;
    this.position = position.clone();
    this.baseY = position.y;
    this.type = type;

    // Create ingredient mesh based on type
    this.mesh = this.createIngredientMesh(type);
    this.mesh.position.copy(this.position);
    this.mesh.castShadow = true;
    engine.scene.add(this.mesh);

    console.log(`[Ingredient] Created ${type} at`, position);
  }

  private createIngredientMesh(type: IngredientType): THREE.Mesh {
    let geometry: THREE.BufferGeometry;
    let material: THREE.MeshStandardMaterial;

    switch (type) {
      case 'lettuce':
        geometry = new THREE.CylinderGeometry(0.3, 0.4, 0.15, 8);
        material = new THREE.MeshStandardMaterial({ color: 0x90ee90 });
        break;
      case 'cheese':
        geometry = new THREE.BoxGeometry(0.4, 0.3, 0.4);
        material = new THREE.MeshStandardMaterial({ color: 0xffd700 });
        break;
      case 'bacon':
        geometry = new THREE.BoxGeometry(0.5, 0.1, 0.3);
        material = new THREE.MeshStandardMaterial({ color: 0xcd5c5c });
        break;
      case 'tomato':
        geometry = new THREE.SphereGeometry(0.25, 16, 16);
        material = new THREE.MeshStandardMaterial({ color: 0xff6347 });
        break;
      case 'patty':
        geometry = new THREE.CylinderGeometry(0.35, 0.35, 0.2, 16);
        material = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
        break;
      case 'pickles':
        geometry = new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8);
        material = new THREE.MeshStandardMaterial({ color: 0x32cd32 });
        break;
    }

    const mesh = new THREE.Mesh(geometry, material);
    
    // Add glow effect
    material.emissive = new THREE.Color(material.color);
    material.emissiveIntensity = 0.3;
    
    return mesh;
  }

  update(deltaTime: number): void {
    if (this.collected) return;

    this.time += deltaTime;

    // Rotate ingredient
    this.mesh.rotation.y += this.rotationSpeed;

    // Bob up and down
    this.position.y = this.baseY + Math.sin(this.time * this.bobSpeed * 1000) * this.bobAmount;
    this.mesh.position.y = this.position.y;
  }

  checkCollection(playerPosition: THREE.Vector3, collectionRadius: number = 1.5): boolean {
    if (this.collected) return false;

    const distance = this.position.distanceTo(playerPosition);
    if (distance < collectionRadius) {
      this.collect();
      return true;
    }
    return false;
  }

  private collect(): void {
    this.collected = true;
    this.engine.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    console.log(`[Ingredient] Collected ${this.type}`);
  }

  isCollected(): boolean {
    return this.collected;
  }

  getPosition(): THREE.Vector3 {
    return this.position.clone();
  }

  dispose(): void {
    if (!this.collected) {
      this.engine.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      (this.mesh.material as THREE.Material).dispose();
    }
    console.log(`[Ingredient] Disposed ${this.type}`);
  }
}
