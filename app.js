const STORAGE_KEY = "shopnest_cart_v1";
const CATEGORIES = ["All", "Electronics", "Clothing", "Footwear", "Books"];

const state = {
  products: [],
  cart: [],
  searchQuery: "",
  selectedCategory: "All"
};

const dom = {
  productsGrid: document.getElementById("productsGrid"),
  searchInput: document.getElementById("searchInput"),
  categoryFilters: document.getElementById("categoryFilters"),
  cartItemsContainer: document.getElementById("cartItemsContainer"),
  cartCount: document.getElementById("cartCount"),
  cartTotal: document.getElementById("cartTotal")
};

function formatCurrency(amount) {
  return `$${Number(amount).toFixed(2)}`;
}

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to load cart from localStorage:", error);
    return [];
  }
}

function saveCartToStorage(cart) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error("Failed to save cart to localStorage:", error);
  }
}

async function fetchProducts(url = "./products.json") {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP error while fetching products: ${response.status}`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Invalid products payload: expected an array.");
  }
  return data;
}

function getFilteredProducts(products, searchQuery, selectedCategory) {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return products.filter((product) => {
    const matchesCategory =
      selectedCategory === "All" || product.category === selectedCategory;
    const matchesSearch =
      normalizedQuery === "" ||
      product.name.toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesSearch;
  });
}

function createProductCardElement(product) {
  const card = document.createElement("article");
  card.className = "product-card";

  const img = document.createElement("img");
  img.className = "product-img";
  img.src = product.imageUrl;
  img.alt = product.name;
  img.loading = "lazy";

  const body = document.createElement("div");
  body.className = "product-body";

  const topRow = document.createElement("div");
  topRow.className = "product-top";

  const categorySpan = document.createElement("span");
  categorySpan.className = "category-tag";
  categorySpan.textContent = product.category;

  const ratingSpan = document.createElement("span");
  ratingSpan.className = "rating-text";
  ratingSpan.textContent = `★ ${product.rating}`;

  topRow.append(categorySpan, ratingSpan);

  const title = document.createElement("h3");
  title.className = "product-title";
  title.textContent = product.name;

  const priceRow = document.createElement("div");
  priceRow.className = "price-row";

  const currentPrice = document.createElement("span");
  currentPrice.className = "price-current";
  currentPrice.textContent = formatCurrency(product.price);

  const originalPrice = document.createElement("span");
  originalPrice.className = "price-original";
  originalPrice.textContent = formatCurrency(product.originalPrice);

  priceRow.append(currentPrice, originalPrice);

  const addButton = document.createElement("button");
  addButton.type = "button";
  addButton.className = "add-btn";
  addButton.textContent = "Add to Cart";
  addButton.addEventListener("click", () => handleAddToCart(product.id));

  body.append(topRow, title, priceRow, addButton);
  card.append(img, body);
  return card;
}

function renderProducts(productsToRender) {
  dom.productsGrid.replaceChildren();

  if (productsToRender.length === 0) {
    const emptyMessage = document.createElement("div");
    emptyMessage.className = "empty-state";
    emptyMessage.textContent = "No products found";
    dom.productsGrid.appendChild(emptyMessage);
    return;
  }

  const fragment = document.createDocumentFragment();
  productsToRender.forEach((product) => {
    fragment.appendChild(createProductCardElement(product));
  });
  dom.productsGrid.appendChild(fragment);
}

function createCartItemElement(item) {
  const row = document.createElement("div");
  row.className = "cart-item";

  const header = document.createElement("div");
  header.className = "cart-item-header";

  const name = document.createElement("span");
  name.className = "cart-item-name";
  name.textContent = item.name;

  const subtotal = document.createElement("span");
  subtotal.className = "cart-item-subtotal";
  subtotal.textContent = formatCurrency(item.price * item.quantity);

  header.append(name, subtotal);

  const actions = document.createElement("div");
  actions.className = "cart-item-actions";

  const qtyControls = document.createElement("div");
  qtyControls.className = "qty-controls";

  const decreaseBtn = document.createElement("button");
  decreaseBtn.type = "button";
  decreaseBtn.className = "qty-btn";
  decreaseBtn.textContent = "-";
  decreaseBtn.setAttribute("aria-label", `Decrease quantity of ${item.name}`);
  decreaseBtn.addEventListener("click", () => handleUpdateQuantity(item.id, -1));

  const qtyText = document.createElement("span");
  qtyText.className = "qty-value";
  qtyText.textContent = String(item.quantity);

  const increaseBtn = document.createElement("button");
  increaseBtn.type = "button";
  increaseBtn.className = "qty-btn";
  increaseBtn.textContent = "+";
  increaseBtn.setAttribute("aria-label", `Increase quantity of ${item.name}`);
  increaseBtn.addEventListener("click", () => handleUpdateQuantity(item.id, 1));

  qtyControls.append(decreaseBtn, qtyText, increaseBtn);

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "remove-btn";
  removeBtn.textContent = "Remove";
  removeBtn.addEventListener("click", () => handleRemoveFromCart(item.id));

  actions.append(qtyControls, removeBtn);
  row.append(header, actions);
  return row;
}

function renderCartSummary(cart) {
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  dom.cartCount.textContent = String(totalCount);
  dom.cartTotal.textContent = formatCurrency(totalPrice);
}

function renderCart(cart) {
  dom.cartItemsContainer.replaceChildren();

  if (cart.length === 0) {
    const emptyText = document.createElement("p");
    emptyText.className = "cart-empty";
    emptyText.textContent = "Your cart is currently empty.";
    dom.cartItemsContainer.appendChild(emptyText);
  } else {
    const fragment = document.createDocumentFragment();
    cart.forEach((item) => {
      fragment.appendChild(createCartItemElement(item));
    });
    dom.cartItemsContainer.appendChild(fragment);
  }

  renderCartSummary(cart);
}

function syncCartState(nextCart) {
  state.cart = nextCart;
  saveCartToStorage(state.cart);
  renderCart(state.cart);
}

function handleAddToCart(productId) {
  const product = state.products.find((item) => item.id === productId);
  if (!product) return;

  const existingItem = state.cart.find((item) => item.id === productId);
  const nextCart = existingItem
    ? state.cart.map((item) =>
        item.id === productId ? { ...item, quantity: item.quantity + 1 } : item
      )
    : [
        ...state.cart,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1
        }
      ];

  syncCartState(nextCart);
}

function handleUpdateQuantity(productId, delta) {
  const nextCart = state.cart
    .map((item) =>
      item.id === productId
        ? { ...item, quantity: item.quantity + delta }
        : item
    )
    .filter((item) => item.quantity > 0);

  syncCartState(nextCart);
}

function handleRemoveFromCart(productId) {
  const nextCart = state.cart.filter((item) => item.id !== productId);
  syncCartState(nextCart);
}

function applyCatalogFilters() {
  const filtered = getFilteredProducts(
    state.products,
    state.searchQuery,
    state.selectedCategory
  );
  renderProducts(filtered);
}

function setActiveCategoryButton(category) {
  const buttons = dom.categoryFilters.querySelectorAll(".filter-btn");
  buttons.forEach((btn) => {
    const isSelected = btn.dataset.category === category;
    btn.classList.toggle("active", isSelected);
  });
}

function bindEvents() {
  dom.searchInput.addEventListener("input", (event) => {
    state.searchQuery = event.target.value;
    applyCatalogFilters();
  });

  dom.categoryFilters.addEventListener("click", (event) => {
    const button = event.target.closest(".filter-btn");
    if (!button) return;

    const category = button.dataset.category;
    if (!CATEGORIES.includes(category)) return;

    state.selectedCategory = category;
    setActiveCategoryButton(category);
    applyCatalogFilters();
  });
}

async function initApp() {
  state.cart = loadCartFromStorage();
  renderCart(state.cart);
  bindEvents();

  try {
    state.products = await fetchProducts("./products.json");
    applyCatalogFilters();
  } catch (error) {
    console.error("Failed to initialize ShopNest:", error);
    dom.productsGrid.replaceChildren();
    const errorState = document.createElement("div");
    errorState.className = "empty-state";
    errorState.textContent = "Unable to load products. Please serve over HTTP and try again.";
    dom.productsGrid.appendChild(errorState);
  }
}

initApp();