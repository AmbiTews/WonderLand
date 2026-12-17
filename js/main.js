// ─── Small helpers ───────────────────────────────────────────────────────────

// Attach a listener only if the element exists on this page.
function on(el, type, handler) {
  if (el) el.addEventListener(type, handler);
}

// Adobe Opt-In may not be loaded on every page.
function getOptIn() {
  return (window.adobe && window.adobe.optIn) || null;
}

function parsePrice(text) {
  var n = parseFloat(String(text == null ? "" : text).replace(/[^0-9.]/g, ""));
  return isNaN(n) ? 0 : n;
}

function escapeHTML(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ─── Storage defaults ────────────────────────────────────────────────────────
// Some pages call localStorage.getItem('cartItemName').split(',') on load,
// which throws if the cart has never been used.
try {
  if (localStorage.getItem("cartItemName") === null) {
    localStorage.setItem("cartItemName", "");
  }
} catch (e) { /* storage blocked */ }

// ─── Cookie Utilities ────────────────────────────────────────────────────────

function removeCookie(name) {
  document.cookie = name + '=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
}

function removeAllCookies() {
  var cookies = document.cookie.split(";");
  cookies.forEach(function (cookie) {
    removeCookie(cookie.split("=")[0]);
  });
}

// ─── Consent UI Elements (only present on index.html) ────────────────────────

var midEl         = document.querySelector(".mid");
var uuidEl        = document.querySelector(".uuid");
var btnGive       = document.querySelector(".btnGive");
var btnDeny       = document.querySelector(".btnDeny");
var btnGetMid     = document.querySelector(".btnGetMid");
var btnGetUuid    = document.querySelector(".btnGetUuid");
var loading       = document.querySelector(".loading");
var btnDeleteCookies = document.querySelector(".btnDeleteCookies");
var btnGlobalUI   = document.querySelector(".btnGlobalUI");
var btnWizardUI   = document.querySelector(".btnWizardUI");
var btnMultipleUI = document.querySelector(".btnMultipleUI");
var btnIabUI      = document.querySelector(".btnIabUI");
var allConsentUIs = document.querySelectorAll(".consent-ui > div");

function hideAllConsentUIs() {
  allConsentUIs.forEach(function (ui) {
    ui.style.display = "none";
  });
}

function show(el) {
  if (el) el.style.display = "block";
}

function showConsentUI(el) {
  hideAllConsentUIs();
  show(el);
}

on(btnGlobalUI,   "click", function () { showConsentUI(document.querySelector(".global")); });
on(btnWizardUI,   "click", function () { showConsentUI(document.querySelector(".wizard")); });
on(btnMultipleUI, "click", function () { showConsentUI(document.querySelector(".multiple")); });
on(btnIabUI,      "click", function () { showConsentUI(document.querySelector(".iab-standard")); });

// ─── Consent Actions ─────────────────────────────────────────────────────────

function makeConsentAction(action) {
  return function () {
    var optIn = getOptIn();
    if (!optIn) return;
    optIn[action === "approve" ? "approveAll" : "denyAll"]();
  };
}

on(btnGive, "click", makeConsentAction("approve"));
on(btnDeny, "click", makeConsentAction("deny"));

on(btnGetMid, "click", function () {
  var optIn = getOptIn();
  if (!optIn || !optIn.isApproved("ecid")) {
    if (midEl) midEl.innerHTML = "MID cannot be retrieved. Visitor is waiting for Opt In";
    return;
  }
  visitor.getMarketingCloudVisitorID(function (mid) {
    if (midEl) midEl.innerHTML = mid;
  }, true);
});

on(btnGetUuid, "click", function () {
  var optIn = getOptIn();
  if (!optIn || !optIn.isApproved("aam")) {
    if (uuidEl) uuidEl.innerHTML = "UUID cannot be retrieved. DIL is waiting for Opt In";
    return;
  }
  dil.api.afterResult(function (json) {
    if (uuidEl) uuidEl.innerHTML = json.uuid;
  }).submit();
});

// ─── Wizard UI ───────────────────────────────────────────────────────────────

var btnAgreeOne   = document.querySelector(".btnAgreeOne");
var btnAgreeTwo   = document.querySelector(".btnAgreeTwo");
var btnAgreeThree = document.querySelector(".btnAgreeThree");
var btnAgreeFour  = document.querySelector(".btnAgreeFour");

var btnDenyOne   = document.querySelector(".btnDenyOne");
var btnDenyTwo   = document.querySelector(".btnDenyTwo");
var btnDenyThree = document.querySelector(".btnDenyThree");
var btnDenyFour  = document.querySelector(".btnDenyFour");

var btnWizard = document.querySelector(".btnWizard");
var screen1   = document.querySelector(".screen1");
var screen2   = document.querySelector(".screen2");
var screen3   = document.querySelector(".screen3");
var screen4   = document.querySelector(".screen4");
var screen99  = document.querySelector(".screen99");
var shouldWaitForComplete = true;

function wizardStep(action, categoryKey, screenToHide, screenToShow) {
  if (screenToHide) screenToHide.style.display = "none";
  if (screenToShow) screenToShow.style.display = "block";
  var optIn = getOptIn();
  if (optIn && optIn.Categories) {
    optIn[action](optIn.Categories[categoryKey], shouldWaitForComplete);
  }
}

on(btnAgreeOne,   "click", function () { wizardStep("approve", "ANALYTICS", screen1, screen2); });
on(btnDenyOne,    "click", function () { wizardStep("deny",    "ANALYTICS", screen1, screen2); });
on(btnAgreeTwo,   "click", function () { wizardStep("approve", "TARGET",    screen2, screen3); });
on(btnDenyTwo,    "click", function () { wizardStep("deny",    "TARGET",    screen2, screen3); });
on(btnAgreeThree, "click", function () { wizardStep("approve", "ECID",      screen3, screen4); });
on(btnDenyThree,  "click", function () { wizardStep("deny",    "ECID",      screen3, screen4); });
on(btnAgreeFour,  "click", function () { wizardStep("approve", "AAM",       screen4, screen99); });
on(btnDenyFour,   "click", function () { wizardStep("deny",    "AAM",       screen4, screen99); });

on(btnWizard, "click", function () {
  var optIn = getOptIn();
  if (optIn) optIn.complete();
});

// ─── Multiple Permissions UI ──────────────────────────────────────────────────

var btnSubmitPermissions = document.querySelector(".btnSubmitPermissions");

on(btnSubmitPermissions, "click", function (ev) {
  ev.preventDefault();
  if (loading) loading.style.visibility = "visible";

  setTimeout(function () {
    var optIn = getOptIn();
    if (optIn) {
      var allCheckboxes = Array.from(document.querySelectorAll("input[type=checkbox]"));
      allCheckboxes.forEach(function (el) {
        if (el.checked) {
          optIn.approve(el.name, shouldWaitForComplete);
        } else {
          optIn.deny(el.name, shouldWaitForComplete);
        }
      });
      optIn.complete();
    }
    if (loading) loading.style.visibility = "hidden";
  }, 1000);
});

// ─── Login / Logout ───────────────────────────────────────────────────────────

var loginStatus;
var userType;
var userCRMId;
var emailValidation;
var validEmails = [];

var loginBtn  = document.querySelector("#id01 .modalLogin");
var loginForm = loginBtn ? loginBtn.closest("form") : null;
var logoutBtn = document.querySelector("#navbarResponsive .logout");

function showLoginError(message) {
  var input = document.getElementById("password") || document.getElementById("email");
  if (!input) return;
  var err = document.getElementById("loginError");
  if (!err) {
    err = document.createElement("p");
    err.id = "loginError";
    err.style.cssText = "color:#c0392b;font-size:14px;margin:8px 0 0;";
    input.parentNode.insertBefore(err, input.nextSibling);
  }
  err.textContent = message;
}

// Handle the login on the form's submit event. This covers clicking LOGIN and
// pressing Enter, and respects the "required" check. The form is declared as
// method="post", and GitHub Pages answers a POST with "405 Not Allowed", so the
// default submit must always be cancelled.
on(loginForm, "submit", function (event) {
  event.preventDefault();

  var email = (document.getElementById("email").value || "").trim().toLowerCase();
  var passwordInput = document.getElementById("password"); // not present on every page

  emailValidation = ValidateEmail(email);
  var passwordOk = passwordInput ? ValidatePassword(passwordInput.value) : true;

  if (!emailValidation || !passwordOk) {
    // One message for both cases, so it does not reveal which email is registered.
    showLoginError(passwordInput
      ? "Invalid email or password. Please try again."
      : "This email is not registered. Please try again.");
    if (passwordInput) passwordInput.value = "";
    return;
  }

  // Store state first, then reload the home page so the nav shows "Logout".
  cookiecall();
  loginStatus = "Logged In";
  userType    = "Member";
  localStorage.setItem("loginStatus", loginStatus);
  localStorage.setItem("userType", userType);
  window.location.href = "index.html";
});

// Demo-only check: this is a static site, so the password is visible in the page source.
var VALID_PASSWORD = "123456";

function ValidatePassword(inputText) {
  return String(inputText) === VALID_PASSWORD;
}

function ValidateEmail(inputText) {
  validEmails = [
    "ambika.tewari@accenture.com",
    "demoofficialpoc@gmail.com"
  ];
  return validEmails.indexOf(String(inputText).trim().toLowerCase()) !== -1;
}

// ─── Window Load ─────────────────────────────────────────────────────────────

window.addEventListener("load", function () {
  var loginEl  = document.querySelector("#navbarResponsive .login");
  var logoutEl = document.querySelector("#navbarResponsive .logout");

  if (localStorage.getItem("userCRMId") !== null) {
    if (loginEl)  loginEl.style.display  = "none";
    if (logoutEl) logoutEl.style.display = "block";
  } else {
    loginStatus = "Not Logged In";
    userType    = "Anonymous";
    localStorage.setItem("loginStatus", loginStatus);
    localStorage.setItem("userType", userType);
    if (loginEl)  loginEl.style.display  = "block";
    if (logoutEl) logoutEl.style.display = "none";
  }

  // The page's inline script restores the saved cart on DOM ready. Once that is
  // done, recompute the count and total from the actual cart contents.
  if (cartReady) quickUpdateCart(false);
});

on(logoutBtn, "click", function () {
  document.cookie = "crmId=null";

  loginStatus = "Not Logged In";
  userType    = "Anonymous";

  var loginEl  = document.querySelector("#navbarResponsive .login");
  var logoutEl = document.querySelector("#navbarResponsive .logout");
  if (loginEl)  loginEl.style.display  = "block";
  if (logoutEl) logoutEl.style.display = "none";

  localStorage.setItem("loginStatus", loginStatus);
  localStorage.setItem("userType", userType);
  localStorage.removeItem("userCRMId");

  location.reload();
});

// ─── Cookie Call ─────────────────────────────────────────────────────────────

function cookiecall() {
  var email = (document.getElementById("email").value || "").trim().toLowerCase();

  var emailToCrmId = {
    "ankit.r.agarwal@accenture.com":    "112255",
    "amish.arora@accenture.com":         "223377",
    "shikha.s.chauhan@accenture.com":    "334433",
    "ishan.chopra@accenture.com":        "445599",
    "apurvi.gulati@accenture.com":       "556688",
    "silky.jain@accenture.com":          "667799",
    "akshay.a.kapil@accenture.com":      "778888",
    "anjali.khera@accenture.com":        "889911",
    "bhawna.kumar@accenture.com":        "991122",
    "munayan.ray@accenture.com":         "121377",
    "priyanka.b.saxena@accenture.com":   "131444",
    "dhananjay.c.sharma@accenture.com":  "141522",
    "shivani.o.singh@accenture.com":     "151611",
    "ambika.tewari@accenture.com":       "171655",
    "nabendu.varma@accenture.com":       "181933",
    "demoofficialpoc@gmail.com":         "10102020"
  };

  var crmId = emailToCrmId[email] || "null";
  document.cookie = "crmId=" + crmId;

  function getCook(cookiename) {
    var cookiestring = RegExp(cookiename + "=[^;]+").exec(document.cookie);
    return decodeURIComponent(
      cookiestring ? cookiestring.toString().replace(/^[^=]+./, "") : ""
    );
  }

  localStorage.setItem("userCRMId", getCook("crmId"));
}

// ─── Cart ─────────────────────────────────────────────────────────────────────

var cartWrapper = document.querySelector(".cd-cart-container");
var productId   = 0;
var cartBody, cartList, cartTotal, cartTrigger, cartCount, addToCartBtns, undo, undoTimeoutId;

var cartReady = false; // true only on pages that have the full slide-in cart widget

if (cartWrapper) {
  cartBody      = cartWrapper.querySelector(".body");
  cartList      = cartBody ? cartBody.querySelector("ul") : null;
  cartTotal     = cartWrapper.querySelector(".checkout span");
  cartTrigger   = cartWrapper.querySelector(".cd-cart-trigger");
  cartCount     = cartTrigger ? cartTrigger.querySelector(".count") : null;
  addToCartBtns = document.querySelectorAll(".cd-add-to-cart");
  undo          = cartWrapper.querySelector(".undo"); // may be null (undo UI is optional)
  // viewCart.html has a cart container but no trigger/count widget; skip it there.
  cartReady = !!(cartList && cartTotal && cartTrigger && cartCount);
}

if (cartReady) {

  // Add product to cart
  addToCartBtns.forEach(function (btn) {
    btn.addEventListener("click", function (event) {
      event.preventDefault();
      addToCart(btn);
    });
  });

  // Open/close cart
  cartTrigger.addEventListener("click", function (event) {
    event.preventDefault();
    toggleCart();
  });

  // Close cart when clicking the background overlay
  cartWrapper.addEventListener("click", function (event) {
    if (event.target === cartWrapper) toggleCart(true);
  });

  // Delete item from cart
  cartList.addEventListener("click", function (event) {
    if (event.target.classList.contains("delete-item")) {
      event.preventDefault();
      removeProduct(event.target.closest(".product"));
    }
  });

  // Update item quantity
  cartList.addEventListener("change", function (event) {
    if (event.target.tagName === "SELECT") {
      quickUpdateCart(false);
      maintainLocalStorage();
    }
  });

  // Undo item removal (only if the undo UI exists)
  var undoLink = undo ? undo.querySelector("a") : null;
  on(undoLink, "click", function (event) {
    clearInterval(undoTimeoutId);
    event.preventDefault();

    var deletedItem = cartList.querySelector(".deleted");
    if (deletedItem) {
      deletedItem.classList.add("undo-deleted");

      var onAnimEnd = function () {
        deletedItem.removeEventListener("webkitAnimationEnd", onAnimEnd);
        deletedItem.removeEventListener("animationend", onAnimEnd);
        deletedItem.classList.remove("deleted", "undo-deleted");
        deletedItem.removeAttribute("style");
        quickUpdateCart(false);
        maintainLocalStorage();
      };

      deletedItem.addEventListener("webkitAnimationEnd", onAnimEnd);
      deletedItem.addEventListener("animationend", onAnimEnd);
    }

    undo.classList.remove("visible");
    maintainLocalStorage();
  });
}

function toggleCart(bool) {
  var cartIsOpen = (typeof bool === "undefined")
    ? cartWrapper.classList.contains("cart-open")
    : bool;

  if (cartIsOpen) {
    cartWrapper.classList.remove("cart-open");
    clearInterval(undoTimeoutId);
    if (undo) undo.classList.remove("visible");

    var deletedInCart = cartList.querySelector(".deleted");
    if (deletedInCart) deletedInCart.remove();

    setTimeout(function () {
      cartBody.scrollTop = 0;
      var countLi = cartCount.querySelectorAll("li");
      if (Number(countLi[0].textContent) === 0) {
        cartWrapper.classList.add("empty");
      }
    }, 500);
  } else {
    cartWrapper.classList.add("cart-open");
  }
}

// Read the product details from the current page (or from the query string).
function getProductFromPage() {
  var params = {};
  var search = window.location.search;

  if (search.split("?").length > 1) {
    search.split("?")[1].split("&").forEach(function (param) {
      var parts = param.split("=");
      params[parts[0]] = decodeURIComponent(parts[1] || "");
    });
  }

  var titleEl = document.getElementById("title");
  var imgEl   = document.getElementById("imgContainer");
  var priceEl = document.getElementById("price");

  var title = params.title || (titleEl ? titleEl.textContent.trim() : "");

  var imgSrc = "";
  if (params.imgName) {
    imgSrc = "img/" + params.imgName;
  } else if (imgEl) {
    imgSrc = imgEl.getAttribute("src") || "";
  }

  // Price text looks like " Price : $250 "; take the money part.
  var rawPrice = params.price || (priceEl ? priceEl.textContent : "");
  var match = String(rawPrice).match(/\$?\s*[\d,]+(?:\.\d+)?/);
  var priceNum = match ? parsePrice(match[0]) : 0;

  return { title: title, imgSrc: imgSrc, price: priceNum };
}

function formatPrice(n) {
  return "$" + (Math.round(n * 100) % 100 === 0 ? String(Math.round(n)) : n.toFixed(2));
}

function trackCart(eventName, product, quantity) {
  if (typeof window.adlTrack !== "function") return;
  try {
    window.adlTrack(eventName, {
      event_detail: product.title,
      product: {
        info: {
          product_name: product.title,
          product_price: product.price,
          quantity: quantity,
          currency: "USD"
        }
      }
    });
  } catch (e) { /* tracking must never break the cart */ }
}

function addToCart(trigger) {
  var product = getProductFromPage();
  if (!product.title) return;

  cartWrapper.classList.remove("empty");
  var result = addProduct(product);
  quickUpdateCart(true);
  maintainLocalStorage();
  if (result.added) trackAddToCart(product, result.totalInCart);
}

// Product ID / SKU: the page's digitalData.productData.id, else the page file name.
function currentProductId() {
  var pd = window.digitalData && window.digitalData.productData;
  if (Array.isArray(pd)) pd = pd[0];
  if (pd && pd.id) return String(pd.id);
  return (window.location.pathname.split("/").pop() || "").replace(/\.html?$/i, "");
}

// Pushes the "add-to-cart" event to the Adobe Client Data Layer.
//   quantity         -> how many were added by this click ("1")
//   totalAddedToCart -> how many of this product are now in the cart
function trackAddToCart(product, totalInCart) {
  try {
    var id = currentProductId();
    var layer = (window.adobeDataLayer = window.adobeDataLayer || []);
    layer.push({
      event: "add-to-cart",
      product: [
        {
          productInfo: {
            finalPrice: null,
            price: Number(product.price).toFixed(6),
            productID: id,
            sku: id,
            specialPrice: null,
            totalAddedToCart: totalInCart
          },
          quantity: "1"
        }
      ]
    });
  } catch (e) { /* tracking must never break the cart */ }
}

function addProduct(product) {
  // If the same product is already in the cart, bump its quantity instead.
  var existing = null;
  cartList.querySelectorAll("li.product:not(.deleted)").forEach(function (li) {
    var a = li.querySelector(".product-details h3 a");
    var p = li.querySelector(".price");
    if (!existing && a && p &&
        a.textContent.trim() === product.title &&
        parsePrice(p.textContent) === product.price) {
      existing = li;
    }
  });

  if (existing) {
    var sel = existing.querySelector("select");
    var added = false;
    if (sel && Number(sel.value) < 9) {
      sel.value = String(Number(sel.value) + 1);
      added = true;
    }
    return { added: added, totalInCart: sel ? Number(sel.value) : 1 };
  }

  productId += 1;
  var uid = "cd-product-" + Date.now() + "-" + productId;

  var options = "";
  for (var n = 1; n <= 9; n++) {
    options += '<option value="' + n + '">' + n + "</option>";
  }

  var li = document.createElement("li");
  li.className = "product";
  li.innerHTML =
    '<div class="product-image">' +
      '<a href="#0" style="font-size:62.5%">' +
        '<img src="' + escapeHTML(product.imgSrc) + '" alt="' + escapeHTML(product.title) + '">' +
      "</a>" +
    "</div>" +
    '<div class="product-details">' +
      "<h3>" +
        '<a href="#0" style="font-size:62.5%">' + escapeHTML(product.title) + "</a>" +
      "</h3>" +
      '<span class="price">' + formatPrice(product.price) + "</span>" +
      '<div class="actions">' +
        '<a href="#0" class="delete-item" style="font-size:62.5%">Remove</a>' +
        '<div class="quantity" style="font-size:62.5%">' +
          '<label for="' + uid + '">Qty</label>' +
          '<span class="select">' +
            '<select style="font-size:75%" id="' + uid + '" name="quantity">' + options + "</select>" +
          "</span>" +
        "</div>" +
      "</div>" +
    "</div>";

  cartList.insertBefore(li, cartList.firstChild);
  return { added: true, totalInCart: 1 };
}

function removeProduct(product) {
  if (!product) return;

  var name = (product.querySelector(".product-details h3 a") || {}).textContent || "";
  var qty  = Number((product.querySelector(".quantity select") || {}).value) || 1;
  var price = parsePrice((product.querySelector(".price") || {}).textContent);

  clearInterval(undoTimeoutId);

  if (!undo) {
    // No undo UI on this page: remove straight away.
    product.remove();
    quickUpdateCart(false);
    maintainLocalStorage();
    trackCart("remove from cart", { title: name.trim(), price: price }, qty);
    return;
  }

  var prevDeleted = cartList.querySelector(".deleted");
  if (prevDeleted) prevDeleted.remove();

  var cartListOffset = cartList.getBoundingClientRect().top;
  var productOffset  = product.getBoundingClientRect().top;
  product.style.top  = (productOffset - cartListOffset + cartBody.scrollTop) + "px";
  product.classList.add("deleted");

  quickUpdateCart(false);
  undo.classList.add("visible");

  undoTimeoutId = setTimeout(function () {
    undo.classList.remove("visible");
    var deletedItem = cartList.querySelector(".deleted");
    if (deletedItem) deletedItem.style.display = "none";
  }, 8000);

  maintainLocalStorage();
  trackCart("remove from cart", { title: name.trim(), price: price }, qty);
}

// Recalculate cart total and item count from what is actually in the cart.
function quickUpdateCart(animate) {
  var quantity = 0;
  var price    = 0;

  cartList.querySelectorAll("li:not(.deleted)").forEach(function (item) {
    var select = item.querySelector("select");
    var priceEl = item.querySelector(".price");
    if (!select || !priceEl) return;
    var q = Number(select.value) || 0;
    quantity += q;
    price    += q * parsePrice(priceEl.textContent);
  });

  cartTotal.textContent = price.toFixed(2);
  setCartCount(quantity, animate);
}

function setCartCount(total, animate) {
  var lis = cartCount.querySelectorAll("li");
  if (lis.length < 2) return;

  if (!animate) {
    lis[0].textContent = total;
    lis[1].textContent = total + 1;
    return;
  }

  cartCount.classList.add("update-count");
  setTimeout(function () { lis[0].textContent = total; }, 150);
  setTimeout(function () { cartCount.classList.remove("update-count"); }, 200);
  setTimeout(function () { lis[1].textContent = total + 1; }, 230);
}

// Kept for compatibility with any page that calls them.
function updateCartCount(emptyCart, quantity) {
  var lis = cartCount.querySelectorAll("li");
  var current = Number(lis[0].textContent) || 0;
  setCartCount(current + (typeof quantity === "undefined" ? 1 : quantity), !emptyCart);
}

function updateCartTotal(price, bool) {
  var current = Number(cartTotal.textContent) || 0;
  cartTotal.textContent = (bool ? current + Number(price) : current - Number(price)).toFixed(2);
}

// Save the cart so it survives page changes (viewCart.html, Checkout.html).
function maintainLocalStorage() {
  var list  = document.querySelector("#addedItems > ul");
  var html  = "";
  var names = [];

  if (list) {
    // Work on a clone so removed items are not saved.
    var clone = list.cloneNode(true);
    clone.querySelectorAll("li.deleted").forEach(function (n) { n.remove(); });

    // innerHTML does not keep the chosen quantity, so write it into the markup.
    var liveSelects  = list.querySelectorAll("li:not(.deleted) select");
    var cloneSelects = clone.querySelectorAll("select");
    cloneSelects.forEach(function (sel, i) {
      var value = liveSelects[i] ? liveSelects[i].value : sel.value;
      Array.prototype.forEach.call(sel.options, function (opt) {
        if (opt.value === value) opt.setAttribute("selected", "selected");
        else opt.removeAttribute("selected");
      });
    });

    html = clone.innerHTML;
    clone.querySelectorAll(".product-details > h3 > a").forEach(function (a) {
      names.push(a.textContent);
    });
  }

  var totalEl = document.getElementById("checkout");
  var total   = totalEl ? totalEl.textContent : "0";

  try {
    localStorage.setItem("saveCartValues", html);
    localStorage.setItem("cartTotal", total);
    localStorage.setItem("cartItemName", names.join(","));
  } catch (e) { /* storage full or blocked */ }
}

// ─── Checkout Button ──────────────────────────────────────────────────────────

["#checkout", "#checkoutBtn"].forEach(function (selector) {
  on(document.querySelector(selector), "click", function () {
    if (cartReady) maintainLocalStorage();
  });
});
