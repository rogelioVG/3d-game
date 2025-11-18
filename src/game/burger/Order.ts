/**
 * Order System - Manages customer orders
 */

import * as THREE from 'three';
import type { Order, IngredientType } from './types';

export class OrderManager {
  private orders: Order[] = [];
  private nextOrderTime: number = 0;
  private orderInterval: number = 8; // New order every 8 seconds
  private orderIdCounter: number = 0;

  // Common burger recipes
  private readonly recipes: IngredientType[][] = [
    ['bun-bottom', 'patty', 'cheese', 'lettuce', 'tomato', 'bun-top'], // Classic
    ['bun-bottom', 'patty', 'patty', 'cheese', 'lettuce', 'onion', 'bun-top'], // Double
    ['bun-bottom', 'patty', 'cheese', 'lettuce', 'tomato', 'pickle', 'onion', 'bun-top'], // Deluxe
    ['bun-bottom', 'patty', 'cheese', 'bun-top'], // Simple
    ['bun-bottom', 'patty', 'patty', 'patty', 'cheese', 'lettuce', 'tomato', 'bun-top'], // Triple
  ];

  update(deltaTime: number): void {
    // Update order timers
    for (const order of this.orders) {
      if (!order.completed) {
        order.timeRemaining -= deltaTime;
        if (order.timeRemaining <= 0) {
          // Order expired - remove it
          this.removeOrder(order.id);
        }
      }
    }

    // Generate new orders
    this.nextOrderTime -= deltaTime;
    if (this.nextOrderTime <= 0) {
      this.generateOrder();
      this.nextOrderTime = this.orderInterval;
      // Make orders come faster over time
      this.orderInterval = Math.max(4, this.orderInterval - 0.1);
    }
  }

  generateOrder(): Order {
    const recipe = this.recipes[Math.floor(Math.random() * this.recipes.length)];
    const timeLimit = 15 + recipe.length * 2; // More ingredients = more time

    const order: Order = {
      id: `order-${this.orderIdCounter++}`,
      ingredients: [...recipe],
      timeLimit,
      timeRemaining: timeLimit,
      completed: false,
      createdAt: Date.now(),
    };

    this.orders.push(order);
    console.log(`[OrderManager] New order: ${order.id}`, order.ingredients);
    return order;
  }

  getActiveOrders(): Order[] {
    return this.orders.filter(o => !o.completed && o.timeRemaining > 0);
  }

  completeOrder(orderId: string): boolean {
    const order = this.orders.find(o => o.id === orderId);
    if (order && !order.completed) {
      order.completed = true;
      // Remove after a short delay
      setTimeout(() => this.removeOrder(orderId), 1000);
      return true;
    }
    return false;
  }

  removeOrder(orderId: string): void {
    const index = this.orders.findIndex(o => o.id === orderId);
    if (index !== -1) {
      this.orders.splice(index, 1);
    }
  }

  getAllOrders(): Order[] {
    return this.orders;
  }
}
