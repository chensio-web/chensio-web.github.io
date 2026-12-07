// Estructura para mantener los productos en el carrito
let cartItems = [];
let stripeInstance = null;

// Inicializar Stripe de manera segura
function initStripe() {
    if (typeof Stripe !== 'undefined') {
        stripeInstance = Stripe('pk_live_51KLx2aIZxbPBxfGCraY4EwXIvzhPrKmb65PJu9X6XmC2T23ye6bfWaUvbD1QI3uiXDWZoeBQWPvIWv0xV6ehzs7600tQwabuvV');
        console.log('Stripe inicializado correctamente'); // Debug
    } else {
        console.log('Stripe no está disponible'); // Debug
    }
}

async function loadCart() {
    try {
        const response = await fetch('/store/cart-en.html');
        const cartContent = await response.text();
        
        const cartContainer = document.getElementById('cart-container-en');
        if (cartContainer) {
            cartContainer.innerHTML = cartContent;
            loadCartFromLocalStorage();
            initializeCartListeners();
            initStripe();
        }
    } catch (error) {
        console.error('Error al cargar el carrito:', error);
    }
}

function initializeCartListeners() {
    console.log('Inicializando listeners...'); // Debug
    
    const cartButton = document.querySelector('.cart-button');
    const modalOverlay = document.querySelector('.modal-overlay');
    const cartModal = document.querySelector('.cart-modal');
    const checkoutButton = document.querySelector('.checkout-button');

    console.log('Botón de checkout encontrado:', checkoutButton); // Debug

    if (cartButton && modalOverlay && cartModal) {
        cartButton.addEventListener('click', () => {
            cartModal.classList.add('active');
            modalOverlay.classList.add('active');
        });

        modalOverlay.addEventListener('click', () => {
            cartModal.classList.remove('active');
            modalOverlay.classList.remove('active');
        });
    }

    // Event Listener para los botones buy
    const buyButtons = document.querySelectorAll('.button.buy');
    console.log('Botones buy encontrados:', buyButtons.length); // Debug

    buyButtons.forEach(button => {
        button.addEventListener('click', (event) => {
            console.log('Botón buy clickeado'); // Debug
            if (window.getComputedStyle(button).display !== 'none') {
                const productData = {
                    name: button.dataset.productName,
                    price: parseFloat(button.dataset.productPrice),
                    id: button.dataset.productId,
                    stripePrice: button.dataset.stripePrice
                };
                console.log('Datos del producto:', productData); // Debug
                addToCart(productData);
            }
        });
    });

    // Event listener para el botón de checkout
    if (checkoutButton) {
        console.log('Añadiendo listener al botón de checkout'); // Debug
        checkoutButton.addEventListener('click', () => {
            console.log('Botón de checkout clickeado'); // Debug
            handleCheckout();
        });
    } else {
        console.log('No se encontró el botón de checkout'); // Debug
    }
}

function updateCartCount() {
    console.log('Actualizando contador del carrito...'); // Debug
    const cartButton = document.querySelector('.cart-button');
    if (!cartButton) {
        console.log('No se encontró el botón del carrito'); // Debug
        return;
    }
    
    const count = cartItems.length;
    console.log('Número de items:', count); // Debug
    
    if (count <= 0) {
        cartButton.classList.remove('visible');
        cartButton.classList.remove('shake');
    } else {
        cartButton.textContent = count;
        cartButton.classList.add('visible');
        // Trigger shake animation
        cartButton.classList.remove('shake');
        void cartButton.offsetWidth; // Force reflow
        cartButton.classList.add('shake');
    }
}

function addToCart(productData) {
    console.log('Añadiendo al carrito:', productData); // Debug
    cartItems.push(productData);
    updateCartCount();
    updateCartDisplay();
    saveCartToLocalStorage();
}

function removeFromCart(index) {
    cartItems.splice(index, 1);
    updateCartCount();
    updateCartDisplay();
    saveCartToLocalStorage();
}

function calculateTotal() {
    return cartItems.reduce((total, item) => total + item.price, 0);
}

