let allProducts = []; // Store products globally for filtering
let editingProductId = null; // null = add mode, set = edit mode
let pendingDeleteId = null; // id waiting on the delete-confirmation modal
function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    if (!toast) {
        console.log(`[toast:${type}]`, message); // fallback if no #toast element on this page
        return;
    }
    toast.textContent = message;
    toast.className = "toast show" + (type === "error" ? " error" : "");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
        toast.className = "toast";
    }, 3000);
}
function refreshPage(delay = 600) {
    setTimeout(() => window.location.reload(), delay);  // short delay so the toast is seen
}
// Keyborad load//
document.addEventListener("DOMContentLoaded", () => {
    const promoFrame = document.getElementById("promoFrame");
    // const targetInputs = document.querySelectorAll("#productName, #categoryName, #inventorySearch");
    let activeInput = null;

    const placeholders = {
        productName: "Enter Product name",
        categoryName: "Enter Category name"
    };

    targetInputs.forEach(input => {
        input.setAttribute("inputmode", "none"); // block the native keyboard
        input.addEventListener("focus", () => {
            activeInput = input;
            promoFrame.style.display = "block";
            promoFrame.contentWindow?.postMessage(
                { action: "setPlaceholder", placeholder: placeholders[input.id] || "Enter text" },
                "*"
            );
        });
    });

    document.addEventListener("click", (event) => {
        const insideInput = Array.from(targetInputs).some(i => i.contains(event.target));
        if (!insideInput && !promoFrame.contains(event.target)) {
            promoFrame.style.display = "none";
            activeInput = null;
        }
    });

    window.addEventListener("message", (event) => {
        if (!event.data) return;
        const { action, value } = event.data;

        if (action === "cancel") {
            promoFrame.style.display = "none";
            activeInput = null;
            return;
        }
        if (!activeInput) return;

        if (action === "backspace") {
            activeInput.value = activeInput.value.slice(0, -1);
        } else if (action === "space") {
            activeInput.value += " ";
        } else if (action === "enter" || action === "ok") {
            promoFrame.style.display = "none";
            activeInput.blur();
            activeInput = null;
            return;
        } else if (value !== undefined) {
            activeInput.value += value;
        }

        activeInput?.dispatchEvent(new Event("input", { bubbles: true }));
    });
});

// Shared helpers (POS.api, POS.escapeHtml ...) come from common.js, which is loaded before this file.
function escapeHtml(s) { return POS.escapeHtml(s); }

