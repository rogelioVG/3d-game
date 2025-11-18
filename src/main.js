// Estado del juego
const gameState = {
    score: 0,
    timeElapsed: 0,
    isPlaying: false,
    currentBurger: [],
    cookedBurgers: [],
    orders: [],
    tables: {
        1: null,
        2: null,
        3: null,
        4: null
    },
    orderIdCounter: 1
};

// Ingredientes disponibles
const ingredients = {
    'pan-inferior': { name: 'Pan Inferior', emoji: '🥖', order: 1 },
    'carne': { name: 'Carne', emoji: '🥩', order: 2 },
    'queso': { name: 'Queso', emoji: '🧀', order: 3 },
    'lechuga': { name: 'Lechuga', emoji: '🥬', order: 4 },
    'tomate': { name: 'Tomate', emoji: '🍅', order: 5 },
    'cebolla': { name: 'Cebolla', emoji: '🧅', order: 6 },
    'pan-superior': { name: 'Pan Superior', emoji: '🍞', order: 7 }
};

// Recetas predefinidas
const recipes = [
    { name: 'Hamburguesa Clásica', ingredients: ['pan-inferior', 'carne', 'queso', 'lechuga', 'tomate', 'pan-superior'] },
    { name: 'Hamburguesa Simple', ingredients: ['pan-inferior', 'carne', 'queso', 'pan-superior'] },
    { name: 'Hamburguesa Completa', ingredients: ['pan-inferior', 'carne', 'queso', 'lechuga', 'tomate', 'cebolla', 'pan-superior'] },
    { name: 'Hamburguesa Vegetal', ingredients: ['pan-inferior', 'lechuga', 'tomate', 'cebolla', 'pan-superior'] },
    { name: 'Hamburguesa Doble', ingredients: ['pan-inferior', 'carne', 'queso', 'carne', 'queso', 'pan-superior'] }
];

// Referencias DOM
const elements = {
    score: document.getElementById('score'),
    timer: document.getElementById('timer'),
    burgerPreview: document.getElementById('burger-preview'),
    ordersList: document.getElementById('orders-list'),
    inventoryList: document.getElementById('inventory-list'),
    startModal: document.getElementById('start-modal'),
    gameOverModal: document.getElementById('game-over-modal'),
    finalScore: document.getElementById('final-score'),
    finalDelivered: document.getElementById('final-delivered'),
    startBtn: document.getElementById('start-btn'),
    restartBtn: document.getElementById('restart-btn'),
    clearBtn: document.getElementById('clear-burger'),
    cookBtn: document.getElementById('cook-burger')
};

// Inicialización
function init() {
    // Botones de ingredientes
    document.querySelectorAll('.ingredient-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const ingredient = btn.dataset.ingredient;
            addIngredient(ingredient);
        });
    });

    // Botones de acción
    elements.clearBtn.addEventListener('click', clearBurger);
    elements.cookBtn.addEventListener('click', cookBurger);
    elements.startBtn.addEventListener('click', startGame);
    elements.restartBtn.addEventListener('click', restartGame);

    // Click en mesas para entregar
    document.querySelectorAll('.table').forEach(table => {
        table.addEventListener('click', () => {
            const tableNum = parseInt(table.dataset.table);
            deliverToTable(tableNum);
        });
    });

    // Click en hamburguesas del inventario
    elements.inventoryList.addEventListener('click', (e) => {
        if (e.target.classList.contains('inventory-item')) {
            const burgerId = e.target.dataset.burgerId;
            selectBurger(burgerId);
        }
    });
}

// Agregar ingrediente a la hamburguesa
function addIngredient(ingredientId) {
    if (!gameState.isPlaying) return;
    
    const ingredient = ingredients[ingredientId];
    if (!ingredient) return;

    gameState.currentBurger.push(ingredientId);
    updateBurgerPreview();
}

// Actualizar vista previa de la hamburguesa
function updateBurgerPreview() {
    if (gameState.currentBurger.length === 0) {
        elements.burgerPreview.innerHTML = '<p class="empty-message">Comienza a agregar ingredientes...</p>';
        return;
    }

    const burgerHTML = gameState.currentBurger.map(id => {
        const ing = ingredients[id];
        return `<div class="ingredient-item" data-ingredient="${id}">${ing.emoji} ${ing.name}</div>`;
    }).join('');

    elements.burgerPreview.innerHTML = burgerHTML;
}

// Limpiar hamburguesa actual
function clearBurger() {
    if (!gameState.isPlaying) return;
    gameState.currentBurger = [];
    updateBurgerPreview();
}

