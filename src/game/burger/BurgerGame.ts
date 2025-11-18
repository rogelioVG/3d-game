/**
 * BurgerGame - Main game class for Carls Jr burger preparation game
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import type { Game } from '../../engine/Types';
import { OrderManager } from './Order';
import { StationManager } from './Station';
import { Player } from './Player';
import { BurgerBuilder } from './Burger';
import type { Order, Station, IngredientType } from './types';

export class BurgerGame implements Game {
  private engine: Engine;
  private orderManager: OrderManager;
  private stationManager: StationManager;
  private player: Player;
  private score: number = 0;
  private ordersUI: HTMLElement | null = null;
  private scoreUI: HTMLElement | null = null;
  private selectedOrder: Order | null = null;
  private completedBurgers: THREE.Group[] = [];
  private lastKeyStates: { [key: string]: boolean } = {};

  constructor(engine: Engine) {
    this.engine = engine;
    
    // Setup lighting
    engine.createDefaultLighting();

    // Create kitchen floor
    this.createKitchen();

    // Initialize systems
    this.orderManager = new OrderManager();
    this.stationManager = new StationManager();
    this.stationManager.createStations(engine.scene);
    this.player = new Player(engine);

    // Setup camera
    this.setupCamera();

    // Setup UI
    this.setupUI();

    // Generate first order
    this.orderManager.generateOrder();

    console.log('[BurgerGame] Initialized');
  }

  private createKitchen(): void {
    // Floor
    const floorGeometry = new THREE.PlaneGeometry(20, 20);
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: 0x888888,
      roughness: 0.8,
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.engine.scene.add(floor);

    // Walls
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xcccccc });
    
    // Back wall
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 5),
      wallMaterial
    );
    backWall.position.set(0, 2.5, -10);
    backWall.rotation.y = 0;
    this.engine.scene.add(backWall);

    // Side walls
    const leftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 5),
      wallMaterial
    );
    leftWall.position.set(-10, 2.5, 0);
    leftWall.rotation.y = Math.PI / 2;
    this.engine.scene.add(leftWall);

    const rightWall = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 5),
      wallMaterial
    );
    rightWall.position.set(10, 2.5, 0);
    rightWall.rotation.y = -Math.PI / 2;
    this.engine.scene.add(rightWall);

    // Order display board
    const boardGeometry = new THREE.PlaneGeometry(4, 3);
    const boardMaterial = new THREE.MeshStandardMaterial({ color: 0x2c3e50 });
    const board = new THREE.Mesh(boardGeometry, boardMaterial);
    board.position.set(-8, 2.5, -9.9);
    this.engine.scene.add(board);
  }

  private setupCamera(): void {
    // Top-down view
    this.engine.camera.position.set(0, 15, 0);
    this.engine.camera.lookAt(0, 0, 0);
    this.engine.camera.rotation.x = -Math.PI / 2;
  }

  private setupUI(): void {
    // Score display
    this.scoreUI = document.createElement('div');
    this.scoreUI.style.position = 'absolute';
    this.scoreUI.style.top = '20px';
    this.scoreUI.style.left = '20px';
    this.scoreUI.style.color = 'white';
    this.scoreUI.style.fontSize = '24px';
    this.scoreUI.style.fontFamily = 'Arial, sans-serif';
    this.scoreUI.style.textShadow = '2px 2px 4px rgba(0,0,0,0.5)';
    this.scoreUI.textContent = 'Puntuación: 0';
    document.body.appendChild(this.scoreUI);

    // Orders display
    this.ordersUI = document.createElement('div');
    this.ordersUI.style.position = 'absolute';
    this.ordersUI.style.top = '20px';
    this.ordersUI.style.right = '20px';
    this.ordersUI.style.color = 'white';
    this.ordersUI.style.fontSize = '16px';
    this.ordersUI.style.fontFamily = 'Arial, sans-serif';
    this.ordersUI.style.textShadow = '2px 2px 4px rgba(0,0,0,0.5)';
    this.ordersUI.style.backgroundColor = 'rgba(0,0,0,0.7)';
    this.ordersUI.style.padding = '15px';
    this.ordersUI.style.borderRadius = '10px';
    this.ordersUI.style.maxWidth = '300px';
    document.body.appendChild(this.ordersUI);

    // Instructions
    const instructions = document.createElement('div');
    instructions.style.position = 'absolute';
    instructions.style.bottom = '20px';
    instructions.style.left = '20px';
    instructions.style.color = 'white';
    instructions.style.fontSize = '14px';
    instructions.style.fontFamily = 'Arial, sans-serif';
    instructions.style.textShadow = '2px 2px 4px rgba(0,0,0,0.5)';
    instructions.style.backgroundColor = 'rgba(0,0,0,0.7)';
    instructions.style.padding = '15px';
    instructions.style.borderRadius = '5px';
    instructions.style.maxWidth = '300px';
    instructions.innerHTML = `
      <strong>🎮 Controles:</strong><br>
      WASD o Flechas: Mover empleado<br>
      E: Interactuar con estación<br>
      Espacio: Cambiar orden seleccionada<br><br>
      <strong>🍔 Cómo jugar:</strong><br>
      1. Selecciona una orden (Espacio)<br>
      2. Recoge ingredientes (E en estaciones de ingredientes)<br>
      3. Cocina la carne en la parrilla (acércate con la carne cruda)<br>
      4. Ensambla la hamburguesa (E en estación de ensamblaje)<br>
      5. Entrega la hamburguesa correcta (E en estación de ensamblaje)
    `;
    document.body.appendChild(instructions);
  }

  update(deltaTime: number): void {
    // Update order manager
    this.orderManager.update(deltaTime);

    // Update player
    this.player.update(deltaTime);

    // Handle interactions
    this.handleInteractions();

    // Update UI
    this.updateUI();

    // Clean up completed burgers
    this.cleanupCompletedBurgers();
  }

  private wasKeyPressed(keyCode: string): boolean {
    const input = this.engine.input;
    const isPressed = input.isKeyPressed(keyCode);
    const wasPressed = this.lastKeyStates[keyCode] || false;
    this.lastKeyStates[keyCode] = isPressed;
    return isPressed && !wasPressed;
  }

  private handleInteractions(): void {
    const input = this.engine.input;
    const playerPos = this.player.getPosition();
    const nearestStation = this.stationManager.getNearestStation(playerPos, 1.5);

    // Select order (cycle through orders)
    if (this.wasKeyPressed('Space')) {
      const activeOrders = this.orderManager.getActiveOrders();
      if (activeOrders.length > 0) {
        const currentIndex = this.selectedOrder 
          ? activeOrders.findIndex(o => o.id === this.selectedOrder!.id)
          : -1;
        const nextIndex = (currentIndex + 1) % activeOrders.length;
        this.selectedOrder = activeOrders[nextIndex];
        console.log('[BurgerGame] Selected order:', this.selectedOrder.id);
      }
    }

    // Handle cooking at grill (continuous while near grill)
    if (nearestStation?.type === 'grill') {
      const currentIngredient = this.player.getCurrentIngredient();
      if (currentIngredient?.type === 'patty' && !currentIngredient.cooked) {
        this.player.startCooking();
      }
    }

    // Interact with station
    if (this.wasKeyPressed('KeyE')) {
      if (nearestStation) {
        if (nearestStation.type === 'ingredient' && nearestStation.ingredientType) {
          // Pick up ingredient
          if (!this.player.getCurrentIngredient() && !this.player.getCurrentBurger()) {
            this.player.pickUpIngredient(nearestStation.ingredientType);
            console.log('[BurgerGame] Picked up:', nearestStation.ingredientType);
          }
        } else if (nearestStation.type === 'assembly') {
          // Add ingredient to burger or complete burger
          const currentIngredient = this.player.getCurrentIngredient();
          
          if (currentIngredient) {
            // Add ingredient to burger
            this.player.addIngredientToBurger();
            console.log('[BurgerGame] Added ingredient to burger');
          } else if (this.player.getCurrentBurger() && this.selectedOrder) {
            // Check if burger matches order
            const burger = this.player.getCurrentBurger();
            if (this.checkBurgerMatchesOrder(burger, this.selectedOrder)) {
              // Complete order
              this.completeOrder(this.selectedOrder);
              const droppedBurger = this.player.dropBurger();
              if (droppedBurger) {
                droppedBurger.getMesh().position.copy(playerPos);
                droppedBurger.getMesh().position.y = 0.5;
                this.engine.scene.add(droppedBurger.getMesh());
                this.completedBurgers.push(droppedBurger.getMesh());
              }
              this.selectedOrder = null;
            } else {
              // Wrong burger - drop it
              console.log('[BurgerGame] Wrong burger! Dropping...');
              const droppedBurger = this.player.dropBurger();
              if (droppedBurger) {
                droppedBurger.getMesh().position.copy(playerPos);
                droppedBurger.getMesh().position.y = 0.5;
                this.engine.scene.add(droppedBurger.getMesh());
                this.completedBurgers.push(droppedBurger.getMesh());
              }
            }
          }
        }
      }
    }
  }

  private checkBurgerMatchesOrder(burger: BurgerBuilder, order: Order): boolean {
    const burgerIngredients = burger.getIngredients().map(ing => ing.type);
    const orderIngredients = [...order.ingredients];

    // Check if all order ingredients are in burger (order doesn't matter)
    const burgerCounts: { [key: string]: number } = {};
    const orderCounts: { [key: string]: number } = {};

    // Count ingredients in burger
    for (const ing of burgerIngredients) {
      burgerCounts[ing] = (burgerCounts[ing] || 0) + 1;
    }

    // Count ingredients in order
    for (const ing of orderIngredients) {
      orderCounts[ing] = (orderCounts[ing] || 0) + 1;
    }

    // Check if burger has at least the required ingredients
    for (const ingType in orderCounts) {
      if ((burgerCounts[ingType] || 0) < orderCounts[ingType]) {
        return false;
      }
    }

    // Check if burger doesn't have too many extras (allow some flexibility)
    const totalBurger = burgerIngredients.length;
    const totalOrder = orderIngredients.length;
    
    // Allow up to 2 extra ingredients
    return totalBurger <= totalOrder + 2;
  }

  private completeOrder(order: Order): void {
    this.orderManager.completeOrder(order.id);
    
    // Calculate score based on time remaining
    const timeBonus = Math.floor(order.timeRemaining * 10);
    const baseScore = 100;
    this.score += baseScore + timeBonus;
    
    console.log(`[BurgerGame] Order completed! Score: ${this.score}`);
  }

  private updateUI(): void {
    // Update score
    if (this.scoreUI) {
      this.scoreUI.textContent = `Puntuación: ${this.score}`;
    }

    // Update orders display
    if (this.ordersUI) {
      const activeOrders = this.orderManager.getActiveOrders();
      let html = '<strong>Comandas Activas:</strong><br><br>';
      
      if (activeOrders.length === 0) {
        html += '<em>No hay comandas</em>';
      } else {
        activeOrders.forEach((order, index) => {
          const isSelected = this.selectedOrder?.id === order.id;
          const timePercent = (order.timeRemaining / order.timeLimit) * 100;
          const timeColor = timePercent > 50 ? 'green' : timePercent > 25 ? 'orange' : 'red';
          
          html += `
            <div style="margin-bottom: 10px; padding: 8px; border: 2px solid ${isSelected ? 'yellow' : 'transparent'}; border-radius: 5px;">
              <strong>Orden ${index + 1}</strong> ${isSelected ? '✓' : ''}<br>
              Ingredientes: ${order.ingredients.join(', ')}<br>
              <span style="color: ${timeColor}">
                Tiempo: ${Math.ceil(order.timeRemaining)}s
              </span>
            </div>
          `;
        });
      }
      
      this.ordersUI.innerHTML = html;
    }
  }

  private cleanupCompletedBurgers(): void {
    // Remove burgers that have been on the floor for too long
    this.completedBurgers = this.completedBurgers.filter(burgerMesh => {
      burgerMesh.position.y -= 0.01; // Sink into floor
      if (burgerMesh.position.y < -1) {
        this.engine.scene.remove(burgerMesh);
        // Dispose of burger
        burgerMesh.children.forEach(child => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach(m => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
        return false;
      }
      return true;
    });
  }

  onResize(width: number, height: number): void {
    // Handle resize if needed
  }

  dispose(): void {
    // Clean up UI
    if (this.scoreUI) {
      document.body.removeChild(this.scoreUI);
    }
    if (this.ordersUI) {
      document.body.removeChild(this.ordersUI);
    }

    // Clean up game objects
    this.player.dispose();
    this.stationManager.dispose();
    
    // Clean up completed burgers
    for (const burger of this.completedBurgers) {
      this.engine.scene.remove(burger);
    }

    console.log('[BurgerGame] Disposed');
  }
}
