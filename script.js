(function () {
  const STORAGE_KEY = "cerezalProducts";
  const config = window.CEREZAL_CONFIG;
  const defaultProducts = window.CEREZAL_PRODUCTS || [];
  const categories = window.CEREZAL_CATEGORIES || [];
  const state = {
    category: "Todos",
    price: "todos",
    color: "todos",
    availability: "todos",
  };

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  function getStoredProducts() {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : defaultProducts;
    } catch (error) {
      return defaultProducts;
    }
  }

  let products = getStoredProducts();

  function normalize(text) {
    return String(text || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function createWhatsAppUrl(product, customMessage) {
    const message =
      customMessage ||
      `Hola, me interesa el ${product.name} en color ${product.colors[0]}. Me pueden dar mas informacion?`;

    return `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  function hydrateGeneralWhatsApp() {
    const url = createWhatsAppUrl(null, "Hola, quiero cotizar muebles para mi hogar. Me pueden apoyar?");
    $$("[data-whatsapp-general]").forEach((link) => {
      link.href = url;
    });
  }

  function renderCategories() {
    const container = $("[data-categories]");
    if (!container) return;

    container.innerHTML = categories
      .map(
        (category) => `
          <article class="category-card">
            <img src="${category.image}" alt="${category.title}" loading="lazy" />
            <div class="category-card-content">
              <h3>${category.title}</h3>
              <p>${category.copy}</p>
              <button type="button" data-category-jump="${category.name}">Ver productos</button>
            </div>
          </article>
        `,
      )
      .join("");
  }

  function renderFilterChips() {
    const container = $("[data-filter-chips]");
    if (!container) return;

    const existingAll = container.querySelector('[data-filter="Todos"]');
    const chips = categories
      .map((category) => `<button class="chip" type="button" data-filter="${category.name}">${category.name}</button>`)
      .join("");
    container.innerHTML = `${existingAll ? existingAll.outerHTML : ""}${chips}`;
  }

  function productMatchesFilters(product) {
    const colorText = normalize(product.colors.join(" "));
    const availabilityText = normalize(product.availability);

    const categoryMatch = state.category === "Todos" || product.category === state.category;
    const priceMatch =
      state.price === "todos" ||
      (state.price === "menos-500" && product.price < 500) ||
      (state.price === "500-1000" && product.price >= 500 && product.price <= 1000) ||
      (state.price === "mas-1000" && product.price > 1000);
    const colorMatch = state.color === "todos" || colorText.includes(state.color);
    const availabilityMatch =
      state.availability === "todos" ||
      (state.availability === "stock" && availabilityText.includes("stock")) ||
      (state.availability === "pedido" && availabilityText.includes("pedido")) ||
      (state.availability === "medida" && availabilityText.includes("medida"));

    return categoryMatch && priceMatch && colorMatch && availabilityMatch;
  }

  function productCard(product) {
    return `
      <article class="product-card">
        <div class="product-image">
          <span class="product-badge">${product.badge}</span>
          <img src="${product.image}" alt="${product.name}" loading="lazy" />
        </div>
        <div class="product-body">
          <div>
            <h3>${product.name}</h3>
            <p>${product.short}</p>
          </div>
          <div class="product-meta">
            <span>${product.measurements}</span>
            <span>${product.material}</span>
          </div>
          <div class="color-dots" aria-label="Colores disponibles">
            ${product.colors.map((color) => `<span>${color}</span>`).join("")}
          </div>
          <strong class="price">${product.priceLabel}</strong>
          <div class="card-actions">
            <a class="btn btn-primary" href="${createWhatsAppUrl(product)}" target="_blank" rel="noreferrer">
              <i data-lucide="message-circle"></i>
              Pedir cotizacion
            </a>
            <button class="btn btn-ghost" type="button" data-open-product="${product.id}">
              <i data-lucide="maximize-2"></i>
              Ver ficha
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderProducts() {
    const container = $("[data-products]");
    const empty = $("[data-empty]");
    if (!container) return;

    const filteredProducts = products.filter(productMatchesFilters);
    container.innerHTML = filteredProducts.map(productCard).join("");
    if (empty) empty.hidden = filteredProducts.length > 0;
    syncActiveChips();
    createIcons();
  }

  function syncActiveChips() {
    $$("[data-filter]").forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.filter === state.category);
    });
  }

  function renderProductSelect() {
    const select = $("[data-product-select]");
    if (!select) return;

    select.innerHTML = `<option value="">Selecciona una opcion</option>${products
      .map((product) => `<option value="${product.name}">${product.name}</option>`)
      .join("")}<option value="Mueble a medida">Mueble a medida</option>`;
  }

  function openProductModal(productId) {
    const product = products.find((item) => item.id === productId);
    const modal = $("[data-product-modal]");
    const content = $("[data-modal-content]");
    if (!product || !modal || !content) return;

    const related = products
      .filter((item) => item.category === product.category && item.id !== product.id)
      .slice(0, 2);

    content.innerHTML = `
      <div class="modal-grid">
        <img src="${product.image}" alt="${product.name}" />
        <div class="modal-details">
          <p class="eyebrow">${product.category}</p>
          <h2>${product.name}</h2>
          <p>${product.description}</p>
          <strong class="price">${product.priceLabel}</strong>
          <div class="modal-specs">
            <div><strong>Medidas</strong>${product.measurements}</div>
            <div><strong>Material</strong>${product.material}</div>
            <div><strong>Colores disponibles</strong>${product.colors.join(", ")}</div>
            <div><strong>Disponibilidad</strong>${product.availability}</div>
            <div><strong>Tiempo de entrega</strong>${product.delivery}</div>
            <div><strong>Cuidados</strong>Limpiar con pano suave y evitar exposicion directa a humedad prolongada.</div>
          </div>
          <div class="modal-actions">
            <a class="btn btn-primary" href="${createWhatsAppUrl(product)}" target="_blank" rel="noreferrer">
              <i data-lucide="message-circle"></i>
              Cotizar este producto
            </a>
            <a class="btn btn-ghost" href="#cotizar" data-modal-close>
              <i data-lucide="clipboard-list"></i>
              Enviar medidas
            </a>
          </div>
          ${
            related.length
              ? `<p class="product-meta" style="margin-top:1rem"><strong>Relacionados:</strong> ${related
                  .map((item) => item.name)
                  .join(", ")}</p>`
              : ""
          }
        </div>
      </div>
    `;

    if (typeof modal.showModal === "function") {
      modal.showModal();
    } else {
      modal.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");
    createIcons();
  }

  function closeProductModal() {
    const modal = $("[data-product-modal]");
    if (!modal) return;

    if (typeof modal.close === "function") {
      modal.close();
    } else {
      modal.removeAttribute("open");
    }
    document.body.classList.remove("modal-open");
  }

  function handleQuoteForm() {
    const form = $("[data-quote-form]");
    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const message = [
        "Hola, quiero cotizar un mueble con Muebleria Cerezal.",
        formData.get("nombre") ? `Nombre: ${formData.get("nombre")}` : "",
        formData.get("producto") ? `Producto: ${formData.get("producto")}` : "",
        formData.get("medidas") ? `Medidas: ${formData.get("medidas")}` : "",
        formData.get("presupuesto") ? `Presupuesto: ${formData.get("presupuesto")}` : "",
        formData.get("detalles") ? `Detalles: ${formData.get("detalles")}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      window.open(createWhatsAppUrl(null, message), "_blank", "noreferrer");
    });
  }

  function handleHeader() {
    const header = $("[data-header]");
    const toggle = $("[data-menu-toggle]");
    const nav = $("[data-nav]");

    const updateHeader = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });

    toggle?.addEventListener("click", () => {
      header.classList.toggle("is-open");
      const expanded = header.classList.contains("is-open");
      toggle.setAttribute("aria-label", expanded ? "Cerrar menu" : "Abrir menu");
    });

    nav?.addEventListener("click", () => {
      header.classList.remove("is-open");
    });
  }

  function handleFilters() {
    document.addEventListener("click", (event) => {
      const filterButton = event.target.closest("[data-filter]");
      const categoryButton = event.target.closest("[data-category-jump]");
      const openButton = event.target.closest("[data-open-product]");
      const modalClose = event.target.closest("[data-modal-close]");

      if (filterButton) {
        state.category = filterButton.dataset.filter;
        renderProducts();
      }

      if (categoryButton) {
        state.category = categoryButton.dataset.categoryJump;
        renderProducts();
        $("#catalogo")?.scrollIntoView({ behavior: "smooth" });
      }

      if (openButton) {
        openProductModal(openButton.dataset.openProduct);
      }

      if (modalClose) {
        closeProductModal();
      }
    });

    $("[data-price-filter]")?.addEventListener("change", (event) => {
      state.price = event.target.value;
      renderProducts();
    });

    $("[data-color-filter]")?.addEventListener("change", (event) => {
      state.color = event.target.value;
      renderProducts();
    });

    $("[data-availability-filter]")?.addEventListener("change", (event) => {
      state.availability = event.target.value;
      renderProducts();
    });

    $("[data-product-modal]")?.addEventListener("click", (event) => {
      if (event.target.matches("[data-product-modal]")) closeProductModal();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeProductModal();
    });
  }

  function createIcons() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    products = getStoredProducts();
    hydrateGeneralWhatsApp();
    renderCategories();
    renderFilterChips();
    renderProducts();
    renderProductSelect();
    handleQuoteForm();
    handleHeader();
    handleFilters();
    createIcons();
  });
})();