// Cocinar hamburguesa
function cookBurger() {
    if (!gameState.isPlaying) return;
    if (gameState.currentBurger.length === 0) {
        alert('¡Agrega ingredientes antes de cocinar!');
        return;
    }

    // Validar que tenga pan inferior y superior
    if (!gameState.currentBurger.includes('pan-inferior') || 
        !gameState.currentBurger.includes('pan-superior')) {
        alert('¡La hamburguesa necesita pan inferior y superior!');
        return;
    }

    const burgerId = `burger-${Date.now()}`;
    const burger = {
        id: burgerId,
        ingredients: [...gameState.currentBurger],
        name: generateBurgerName(gameState.currentBurger)
    };

    gameState.cookedBurgers.push(burger);
    gameState.currentBurger = [];
    updateBurgerPreview();
    updateInventory();
    
    // Efecto visual
    elements.cookBtn.textContent = '✅ ¡Cocinada!';
    setTimeout(() => {
        elements.cookBtn.textContent = '🔥 Cocinar';
    }, 1000);
}

// Generar nombre de hamburguesa
function generateBurgerName(ingredients) {
    const hasCarne = ingredients.includes('carne');
    const hasQueso = ingredients.includes('queso');
    const veggieCount = ['lechuga', 'tomate', 'cebolla'].filter(i => ingredients.includes(i)).length;
    
    if (hasCarne && hasQueso && veggieCount >= 2) {
        return 'Hamburguesa Completa';
    } else if (hasCarne && hasQueso) {
        return 'Hamburguesa Clásica';
    } else if (hasCarne) {
        return 'Hamburguesa Simple';
    } else if (veggieCount > 0) {
        return 'Hamburguesa Vegetal';
    }
    return 'Hamburguesa Personalizada';
}

// Actualizar inventario
function updateInventory() {
    if (gameState.cookedBurgers.length === 0) {
        elements.inventoryList.innerHTML = '<p class="empty-message">No hay hamburguesas listas</p>';
        return;
    }

    const inventoryHTML = gameState.cookedBurgers.map(burger => {
        const ingredientsHTML = burger.ingredients.map(id => ingredients[id].emoji).join('');
        return `
            <div class="inventory-item ${burger.selected ? 'selected' : ''}" data-burger-id="${burger.id}">
                <div class="burger-name">${burger.name}</div>
                <div class="burger-ingredients">${ingredientsHTML}</div>
            </div>
        `;
    }).join('');

    elements.inventoryList.innerHTML = inventoryHTML;
}

// Seleccionar hamburguesa del inventario
let selectedBurgerId = null;
function selectBurger(burgerId) {
    if (!gameState.isPlaying) return;
    
    // Deseleccionar anterior
    gameState.cookedBurgers.forEach(b => b.selected = false);
    
    // Seleccionar nueva
    const burger = gameState.cookedBurgers.find(b => b.id === burgerId);
    if (burger) {
        burger.selected = true;
        selectedBurgerId = burgerId;
    }
    
    updateInventory();
}

// Entregar a mesa
function deliverToTable(tableNum) {
    if (!gameState.isPlaying) return;
    
    const order = gameState.orders.find(o => o.table === tableNum && !o.completed);
    if (!order) {
        alert(`No hay comanda pendiente para la Mesa ${tableNum}`);
        return;
    }

    if (!selectedBurgerId) {
        alert('¡Selecciona una hamburguesa del inventario primero!');
        return;
    }

    const burger = gameState.cookedBurgers.find(b => b.id === selectedBurgerId);
    if (!burger) return;

    // Verificar si la hamburguesa coincide con la orden
    const matches = checkOrderMatch(order, burger);
    
    if (matches) {
        // Éxito
        const timeLeft = order.timeLimit - (Date.now() - order.startTime);
        const points = Math.max(10, Math.floor(timeLeft / 1000) * 2);
        gameState.score += points;
        
        order.completed = true;
        gameState.tables[tableNum] = null;
        
        // Remover hamburguesa del inventario
        const burgerIndex = gameState.cookedBurgers.findIndex(b => b.id === selectedBurgerId);
        if (burgerIndex > -1) {
            gameState.cookedBurgers.splice(burgerIndex, 1);
        }
        selectedBurgerId = null;
        
        updateScore();
        updateOrders();
        updateInventory();
        updateTables();
        
        // Efecto visual
        const tableEl = document.querySelector(`[data-table="${tableNum}"]`);
        tableEl.classList.add('success');
        setTimeout(() => tableEl.classList.remove('success'), 1000);
    } else {
        // Error
        alert('¡La hamburguesa no coincide con la orden!');
        gameState.score = Math.max(0, gameState.score - 5);
        updateScore();
    }
}

// Verificar si la hamburguesa coincide con la orden
function checkOrderMatch(order, burger) {
    if (order.ingredients.length !== burger.ingredients.length) {
        return false;
    }
    
    const orderSorted = [...order.ingredients].sort();
    const burgerSorted = [...burger.ingredients].sort();
    
    return orderSorted.every((ing, i) => ing === burgerSorted[i]);
}

// Crear nueva orden
function createOrder() {
    if (!gameState.isPlaying) return;
    
    // Buscar mesa libre
    const freeTables = [1, 2, 3, 4].filter(t => gameState.tables[t] === null);
    if (freeTables.length === 0) return;
    
    const tableNum = freeTables[Math.floor(Math.random() * freeTables.length)];
    const recipe = recipes[Math.floor(Math.random() * recipes.length)];
    
    const order = {
        id: gameState.orderIdCounter++,
        table: tableNum,
        name: recipe.name,
        ingredients: [...recipe.ingredients],
        startTime: Date.now(),
        timeLimit: 30000 + Math.random() * 20000, // 30-50 segundos
        completed: false
    };
    
    gameState.orders.push(order);
    gameState.tables[tableNum] = order.id;
    
    updateOrders();
    updateTables();
}