function updateCartDisplay() {
    const cartList = document.querySelector('.cart-items');
    const cartModal = document.querySelector('.cart-modal');
    const modalOverlay = document.querySelector('.modal-overlay');
    const checkoutButton = document.querySelector('.checkout-button');
    
    if (!cartList || !cartModal || !modalOverlay) return;
    
    cartList.innerHTML = '';
    
    if (cartItems.length > 0) {
        cartItems.forEach((item, index) => {
            const li = document.createElement('li');
            li.className = 'cart-item';
            li.innerHTML = `
                <div class="cart-item-info">
                    <span>${item.name}</span>
                    <span>${item.price} EUR</span>
                </div>
                <button class="remove-item" aria-label="Remove item">
                    <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="15" y1="9" x2="9" y2="15"/>
                        <line x1="9" y1="9" x2="15" y2="15"/>
                    </svg>
                </button>
            `;
            
            const removeButton = li.querySelector('.remove-item');
            removeButton.addEventListener('click', () => removeFromCart(index));
            
            cartList.appendChild(li);
        });
        
        // Añadir el total
        const totalSection = document.createElement('div');
        totalSection.className = 'cart-total';
        totalSection.innerHTML = `
            <span>TOTAL:</span>
            <span>${calculateTotal()} EUR</span>
        `;
        cartList.appendChild(totalSection);

        if (checkoutButton) {
            checkoutButton.style.display = 'block';
        }
    } else {
        cartModal.classList.remove('active');
        modalOverlay.classList.remove('active');
        if (checkoutButton) {
            checkoutButton.style.display = 'none';
        }
    }
}

// Funciones de localStorage
function saveCartToLocalStorage() {
    localStorage.setItem('cart', JSON.stringify(cartItems));
}

function loadCartFromLocalStorage() {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
        cartItems = JSON.parse(savedCart);
        updateCartCount();
        updateCartDisplay();
    }
}

// Funciones de modal
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    const modalOverlay = document.querySelector('.modal-overlay');
    
    if (modal && modalOverlay) {
        hideAllModals(); // Ocultar todos los modales primero
        modal.classList.add('active');
        modalOverlay.classList.add('active');
    }
}

function hideAllModals() {
    const modals = document.querySelectorAll('.cart-modal, #success-modal, #cancel-modal');
    const modalOverlay = document.querySelector('.modal-overlay');
    
    modals.forEach(modal => modal.classList.remove('active'));
    if (modalOverlay) {
        modalOverlay.classList.remove('active');
    }
}

function closeModalAndRefresh(modalId) {
    hideAllModals();
    cartItems = [];
    localStorage.removeItem('cart');
    updateCartCount();
    updateCartDisplay();
}

// Función para manejar el checkout con Stripe
async function handleCheckout() {
    console.log('Iniciando checkout...'); // Debug
    console.log('Estado de Stripe:', stripeInstance); // Debug
    console.log('Items en el carrito:', cartItems); // Debug

    if (!stripeInstance) {
        console.error('Stripe no está inicializado');
        return;
    }

    try {
        // Agrupar items duplicados
        const groupedItems = {};
        cartItems.forEach(item => {
            const stripePrice = item.stripePrice;
            if (!groupedItems[stripePrice]) {
                groupedItems[stripePrice] = 1;
            } else {
                groupedItems[stripePrice]++;
            }
        });

        // Crear lineItems con las cantidades agrupadas
        const lineItems = Object.entries(groupedItems).map(([price, quantity]) => ({
            price: price,
            quantity: quantity
        }));

        console.log('Line items para Stripe:', lineItems); // Debug

        const checkoutOptions = {
            mode: 'payment',
            lineItems: lineItems,
            successUrl: `${window.location.origin}${window.location.pathname}?payment_status=success`,
            cancelUrl: `${window.location.origin}${window.location.pathname}?payment_status=cancel`,
        };

        console.log('Opciones de checkout:', checkoutOptions); // Debug

        const { error } = await stripeInstance.redirectToCheckout(checkoutOptions);

        if (error) {
            console.error('Error en el checkout:', error);
            alert('Error en el checkout: ' + error.message);
        }
    } catch (error) {
        console.error('Error al procesar el pago:', error);
        alert('Error al procesar el pago: ' + (error.message || 'Error desconocido'));
    }
}

// Verificar estado del pago
function checkPaymentStatus() {
    const urlParams = new URLSearchParams(window.location.search);
    const status = urlParams.get('payment_status');
    
    if (status === 'success') {
        showModal('success-modal');
        closeModalAndRefresh('success-modal');
        window.history.replaceState({}, document.title, window.location.pathname);
    } else if (status === 'cancel') {
        showModal('cancel-modal');
        window.history.replaceState({}, document.title, window.location.pathname);
    }
}

// Inicializar el carrito cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM cargado, inicializando carrito...'); // Debug
    loadCart();
    checkPaymentStatus();
});