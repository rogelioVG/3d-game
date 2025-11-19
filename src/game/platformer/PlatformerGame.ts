/**
 * AI-EDITABLE: Platformer Game Implementation
 *
 * This file contains the main platformer game logic.
 * Feel free to modify, extend, or completely rewrite this file.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import type { Game } from '../../engine/Types';
import { Player } from './Player';
import { Platform } from './Platform';
import { Dancer } from './Dancer';
import { Ingredient, type IngredientType } from './Ingredient';

export class PlatformerGame implements Game {
  private engine: Engine;
  private player: Player;
  private platforms: Platform[] = [];
  private dancers: Dancer[] = [];
  private ingredients: Ingredient[] = [];
  private collectedIngredients: Set<IngredientType> = new Set();
  private globalTime: number = 0;

  constructor(engine: Engine) {
    this.engine = engine;

    // Setup lighting
    engine.createDefaultLighting();

    // Create ground
    this.createGround();

    // Create platforms
    this.createPlatforms();

    // Create player (hamburger)
    this.player = new Player(engine);

    // Create dancers around the center
    this.createDancers();

    // Create ingredients throughout the map
    this.createIngredients();

    // Setup UI for ingredient tracking
    this.setupIngredientUI();

    console.log('[PlatformerGame] Initialized');
  }

  private createDancers(): void {
    const dancerPositions = [
      new THREE.Vector3(5, 2, 0),
      new THREE.Vector3(-5, 2, 0),
      new THREE.Vector3(0, 2, 5),
      new THREE.Vector3(0, 2, -5),
      new THREE.Vector3(7, 2, 7),
      new THREE.Vector3(-7, 2, 7),
      new THREE.Vector3(7, 2, -7),
      new THREE.Vector3(-7, 2, -7),
    ];

    const colors = [
      0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7,
      0xdda15e, 0xbc6c25, 0x6c5ce7, 0xa29bfe,
    ];

    for (let i = 0; i < dancerPositions.length; i++) {
      const dancer = new Dancer(
        this.engine,
        dancerPositions[i],
        colors[i % colors.length]
      );
      this.dancers.push(dancer);
    }
  }

  private createGround(): void {
    const groundGeometry = new THREE.BoxGeometry(100, 1, 100);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a7c59,
      roughness: 0.8,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    this.engine.scene.add(ground);

    // Add ground as a platform for collision
    this.platforms.push(
      new Platform(this.engine, {
        position: new THREE.Vector3(0, -0.5, 0),
        size: new THREE.Vector3(100, 1, 100),
        color: 0x4a7c59,
        visible: false, // Ground mesh is already added
      })
    );
  }

  private createPlatforms(): void {
    const platformConfigs = [
      { x: 5, y: 1, z: 0, w: 4, h: 0.5, d: 4, color: 0x8b4513 },
      { x: 10, y: 2, z: 5, w: 4, h: 0.5, d: 4, color: 0xa0522d },
      { x: 0, y: 1.5, z: -8, w: 6, h: 0.5, d: 4, color: 0x8b4513 },
      { x: -8, y: 2.5, z: -5, w: 4, h: 0.5, d: 4, color: 0xa0522d },
      { x: -5, y: 1, z: 8, w: 5, h: 0.5, d: 5, color: 0x8b4513 },
      { x: 8, y: 3, z: -8, w: 4, h: 0.5, d: 4, color: 0xa0522d },
      { x: 15, y: 1.5, z: -10, w: 5, h: 0.5, d: 5, color: 0x8b4513 },
      { x: -15, y: 2, z: 10, w: 4, h: 0.5, d: 4, color: 0xa0522d },
      { x: -12, y: 3, z: -12, w: 4, h: 0.5, d: 4, color: 0x8b4513 },
      { x: 18, y: 2.5, z: 8, w: 5, h: 0.5, d: 4, color: 0xa0522d },
      { x: 20, y: 1, z: 15, w: 4, h: 0.5, d: 4, color: 0x8b4513 },
      { x: -18, y: 1.5, z: -8, w: 5, h: 0.5, d: 5, color: 0xa0522d },
      { x: 12, y: 4, z: -15, w: 4, h: 0.5, d: 4, color: 0x8b4513 },
      { x: -10, y: 1, z: 15, w: 6, h: 0.5, d: 4, color: 0xa0522d },
      { x: 25, y: 3, z: 0, w: 4, h: 0.5, d: 4, color: 0x8b4513 },
      { x: -20, y: 2.5, z: 5, w: 5, h: 0.5, d: 5, color: 0xa0522d },
      { x: 8, y: 2, z: 20, w: 4, h: 0.5, d: 4, color: 0x8b4513 },
      { x: -8, y: 3.5, z: -18, w: 4, h: 0.5, d: 4, color: 0xa0522d },
      { x: 0, y: 2, z: 22, w: 5, h: 0.5, d: 5, color: 0x8b4513 },
      { x: 15, y: 1, z: -20, w: 4, h: 0.5, d: 4, color: 0xa0522d },
      { x: -25, y: 1.5, z: -2, w: 5, h: 0.5, d: 4, color: 0x8b4513 },
    ];

    for (const config of platformConfigs) {
      const platform = new Platform(this.engine, {
        position: new THREE.Vector3(config.x, config.y, config.z),
        size: new THREE.Vector3(config.w, config.h, config.d),
        color: config.color,
      });
      this.platforms.push(platform);
    }
  }

  update(deltaTime: number): void {
    // Update global time for synchronized dancing
    this.globalTime += deltaTime;

    // Update all dancers (they all dance the same way)
    for (const dancer of this.dancers) {
      dancer.update(deltaTime, this.globalTime);
    }

    // Update player (handles input and movement)
    this.player.update(deltaTime, this.platforms, this.globalTime);

    // Update ingredients
    const playerPosition = this.player.getPosition();
    for (const ingredient of this.ingredients) {
      ingredient.update(deltaTime);
      if (ingredient.checkCollection(playerPosition)) {
        this.collectedIngredients.add(ingredient.type);
        this.updateIngredientUI();
        this.checkWinCondition();
      }
    }
  }

  onResize(width: number, height: number): void {
    // Handle resize if needed
  }

  private createIngredients(): void {
    // Place one of each ingredient type on various platforms throughout the map
    // Each ingredient type appears once - collect all 6 types to win!
    const ingredientPositions: Array<{ x: number; y: number; z: number; type: IngredientType }> = [
      { x: 5, y: 2, z: 0, type: 'lettuce' },
      { x: 10, y: 3, z: 5, type: 'cheese' },
      { x: 0, y: 2.5, z: -8, type: 'bacon' },
      { x: -8, y: 3.5, z: -5, type: 'tomato' },
      { x: -5, y: 2, z: 8, type: 'patty' },
      { x: 8, y: 4, z: -8, type: 'pickles' },
      // Additional ingredients for more exploration (optional extras)
      { x: 15, y: 2.5, z: -10, type: 'lettuce' },
      { x: -15, y: 3, z: 10, type: 'cheese' },
      { x: -12, y: 4, z: -12, type: 'bacon' },
      { x: 18, y: 3.5, z: 8, type: 'tomato' },
      { x: 20, y: 2, z: 15, type: 'patty' },
      { x: -18, y: 2.5, z: -8, type: 'pickles' },
      { x: 12, y: 5, z: -15, type: 'lettuce' },
      { x: -10, y: 2, z: 15, type: 'cheese' },
      { x: 25, y: 4, z: 0, type: 'bacon' },
      { x: -20, y: 3.5, z: 5, type: 'tomato' },
      { x: 8, y: 3, z: 20, type: 'patty' },
      { x: -8, y: 4.5, z: -18, type: 'pickles' },
    ];

    for (const pos of ingredientPositions) {
      const ingredient = new Ingredient(
        this.engine,
        new THREE.Vector3(pos.x, pos.y, pos.z),
        pos.type
      );
      this.ingredients.push(ingredient);
    }
  }

  private setupIngredientUI(): void {
    const ingredientUI = document.createElement('div');
    ingredientUI.id = 'ingredient-ui';
    ingredientUI.style.cssText = `
      position: absolute;
      top: 20px;
      right: 20px;
      color: white;
      background-color: rgba(0, 0, 0, 0.7);
      padding: 15px;
      border-radius: 5px;
      font-size: 14px;
      min-width: 200px;
    `;
    
    const title = document.createElement('h3');
    title.textContent = 'Ingredients Collected';
    title.style.marginTop = '0';
    title.style.marginBottom = '10px';
    ingredientUI.appendChild(title);
    
    const list = document.createElement('div');
    list.id = 'ingredient-list';
    ingredientUI.appendChild(list);
    
    document.body.appendChild(ingredientUI);
    this.updateIngredientUI();
  }

  private updateIngredientUI(): void {
    const list = document.getElementById('ingredient-list');
    if (!list) return;

    const allTypes: IngredientType[] = ['lettuce', 'cheese', 'bacon', 'tomato', 'patty', 'pickles'];
    const typeNames: Record<IngredientType, string> = {
      lettuce: '🥬 Lettuce',
      cheese: '🧀 Cheese',
      bacon: '🥓 Bacon',
      tomato: '🍅 Tomato',
      patty: '🍔 Patty',
      pickles: '🥒 Pickles',
    };

    list.innerHTML = '';
    allTypes.forEach(type => {
      const item = document.createElement('div');
      item.style.cssText = `
        padding: 5px 0;
        display: flex;
        align-items: center;
        gap: 8px;
      `;
      
      const collected = this.collectedIngredients.has(type);
      item.innerHTML = `
        <span style="font-size: 20px;">${collected ? '✓' : '○'}</span>
        <span style="opacity: ${collected ? '1' : '0.5'}; text-decoration: ${collected ? 'line-through' : 'none'}">${typeNames[type]}</span>
      `;
      
      list.appendChild(item);
    });

    const collectedCount = this.collectedIngredients.size;
    const totalCount = allTypes.length;
    const progress = document.createElement('div');
    progress.style.cssText = 'margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.3); font-weight: bold;';
    progress.textContent = `Progress: ${collectedCount}/${totalCount}`;
    list.appendChild(progress);
  }

  private checkWinCondition(): void {
    const allTypes: IngredientType[] = ['lettuce', 'cheese', 'bacon', 'tomato', 'patty', 'pickles'];
    const hasAllTypes = allTypes.every(type => this.collectedIngredients.has(type));
    
    if (hasAllTypes && document.getElementById('win-message') === null) {
      // Show win message
      const winMessage = document.createElement('div');
      winMessage.id = 'win-message';
      winMessage.style.cssText = `
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        color: white;
        background-color: rgba(0, 0, 0, 0.9);
        padding: 30px;
        border-radius: 10px;
        font-size: 24px;
        text-align: center;
        z-index: 1000;
      `;
      winMessage.innerHTML = `
        <h2>🎉 Congratulations! 🎉</h2>
        <p>You've collected all the ingredients!</p>
        <p style="font-size: 18px; margin-top: 20px;">Your hamburger is complete!</p>
      `;
      document.body.appendChild(winMessage);
    }
  }

  dispose(): void {
    this.player.dispose();
    for (const platform of this.platforms) {
      platform.dispose();
    }
    for (const dancer of this.dancers) {
      dancer.dispose();
    }
    for (const ingredient of this.ingredients) {
      ingredient.dispose();
    }
    console.log('[PlatformerGame] Disposed');
  }
}