// Actualizar lista de órdenes
function updateOrders() {
    const activeOrders = gameState.orders.filter(o => !o.completed);
    
    if (activeOrders.length === 0) {
        elements.ordersList.innerHTML = '<p class="empty-message">Esperando comandas...</p>';
        return;
    }
    
    const ordersHTML = activeOrders.map(order => {
        const timeLeft = Math.max(0, order.timeLimit - (Date.now() - order.startTime));
        const seconds = Math.floor(timeLeft / 1000);
        const isUrgent = seconds < 10;
        
        const ingredientsHTML = order.ingredients.map(id => ingredients[id].emoji).join(' ');
        
        return `
            <div class="order-item ${isUrgent ? 'urgent' : ''}" data-order-id="${order.id}">
                <div class="order-header">
                    <span class="order-name">${order.name}</span>
                    <span class="order-table">Mesa ${order.table}</span>
                </div>
                <div class="order-ingredients">${ingredientsHTML}</div>
                <div class="order-timer">⏱️ ${seconds}s</div>
            </div>
        `;
    }).join('');
    
    elements.ordersList.innerHTML = ordersHTML;
}

// Actualizar estado de mesas
function updateTables() {
    [1, 2, 3, 4].forEach(tableNum => {
        const order = gameState.orders.find(o => o.table === tableNum && !o.completed);
        const statusEl = document.querySelector(`[data-status="${tableNum}"]`);
        
        if (order) {
            const timeLeft = Math.max(0, order.timeLimit - (Date.now() - order.startTime));
            const seconds = Math.floor(timeLeft / 1000);
            statusEl.textContent = `Orden #${order.id} (${seconds}s)`;
            statusEl.parentElement.classList.add('has-order');
        } else {
            statusEl.textContent = 'Libre';
            statusEl.parentElement.classList.remove('has-order');
        }
    });
}

// Actualizar puntuación
function updateScore() {
    elements.score.textContent = gameState.score;
}

// Actualizar timer
function updateTimer() {
    if (!gameState.isPlaying) return;
    
    gameState.timeElapsed += 1;
    const minutes = Math.floor(gameState.timeElapsed / 60);
    const seconds = gameState.timeElapsed % 60;
    elements.timer.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

// Iniciar juego
function startGame() {
    gameState.isPlaying = true;
    gameState.score = 0;
    gameState.timeElapsed = 0;
    gameState.currentBurger = [];
    gameState.cookedBurgers = [];
    gameState.orders = [];
    gameState.tables = { 1: null, 2: null, 3: null, 4: null };
    gameState.orderIdCounter = 1;
    selectedBurgerId = null;
    
    elements.startModal.classList.add('hidden');
    elements.gameOverModal.classList.add('hidden');
    
    updateScore();
    updateOrders();
    updateInventory();
    updateTables();
    updateBurgerPreview();
    
    // Crear primera orden después de 2 segundos
    setTimeout(() => createOrder(), 2000);
    
    // Crear órdenes periódicamente
    orderInterval = setInterval(() => {
        if (gameState.isPlaying && Math.random() > 0.3) {
            createOrder();
        }
    }, 8000);
    
    // Actualizar timer cada segundo
    timerInterval = setInterval(updateTimer, 1000);
    
    // Actualizar órdenes y mesas cada segundo
    updateInterval = setInterval(() => {
        updateOrders();
        updateTables();
        
        // Verificar órdenes expiradas
        gameState.orders.forEach(order => {
            if (!order.completed) {
                const timeLeft = order.timeLimit - (Date.now() - order.startTime);
                if (timeLeft <= 0) {
                    order.completed = true;
                    gameState.tables[order.table] = null;
                    gameState.score = Math.max(0, gameState.score - 10);
                    updateScore();
                }
            }
        });
        
        // Verificar fin del juego (después de 2 minutos)
        if (gameState.timeElapsed >= 120) {
            endGame();
        }
    }, 1000);
}

// Terminar juego
function endGame() {
    gameState.isPlaying = false;
    
    clearInterval(orderInterval);
    clearInterval(timerInterval);
    clearInterval(updateInterval);
    
    const deliveredCount = gameState.orders.filter(o => o.completed).length;
    elements.finalScore.textContent = gameState.score;
    elements.finalDelivered.textContent = deliveredCount;
    elements.gameOverModal.classList.remove('hidden');
}

// Reiniciar juego
function restartGame() {
    endGame();
    setTimeout(() => {
        elements.gameOverModal.classList.add('hidden');
        startGame();
    }, 100);
}

// Variables de intervalos
let orderInterval, timerInterval, updateInterval;

// Inicializar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
