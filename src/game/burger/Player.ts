/**
 * Player - The employee character
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import type { Ingredient, IngredientType } from './types';
import { IngredientFactory } from './Ingredient';
import { BurgerBuilder } from './Burger';

export class Player {
  private engine: Engine;
  private mesh: THREE.Group;
  private velocity: THREE.Vector3 = new THREE.Vector3();
  private speed: number = 5;
  private currentIngredient: Ingredient | null = null;
  private currentBurger: BurgerBuilder | null = null;
  private isCooking: boolean = false;
  private cookingTime: number = 0;
  private readonly COOKING_DURATION: number = 2; // seconds

  constructor(engine: Engine) {
    this.engine = engine;
    this.mesh = this.createPlayerMesh();
    this.mesh.position.set(0, 1, 0);
    engine.scene.add(this.mesh);
  }

  private createPlayerMesh(): THREE.Group {
    const group = new THREE.Group();

    // Body
    const bodyGeometry = new THREE.BoxGeometry(0.6, 1, 0.4);
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xff6b6b });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.5;
    body.castShadow = true;
    group.add(body);

    // Head
    const headGeometry = new THREE.SphereGeometry(0.25, 16, 16);
    const headMaterial = new THREE.MeshStandardMaterial({ color: 0xffdbac });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.4;
    head.castShadow = true;
    group.add(head);

    // Hat (Carls Jr style)
    const hatGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16);
    const hatMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    const hat = new THREE.Mesh(hatGeometry, hatMaterial);
    hat.position.y = 1.5;
    group.add(hat);

    return group;
  }

  update(deltaTime: number): void {
    // Handle input
    const input = this.engine.input;
    const moveVector = new THREE.Vector3();

    if (input.isKeyPressed('KeyW') || input.isKeyPressed('ArrowUp')) {
      moveVector.z -= 1;
    }
    if (input.isKeyPressed('KeyS') || input.isKeyPressed('ArrowDown')) {
      moveVector.z += 1;
    }
    if (input.isKeyPressed('KeyA') || input.isKeyPressed('ArrowLeft')) {
      moveVector.x -= 1;
    }
    if (input.isKeyPressed('KeyD') || input.isKeyPressed('ArrowRight')) {
      moveVector.x += 1;
    }

    // Normalize and apply speed
    if (moveVector.length() > 0) {
      moveVector.normalize();
      moveVector.multiplyScalar(this.speed * deltaTime);
      this.mesh.position.add(moveVector);
      
      // Rotate player to face movement direction
      if (moveVector.length() > 0.01) {
        const angle = Math.atan2(moveVector.x, moveVector.z);
        this.mesh.rotation.y = angle;
      }
    }

    // Update cooking timer
    if (this.isCooking) {
      this.cookingTime += deltaTime;
      if (this.cookingTime >= this.COOKING_DURATION) {
        this.isCooking = false;
        this.cookingTime = 0;
        // Convert raw patty to cooked patty
        if (this.currentIngredient && this.currentIngredient.type === 'patty') {
          this.currentIngredient.mesh.geometry.dispose();
          if (!Array.isArray(this.currentIngredient.mesh.material)) {
            this.currentIngredient.mesh.material.dispose();
          }
          const cookedPatty = IngredientFactory.createIngredient('patty', true);
          this.currentIngredient = cookedPatty;
          this.mesh.remove(this.mesh.children.find(c => c.userData.isIngredient));
          cookedPatty.mesh.userData.isIngredient = true;
          this.mesh.add(cookedPatty.mesh);
          cookedPatty.mesh.position.set(0, 1.8, 0.5);
        }
      }
    }

    // Update ingredient/burger position if carrying
    if (this.currentIngredient) {
      const ingredientMesh = this.currentIngredient.mesh;
      if (ingredientMesh.parent !== this.mesh) {
        this.mesh.add(ingredientMesh);
      }
      ingredientMesh.position.set(0, 1.8, 0.5);
      ingredientMesh.rotation.y += deltaTime * 2;
    }

    if (this.currentBurger) {
      const burgerMesh = this.currentBurger.getMesh();
      if (burgerMesh.parent !== this.mesh) {
        this.mesh.add(burgerMesh);
      }
      burgerMesh.position.set(0, 1.8, 0.5);
    }
  }

  pickUpIngredient(ingredientType: IngredientType): boolean {
    if (this.currentIngredient || this.currentBurger) {
      return false; // Already carrying something
    }

    this.currentIngredient = IngredientFactory.createIngredient(ingredientType);
    this.currentIngredient.mesh.userData.isIngredient = true;
    this.mesh.add(this.currentIngredient.mesh);
    this.currentIngredient.mesh.position.set(0, 1.8, 0.5);
    return true;
  }

  startCooking(): boolean {
    if (this.currentIngredient?.type === 'patty' && !this.currentIngredient.cooked && !this.isCooking) {
      this.isCooking = true;
      this.cookingTime = 0;
      return true;
    }
    return false;
  }

  addIngredientToBurger(): boolean {
    if (!this.currentIngredient) {
      return false;
    }

    if (!this.currentBurger) {
      this.currentBurger = new BurgerBuilder();
    }

    this.currentBurger.addIngredient(this.currentIngredient);
    this.mesh.remove(this.currentIngredient.mesh);
    this.currentIngredient = null;
    return true;
  }

  getCurrentIngredient(): Ingredient | null {
    return this.currentIngredient;
  }

  getCurrentBurger(): BurgerBuilder | null {
    return this.currentBurger;
  }

  dropBurger(): BurgerBuilder | null {
    const burger = this.currentBurger;
    if (burger) {
      this.mesh.remove(burger.getMesh());
      this.currentBurger = null;
    }
    return burger;
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position.clone();
  }

  getMesh(): THREE.Group {
    return this.mesh;
  }

  dispose(): void {
    if (this.currentIngredient) {
      this.currentIngredient.mesh.geometry.dispose();
      if (!Array.isArray(this.currentIngredient.mesh.material)) {
        this.currentIngredient.mesh.material.dispose();
      }
    }
    if (this.currentBurger) {
      this.currentBurger.dispose();
    }
    // Note: mesh disposal handled by scene cleanup
  }
}
