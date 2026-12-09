/* ===========================================================================
   github-pages-demo — static seller preview script (vanilla JS).
   Reuses the real site's markup classes and visual patterns. All data lives in
   memory (browser only). No backend, no database, no server-side anything.
   =========================================================================== */
(function () {
  "use strict";

  /* ------------------------------ helpers ------------------------------ */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // Same format as the site's `toman` filter: "1,240,000 Toman".
  function toman(n) { return Number(n || 0).toLocaleString("en-US") + " Toman"; }
  function discountAmount(price, pct) {
    return Math.floor((Number(price) || 0) * (Number(pct) || 0) / 100);
  }
  function effectivePrice(p) {
    if (!p.discount || !(p.discountPercent >= 1 && p.discountPercent <= 100)) return p.price;
    return p.price - discountAmount(p.price, p.discountPercent);
  }
  function readFileAsDataURL(file, cb) {
    var reader = new FileReader();
    reader.onload = function () { cb(reader.result); };
    reader.readAsDataURL(file);
  }

  /* ------------------------------ mock data ------------------------------ */
  var CATEGORIES = ["Cleanser", "Toner", "Moisturizer", "Serum", "Sunscreen", "Face Mask"];
  var BRANDS = ["GlowLab", "DermaPure", "SoftSkin"];
  var EMOJI = { "Cleanser": "🧴", "Serum": "💧", "Sunscreen": "☀️", "Moisturizer": "🧊", "Face Mask": "🌹", "Toner": "🍵" };

  var state = {
    nextProductId: 9,
    nextPostId: 5,
    editProductId: null,
    editPostId: null,
    formMainImage: null,
    formExtraImages: [],
    formPostImage: null,
    productFilter: { q: "", category: "", status: "" },
    postQ: "",
    products: [
      { id: 1, name: "Gentle Foaming Cleanser", category: "Cleanser", brand: "GlowLab", skinType: "All skin types", price: 585000, stock: 40, discount: false, discountPercent: 0, status: "published", featured: true, description: "A soft, fragrance-free foam that washes away makeup and impurities without stripping the skin." },
      { id: 2, name: "Hydrating Hyaluronic Serum", category: "Serum", brand: "DermaPure", skinType: "Combination", price: 1240000, stock: 25, discount: true, discountPercent: 15, status: "published", featured: true, description: "Lightweight serum that plumps and hydrates every skin type." },
      { id: 3, name: "Daily Mineral Sunscreen SPF 50", category: "Sunscreen", brand: "SoftSkin", skinType: "Sensitive", price: 890000, stock: 30, discount: true, discountPercent: 25, status: "published", featured: false, description: "Broad-spectrum mineral protection with a sheer, non-greasy finish." },
      { id: 4, name: "Lightweight Daily Moisturizer", category: "Moisturizer", brand: "GlowLab", skinType: "Oily", price: 760000, stock: 20, discount: false, discountPercent: 0, status: "draft", featured: false, description: "Fast-absorbing gel-cream that keeps skin soft all day." },
      { id: 5, name: "Rose Calming Face Mask", category: "Face Mask", brand: "DermaPure", skinType: "Dry", price: 640000, stock: 15, discount: false, discountPercent: 0, status: "published", featured: false, description: "Soothing rose-infused clay mask for stressed skin." },
      { id: 6, name: "Vitamin C Brightening Serum", category: "Serum", brand: "GlowLab", skinType: "All skin types", price: 1150000, stock: 0, discount: true, discountPercent: 30, status: "published", featured: false, description: "Antioxidant serum that brightens and evens skin tone." },
      { id: 7, name: "Balancing Green Tea Toner", category: "Toner", brand: "SoftSkin", skinType: "Normal", price: 520000, stock: 18, discount: false, discountPercent: 0, status: "draft", featured: false, description: "Alcohol-free toner that balances oil production." },
      { id: 8, name: "Overnight Repair Cream", category: "Moisturizer", brand: "DermaPure", skinType: "Dry", price: 980000, stock: 12, discount: false, discountPercent: 0, status: "published", featured: false, description: "Rich night cream for recovery while you sleep." }
    ],
    posts: [
      { id: 1, title: "A Simple Morning Skincare Routine for Beginners", status: "published", date: "Dec 2, 2026", body: "You do not need fifteen products to have healthy skin.\n\nCleanse gently, add a few drops of hydrating serum while the skin is damp, then lock it in with a light moisturizer.\n\nFinish with sunscreen — every single day." },
      { id: 2, title: "How to Read Skincare Ingredient Labels", status: "published", date: "Nov 28, 2026", body: "Ingredients are listed in order of concentration, highest first.\n\nThe first five make up most of the product — that is what matters most." },
      { id: 3, title: "Why Sunscreen Matters on Cloudy Days", status: "draft", date: "Draft", body: "Up to 80% of UV rays pass straight through clouds.\n\nChoose broad-spectrum SPF 30+ and reapply when outdoors." },
      { id: 4, title: "Exfoliation Without Irritation: A Guide", status: "draft", date: "Draft", body: "Exfoliation helps skin look fresh — only when gentle.\n\nStart slowly, use soft acids, and always pair with moisturizer and sunscreen." }
    ],
    profile: { storeName: "GlowSkin", tagline: "Gentle, honest skincare", email: "sara@glowskin.example", phone: "+98 21 1234 5678", avatar: null }
  };

  /* ------------------------------ navigation ------------------------------ */
  var SECTIONS = ["overview", "products", "product-form", "discounts", "blog", "post-form", "settings"];

  function go(section) {
    SECTIONS.forEach(function (s) {
      var el = $("section-" + s);
      if (el) el.hidden = s !== section;
    });
    document.querySelectorAll(".is-section").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-section") === section);
    });
    if (section === "overview") renderOverview();
    if (section === "products") renderProducts();
    if (section === "discounts") renderDiscounts();
    if (section === "blog") renderBlog();
    window.scrollTo(0, 0);
  }

  /* ------------------------------ toast ------------------------------ */
  function toast(message, type) {
    type = type || "success";
    var el = document.createElement("div");
    el.className = "alert alert-" + (type === "danger" ? "danger" : type === "warning" ? "warning" : type === "info" ? "info" : "success") + " alert-dismissible fade show small";
    el.innerHTML = message + '<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>';
    $("toastArea").appendChild(el);
    setTimeout(function () {
      if (window.bootstrap && window.bootstrap.Alert) window.bootstrap.Alert.getOrCreateInstance(el).close();
    }, 4000);
  }

  /* --------------------------- confirm modal --------------------------- */
  var confirmCb = null;
  function askConfirm(title, body, cb) {
    $("confirmTitle").textContent = title;
    $("confirmBody").textContent = body;
    confirmCb = cb;
    new window.bootstrap.Modal($("confirmModal")).show();
  }
  $("confirmOk").addEventListener("click", function () {
    var cb = confirmCb; confirmCb = null;
    window.bootstrap.Modal.getInstance($("confirmModal")).hide();
    if (cb) cb();
  });

  /* ------------------------------ overview ------------------------------ */
  function renderOverview() {
    var total = state.products.length;
    var published = state.products.filter(function (p) { return p.status === "published"; }).length;
    var drafts = total - published;
    var discounted = state.products.filter(function (p) { return p.discount && p.discountPercent >= 1 && p.discountPercent <= 100; }).length;

    $("statCounters").innerHTML =
      stat("📦", total, "Total products") +
      stat("✅", published, "Published") +
      stat("✏️", drafts, "Drafts") +
      stat("🏷️", discounted, "With discount", true);

    $("quickActions").innerHTML =
      qa("➕", "Add a product", "Create a new listing", "window.Demo.openProductForm()") +
      qa("✍️", "Write an article", "Share skincare tips", "window.Demo.openPostForm()") +
      qa("🏷️", "Manage discounts", "Set promotions in Toman", "window.Demo.go('discounts')") +
      qa("🛍️", "View storefront", "See how the shop looks", "window.Demo.showStorefront()");

    var act =
      '<li class="activity-item">🧴 Published “Hydrating Hyaluronic Serum”<span class="time">Today, 09:40</span></li>' +
      '<li class="activity-item">🏷️ Discount enabled on “Daily Mineral Sunscreen” (−25%)<span class="time">Today, 09:12</span></li>' +
      '<li class="activity-item">✍️ “Why Sunscreen Matters on Cloudy Days” saved as draft<span class="time">Yesterday</span></li>' +
      '<li class="activity-item">📦 Added product “Vitamin C Brightening Serum”<span class="time">3 days ago</span></li>';
    $("recentActivity").innerHTML = act;
  }
  function stat(emoji, value, label, accent) {
    return '<div class="stat-card"><div class="stat-emoji mb-1">' + emoji + '</div>' +
      '<div class="stat-value' + (accent ? " accent" : "") + '">' + value + '</div>' +
      '<div class="stat-label">' + label + "</div></div>";
  }
  function qa(emoji, title, sub, onclick) {
    return '<button type="button" class="qa-item" onclick="' + onclick + '">' +
      '<span>' + emoji + '</span><span><strong>' + title + '</strong><small> ' + sub + "</small></span></button>";
  }

  /* ------------------------------ products ------------------------------ */
  function populateCategoryOptions() {
    var sel = $("productCategoryFilter");
    if (sel.options.length <= 1) {
      var html = "<option value=''>All categories</option>";
      CATEGORIES.forEach(function (c) { html += "<option>" + esc(c) + "</option>"; });
      sel.innerHTML = html;
    }
  }

  function renderProducts() {
    populateCategoryOptions();
    var f = state.productFilter;
    var q = f.q.trim().toLowerCase();
    var list = state.products.filter(function (p) {
      var matchQ = !q || p.name.toLowerCase().indexOf(q) !== -1;
      var matchCat = !f.category || p.category === f.category;
      var matchStatus = !f.status || p.status === f.status;
      return matchQ && matchCat && matchStatus;
    });

    $("productRows").innerHTML = list.map(productRowHtml).join("");
    $("productEmpty").hidden = list.length !== 0;
  }

  function thumbFor(p) {
    var letter = p.name.charAt(0).toUpperCase();
    return '<span class="thumb-sm rounded d-inline-flex align-items-center justify-content-center bg-success-subtle text-success fw-bold">' + esc(letter) + "</span>";
  }

  function productRowHtml(p) {
    var active = p.discount && p.discountPercent >= 1 && p.discountPercent <= 100;
    var priceCell = active
      ? '<div class="d-flex align-items-center gap-2 flex-wrap"><span class="fw-bold text-success">' + toman(effectivePrice(p)) + '</span> <span class="discount-badge">−' + p.discountPercent + "%</span></div>" +
        '<s class="price-original text-muted small">' + toman(p.price) + "</s>"
      : esc(toman(p.price));

    var stockCell = p.stock <= 0
      ? '<span class="text-danger fw-semibold">Out of stock</span>'
      : (p.stock <= 5 ? '<span class="text-warning fw-semibold">Only ' + p.stock + " left</span>" : esc(String(p.stock)));

    var pill = p.status === "published"
      ? '<span class="badge bg-success">Published</span>'
      : '<span class="badge bg-secondary">Draft</span>';

    return "<tr>" +
      '<td><div class="d-flex align-items-center gap-2">' + thumbFor(p) +
        '<div><div class="fw-semibold">' + esc(p.name) + '</div><small class="text-muted">' + esc(p.category) + (p.brand ? " · " + esc(p.brand) : "") + "</small></div></div></td>" +
      "<td>" + priceCell + "</td>" +
      "<td>" + stockCell + "</td>" +
      "<td>" + pill + "</td>" +
      '<td class="text-end"><div class="d-inline-flex gap-1 flex-wrap">' +
        '<button type="button" class="btn btn-outline-secondary btn-sm" onclick="window.Demo.previewProduct(' + p.id + ')">Preview</button>' +
        '<button type="button" class="btn btn-outline-secondary btn-sm" onclick="window.Demo.toggleProduct(' + p.id + ')">' + (p.status === "published" ? "Unpublish" : "Publish") + "</button>" +
        '<button type="button" class="btn btn-outline-primary btn-sm" onclick="window.Demo.editProduct(' + p.id + ')">Edit</button>' +
        '<button type="button" class="btn btn-outline-danger btn-sm" onclick="window.Demo.deleteProduct(' + p.id + ')">Delete</button>' +
      "</div></td></tr>";
  }

  function getProduct(id) { return state.products.find(function (p) { return p.id === id; }); }

  function toggleProduct(id) {
    var p = getProduct(id); if (!p) return;
    p.status = p.status === "published" ? "draft" : "published";
    toast("\u201C" + esc(p.name) + "\u201D is now <strong>" + p.status + "</strong>.", "info");
    renderProducts();
  }
  function deleteProduct(id) {
    var p = getProduct(id); if (!p) return;
    askConfirm("Delete product?", "Delete \u201C" + p.name + "\u201D? This can't be undone.", function () {
      state.products = state.products.filter(function (x) { return x.id !== id; });
      toast("\u201C" + esc(p.name) + "\u201D was deleted.", "danger");
      renderProducts();
    });
  }

  /* --------------------------- product form --------------------------- */
  function openProductForm(id) {
    populateFormSelects();
    state.editProductId = id || null;
    state.formMainImage = null;
    state.formExtraImages = [];

    var p = id ? getProduct(id) : null;
    $("productFormTitle").textContent = p ? "Edit product — " + p.name : "Add product";

    $("pfName").value = p ? p.name : "";
    $("pfCategory").value = p ? p.category : "";
    $("pfBrand").value = p ? p.brand : "";
    $("pfSkinType").value = p ? p.skinType : "";
    $("pfDescription").value = p ? p.description : "";
    $("pfIngredients").value = p ? (p.ingredients || "") : "";
    $("pfPrice").value = p ? p.price : "";
    $("pfStock").value = p ? p.stock : "";
    $("pfDiscountOn").checked = p ? !!p.discount : false;
    $("pfDiscountPercent").value = p && p.discountPercent ? p.discountPercent : 15;
    $("pfPublished").checked = p ? p.status === "published" : true;
    $("pfFeatured").checked = p ? !!p.featured : false;

    $("pfMainPreview").hidden = true;
    $("pfExtraPreview").innerHTML = "";
    clearErrors();
    updateDiscountPreview();
    go("product-form");
  }

  function populateFormSelects() {
    var cat = $("pfCategory");
    if (!cat.options.length) { var h = "<option value=''>Choose…</option>"; CATEGORIES.forEach(function (c) { h += "<option>" + esc(c) + "</option>"; }); cat.innerHTML = h; }
    var br = $("pfBrand");
    if (!br.options.length) { var hb = "<option value=''>Choose…</option>"; BRANDS.forEach(function (b) { hb += "<option>" + esc(b) + "</option>"; }); br.innerHTML = hb; }
  }

  function setError(fieldId, message) {
    var box = document.querySelector('[data-for="' + fieldId + '"]');
    $(fieldId).classList.toggle("is-invalid", !!message);
    if (box) box.textContent = message || "";
  }
  function clearErrors() { ["pfName", "pfPrice", "pfStock", "pfDiscountPercent", "ppTitle", "ppContent"].forEach(function (f) { setError(f, null); }); }

  function updateDiscountPreview() {
    var box = $("pfDiscountStatus");
    var price = parseInt($("pfPrice").value, 10);
    var on = $("pfDiscountOn").checked;
    var pct = parseInt($("pfDiscountPercent").value, 10);
    $("pfDiscountFields").hidden = !on;

    if (!on) {
      box.className = "mt-3 p-2 rounded bg-white border fw-bold text-success";
      if (price >= 1) {
        box.textContent = "Customers pay: " + toman(price) + " (no discount)";
      } else {
        box.textContent = "Enter a price to see the preview.";
      }
      return;
    }
    if (!(pct >= 1 && pct <= 100)) {
      box.className = "mt-3 p-2 rounded bg-white border text-danger";
      box.textContent = "Enter a percentage between 1 and 100.";
      return;
    }
    var eff = price - discountAmount(price, pct);
    box.className = "mt-3 p-2 rounded bg-white border";
    box.innerHTML = '<span class="fw-bold text-success">' + toman(eff) + '</span> <span class="discount-badge">−' + pct + "%</span>" +
      '<div class="price-original small text-muted">' + toman(price) + " original price — you save " + toman(discountAmount(price, pct)) + "</div>";
  }

  $("productForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    var name = $("pfName").value.trim();
    if (!name) { setError("pfName", "Please enter a product name."); ok = false; } else setError("pfName", null);
    var price = parseInt($("pfPrice").value, 10);
    if (!(price >= 1)) { setError("pfPrice", "Price must be a positive whole number of Toman."); ok = false; } else setError("pfPrice", null);
    var stock = parseInt($("pfStock").value, 10);
    if (!(stock >= 0)) { setError("pfStock", "Stock must be zero or more."); ok = false; } else setError("pfStock", null);
    if ($("pfDiscountOn").checked) {
      var pct = parseInt($("pfDiscountPercent").value, 10);
      if (!(pct >= 1 && pct <= 100)) { setError("pfDiscountPercent", "Discount must be between 1 and 100 percent."); ok = false; } else setError("pfDiscountPercent", null);
    } else setError("pfDiscountPercent", null);
    if (!ok) { toast("Please fix the highlighted fields.", "danger"); return; }

    var data = {
      name: name,
      category: $("pfCategory").value || "Uncategorized",
      brand: $("pfBrand").value || "",
      skinType: $("pfSkinType").value || "",
      description: $("pfDescription").value,
      ingredients: $("pfIngredients").value,
      price: price,
      stock: stock,
      discount: $("pfDiscountOn").checked,
      discountPercent: $("pfDiscountOn").checked ? (parseInt($("pfDiscountPercent").value, 10) || 0) : 0,
      status: $("pfPublished").checked ? "published" : "draft",
      featured: $("pfFeatured").checked,
      mainImage: state.formMainImage,
      extraImages: state.formExtraImages.slice()
    };

    var editing = state.editProductId ? getProduct(state.editProductId) : null;
    if (editing) {
      Object.keys(data).forEach(function (k) { editing[k] = data[k]; });
      toast("\u201C" + esc(editing.name) + "\u201D was updated. (This is a static preview — nothing is saved.)", "success");
    } else {
      var fresh = { id: state.nextProductId++, category: "Uncategorized", brand: "", status: "draft", featured: false, mainImage: null, extraImages: [] };
      Object.keys(data).forEach(function (k) { fresh[k] = data[k]; });
      state.products.unshift(fresh);
      toast("\u201C" + esc(fresh.name) + "\u201D was added. (This is a static preview — nothing is saved.)", "success");
    }
    go("products");
  });

  // image upload previews
  $("pfMainImage").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    readFileAsDataURL(file, function (url) {
      state.formMainImage = url;
      $("pfMainPreview").hidden = false;
      $("pfMainPreviewImg").src = url;
    });
  });
  $("pfExtraImages").addEventListener("change", function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    files.forEach(function (file) {
      readFileAsDataURL(file, function (url) {
        state.formExtraImages.push(url);
        $("pfExtraPreview").innerHTML = state.formExtraImages.map(function (src) {
          return '<img src="' + src + '" class="thumb rounded" alt="Extra photo">';
        }).join("");
      });
    });
    e.target.value = "";
  });

  $("pfPrice").addEventListener("input", updateDiscountPreview);
  $("pfDiscountOn").addEventListener("change", updateDiscountPreview);
  $("pfDiscountPercent").addEventListener("input", updateDiscountPreview);

  /* ------------------------------ discounts ------------------------------ */
  function renderDiscounts() {
    var discounted = state.products.filter(function (p) { return p.discountPercent > 0; });
    var active = state.products.filter(function (p) { return p.discount && p.discountPercent >= 1 && p.discountPercent <= 100; }).length;
    $("discountSummary").textContent = active + " of " + state.products.length + " products currently have an active discount.";
    $("discountRows").innerHTML = discounted.map(function (p) {
      var on = p.discount && p.discountPercent >= 1 && p.discountPercent <= 100;
      return "<tr>" +
        '<td><div class="d-flex align-items-center gap-2">' + thumbFor(p) + '<div><div class="fw-semibold">' + esc(p.name) + '</div><small class="text-muted">' + esc(p.category) + "</small></div></div></td>" +
        '<td class="price-original">' + toman(p.price) + "</td>" +
        '<td><div class="d-inline-flex align-items-center gap-1">' +
          '<input type="number" class="form-control form-control-sm" style="width:72px" min="1" max="100" value="' + p.discountPercent + '" data-pid="' + p.id + '" data-key="percent" aria-label="Discount percent">' +
          '<span class="text-muted small">%</span></div></td>' +
        '<td><span class="fw-bold ' + (on ? "text-success" : "text-muted") + '" data-final="' + p.id + '">' + (on ? toman(effectivePrice(p)) : "\u2014 (off)") + "</span></td>" +
        '<td><input type="checkbox" class="form-check-input" data-pid="' + p.id + '" data-key="active" ' + (on ? "checked" : "") + '></td>' +
        '<td class="text-end"><button type="button" class="btn btn-outline-danger btn-sm" data-remove="' + p.id + '">Remove</button></td>' +
      "</tr>";
    }).join("");
    $("discountEmpty").hidden = discounted.length !== 0;
  }

  $("discountRows").addEventListener("change", function (e) {
    var input = e.target;
    var pid = Number(input.getAttribute("data-pid"));
    var key = input.getAttribute("data-key");
    var p = getProduct(pid); if (!p) return;
    if (key === "percent") {
      var val = parseInt(input.value, 10);
      p.discountPercent = (val >= 1 && val <= 100) ? val : (isNaN(val) ? 0 : val);
      renderDiscounts();
    } else if (key === "active") {
      p.discount = input.checked;
      toast(input.checked ? "Discount enabled — customers pay the discounted price." : "Discount disabled — customers pay the original price.", "info");
      renderDiscounts();
    }
  });
  $("discountRows").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-remove]");
    if (!btn) return;
    var p = getProduct(Number(btn.getAttribute("data-remove"))); if (!p) return;
    askConfirm("Remove discount?", "Remove the discount from \u201C" + p.name + "\u201D?", function () {
      p.discount = false; p.discountPercent = 0;
      toast("Discount removed.", "info");
      renderDiscounts();
    });
  });

  /* ------------------------------ blog ------------------------------ */
  function renderBlog() {
    var q = state.postQ.trim().toLowerCase();
    var list = state.posts.filter(function (p) { return !q || p.title.toLowerCase().indexOf(q) !== -1; });
    $("postRows").innerHTML = list.map(function (p) {
      var pill = p.status === "published" ? '<span class="badge bg-success">Published</span>' : '<span class="badge bg-secondary">Draft</span>';
      return "<tr>" +
        '<td class="fw-semibold">' + esc(p.title) + "</td>" +
        '<td class="text-muted">' + (p.date === "Draft" ? "\u2014" : esc(p.date)) + "</td>" +
        "<td>" + pill + "</td>" +
        '<td class="text-end"><div class="d-inline-flex gap-1 flex-wrap">' +
          '<button type="button" class="btn btn-outline-secondary btn-sm" onclick="window.Demo.togglePost(' + p.id + ')">' + (p.status === "published" ? "Unpublish" : "Publish") + "</button>" +
          '<button type="button" class="btn btn-outline-primary btn-sm" onclick="window.Demo.editPost(' + p.id + ')">Edit</button>' +
          '<button type="button" class="btn btn-outline-danger btn-sm" onclick="window.Demo.deletePost(' + p.id + ')">Delete</button>' +
        "</div></td></tr>";
    }).join("");
    $("postEmpty").hidden = list.length !== 0;
  }

  function getPost(id) { return state.posts.find(function (p) { return p.id === id; }); }

  function openPostForm(id) {
    state.editPostId = id || null;
    state.formPostImage = null;
    var p = id ? getPost(id) : null;
    $("postFormTitle").textContent = p ? "Edit article — " + p.title : "New article";
    $("ppTitle").value = p ? p.title : "";
    $("ppContent").value = p ? p.body : "";
    $("ppPublished").checked = p ? p.status === "published" : false;
    $("ppImagePreview").hidden = true;
    clearErrors();
    go("post-form");
  }

  $("postForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    var title = $("ppTitle").value.trim();
    if (!title) { setError("ppTitle", "Please enter a title."); ok = false; } else setError("ppTitle", null);
    var body = $("ppContent").value.trim();
    if (!body) { setError("ppContent", "Please write some content."); ok = false; } else setError("ppContent", null);
    if (!ok) { toast("Please fix the highlighted fields.", "danger"); return; }

    var status = $("ppPublished").checked ? "published" : "draft";
    var editing = state.editPostId ? getPost(state.editPostId) : null;
    if (editing) {
      editing.title = title; editing.body = body; editing.status = status;
      editing.date = status === "published" ? "Edited now" : "Draft";
      toast("\u201C" + esc(title) + "\u201D was updated. (Static preview — not saved.)", "success");
    } else {
      state.posts.unshift({ id: state.nextPostId++, title: title, body: body, status: status, date: status === "published" ? "Just now" : "Draft" });
      toast("\u201C" + esc(title) + "\u201D was saved. (Static preview — not saved.)", "success");
    }
    go("blog");
  });

  $("ppFeaturedImage").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    readFileAsDataURL(file, function (url) { state.formPostImage = url; $("ppImagePreview").hidden = false; $("ppImagePreviewImg").src = url; });
  });

  function togglePost(id) {
    var p = getPost(id); if (!p) return;
    p.status = p.status === "published" ? "draft" : "published";
    p.date = p.status === "published" ? "Just now" : "Draft";
    toast("\u201C" + esc(p.title) + "\u201D is now " + p.status + ".", "info");
    renderBlog();
  }

  function deletePost(id) {
    var p = getPost(id); if (!p) return;
    askConfirm("Delete article?", "Delete \u201C" + p.title + "\u201D?", function () {
      state.posts = state.posts.filter(function (x) { return x.id !== id; });
      toast("\u201C" + esc(p.title) + "\u201D was deleted.", "danger");
      renderBlog();
    });
  }

  /* ------------------------------ settings ------------------------------ */
  $("settingsForm").addEventListener("submit", function (e) {
    e.preventDefault();
    state.profile.storeName = $("sfStoreName").value.trim() || "GlowSkin";
    state.profile.tagline = $("sfTagline").value.trim();
    state.profile.email = $("sfEmail").value.trim();
    state.profile.phone = $("sfPhone").value.trim();
    toast("Settings updated. (Static preview — not saved.)", "success");
  });
  $("sfAvatarInput").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    readFileAsDataURL(file, function (url) {
      $("sfAvatar").innerHTML = '<img src="' + url + '" alt="">';
    });
  });

  /* --------------------------- storefront preview --------------------------- */
  function productCardHtml(p) {
    var active = p.discount && p.discountPercent >= 1 && p.discountPercent <= 100;
    return '<div class="col">' +
      '<div class="card h-100 product-card">' +
        '<a class="text-decoration-none position-relative d-block">' +
          '<div class="product-img placeholder d-flex align-items-center justify-content-center text-center text-muted">' + EMOJI[p.category] + " " + esc(p.name) +
          (active ? '<span class="discount-badge position-absolute top-0 start-0 m-2">−' + p.discountPercent + "%</span>" : "") +
          "</div></a>" +
        '<div class="card-body d-flex flex-column">' +
          '<small class="text-uppercase text-muted">' + esc(p.category) + "</small>" +
          '<h5 class="card-title mb-2">' + esc(p.name) + "</h5>" +
          '<div class="d-flex align-items-center gap-2 flex-wrap mb-3">' +
            '<span class="product-price text-success fw-bold">' + toman(effectivePrice(p)) + "</span>" +
            (active ? '<s class="price-original text-muted small">' + toman(p.price) + "</s>" : "") +
          "</div>" +
          '<div class="mt-auto d-flex gap-2">' +
            (p.status === "published"
              ? '<button type="button" class="btn btn-success btn-sm flex-fill" onclick="window.Demo.previewProduct(' + p.id + ')">View product</button>'
              : '<button type="button" class="btn btn-secondary btn-sm flex-fill" disabled>Draft (hidden)</button>') +
          "</div>" +
        "</div></div></div>";
  }

  function showStorefront() {
    var active = state.products.filter(function (p) { return p.status === "published"; });
    var html = '<p class="text-muted small">This is how your product cards look to customers (static preview — use your own product images in the real site).</p>' +
      '<div class="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-4 g-4">' +
      active.map(productCardHtml).join("") + "</div>";
    showModal("previewBody", html, "Storefront preview");
  }

  function previewProduct(id) {
    var p = getProduct(id); if (!p) return;
    var active = p.discount && p.discountPercent >= 1 && p.discountPercent <= 100;
    // Small gallery using the site's real gallery classes.
    var images = [];
    if (p.mainImage) images.push(p.mainImage);
    images = images.concat(p.extraImages || []);
    var gallery = images.length
      ? '<div class="gallery-frame border rounded-3 overflow-hidden mb-2" style="aspect-ratio:4/3">' +
          images.map(function (src, i) { return '<img src="' + src + '" class="gallery-main' + (i ? " d-none" : "") + '" data-i="' + i + '" alt="">'; }).join("") +
        "</div>" +
        (images.length > 1 ? '<div class="d-flex gap-2 flex-wrap mb-3">' + images.map(function (src, i) {
            return '<button type="button" class="thumb-btn' + (i ? "" : " active") + '" data-i="' + i + '" data-src="' + src + '"><img src="' + src + '" class="thumb" alt=""></button>';
          }).join("") + "</div>" : "")
      : '<div class="gallery-frame border rounded-3 overflow-hidden mb-2 d-flex align-items-center justify-content-center text-muted">' + EMOJI[p.category] + " No images uploaded — this is a preview with placeholder text</div>";

    var priceBlock = active
      ? '<p class="h4 text-success fw-bold mb-1">' + toman(effectivePrice(p)) + ' <span class="discount-badge">−' + p.discountPercent + "%</span></p>" +
        '<p class="text-muted small"><s class="price-original">' + toman(p.price) + "</s> original price</p>"
      : '<p class="h4 text-success fw-bold">' + toman(p.price) + "</p>";

    var html = "<div class='row g-4'><div class='col-lg-6'>" + gallery + "</div>" +
      "<div class='col-lg-6'><p class='text-uppercase text-muted small mb-1'>" + esc(p.category) + "</p>" +
      "<h3 class='fw-bold'>" + esc(p.name) + "</h3>" + priceBlock +
      "<p class='text-muted'>" + esc(p.description || "No description.") + "</p>" +
      "<p><span class='badge " + (p.status === "published" ? "bg-success" : "bg-secondary") + "'>" + (p.status === "published" ? "Published — live in the shop" : "Draft — hidden") + "</span></p>" +
      "<button type='button' class='btn btn-success' disabled>Add to cart (payment not in this preview)</button>" +
      "</div></div>";

    showModal("previewBody", html, "Product preview — " + p.name);
  }

  function showModal(bodyId, html, title) {
    $(bodyId).innerHTML = html;
    $("previewModal").querySelector(".modal-title").textContent = title;
    // Re-pair gallery listeners after injecting content.
    wireModalGallery();
    new window.bootstrap.Modal($("previewModal")).show();
  }

  function wireModalGallery() {
    var modalEl = $("previewModal");
    var main = modalEl.querySelector(".gallery-main");
    modalEl.querySelectorAll(".thumb-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = btn.getAttribute("data-i");
        modalEl.querySelectorAll(".gallery-main").forEach(function (img) { img.classList.add("d-none"); });
        modalEl.querySelectorAll(".thumb-btn").forEach(function (b) { b.classList.remove("active"); });
        var target = modalEl.querySelector('.gallery-main[data-i="' + idx + '"]');
        if (target) target.classList.remove("d-none");
        btn.classList.add("active");
      });
    });
  }

  function logout() { toast("This is a static preview — there is no real login or backend.", "info"); }

  /* ------------------------------ wiring ------------------------------ */
  function wire() {
    document.querySelectorAll(".is-section").forEach(function (btn) {
      btn.addEventListener("click", function () { go(btn.getAttribute("data-section")); });
    });
    $("btnAddProduct").addEventListener("click", function () { openProductForm(); });
    $("btnAddPost").addEventListener("click", function () { openPostForm(); });
    $("productSearch").addEventListener("input", function (e) { state.productFilter.q = e.target.value; renderProducts(); });
    $("productCategoryFilter").addEventListener("change", function (e) { state.productFilter.category = e.target.value; renderProducts(); });
    $("productStatusFilter").addEventListener("change", function (e) { state.productFilter.status = e.target.value; renderProducts(); });
    $("postSearch").addEventListener("input", function (e) { state.postQ = e.target.value; renderBlog(); });
    go("overview");
  }

  window.Demo = {
    go: go,
    openProductForm: openProductForm,
    editProduct: openProductForm,
    toggleProduct: toggleProduct,
    deleteProduct: deleteProduct,
    previewProduct: previewProduct,
    openPostForm: openPostForm,
    editPost: openPostForm,
    togglePost: togglePost,
    deletePost: deletePost,
    showStorefront: showStorefront,
    logout: logout
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();
})();