//================================
// Products: load + render
//================================
async function loadProducts() {
    const tbody = document.getElementById("productTableBody");
    try {
        allProducts = await POS.api("/api/products");
        await loadCategoryNames();
        renderProducts(allProducts);
        updateProductCount(allProducts.length);
        populateCategoryDropdown();
    } catch (error) {
        console.error("Error loading products:", error);
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Error loading products: ${escapeHtml(error.message)}</td></tr>`;
    }
}

function renderProducts(products) {
    const tbody = document.getElementById("productTableBody");
    tbody.innerHTML = "";

    if (!products || products.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No products found.</td></tr>`;
        return;
    }

    products.forEach((product, index) => {
        const tr = document.createElement("tr");
        const id = escapeHtml(product.id ?? product._id);

        // every text field goes through escapeHtml: a name like <b>x</b> must not become HTML
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${escapeHtml(product.name)}</td>
            <td>${escapeHtml(product.size)}</td>
            <td>${escapeHtml(product.category)}</td>
            <td>$${Number(product.price || 0).toFixed(2)}</td>
            <td style="text-align:center;">
                <button class="btn-edit" onclick="editProduct('${id}')">Edit</button>
                <button class="btn-delete" onclick="deleteProduct('${id}')">Delete</button>
            </td>
        `;

        tbody.appendChild(tr);
    });
}

function updateProductCount(count) {
    const badge = document.getElementById("productCount");
    if (badge) badge.textContent = count;
}

let categoryNames = []; // names from the category table

async function loadCategoryNames() {
    try {
        const data = await POS.api("/api/categories");
        categoryNames = Array.isArray(data) ? data : [];
    } catch (err) {
        console.error("Error loading category names:", err);
        categoryNames = [];
    }
}

function populateCategoryDropdown() {
    const select = document.getElementById("productCategory");
    if (!select) return;

    const current = select.value; // keep the selection when the list is rebuilt

    // categories from the table, plus any older ones only found on products
    const fromProducts = allProducts.map(p => p.category).filter(Boolean);
    const all = [...new Set([...categoryNames, ...fromProducts])]
        .sort((a, b) => a.localeCompare(b));

    select.innerHTML = '<option value="">Select Category</option>';
    all.forEach(name => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        select.appendChild(option);
    });

    select.value = current;
}

//=================================
// Real-time search functionality
//=================================
function applyProductSearch() {
    const query = (document.getElementById("productSearch")?.value || "").trim().toLowerCase();
    const filtered = allProducts.filter(product =>
        (product.name && product.name.toLowerCase().includes(query)) ||
        (product.category && product.category.toLowerCase().includes(query)) ||
        (product.size && product.size.toLowerCase().includes(query))
    );
    renderProducts(filtered);
    updateProductCount(filtered.length);
}
document.getElementById("productSearch")?.addEventListener("input", applyProductSearch);

//================================
// Add / Update Product Functionality
//================================
document.getElementById("addProductForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("productName").value.trim().replace(/\s+/g, " ");
    const size = document.getElementById("productSize").value;
    const category = document.getElementById("productCategory").value;
    const price = parseFloat(document.getElementById("productPrice").value);

    if (!name || !size || !category || isNaN(price)) {
        showToast("Please fill in all required fields.", "error");
        return;
    }
    if (name.length > 100) {
        showToast("Product name is too long (max 100 characters).", "error");
        return;
    }
    if (price < 0 || price > 100000) {
        showToast("Price must be between 0 and 100,000.", "error");
        return;
    }

    const isEditing = editingProductId !== null;

    // Stock and the inventory report identify a product by name + size, so they must be unique
    const duplicate = allProducts.some(p =>
        String(p.id) !== String(editingProductId) &&
        (p.name || "").trim().toLowerCase() === name.toLowerCase() &&
        (p.size || "") === size
    );
    if (duplicate) {
        showToast(`"${name}" (${size}) already exists.`, "error");
        return;
    }

    const submitBtn = document.querySelector('#addProductForm button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true; // no double submit while the request is running

    try {
        const path = isEditing ? `/api/products/${editingProductId}` : "/api/products";
        await POS.api(path, POS.json(isEditing ? "PUT" : "POST", { name, size, category, price }));

        showToast(isEditing ? "Product updated successfully!" : "Product added successfully!", "success");
        resetProductForm();
        await loadProducts();   // reload so order, category and ids always match the database
        applyProductSearch();   // keep the current search filter
    } catch (error) {
        console.error(`Error ${isEditing ? "updating" : "adding"} product:`, error);
        showToast(error.message || `Error ${isEditing ? "updating" : "adding"} product.`, "error");
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
});

// Reset the form back to "Add" mode (also runs on the Clear button, since
// type="reset" fires a native 'reset' event)
document.getElementById("addProductForm")?.addEventListener("reset", () => {
    resetProductForm(true); // true = skip re-clearing the fields, the browser just did it
});

function resetProductForm(skipFieldClear) {
    editingProductId = null;
    if (!skipFieldClear) document.getElementById("addProductForm")?.reset();

    const submitBtn = document.querySelector('#addProductForm button[type="submit"]');
    if (submitBtn) {
        submitBtn.innerHTML = '<span class="material-symbols-outlined">add</span> Add Product';
    }
}

//================================
// Edit Product
//================================
function editProduct(id) {
    const product = allProducts.find(p => String(p.id) === String(id));
    if (!product) {
        showToast("Product not found.", "error");
        return;
    }

    editingProductId = product.id;

    document.getElementById("productName").value     = product.name || "";
    document.getElementById("productCategory").value = product.category || "";
    document.getElementById("productSize").value      = product.size || "";
    document.getElementById("productPrice").value     = product.price ?? "";

    const submitBtn = document.querySelector('#addProductForm button[type="submit"]');
    if (submitBtn) {
        submitBtn.innerHTML = '<span class="material-symbols-outlined">edit</span> Update Product';
    }

    document.getElementById("addProductForm")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

//================================
// Delete Product (custom modal, no browser confirm())
//================================
function deleteProduct(id) {
    const product = allProducts.find(p => String(p.id) === String(id));
    const label   = product ? product.name : "this product";

    pendingDeleteId = id;

    const msg = document.getElementById("deleteConfirmMessage");
    if (msg) msg.textContent = `Are you sure you want to delete "${label}"? This cannot be undone.`;

    const modal = document.getElementById("deleteConfirmModal");
    if (modal) modal.style.display = "flex";
}

function cancelDeleteProduct() {
    pendingDeleteId = null;
    const modal = document.getElementById("deleteConfirmModal");
    if (modal) modal.style.display = "none";
}

async function confirmDeleteProduct() {
    const id = pendingDeleteId;
    const modal = document.getElementById("deleteConfirmModal");
    if (modal) modal.style.display = "none";
    if (id === null) return;

    try {
        await POS.api(`/api/products/${id}`, { method: "DELETE" });

        allProducts = allProducts.filter(p => String(p.id) !== String(id));
        applyProductSearch();
        populateCategoryDropdown();

        // if the product being edited was just deleted, drop back to add mode
        if (String(editingProductId) === String(id)) resetProductForm();

        showToast("Product deleted.", "success");
    } catch (error) {
        console.error("Error deleting product:", error);
        showToast(error.message || "Error deleting product.", "error");
    } finally {
        pendingDeleteId = null;
    }
}


//================================
// Categories
//================================
let allCategories = [];

async function loadCategories() {
    const tbody = document.getElementById("categoryTableBody");
    if (!tbody) return;

    try {
        const raw = await POS.api("/api/categories/list");
        allCategories = Array.isArray(raw) ? raw : (raw.categories || raw.data || raw.rows || []);

        // product counts are optional: never let this break the list
        let products = [];
        try {
            products = await POS.api("/api/products");
        } catch (e) { console.warn("Could not load products for counts", e); }

        const counts = {};
        (Array.isArray(products) ? products : []).forEach(p => {
            const key = (p.category || "").toLowerCase();
            counts[key] = (counts[key] || 0) + 1;
        });
        allCategories.forEach(c => {
            c.product_count = counts[(c.category_name || "").toLowerCase()] || 0;
        });

        applyCategorySearch();
    } catch (err) {
        console.error("Error loading categories:", err);
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Error loading categories: ${escapeHtml(err.message)}</td></tr>`;
    }
}

function renderCategories(list) {
    const tbody = document.getElementById("categoryTableBody");
    const badge = document.getElementById("categoryCount");
    if (badge) badge.textContent = list.length;

    tbody.innerHTML = "";

    if (!list || list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No categories found.</td></tr>`;
        return;
    }

    list.forEach((c, index) => {
        const tr = document.createElement("tr");
        // 6 columns to match the table header: # | Icon | Name | Products | Status | Actions
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>📁</td>
            <td>${escapeHtml(c.category_name)}</td>
            <td>${c.product_count ?? 0}</td>
            <td>Active</td>
            <td style="text-align:center;">
                <button class="btn-delete" onclick="deleteCategory('${escapeHtml(c.category_id)}')">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function applyCategorySearch() {
    const q = (document.getElementById("categorySearch")?.value || "").trim().toLowerCase();
    renderCategories(allCategories.filter(c =>
        (c.category_name || "").toLowerCase().includes(q)
    ));
}
document.getElementById("categorySearch")?.addEventListener("input", applyCategorySearch);

document.getElementById("addCategoryForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const input = document.getElementById("categoryName");
    const name = input.value.trim().replace(/\s+/g, " ");

    if (!name) {
        showToast("Please enter a category name.", "error");
        return;
    }
    if (name.length > 50) {
        showToast("Category name is too long (max 50 characters).", "error");
        return;
    }
    if (allCategories.some(c => (c.category_name || "").toLowerCase() === name.toLowerCase())) {
        showToast("That category already exists.", "error");
        return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
        await POS.api("/api/categories", POS.json("POST", { category_name: name }));

        showToast("Category added.", "success");
        e.target.reset();
        await loadCategories();
    } catch (err) {
        console.error("Error adding category:", err);
        showToast(err.message || "Error adding category.", "error");
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
});


//================================
// Delete Category (custom modal)
//================================
function deleteCategory(id) {
    const category = allCategories.find(c => String(c.category_id) === String(id));
    if (!category) {
        showToast("Category not found.", "error");
        return;
    }

    // products store the category by id, so deleting a used category would orphan them
    if (category.product_count > 0) {
        showToast(`"${category.category_name}" is used by ${category.product_count} product(s). Move or delete them first.`, "error");
        return;
    }

    pendingDeleteId = id;

    const msg = document.getElementById("deleteConfirmMessage");
    if (msg) msg.textContent = `Are you sure you want to delete "${category.category_name}"? This cannot be undone.`;

    const modal = document.getElementById("deleteConfirmModal");
    if (modal) modal.style.display = "flex";
}

function cancelDeleteCategory() {
    pendingDeleteId = null;
    const modal = document.getElementById("deleteConfirmModal");
    if (modal) modal.style.display = "none";
}

async function confirmDeleteCategory() {
    const id = pendingDeleteId;
    const modal = document.getElementById("deleteConfirmModal");
    if (modal) modal.style.display = "none";
    if (id === null) return;

    try {
        await POS.api(`/api/categories/${id}`, { method: "DELETE" });
        showToast("Category deleted.", "success");
        await loadCategories();   // reload so the list and counts stay correct
    } catch (error) {
        console.error("Error deleting category:", error);
        showToast(error.message || "Error deleting category.", "error");
    } finally {
        pendingDeleteId = null;
    }
}

// Close any open confirm modal with Escape or a click on the dark background
document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (document.getElementById("deleteConfirmModal")?.style.display === "flex") {
        pendingDeleteId = null;
        document.getElementById("deleteConfirmModal").style.display = "none";
    }
});
document.getElementById("deleteConfirmModal")?.addEventListener("click", (e) => {
    if (e.target.id === "deleteConfirmModal") {
        pendingDeleteId = null;
        e.target.style.display = "none";
    }
});

// Run only on pages that have these tables, and only when a store is selected
if (POS.requireStore()) {
    if (document.getElementById("productTableBody")) loadProducts();
    if (document.getElementById("categoryTableBody")) loadCategories();
}
