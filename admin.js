(function () {
  const STORAGE_KEY = "cerezalProducts";
  const defaultProducts = window.CEREZAL_PRODUCTS || [];
  const categories = window.CEREZAL_CATEGORIES || [];
  const $ = (selector, scope = document) => scope.querySelector(selector);

  let products = loadProducts();

  function loadProducts() {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : defaultProducts;
    } catch (error) {
      return defaultProducts;
    }
  }

  function saveProducts() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
    } catch (error) {
      console.warn("No se pudo guardar en localStorage.", error);
    }
  }

  function slugify(text) {
    return String(text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  function renderCategoryOptions() {
    const select = $("[data-admin-category]");
    if (!select) return;

    select.innerHTML = categories.map((category) => `<option>${category.name}</option>`).join("");
  }

  function renderTable() {
    const body = $("[data-admin-products]");
    const count = $("[data-admin-count]");
    if (!body) return;

    body.innerHTML = products
      .map(
        (product) => `
          <tr>
            <td><img src="${product.image}" alt="${product.name}" /></td>
            <td>
              <strong>${product.name}</strong>
              <p class="admin-note">${product.measurements}</p>
            </td>
            <td>${product.category}</td>
            <td>${product.priceLabel}</td>
            <td>${product.availability}</td>
            <td>
              <div class="table-actions">
                <button class="icon-btn" type="button" title="Editar" data-edit="${product.id}">
                  <i data-lucide="pencil"></i>
                </button>
                <button class="icon-btn" type="button" title="Duplicar" data-duplicate="${product.id}">
                  <i data-lucide="copy"></i>
                </button>
                <button class="icon-btn" type="button" title="Eliminar" data-delete="${product.id}">
                  <i data-lucide="trash-2"></i>
                </button>
              </div>
            </td>
          </tr>
        `,
      )
      .join("");

    if (count) {
      count.textContent = `${products.length} productos en el catalogo`;
    }

    createIcons();
  }

  function fillForm(product) {
    const form = $("[data-admin-form]");
    if (!form) return;

    form.elements.id.value = product.id;
    form.elements.name.value = product.name;
    form.elements.category.value = product.category;
    form.elements.price.value = product.price;
    form.elements.priceLabel.value = product.priceLabel;
    form.elements.short.value = product.short;
    form.elements.measurements.value = product.measurements;
    form.elements.colors.value = product.colors.join(", ");
    form.elements.material.value = product.material;
    form.elements.availability.value = product.availability;
    form.elements.delivery.value = product.delivery;
    form.elements.badge.value = product.badge;
    form.elements.image.value = product.image;
    form.elements.description.value = product.description;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function productFromForm(form) {
    const formData = new FormData(form);
    const name = formData.get("name").trim();
    const existingId = formData.get("id");

    return {
      id: existingId || `${slugify(name)}-${Date.now().toString().slice(-4)}`,
      name,
      category: formData.get("category"),
      price: Number(formData.get("price")),
      priceLabel: formData.get("priceLabel").trim(),
      short: formData.get("short").trim(),
      measurements: formData.get("measurements").trim(),
      colors: formData
        .get("colors")
        .split(",")
        .map((color) => color.trim())
        .filter(Boolean),
      material: formData.get("material").trim(),
      availability: formData.get("availability").trim(),
      delivery: formData.get("delivery").trim(),
      badge: formData.get("badge").trim(),
      image: formData.get("image").trim(),
      description: formData.get("description").trim(),
    };
  }

  function handleForm() {
    const form = $("[data-admin-form]");
    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const product = productFromForm(form);
      const existingIndex = products.findIndex((item) => item.id === product.id);

      if (existingIndex >= 0) {
        products[existingIndex] = product;
      } else {
        products.unshift(product);
      }

      saveProducts();
      renderTable();
      form.reset();
      form.elements.id.value = "";
    });
  }

  function handleActions() {
    document.addEventListener("click", (event) => {
      const editButton = event.target.closest("[data-edit]");
      const duplicateButton = event.target.closest("[data-duplicate]");
      const deleteButton = event.target.closest("[data-delete]");
      const resetButton = event.target.closest("[data-reset-products]");

      if (editButton) {
        const product = products.find((item) => item.id === editButton.dataset.edit);
        if (product) fillForm(product);
      }

      if (duplicateButton) {
        const product = products.find((item) => item.id === duplicateButton.dataset.duplicate);
        if (product) {
          products.unshift({
            ...product,
            id: `${product.id}-copia-${Date.now().toString().slice(-4)}`,
            name: `${product.name} copia`,
          });
          saveProducts();
          renderTable();
        }
      }

      if (deleteButton) {
        products = products.filter((item) => item.id !== deleteButton.dataset.delete);
        saveProducts();
        renderTable();
      }

      if (resetButton) {
        products = [...defaultProducts];
        saveProducts();
        renderTable();
        $("[data-admin-form]")?.reset();
      }
    });
  }

  function createIcons() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderCategoryOptions();
    renderTable();
    handleForm();
    handleActions();
    createIcons();
  });
})();
