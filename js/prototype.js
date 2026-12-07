/* ===========================================================================
   GlowSkin — Seller Dashboard Prototype (frontend-only demo)
   All data lives in memory (state object) — nothing is saved anywhere.
   Vanilla JS only; no libraries, no network requests.

   Exposes a small global `D` used by inline onclick handlers in index.html.
   =========================================================================== */
(function () {
  "use strict";

  /* ------------------------------ helpers ------------------------------ */
  function $(id) { return document.getElementById(id); }

  function fmt(n) {
    return Number(n || 0).toLocaleString("en-US") + " Toman";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Integer-only discount math (mirrors the real Django models).
  function discountAmount(price, pct) {
    price = Number(price) || 0;
    pct = Number(pct) || 0;
    return Math.floor((price * pct) / 100);
  }

  function effectivePrice(product) {
    if (!product.discount || !(product.discountPercent >= 1 && product.discountPercent <= 100)) {
      return product.price;
    }
    return product.price - discountAmount(product.price, product.discountPercent);
  }

  /* ----------------------------- mock data ----------------------------- */
  var CATEGORIES = ["Cleanser", "Toner", "Moisturizer", "Serum", "Sunscreen", "Face Mask"];
  var BRANDS = ["GlowLab", "DermaPure", "SoftSkin"];
  var GRADIENTS = [
    ["#eef4e9", "#dbe7d3"],
    ["#f3eade", "#e9d3bb"],
    ["#eae2f2", "#d8c9e6"],
    ["#e8f1ec", "#cfe4d4"],
    ["#f9e9e4", "#eccfc4"],
    ["#eef2f6", "#dbe4ea"]
  ];

  var INITIAL_PRODUCTS = [
    { id: 1, name: "Gentle Foaming Cleanser", category: "Cleanser", brand: "GlowLab", skinType: "All skin types", price: 585000, stock: 40, discount: false, discountPercent: 0, status: "published", featured: true, emoji: "🧴", updated: "Today, 09:40", description: "A soft, fragrance-free foam that removes makeup and impurities without stripping the skin.", mainImage: null, extraImages: [] },
    { id: 2, name: "Hydrating Hyaluronic Serum", category: "Serum", brand: "DermaPure", skinType: "Combination", price: 1240000, stock: 25, discount: true, discountPercent: 15, status: "published", featured: true, emoji: "💧", updated: "Today, 09:12", description: "Lightweight serum with hyaluronic acid that plumps and hydrates every skin type.", mainImage: null, extraImages: [] },
    { id: 3, name: "Daily Mineral Sunscreen SPF 50", category: "Sunscreen", brand: "SoftSkin", skinType: "Sensitive", price: 890000, stock: 30, discount: true, discountPercent: 25, status: "published", featured: false, emoji: "☀️", updated: "Today, 08:55", description: "Broad-spectrum mineral protection with a sheer, non-greasy finish.", mainImage: null, extraImages: [] },
    { id: 4, name: "Lightweight Daily Moisturizer", category: "Moisturizer", brand: "GlowLab", skinType: "Oily", price: 760000, stock: 20, discount: false, discountPercent: 0, status: "draft", featured: false, emoji: "🧊", updated: "Yesterday, 17:20", description: "Fast-absorbing gel-cream that keeps skin soft all day.", mainImage: null, extraImages: [] },
    { id: 5, name: "Rose Calming Face Mask", category: "Face Mask", brand: "DermaPure", skinType: "Dry", price: 640000, stock: 15, discount: false, discountPercent: 0, status: "published", featured: false, emoji: "🌹", updated: "Yesterday, 15:02", description: "Soothing rose-infused clay mask for stressed skin.", mainImage: null, extraImages: [] },
    { id: 6, name: "Balancing Green Tea Toner", category: "Toner", brand: "SoftSkin", skinType: "Normal", price: 520000, stock: 18, discount: false, discountPercent: 0, status: "draft", featured: false, emoji: "🍵", updated: "2 days ago", description: "Alcohol-free toner that tightens pores and balances oil production.", mainImage: null, extraImages: [] },
    { id: 7, name: "Vitamin C Brightening Serum", category: "Serum", brand: "GlowLab", skinType: "All skin types", price: 1150000, stock: 0, discount: true, discountPercent: 30, status: "published", featured: false, emoji: "✨", updated: "3 days ago", description: "Antioxidant serum that brightens and evens skin tone.", mainImage: null, extraImages: [] },
    { id: 8, name: "Overnight Repair Cream", category: "Moisturizer", brand: "DermaPure", skinType: "Dry", price: 980000, stock: 12, discount: false, discountPercent: 0, status: "published", featured: false, emoji: "🌙", updated: "4 days ago", description: "Rich night cream that helps skin recover while you sleep.", mainImage: null, extraImages: [] }
  ];

  var INITIAL_POSTS = [
    { id: 1, title: "A Simple Morning Skincare Routine for Beginners", status: "published", date: "Dec 2, 2026", readTime: "4 min", emoji: "🌿", body: "You do not need fifteen products to have healthy skin.\n\nStart with a gentle cleanser, then a few drops of hydrating serum while the skin is still damp. Follow with a light moisturizer to lock everything in.\n\nFinish with sunscreen every single day — even when it is cloudy.", image: null },
    { id: 2, title: "How to Read Skincare Ingredient Labels", status: "published", date: "Nov 28, 2026", readTime: "6 min", emoji: "🔬", body: "Ingredients are listed in order of concentration, from highest to lowest.\n\nThe first five ingredients make up most of the product. If a beneficial ingredient appears near the end, it is present in only a small amount.", image: null },
    { id: 3, title: "Why Sunscreen Matters on Cloudy Days", status: "draft", date: "Draft", readTime: "3 min", emoji: "☁️", body: "Up to 80% of UV rays pass straight through clouds.\n\nChoose a broad-spectrum SPF 30 or higher and reapply every three to four hours when outdoors.", image: null },
    { id: 4, title: "Exfoliation Without Irritation: A Guide", status: "draft", date: "Draft", readTime: "5 min", emoji: "🧼", body: "Exfoliation helps skin look fresh — but only when gentle.\n\nStart with a low frequency, use soft acids, and always pair with moisturizer and sunscreen.", image: null }
  ];

  var ACTIVITY = [
    { emoji: "🧴", text: "You published <strong>“Hydrating Hyaluronic Serum”</strong>", time: "Today, 09:40" },
    { emoji: "🏷️", text: "Discount enabled on <strong>“Daily Mineral Sunscreen”</strong> (−25%)", time: "Today, 09:12" },
    { emoji: "✍️", text: "“Why Sunscreen Matters on Cloudy Days” saved as draft", time: "Yesterday" },
    { emoji: "📦", text: "Added product <strong>“Vitamin C Brightening Serum”</strong>", time: "3 days ago" }
  ];

  /* ------------------------------ state ------------------------------ */
  var state = {
    nextProductId: 9,
    nextPostId: 5,
    products: INITIAL_PRODUCTS,
    posts: INITIAL_POSTS,
    filters: { q: "", category: "", status: "" },
    postQ: "",
    editProductId: null,
    editPostId: null,
    formMainImage: null,      // dataURL of the product main photo in the open form
    formExtraImages: [],      // dataURLs of extra photos in the open form
    formPostImage: null,      // dataURL of the blog featured image in the open form
    profile: {
      storeName: "GlowSkin",
      tagline: "Gentle, honest skincare",
      email: "amir@glowskin.example",
      phone: "+98 21 1234 5678",
      avatarUrl: null
    }
  };

  var TITLES = {
    "home": ["Overview", "Your store at a glance"],
    "products": ["Products", "Everything you sell, in one place"],
    "product-form": ["Add / edit product", "Prices, photos and discounts"],
    "discounts": ["Discounts", "Manage promotions in Toman"],
    "blog": ["Blog posts", "Articles to help your customers"],
    "post-form": ["Write article", "Draft or publish a skincare guide"],
    "profile": ["Settings", "Your store profile and preferences"]
  };

  // Which nav item is highlighted for each section.
  var NAV_OWNER = {
    "home": "home", "products": "products", "product-form": "products",
    "discounts": "discounts", "blog": "blog", "post-form": "blog", "profile": "profile"
  };

  /* --------------------------- navigation --------------------------- */
  var SECTIONS = ["home", "products", "product-form", "discounts", "blog", "post-form", "profile"];

  function go(section) {
    SECTIONS.forEach(function (s) {
      var el = $("section-" + s);
      if (el) el.hidden = s !== section;
    });
    // Highlight the right nav item.
    document.querySelectorAll(".nav-item").forEach(function (btn) {
      var active = NAV_OWNER[section] === btn.getAttribute("data-section");
      btn.classList.toggle("is-active", active);
      if (active) btn.setAttribute("aria-current", "page"); else btn.removeAttribute("aria-current");
    });
    if (TITLES[section]) {
      $("pageTitle").textContent = TITLES[section][0];
      $("pageSubtitle").textContent = TITLES[section][1];
    }
    // Re-render data-driven sections each time they are shown.
    if (section === "home") renderHome();
    if (section === "products") renderProducts();
    if (section === "discounts") renderDiscounts();
    if (section === "blog") renderBlog();
    closeSidebar();
    if (window.location.hash !== "#/" + section) {
      window.location.hash = "#/" + section;
    }
  }

  /* ------------------------------ toasts ------------------------------ */
  function toast(message, type, emoji) {
    type = type || "success";
    emoji = emoji || (type === "danger" ? "⚠️" : type === "warning" ? "💡" : "✅");
    var el = document.createElement("div");
    el.className = "toast " + type;
    el.innerHTML = '<span class="toast-emoji">' + emoji + "</span><span>" + message + "</span>";
    $("toastArea").appendChild(el);
    setTimeout(function () {
      el.classList.add("fade-out");
      setTimeout(function () { el.remove(); }, 300);
    }, 4200);
  }

  /* --------------------------- confirm modal --------------------------- */
  var modalOkHandler = null;

  function openModal(title, bodyHtml, okText, danger, handler) {
    $("modalTitle").textContent = title;
    $("modalBody").innerHTML = bodyHtml;
    var ok = $("modalOk");
    ok.textContent = okText || "Confirm";
    ok.classList.toggle("btn-danger", !!danger);
    ok.classList.toggle("btn-primary", !danger);
    modalOkHandler = handler || null;
    $("modalBackdrop").hidden = false;
    ok.focus();
  }

  function closeModal() {
    $("modalBackdrop").hidden = true;
    modalOkHandler = null;
  }

  $("modalCancel").addEventListener("click", closeModal);
  $("modalBackdrop").addEventListener("click", function (e) {
    if (e.target === $("modalBackdrop")) closeModal();
  });
  $("modalOk").addEventListener("click", function () {
    if (modalOkHandler) modalOkHandler();
    closeModal();
  });

  function confirmAction(title, message, handler, okText) {
    openModal(title, esc(message), okText || "Delete", true, handler);
  }

  /* ------------------------------ home ------------------------------ */
  function renderHome() {
    var total = state.products.length;
    var published = state.products.filter(function (p) { return p.status === "published"; }).length;
    var drafts = total - published;
    var discounted = state.products.filter(function (p) {
      return p.discount && p.discountPercent >= 1 && p.discountPercent <= 100;
    }).length;
    var maybeEnd = function (n) { return n === 1 ? "" : "s"; };

    $("homeStats").innerHTML =
      statCard("📦", total, "Total products") +
      statCard("🟢", published, "Published") +
      statCard("✏️", drafts, "Draft" + maybeEnd(drafts)) +
      statCard("🏷️", discounted, "With discount", discounted > 0);

    $("quickActions").innerHTML =
      qaItem("🧴", "Add a product", "Create the next bestseller", "D.openProductForm()") +
      qaItem("✍️", "Write an article", "Share skincare tips", "D.openPostForm()") +
      qaItem("🏷️", "Manage discounts", "Promotions on your products", "D.go('discounts')") +
      qaItem("🟡", "Review drafts", "Finish products you started", "D.filterDrafts()");

    $("recentActivity").innerHTML = ACTIVITY.map(function (a) {
      return '<li class="activity-item">' +
        '<span class="activity-icon">' + a.emoji + "</span>" +
        '<div class="activity-text">' + a.text +
        '<span class="activity-time">' + a.time + "</span></div></li>";
    }).join("");
  }

  function statCard(emoji, value, label, accent) {
    return '<div class="stat-card">' +
      '<div class="stat-emoji">' + emoji + "</div>" +
      '<div class="stat-value' + (accent ? " accent" : "") + '">' + value + "</div>" +
      '<div class="stat-label">' + label + "</div></div>";
  }

  function qaItem(emoji, title, sub, onclick) {
    return '<button type="button" class="qa-item" onclick="' + onclick + '">' +
      '<span class="qa-emoji">' + emoji + "</span>" +
      '<span class="qa-text"><strong>' + title + "</strong><small>" + sub + "</small></span>" +
      '<span class="qa-arrow">→</span></button>';
  }

  function filterDrafts() {
    go("products");
    state.filters.status = "draft";
    var sel = $("productStatusFilter");
    if (sel) sel.value = "draft";
    renderProducts();
  }

  /* --------------------------- products list --------------------------- */
  function renderProducts() {
    refreshCategoryOptions();

    var q = state.filters.q.trim().toLowerCase();
    var list = state.products.filter(function (p) {
      var matchQ = !q || p.name.toLowerCase().indexOf(q) !== -1;
      var matchCat = !state.filters.category || p.category === state.filters.category;
      var matchStatus = !state.filters.status || p.status === state.filters.status;
      return matchQ && matchCat && matchStatus;
    });

    $("productRows").innerHTML = list.map(productRowHtml).join("");
    $("productEmpty").hidden = list.length !== 0;
  }

  function refreshCategoryOptions() {
    var sel = $("productCategoryFilter");
    if (sel.options.length <= 1) {
      var html = '<option value="">All categories</option>';
      CATEGORIES.forEach(function (c) {
        html += '<option value="' + esc(c) + '">' + esc(c) + "</option>";
      });
      sel.innerHTML = html;
    }
  }

  function thumbHtml(product, cls) {
    if (product.mainImage) {
      return '<span class="' + cls + '"><img src="' + product.mainImage + '" alt=""></span>';
    }
    var g = GRADIENTS[(product.id || 0) % GRADIENTS.length];
    return '<span class="' + cls + '" style="background:linear-gradient(135deg,' + g[0] + ',' + g[1] + ')"><span class="thumb-ph">' + (product.emoji || "🧴") + "</span></span>";
  }

  function productRowHtml(p) {
    var active = p.discount && p.discountPercent >= 1 && p.discountPercent <= 100;
    var priceCell;
    if (active) {
      priceCell =
        '<div><span class="final-chip">' + fmt(effectivePrice(p)) + '</span> <span class="discount-badge">−' + p.discountPercent + '%</span></div>' +
        '<div class="price-original">' + fmt(p.price) + "</div>";
    } else {
      priceCell = esc(fmt(p.price));
    }

    var stockCell;
    if (p.stock <= 0) stockCell = '<span class="stock-out">Out of stock</span>';
    else if (p.stock <= 5) stockCell = '<span class="stock-low">Only ' + p.stock + " left</span>";
    else stockCell = '<span class="stock-ok">' + p.stock + " in stock</span>";

    var pill = p.status === "published"
      ? '<span class="pill pill-success">Published</span>'
      : '<span class="pill pill-muted">Draft</span>';

    return "<tr>" +
      '<td><div class="cell-product">' + thumbHtml(p, "product-thumb") +
        "<div><div class=\"product-name\">" + esc(p.name) + "</div><small>" + esc(p.brand) + "</small></div></div></td>" +
      "<td>" + esc(p.category) + "</td>" +
      "<td>" + priceCell + "</td>" +
      "<td>" + stockCell + "</td>" +
      "<td>" + pill + "</td>" +
      '<td class="row-actions">' +
        '<button type="button" class="btn-mini" onclick="D.previewProduct(' + p.id + ')">Preview</button>' +
        '<button type="button" class="btn-mini" onclick="D.toggleProductStatus(' + p.id + ')">' + (p.status === "published" ? "Unpublish" : "Publish") + "</button>" +
        '<button type="button" class="btn-mini btn-mini-edit" onclick="D.editProduct(' + p.id + ')">Edit</button>' +
        '<button type="button" class="btn-mini btn-mini-danger" onclick="D.deleteProduct(' + p.id + ')">Delete</button>' +
      "</td></tr>";
  }

  /* --------------------------- product form --------------------------- */
  function populateFormSelects() {
    var cat = $("pfCategory");
    if (cat.options.length === 0) {
      var h = '<option value="">Choose…</option>';
      CATEGORIES.forEach(function (c) { h += '<option>' + esc(c) + "</option>"; });
      cat.innerHTML = h;
    }
    var br = $("pfBrand");
    if (br.options.length === 0) {
      var hb = '<option value="">Choose…</option>';
      BRANDS.forEach(function (b) { hb += "<option>" + esc(b) + "</option>"; });
      br.innerHTML = hb;
    }
  }

  function setErr(fieldId, message) {
    var field = $(fieldId);
    if (!field) return;
    var msg = document.querySelector('.field-msg[data-for="' + fieldId + '"]');
    if (message) {
      field.classList.add("is-invalid");
      if (msg) msg.textContent = message;
    } else {
      field.classList.remove("is-invalid");
      if (msg) msg.textContent = "";
    }
  }

  function openProductForm(id) {
    populateFormSelects();
    state.editProductId = id || null;
    state.formMainImage = null;
    state.formExtraImages = [];

    var prod = id ? state.products.find(function (p) { return p.id === id; }) : null;
    $("productFormTitle").textContent = prod ? "Edit product — " + prod.name : "Add product";

    $("pfName").value = prod ? prod.name : "";
    $("pfCategory").value = prod ? prod.category : "";
    $("pfBrand").value = prod ? prod.brand : "";
    $("pfSkinType").value = prod ? prod.skinType : "";
    $("pfDescription").value = prod ? prod.description : "";
    $("pfIngredients").value = prod ? (prod.ingredients || "") : "";
    $("pfPrice").value = prod ? prod.price : "";
    $("pfStock").value = prod ? prod.stock : "";
    $("pfDiscountOn").checked = prod ? !!prod.discount : false;
    $("pfDiscountPercent").value = prod && prod.discountPercent ? prod.discountPercent : "15";
    $("pfFeatured").checked = prod ? !!prod.featured : false;
    var radios = document.getElementsByName("pfStatus");
    var target = prod ? prod.status : "draft";
    for (var i = 0; i < radios.length; i++) radios[i].checked = radios[i].value === target;

    // Restore image state if editing a product that got images earlier.
    if (prod) {
      if (prod.mainImage) { state.formMainImage = prod.mainImage; renderFormMainImage(); }
      if (prod.extraImages && prod.extraImages.length) {
        state.formExtraImages = prod.extraImages.slice();
      }
    } else {
      $("pfMainPreview").hidden = true;
      $("mainImageLabel").hidden = false;
      $("pfExtraPreview").innerHTML = "";
    }
    renderFormExtras();
    clearErrFields();
    updateDiscountPreview();
    go("product-form");
  }

  function clearErrFields() {
    ["pfName", "pfPrice", "pfStock", "pfDiscountPercent", "ppTitle", "ppContent"].forEach(function (f) {
      setErr(f, null);
    });
  }

  function renderFormMainImage() {
    var show = !!state.formMainImage;
    $("mainImageLabel").hidden = show;
    $("pfMainPreview").hidden = !show;
    if (show) $("pfMainPreviewImg").src = state.formMainImage;
  }

  function renderFormExtras() {
    $("pfExtraPreview").innerHTML = state.formExtraImages.map(function (src, i) {
      return '<span class="thumb-box"><img src="' + src + '" alt="">' +
        '<button type="button" class="remove" onclick="D.removeExtra(' + i + ')">✕</button></span>';
    }).join("");
  }

  function readFileAsDataURL(file, cb) {
    var reader = new FileReader();
    reader.onload = function () { cb(reader.result); };
    reader.readAsDataURL(file);
  }

  function updateDiscountPreview() {
    var box = $("pfDiscountPreview");
    var price = parseInt($("pfPrice").value, 10);
    var pct = parseInt($("pfDiscountPercent").value, 10);
    var on = $("pfDiscountOn").checked;
    $("pfDiscountFields").hidden = !on;

    if (!(price >= 1)) {
      box.className = "price-preview muted";
      box.innerHTML = '<div class="pp-line"><span>Enter a price to see the preview.</span></div>';
      return;
    }
    if (!on) {
      box.className = "price-preview muted";
      box.innerHTML = '<div class="pp-line"><span>No discount — customers see</span><span>' + fmt(price) + "</span></div>";
      return;
    }
    if (!(pct >= 1 && pct <= 100)) {
      box.className = "price-preview";
      box.innerHTML = '<div class="pp-line" style="color:var(--danger)"><span>Enter a percentage between 1 and 100.</span></div>';
      return;
    }
    var eff = price - discountAmount(price, pct);
    box.className = "price-preview";
    box.innerHTML =
      '<div class="pp-line"><span>Original</span><span>' + fmt(price) + "</span></div>" +
      '<div class="pp-line"><span>Discount</span><span class="discount-badge">−' + pct + "%</span></div>" +
      '<div class="pp-line pp-total"><span>Customers pay</span><span>' + fmt(eff) + "</span></div>";
  }

  function validateProductForm() {
    var ok = true;
    var name = $("pfName").value.trim();
    if (!name) { setErr("pfName", "Please enter a product name."); ok = false; } else setErr("pfName", null);

    var price = parseInt($("pfPrice").value, 10);
    if (!(price >= 1)) { setErr("pfPrice", "Price must be a positive whole number of Toman."); ok = false; } else setErr("pfPrice", null);

    var stock = parseInt($("pfStock").value, 10);
    if (!(stock >= 0)) { setErr("pfStock", "Stock must be zero or more."); ok = false; } else setErr("pfStock", null);

    if ($("pfDiscountOn").checked) {
      var pct = parseInt($("pfDiscountPercent").value, 10);
      if (!(pct >= 1 && pct <= 100)) { setErr("pfDiscountPercent", "Discount must be between 1 and 100 percent."); ok = false; } else setErr("pfDiscountPercent", null);
    } else {
      setErr("pfDiscountPercent", null);
    }
    if (!ok) toast("Please fix the highlighted fields.", "danger", "⚠️");
    return ok;
  }

  function saveProduct(e) {
    e.preventDefault();
    if (!validateProductForm()) return;

    var editing = state.editProductId
      ? state.products.find(function (p) { return p.id === state.editProductId; })
      : null;

    var status = "draft";
    var radios = document.getElementsByName("pfStatus");
    for (var i = 0; i < radios.length; i++) if (radios[i].checked) status = radios[i].value;

    var data = {
      name: $("pfName").value.trim(),
      category: $("pfCategory").value || "Uncategorized",
      brand: $("pfBrand").value || "—",
      skinType: $("pfSkinType").value || "",
      description: $("pfDescription").value,
      ingredients: $("pfIngredients").value,
      price: parseInt($("pfPrice").value, 10),
      stock: parseInt($("pfStock").value, 10),
      discount: $("pfDiscountOn").checked,
      discountPercent: $("pfDiscountOn").checked ? (parseInt($("pfDiscountPercent").value, 10) || 0) : 0,
      status: status,
      featured: $("pfFeatured").checked,
      mainImage: state.formMainImage,
      extraImages: state.formExtraImages.slice()
    };

    if (editing) {
      Object.keys(data).forEach(function (k) { editing[k] = data[k]; });
      editing.updated = "Just now";
      toast("“" + editing.name + "” was updated. (Demo — not saved)", "success");
    } else {
      var fresh = { id: state.nextProductId++, emoji: "🧴", updated: "Just now" };
      Object.keys(data).forEach(function (k) { fresh[k] = data[k]; });
      state.products.unshift(fresh);
      toast("“" + fresh.name + "” was added. (Demo — not saved)", "success");
    }
    go("products");
  }

  function toggleProductStatus(id) {
    var p = state.products.find(function (x) { return x.id === id; });
    if (!p) return;
    p.status = p.status === "published" ? "draft" : "published";
    toast("“" + p.name + "” is now " + p.status + ".", "info", "🔎");
    renderProducts();
  }

  function deleteProduct(id) {
    var p = state.products.find(function (x) { return x.id === id; });
    if (!p) return;
    confirmAction("Delete product?", "Are you sure you want to delete “" + p.name + "”? This can't be undone.", function () {
      state.products = state.products.filter(function (x) { return x.id !== id; });
      toast("“" + p.name + "” was deleted. (Demo)", "info", "🗑️");
      renderProducts();
    });
  }

  function previewProduct(id) {
    var p = state.products.find(function (x) { return x.id === id; });
    if (!p) return;
    var active = p.discount && p.discountPercent >= 1 && p.discountPercent <= 100;
    var priceBlock = active
      ? '<p style="margin-bottom:.2rem"><span class="final-chip">' + fmt(effectivePrice(p)) + '</span> <span class="discount-badge">−' + p.discountPercent + "%</span></p>" +
        '<p style="margin:0;font-size:.8rem;color:var(--muted)"><s>' + fmt(p.price) + "</s> original price</p>"
      : '<p style="margin:0"><span class="final-chip" style="background:transparent;color:var(--ink);padding-left:0">' + fmt(p.price) + "</span></p>";

    var g = GRADIENTS[(p.id || 0) % GRADIENTS.length];
    var imgHtml = p.mainImage
      ? '<img class="preview-img-img" src="' + p.mainImage + '" alt="">'
      : '<div class="preview-img" style="background:linear-gradient(135deg,' + g[0] + "," + g[1] + ')">' + (p.emoji || "🧴") + "</div>";

    openModal("Product preview", "" +
      '<div class="preview-card">' + imgHtml +
        '<div class="preview-body">' +
          '<div class="preview-cat">' + esc(p.category) + " · " + esc(p.brand) + "</div>" +
          '<div class="preview-name">' + esc(p.name) + "</div>" +
          '<p class="preview-desc">' + esc(p.description || "No description yet.") + "</p>" +
          priceBlock +
          '<div style="margin-top:.8rem;border-top:1px solid var(--line);padding-top:.7rem">' +
            (p.status === "published"
              ? '<span class="pill pill-success">Live in your shop</span>'
              : '<span class="pill pill-muted">Draft — hidden</span>') +
          "</div>" +
        "</div></div>" +
      '<p style="font-size:.76rem;color:var(--muted);margin:.7rem 0 0">This is how the product card looks to customers (demo).</p>',
      "Close", false, null);
  }

  /* --------------------------- discounts --------------------------- */
  function renderDiscounts() {
    var discounted = state.products.filter(function (p) { return p.discountPercent > 0; });
    var activeCount = state.products.filter(function (p) {
      return p.discount && p.discountPercent >= 1 && p.discountPercent <= 100;
    }).length;

    $("discountSummary").innerHTML =
      "<strong>" + activeCount + " of " + state.products.length + "</strong> products currently have an active discount.";

    $("discountRows").innerHTML = discounted.map(function (p) {
      var active = p.discount && p.discountPercent >= 1 && p.discountPercent <= 100;
      return "<tr>" +
        '<td><div class="cell-product">' + thumbHtml(p, "product-thumb") +
          "<div><div class=\"product-name\">" + esc(p.name) + "</div><small>" + esc(p.category) + "</small></div></div></td>" +
        '<td class="price-original">' + fmt(p.price) + "</td>" +
        '<td><div class="disc-edit">' +
          '<input type="number" class="field" min="1" max="100" value="' + p.discountPercent +
            '" data-pid="' + p.id + '" data-field="percent" aria-label="Discount percent for ' + esc(p.name) + '">' +
          '<span class="disc-edit-unit">%</span></div></td>' +
        '<td><span class="final-chip' + (active ? "" : " off") + '" data-chip="' + p.id + '">' +
          (active ? fmt(effectivePrice(p)) : "— (off)") + "</span></td>" +
        '<td><label class="switch"><input type="checkbox" data-pid="' + p.id + '" data-field="active" ' + (active ? "checked" : "") + '><span class="switch-slider"></span></label></td>' +
        '<td class="row-actions"><button type="button" class="btn-mini btn-mini-danger" data-clear="' + p.id + '">Remove</button></td>' +
      "</tr>";
    }).join("");

    $("discountEmpty").hidden = discounted.length !== 0;
  }

  $("discountRows").addEventListener("change", function (e) {
    var input = e.target;
    var pid = Number(input.getAttribute("data-pid"));
    var field = input.getAttribute("data-field");
    if (!pid) return;
    var p = state.products.find(function (x) { return x.id === pid; });
    if (!p) return;

    if (field === "percent") {
      var val = parseInt(input.value, 10);
      p.discountPercent = (val >= 1 && val <= 100) ? val : (isNaN(val) ? 0 : val);
      if (val >= 1 && val <= 100) toast("Discount updated to " + val + "%. (Demo)", "success");
      else toast("Discount must be between 1 and 100%.", "warning");
      renderDiscounts();
    } else if (field === "active") {
      p.discount = input.checked;
      toast(input.checked ? "Discount enabled for “" + p.name + "”. (Demo)" : "Discount disabled for “" + p.name + "”. (Demo)", "info");
      renderDiscounts();
    }
  });

  $("discountRows").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-clear]");
    if (!btn) return;
    var pid = Number(btn.getAttribute("data-clear"));
    var p = state.products.find(function (x) { return x.id === pid; });
    if (!p) return;
    confirmAction("Remove discount?", "Remove the discount from “" + p.name + "” so customers pay the normal price?", function () {
      p.discount = false;
      p.discountPercent = 0;
      toast("Discount removed from “" + p.name + "”. (Demo)", "info", "🏷️");
      renderDiscounts();
    });
  });

  /* ------------------------------ blog ------------------------------ */
  function renderBlog() {
    var q = state.postQ.trim().toLowerCase();
    var list = state.posts.filter(function (p) { return !q || p.title.toLowerCase().indexOf(q) !== -1; });

    $("postList").innerHTML = list.map(function (p) {
      var g = GRADIENTS[(p.id || 0) % GRADIENTS.length];
      var thumb = p.image
        ? '<img src="' + p.image + '" alt="">'
        : '<div style="background:linear-gradient(135deg,' + g[0] + "," + g[1] + ')" aria-hidden="true">' + p.emoji + "</div>";
      var pill = p.status === "published"
        ? '<span class="pill pill-success">Published</span>'
        : '<span class="pill pill-muted">Draft</span>';
      return '<article class="post-card">' +
        '<div class="post-card-thumb">' + thumb + "</div>" +
        '<div class="post-card-body">' +
          '<h4 class="post-card-title">' + esc(p.title) + "</h4>" +
          '<div class="post-card-meta">' + pill + " · " + esc(p.date) + " · " + esc(p.readTime) + " read</div>" +
          '<div class="post-card-actions">' +
            '<button type="button" class="btn-mini btn-mini-edit" onclick="D.editPost(' + p.id + ')">Edit</button>' +
            '<button type="button" class="btn-mini" onclick="D.togglePostStatus(' + p.id + ')">' + (p.status === "published" ? "Unpublish" : "Publish") + "</button>" +
            '<button type="button" class="btn-mini btn-mini-danger" onclick="D.deletePost(' + p.id + ')">Delete</button>' +
          "</div>" +
        "</div></article>";
    }).join("");

    $("postEmpty").hidden = list.length !== 0;
  }

  function openPostForm(id) {
    state.editPostId = id || null;
    state.formPostImage = null;
    var post = id ? state.posts.find(function (p) { return p.id === id; }) : null;
    $("postFormTitle").textContent = post ? "Edit article — " + post.title : "New article";
    $("ppTitle").value = post ? post.title : "";
    $("ppContent").value = post ? post.body : "";
    var radios = document.getElementsByName("ppStatus");
    var target = post ? post.status : "draft";
    for (var i = 0; i < radios.length; i++) radios[i].checked = radios[i].value === target;
    if (post && post.image) { state.formPostImage = post.image; renderPostImage(); }
    else hidePostImage();
    clearErrFields();
    go("post-form");
  }

  function renderPostImage() {
    $("ppImagePreview").hidden = !state.formPostImage;
    if (state.formPostImage) $("ppImagePreviewImg").src = state.formPostImage;
  }
  function hidePostImage() { $("ppImagePreview").hidden = true; }

  function savePost(e) {
    e.preventDefault();
    var ok = true;
    var title = $("ppTitle").value.trim();
    if (!title) { setErr("ppTitle", "Please enter a title."); ok = false; } else setErr("ppTitle", null);
    var body = $("ppContent").value.trim();
    if (!body) { setErr("ppContent", "Please write some content."); ok = false; } else setErr("ppContent", null);
    if (!ok) { toast("Please fix the highlighted fields.", "danger", "⚠️"); return; }

    var status = "draft";
    var radios = document.getElementsByName("ppStatus");
    for (var i = 0; i < radios.length; i++) if (radios[i].checked) status = radios[i].value;

    var editing = state.editPostId
      ? state.posts.find(function (p) { return p.id === state.editPostId; })
      : null;

    if (editing) {
      editing.title = title;
      editing.body = body;
      editing.status = status;
      editing.image = state.formPostImage;
      if (status === "published") { editing.date = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
      else editing.date = "Draft";
      toast("“" + title + "” was updated. (Demo)", "success");
    } else {
      var fresh = {
        id: state.nextPostId++,
        title: title,
        body: body,
        status: status,
        date: status === "published" ? new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Draft",
        readTime: "2 min",
        emoji: "🌿",
        image: state.formPostImage
      };
      state.posts.unshift(fresh);
      toast("“" + title + "” was saved. (Demo)", "success");
    }
    go("blog");
  }

  function togglePostStatus(id) {
    var p = state.posts.find(function (x) { return x.id === id; });
    if (!p) return;
    p.status = p.status === "published" ? "draft" : "published";
    if (p.status === "draft") p.date = "Draft";
    else p.date = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    toast("“" + p.title + "” is now " + p.status + ".", "info", "🔎");
    renderBlog();
  }

  function deletePost(id) {
    var p = state.posts.find(function (x) { return x.id === id; });
    if (!p) return;
    confirmAction("Delete article?", "Are you sure you want to delete “" + p.title + "”?", function () {
      state.posts = state.posts.filter(function (x) { return x.id !== id; });
      toast("“" + p.title + "” was deleted. (Demo)", "info", "🗑️");
      renderBlog();
    });
  }

  /* ------------------------------ profile ------------------------------ */
  function initProfile() {
    $("pfStoreName").value = state.profile.storeName;
    $("pfTagline").value = state.profile.tagline;
    $("pfEmail").value = state.profile.email;
    $("pfPhone").value = state.profile.phone;
    var avatar = $("profileAvatar");
    if (state.profile.avatarUrl) {
      avatar.innerHTML = '<img src="' + state.profile.avatarUrl + '" alt="">';
    } else {
      avatar.innerHTML = "AR";
    }
  }

  $("profileForm").addEventListener("submit", function (e) {
    e.preventDefault();
    state.profile.storeName = $("pfStoreName").value.trim() || "GlowSkin";
    state.profile.tagline = $("pfTagline").value.trim();
    state.profile.email = $("pfEmail").value.trim();
    state.profile.phone = $("pfPhone").value.trim();
    document.querySelectorAll(".mini-user-store").forEach(function (el) {
      el.firstChild.nodeValue = state.profile.storeName + " store";
    });
    toast("Store profile updated. (Demo — not saved)", "success", "👤");
  });

  /* ------------------------------ wiring ------------------------------ */
  function wire() {
    // Navigation
    document.querySelectorAll(".nav-item").forEach(function (btn) {
      btn.addEventListener("click", function () { go(btn.getAttribute("data-section")); });
    });
    document.querySelectorAll("[data-goto]").forEach(function (btn) {
      btn.addEventListener("click", function () { go(btn.getAttribute("data-goto")); });
    });

    // Topbar quick actions
    $("btnQuickAdd").addEventListener("click", function () { openProductForm(); });
    $("btnAddProduct").addEventListener("click", function () { openProductForm(); });
    $("btnAddPost").addEventListener("click", function () { openPostForm(); });
    $("btnLogout").addEventListener("click", function () {
      toast("This is a demo — logging out isn't available here.", "info", "🔒");
    });
    $("btnStorefront").addEventListener("click", function () {
      toast("In the real app this opens your public shop. Not part of this demo.", "info", "🛍️");
    });

    // Products filters
    $("productSearch").addEventListener("input", function (e) { state.filters.q = e.target.value; renderProducts(); });
    $("productCategoryFilter").addEventListener("change", function (e) { state.filters.category = e.target.value; renderProducts(); });
    $("productStatusFilter").addEventListener("change", function (e) { state.filters.status = e.target.value; renderProducts(); });
    $("postSearch").addEventListener("input", function (e) { state.postQ = e.target.value; renderBlog(); });

    // Product form
    $("productForm").addEventListener("submit", saveProduct);
    $("pfMainImage").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      readFileAsDataURL(file, function (dataUrl) { state.formMainImage = dataUrl; renderFormMainImage(); });
      e.target.value = "";
    });
    $("pfExtraImages").addEventListener("change", function (e) {
      var files = Array.prototype.slice.call(e.target.files || []);
      if (!files.length) return;
      files.forEach(function (file) {
        readFileAsDataURL(file, function (dataUrl) {
          state.formExtraImages.push(dataUrl);
          renderFormExtras();
        });
      });
      e.target.value = "";
      toast("Photos added — they appear only in this demo.", "info", "🖼️");
    });
    $("pfPrice").addEventListener("input", updateDiscountPreview);
    $("pfDiscountOn").addEventListener("change", updateDiscountPreview);
    $("pfDiscountPercent").addEventListener("input", updateDiscountPreview);

    // Post form
    $("postForm").addEventListener("submit", savePost);
    $("ppImage").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      readFileAsDataURL(file, function (dataUrl) { state.formPostImage = dataUrl; renderPostImage(); });
      e.target.value = "";
    });

    // Profile
    $("profileAvatarInput").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      readFileAsDataURL(file, function (dataUrl) {
        state.profile.avatarUrl = dataUrl;
        $("profileAvatar").innerHTML = '<img src="' + dataUrl + '" alt="">';
        $("sidebarAvatar").innerHTML = '<img src="' + dataUrl + '" alt="">';
        toast("Profile photo updated. (Demo)", "info", "👤");
      });
      e.target.value = "";
    });

    // Mobile sidebar
    $("btnMenu").addEventListener("click", function () { openSidebar(); });
    $("sidebarOverlay").addEventListener("click", closeSidebar);

    // Start
    populateFormSelects();
    initProfile();
    var target = "home";
    var m = window.location.hash.match(/^#\/([a-z-]+)/);
    if (m && SECTIONS.indexOf(m[1]) !== -1) target = m[1];
    go(target);
  }

  function openSidebar() {
    $("sidebar").classList.add("is-open");
    $("sidebarOverlay").hidden = false;
  }
  function closeSidebar() {
    $("sidebar").classList.remove("is-open");
    if ($("sidebarOverlay")) $("sidebarOverlay").hidden = true;
  }

  /* ---------------------------- public API ---------------------------- */
  window.D = {
    go: go,
    openProductForm: openProductForm,
    editProduct: function (id) { openProductForm(id); },
    deleteProduct: deleteProduct,
    toggleProductStatus: toggleProductStatus,
    previewProduct: previewProduct,
    removeExtra: function (i) { state.formExtraImages.splice(i, 1); renderFormExtras(); },
    clearMainImage: function () { state.formMainImage = null; renderFormMainImage(); },
    openPostForm: openPostForm,
    editPost: function (id) { openPostForm(id); },
    deletePost: deletePost,
    togglePostStatus: togglePostStatus,
    clearPostImage: function () { state.formPostImage = null; hidePostImage(); },
    filterDrafts: filterDrafts
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wire);
  } else {
    wire();
  }
})();
