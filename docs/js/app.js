/* =========================================================
   PAWZA — app logic
   Accounts, sessions, cart and orders are stored as lists in
   the browser (localStorage), as requested for this demo.
   ========================================================= */

const CONFIG = {
  whatsapp: "6285757811489",
  whatsappLabel: "+62 857-5781-1489",
  email: "fildzahns14@gmail.com",
  shippingFee: 15000,
  freeShippingMin: 250000,
  scanAnimationMs: 1400,
  loaderMs: 2200,
};

const KEYS = { users: "pawza_users", session: "pawza_session", cart: "pawza_cart", orders: "pawza_orders" };
const SESSION_DAYS = 7;

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const fmt = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const rupiah = (n) => fmt.format(n).replace(/\s/g, " ");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const load = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const uid = (p = "") => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function hash(text) {
  if (window.crypto?.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("pawza::" + text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 5381; for (const c of "pawza::" + text) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return "djb2-" + (h >>> 0).toString(16);
}

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- artwork ---------- */
const PAW_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 31c-8 0-16 9-16 15 0 6 5 8 9 8 3 0 4.5-2 7-2s4 2 7 2c4 0 9-2 9-8 0-6-8-15-16-15z"/><ellipse cx="16" cy="28" rx="5.5" ry="7.5" transform="rotate(-22 16 28)"/><ellipse cx="26" cy="17" rx="5.5" ry="7.5" transform="rotate(-6 26 17)"/><ellipse cx="38" cy="17" rx="5.5" ry="7.5" transform="rotate(6 38 17)"/><ellipse cx="48" cy="28" rx="5.5" ry="7.5" transform="rotate(22 48 28)"/></svg>`;
const K = "#4a3a3f";
const S = `stroke="${K}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

const ILL = {
  cat: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <path d="M22 54 L27 16 L50 36 Q60 33 70 36 L93 16 L98 54 Q103 96 60 100 Q17 96 22 54Z" fill="#fffdfa" ${S}/>
    <path d="M31 28 L34 44 L44 38Z M89 28 L86 44 L76 38Z" fill="#f8c8d6"/>
    <ellipse cx="44" cy="62" rx="5" ry="6.5" fill="${K}"/><ellipse cx="76" cy="62" rx="5" ry="6.5" fill="${K}"/>
    <circle cx="45.5" cy="60" r="1.8" fill="#fff"/><circle cx="77.5" cy="60" r="1.8" fill="#fff"/>
    <path d="M56 73 h8 l-4 5z" fill="#e2849f" ${S} stroke-width="2.5"/>
    <path d="M60 78 q-4 7 -10 4 M60 78 q4 7 10 4" fill="none" ${S} stroke-width="2.5"/>
    <path d="M16 68 l18 3 M15 78 l19 -2 M104 68 l-18 3 M105 78 l-19 -2" fill="none" ${S} stroke-width="2.2"/>
    <ellipse cx="34" cy="76" rx="6" ry="3.5" fill="#f8c8d6"/><ellipse cx="86" cy="76" rx="6" ry="3.5" fill="#f8c8d6"/>
  </svg>`,
  dog: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="60" cy="62" rx="34" ry="36" fill="#fffdfa" ${S}/>
    <path d="M30 34 Q12 34 10 60 Q10 80 24 78 Q32 60 34 44Z" fill="#c3def4" ${S}/>
    <path d="M90 34 Q108 34 110 60 Q110 80 96 78 Q88 60 86 44Z" fill="#c3def4" ${S}/>
    <ellipse cx="46" cy="58" rx="5" ry="6" fill="${K}"/><ellipse cx="74" cy="58" rx="5" ry="6" fill="${K}"/>
    <circle cx="47.5" cy="56" r="1.8" fill="#fff"/><circle cx="75.5" cy="56" r="1.8" fill="#fff"/>
    <ellipse cx="60" cy="74" rx="14" ry="11" fill="#fbecd8" ${S} stroke-width="2.5"/>
    <ellipse cx="60" cy="70" rx="6" ry="4.5" fill="${K}"/>
    <path d="M60 75 v5 M60 80 q-5 4 -9 1 M60 80 q5 4 9 1" fill="none" ${S} stroke-width="2.5"/>
    <path d="M56 84 q4 9 8 0" fill="#e2849f" ${S} stroke-width="2.2"/>
  </svg>`,
};

/* ---------- products ---------- */
const PRODUCTS = [
  { id: "c1", pet: "cat", name: "Salmon Crunch Kibble, 1.2 kg", desc: "High-protein salmon and tuna kibble for a soft, shiny coat.", price: 89500, tag: "Bestseller", feature: true },
  { id: "c2", pet: "cat", name: "Jingle Yarn Ball", desc: "A soft yarn toy with a little bell inside.", price: 24000 },
  { id: "c3", pet: "cat", name: "Cloud Donut Bed", desc: "Soft, fluffy, and machine washable.", price: 189000, tag: "New" },
  { id: "c4", pet: "cat", name: "Lavender Tofu Litter, 6 L", desc: "Quick-clumping litter with a light lavender scent.", price: 67500 },
  { id: "c5", pet: "cat", name: "Rainbow Feather Wand", desc: "A teaser toy for cats who love to chase.", price: 32900 },
  { id: "c6", pet: "cat", name: "Sakura Bell Collar", desc: "A comfy collar with a safety buckle.", price: 41000 },
  { id: "c7", pet: "cat", name: "Omega-3 Coat Supplement", desc: "Daily drops to support a healthy coat.", price: 54500 },
  { id: "c8", pet: "cat", name: "Creamy Tuna Treats, 4 Pack", desc: "A smooth, lickable snack for cats.", price: 21500 },
  { id: "c9", pet: "cat", name: "Mini Bell Balls, 3 Pack", desc: "Lightweight toys that are easy to bat around.", price: 18900 },
  { id: "d1", pet: "dog", name: "Adult Lamb & Rice Kibble, 2 kg", desc: "Lamb and brown rice kibble for adult dogs of all breeds.", price: 156000, tag: "Favorite", feature: true },
  { id: "d2", pet: "dog", name: "Milk Chew Bones, 6 Pack", desc: "Milk-flavored chews to help keep teeth clean.", price: 28500 },
  { id: "d3", pet: "dog", name: "Reflective Walking Leash, 1.5 m", desc: "Reflective details help you stay visible on evening walks.", price: 74900 },
  { id: "d4", pet: "dog", name: "Squeaky Rubber Ball", desc: "A durable rubber ball with a built-in squeaker.", price: 35000, tag: "New" },
  { id: "d5", pet: "dog", name: "Oatmeal Shampoo, 250 ml", desc: "A gentle wash for sensitive skin.", price: 58000 },
  { id: "d6", pet: "dog", name: "Cloud Orthopedic Bed", desc: "A memory foam bed with a removable cover.", price: 245000 },
  { id: "d7", pet: "dog", name: "Custom Name Collar", desc: "A collar with a rust-resistant engraved nameplate.", price: 46500 },
  { id: "d8", pet: "dog", name: "Peanut Butter Biscuits, 300 g", desc: "A crunchy reward for practicing a good sit.", price: 39500 },
  { id: "d9", pet: "dog", name: "Knotted Tug Rope", desc: "Thick cotton rope for a game of tug.", price: 29900 },
];
const productById = (id) => PRODUCTS.find((p) => p.id === id);
const photoFor = (product, alt = "") => `<img src="img/products/${product.id}.webp" alt="${esc(alt)}" loading="lazy" decoding="async" />`;

function renderProducts(filter = "") {
  const searchLower = filter.toLowerCase();
  for (const pet of ["cat", "dog"]) {
    const grid = $(`#grid-${pet}`);
    const filtered = PRODUCTS.filter((p) => p.pet === pet && (p.name.toLowerCase().includes(searchLower) || p.desc.toLowerCase().includes(searchLower)));
    grid.innerHTML = filtered.map((p) => `
      <article class="card${p.feature ? " feature" : ""}">
        <div class="art">${photoFor(p, p.name)}${p.tag ? `<span class="tag">${p.tag}</span>` : ""}</div>
        <h3>${esc(p.name)}</h3>
        <p class="desc">${esc(p.desc)}</p>
        <div class="meta">
          <span class="price">${rupiah(p.price)}</span>
          <button class="add" data-add="${p.id}">+ Add to cart</button>
        </div>
      </article>`).join("");
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        const cards = $$(".card", e.target.parentElement);
        e.target.style.transitionDelay = `${Math.max(0, cards.indexOf(e.target)) * 60}ms`;
        e.target.classList.add("in");
        setTimeout(() => (e.target.style.transitionDelay = ""), 900);
        io.unobserve(e.target);
      }
    });
  }, { threshold: .15 });
  $$(".card").forEach((c) => io.observe(c));
}

/* ---------- cart ---------- */
let cart = load(KEYS.cart, []);
const saveCart = () => { save(KEYS.cart, cart); renderCart(); };
const subtotal = () => cart.reduce((s, i) => s + (productById(i.id)?.price || 0) * i.qty, 0);
const shipping = (sub) => (sub === 0 || sub >= CONFIG.freeShippingMin ? 0 : CONFIG.shippingFee);

function addToCart(id, btn) {
  const item = cart.find((i) => i.id === id);
  if (item) item.qty += 1; else cart.push({ id, qty: 1 });
  saveCart();
  const cb = $("#btn-cart");
  cb.classList.remove("bump"); void cb.offsetWidth; cb.classList.add("bump");
  if (btn) {
    btn.classList.add("added"); btn.textContent = "Added";
    setTimeout(() => { btn.classList.remove("added"); btn.textContent = "+ Add to cart"; }, 1200);
    const r = btn.getBoundingClientRect();
    window.PawzaBG?.burst(r.left + r.width / 2, r.top + r.height / 2);
  }
  toast(`${productById(id).name} added to your cart`);
}

function renderCart() {
  cart = cart.filter((i) => productById(i.id) && i.qty > 0);
  const count = cart.reduce((s, i) => s + i.qty, 0);
  $("#cart-count").textContent = count;
  const body = $("#cart-items"), foot = $("#cart-foot");
  if (!cart.length) {
    body.innerHTML = `<div class="empty"><span class="e-paw">${PAW_SVG}</span><h4>Your cart is empty</h4><p>Find something for your pet in the Cat Corner or Dog Corner.</p><a href="#kucing" class="btn btn-cat" data-close-drawer>Start shopping</a></div>`;
    foot.innerHTML = "";
    return;
  }
  body.innerHTML = cart.map((i) => {
    const p = productById(i.id);
    return `<div class="ci">
      <div class="thumb ${p.pet}">${photoFor(p)}</div>
      <div><h4>${esc(p.name)}</h4><div class="p">${rupiah(p.price)}</div><button class="rm" data-rm="${p.id}">Remove</button></div>
      <div class="qty"><button data-dec="${p.id}" aria-label="Decrease quantity">−</button><span>${i.qty}</span><button data-inc="${p.id}" aria-label="Increase quantity">+</button></div>
    </div>`;
  }).join("");
  const sub = subtotal(), ship = shipping(sub);
  const left = CONFIG.freeShippingMin - sub;
  foot.innerHTML = `
    ${left > 0 ? `<p class="ship-hint">Add ${rupiah(left)} more for free shipping.</p>` : ""}
    <div class="sum-row"><span>Subtotal</span><span>${rupiah(sub)}</span></div>
    <div class="sum-row"><span>Shipping</span>${ship ? `<span>${rupiah(ship)}</span>` : `<span class="free">Free</span>`}</div>
    <div class="sum-row total"><span>Total</span><span>${rupiah(sub + ship)}</span></div>
    <button class="btn btn-ink full" id="btn-checkout">Checkout</button>`;
}

function openDrawer() {
  $("#drawer").classList.add("open"); $("#drawer").setAttribute("aria-hidden", "false");
  $("#scrim").hidden = false;
}
function closeDrawer() {
  $("#drawer").classList.remove("open"); $("#drawer").setAttribute("aria-hidden", "true");
  if (!$$(".modal").some((m) => !m.hidden)) $("#scrim").hidden = true;
}

/* ---------- accounts & session (list in localStorage) ---------- */
const getUsers = () => load(KEYS.users, []);
function currentUser() {
  const s = load(KEYS.session, null);
  if (!s) return null;
  if (Date.now() > s.expiresAt) { localStorage.removeItem(KEYS.session); return null; }
  return getUsers().find((u) => u.id === s.userId) || null;
}
function startSession(user) {
  save(KEYS.session, { userId: user.id, token: uid("s_"), loginAt: Date.now(), expiresAt: Date.now() + SESSION_DAYS * 864e5 });
  renderAccount();
}
function logout() {
  localStorage.removeItem(KEYS.session);
  renderAccount();
  toast("You’re logged out. See you soon!");
}

let afterLogin = null;

function renderAccount() {
  const area = $("#account-area");
  const u = currentUser();
  if (!u) {
    area.innerHTML = `<button class="btn-ghost" id="btn-login">Log in</button>`;
    return;
  }
  const first = esc(u.name.split(" ")[0]);
  area.innerHTML = `
    <button class="avatar-btn" id="btn-account" aria-haspopup="true" aria-expanded="false"><span class="av">${esc(u.name[0].toUpperCase())}</span><span class="nm">Hi, ${first}</span></button>
    <div class="menu" id="acc-menu" hidden>
      <p>${esc(u.email)}</p>
      <button data-act="orders">My Orders</button>
      <button data-act="logout">Log out</button>
    </div>`;
}

function openAuth(tab = "login", msg = "") {
  switchTab(tab);
  const m = $("#auth-msg");
  m.hidden = !msg; m.textContent = msg;
  $$("#m-auth form").forEach((f) => { f.reset(); $("[data-err]", f).textContent = ""; $$(".bad", f).forEach((i) => i.classList.remove("bad")); });
  openModal("m-auth");
}
function switchTab(tab) {
  $$(".tab").forEach((t) => { const on = t.dataset.tab === tab; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); });
  $("#f-login").hidden = tab !== "login";
  $("#f-register").hidden = tab !== "register";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function fail(form, msg, fields = []) {
  $("[data-err]", form).textContent = msg;
  $$(".bad", form).forEach((i) => i.classList.remove("bad"));
  fields.forEach((n) => form.elements[n]?.classList.add("bad"));
  form.elements[fields[0]]?.focus();
}

async function onRegister(e) {
  e.preventDefault();
  const f = e.target;
  const name = f.name.value.trim(), email = f.email.value.trim().toLowerCase(), pw = f.password.value, confirm = f.confirm.value;
  if (name.length < 2) return fail(f, "Enter at least 2 characters for your name.", ["name"]);
  if (!EMAIL_RE.test(email)) return fail(f, "Enter a valid email address, such as name@example.com.", ["email"]);
  if (pw.length < 6) return fail(f, "Use at least 6 characters for your password.", ["password"]);
  if (pw !== confirm) return fail(f, "Your passwords don’t match.", ["confirm"]);
  const users = getUsers();
  if (users.some((u) => u.email === email)) return fail(f, "This email is already registered. Please log in.", ["email"]);
  const user = { id: uid("u_"), name, email, passHash: await hash(pw), createdAt: new Date().toISOString() };
  users.push(user);
  save(KEYS.users, users);
  startSession(user);
  closeModal("m-auth");
  toast(`Account created. Welcome, ${name.split(" ")[0]}!`);
  runAfterLogin();
}

async function onLogin(e) {
  e.preventDefault();
  const f = e.target;
  const email = f.email.value.trim().toLowerCase(), pw = f.password.value;
  if (!EMAIL_RE.test(email)) return fail(f, "Enter a valid email address.", ["email"]);
  if (!pw) return fail(f, "Enter your password.", ["password"]);
  const user = getUsers().find((u) => u.email === email);
  if (!user) return fail(f, "No account found for this email. Create an account first.", ["email"]);
  if (user.passHash !== (await hash(pw))) return fail(f, "Incorrect password.", ["password"]);
  startSession(user);
  closeModal("m-auth");
  toast(`Welcome back, ${user.name.split(" ")[0]}!`);
  runAfterLogin();
}
function runAfterLogin() { const fn = afterLogin; afterLogin = null; if (fn) setTimeout(fn, 250); }

/* ---------- modals ---------- */
let lastFocus = null;
function openModal(id) {
  lastFocus = document.activeElement;
  const m = $("#" + id);
  m.hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => {
    if (!m.hidden) $$("input:not([type=hidden]), button:not(.x)", m).find((el) => !el.closest("[hidden]"))?.focus({ preventScroll: true });
  }, 60);
}
function closeModal(id) {
  const m = $("#" + id);
  if (m.hidden) return;
  m.hidden = true;
  if (!$$(".modal").some((x) => !x.hidden)) document.body.style.overflow = "";
  if (id === "m-qris") resetQris();
  lastFocus?.focus?.({ preventScroll: true });
}

/* ---------- checkout ---------- */
function startCheckout() {
  if (!cart.length) return toast("Your cart is empty.");
  if (!currentUser()) {
    afterLogin = startCheckout;
    closeDrawer();
    return openAuth("login", "Log in or create an account to continue checking out.");
  }
  closeDrawer();
  const u = currentUser();
  const f = $("#f-order");
  f.reset();
  $("[data-err]", f).textContent = "";
  $$(".bad", f).forEach((i) => i.classList.remove("bad"));
  f.name.value = u.name;
  f.email.value = u.email;
  const last = load(KEYS.orders, []).filter((o) => o.userId === u.id).pop();
  if (last) { f.phone.value = last.customer.phone; f.address.value = last.customer.address; }
  renderSummary();
  openModal("m-checkout");
}

function renderSummary() {
  $("#co-items").innerHTML = cart.map((i) => {
    const p = productById(i.id);
    return `<div class="co-line"><span>${i.qty} × ${esc(p.name)}</span><span>${rupiah(p.price * i.qty)}</span></div>`;
  }).join("");
  const sub = subtotal(), ship = shipping(sub);
  $("#co-totals").innerHTML = `
    <div class="sum-row"><span>Subtotal</span><span>${rupiah(sub)}</span></div>
    <div class="sum-row"><span>Shipping</span>${ship ? `<span>${rupiah(ship)}</span>` : `<span class="free">Free</span>`}</div>
    <div class="sum-row total"><span>Total</span><span>${rupiah(sub + ship)}</span></div>`;
}

async function onOrder(e) {
  e.preventDefault();
  const f = e.target;
  const data = {
    name: f.name.value.trim(),
    email: f.email.value.trim().toLowerCase(),
    phone: f.phone.value.trim(),
    address: f.address.value.trim(),
    note: f.note.value.trim(),
  };
  const phoneDigits = data.phone.replace(/[\s\-().]/g, "");
  if (data.name.length < 2) return fail(f, "Enter the recipient’s name.", ["name"]);
  if (!EMAIL_RE.test(data.email)) return fail(f, "Enter a valid email address, such as name@example.com.", ["email"]);
  if (!/^(\+?62|0)8\d{7,11}$/.test(phoneDigits)) return fail(f, "Enter a valid Indonesian mobile number, such as 081234567890.", ["phone"]);
  if (data.address.length < 12) return fail(f, "Enter the full shipping address, including city and postal code.", ["address"]);

  const sub = subtotal(), ship = shipping(sub);
  const d = new Date();
  const order = {
    id: `PWZ-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    userId: currentUser()?.id,
    items: cart.map((i) => ({ id: i.id, name: productById(i.id).name, price: productById(i.id).price, qty: i.qty })),
    subtotal: sub, shipping: ship, total: sub + ship,
    customer: { ...data, phone: phoneDigits },
    createdAt: d.toISOString(),
  };

  closeModal("m-checkout");
  await showLoader(["Preparing your order…", "Opening the payment code…"]);
  showQris(order);
}

async function showLoader(lines) {
  const l = $("#loader"), txt = $("#loader-text");
  l.hidden = false;
  const step = CONFIG.loaderMs / lines.length;
  for (const line of lines) { txt.textContent = line; await wait(step); }
  l.hidden = true;
}

/* ---------- QRIS ---------- */
let pendingOrder = null;
let scanTimer = null;
const pendingStatus = "Awaiting payment verification";

function showQris(order) {
  resetQris();
  pendingOrder = order;
  $("#qris-title").textContent = "Pay with QRIS";
  $("#qris-amount").textContent = rupiah(order.total);
  $("#qris-status").textContent = "Scan the code with your banking or wallet app. Pay the total shown, then tap Done.";
  $("#btn-qris-done").hidden = false;
  $("#receipt").hidden = true;
  $("#qris-actions").hidden = true;
  $("#m-qris .qris-card").scrollTop = 0;
  openModal("m-qris");
}

function submitQris() {
  const order = pendingOrder;
  if (!order) return;
  pendingOrder = null;
  order.status = pendingStatus;
  const orders = load(KEYS.orders, []);
  orders.push(order);
  save(KEYS.orders, orders);
  cart = [];
  saveCart();

  const card = $("#m-qris .qris-card");
  card.classList.add("scanning");
  $("#btn-qris-done").hidden = true;
  $("#qris-status").textContent = "Preparing your payment confirmation…";
  $("#m-qris .x").focus({ preventScroll: true });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  scanTimer = setTimeout(() => completeCheckout(order), reducedMotion ? 0 : CONFIG.scanAnimationMs);
}

function completeCheckout(order) {
  const card = $("#m-qris .qris-card");
  card.classList.remove("scanning");
  card.classList.add("complete");
  $("#qris-title").textContent = "Checkout Complete";
  $("#qris-status").textContent = "Send your payment receipt to Pawza on WhatsApp so we can verify your transfer.";
  $("#receipt").innerHTML = `
    <div><span>Order number</span><span>${order.id}</span></div>
    <div><span>Recipient</span><span>${esc(order.customer.name)}</span></div>
    <div><span>Status</span><span>${pendingStatus}</span></div>`;
  $("#btn-wa-confirm").href = waLink(orderMessage(order));
  $("#receipt").hidden = false;
  $("#qris-actions").hidden = false;
  $("#btn-wa-confirm").focus();
  const rect = $("#qr-wrap").getBoundingClientRect();
  window.PawzaBG?.burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
}

function resetQris() {
  pendingOrder = null;
  clearTimeout(scanTimer);
  $("#m-qris .qris-card").classList.remove("scanning", "complete");
}

function orderMessage(o) {
  const lines = o.items.map((i) => `- ${i.qty}x ${i.name} (${rupiah(i.price * i.qty)})`).join("\n");
  return `Hi Pawza! I’ve paid via QRIS. Please verify my payment.\n\nOrder number: ${o.id}\n${lines}\nShipping: ${o.shipping ? rupiah(o.shipping) : "Free"}\nTotal: ${rupiah(o.total)}\n\nName: ${o.customer.name}\nEmail: ${o.customer.email}\nPhone: ${o.customer.phone}\nAddress: ${o.customer.address}${o.customer.note ? `\nDelivery note: ${o.customer.note}` : ""}\n\nI’ll attach my payment receipt in this chat.`;
}

/* ---------- orders history ---------- */
function openOrders() {
  const u = currentUser();
  if (!u) return openAuth("login");
  const mine = load(KEYS.orders, []).filter((o) => o.userId === u.id).reverse();
  $("#orders-list").innerHTML = mine.length ? mine.map((o) => `
    <div class="order">
      <div class="order-top"><b>${esc(o.id)}</b><span class="pill">${o.status === pendingStatus ? pendingStatus : "Demo order (not verified)"}</span></div>
      <small>${new Date(o.paidAt || o.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · ${o.items.reduce((s, i) => s + i.qty, 0)} item(s)</small>
      <div>${o.items.map((i) => `${i.qty}× ${esc(productById(i.id)?.name || i.name)}`).join(", ")}</div>
      <div class="sum-row"><span>Total</span><b>${rupiah(o.total)}</b></div>
      ${o.status === pendingStatus ? `<a class="btn btn-wa" href="${esc(waLink(orderMessage(o)))}" target="_blank" rel="noopener">Send payment proof on WhatsApp</a>` : ""}
    </div>`).join("")
    : `<div class="empty"><span class="e-paw">${PAW_SVG}</span><h4>No orders yet</h4><p>Orders you complete on this device will appear here.</p></div>`;
  openModal("m-orders");
}

/* ---------- contact ---------- */
const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
function setupContact() {
  const hello = "Hi Pawza! I have a question about your pet products.";
  $("#contact-wa").href = waLink(hello);
  $("#wa-float").href = waLink(hello);
  $("#wa-label").textContent = CONFIG.whatsappLabel;
  $("#contact-mail").href = `mailto:${CONFIG.email}?subject=${encodeURIComponent("Question for Pawza")}`;
  $("#mail-label").textContent = CONFIG.email;
}

/* ---------- closing chant ---------- */
let audioCtx = null;
function voice(kind) {
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "triangle";
    if (kind === "meow") {
      o.frequency.setValueAtTime(520, now);
      o.frequency.exponentialRampToValueAtTime(880, now + .18);
      o.frequency.exponentialRampToValueAtTime(420, now + .55);
    } else if (kind === "ouu") {
      o.frequency.setValueAtTime(300, now);
      o.frequency.exponentialRampToValueAtTime(520, now + .35);
      o.frequency.exponentialRampToValueAtTime(380, now + 1.1);
    } else {
      o.type = "sine";
      o.frequency.setValueAtTime(240, now);
      o.frequency.exponentialRampToValueAtTime(140, now + .12);
    }
    const dur = kind === "ouu" ? 1.15 : kind === "meow" ? .6 : .16;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(.18, now + .04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(now); o.stop(now + dur + .05);
  } catch { /* audio is optional */ }
}

function setupChant() {
  const lines = $$("#chant .line");
  const btn = $("#paw-btn");
  let step = 0;
  const label = $("b", btn);
  const set = () => {
    btn.classList.toggle("dog", step === 1);
    label.textContent = step === 2 ? "Again!" : "PAW!";
  };
  const reveal = (i, sound) => {
    lines[i].classList.add("on");
    if (sound) setTimeout(() => voice(i === 0 ? "meow" : "ouu"), 180);
    const r = $(".chant-pet", lines[i]).getBoundingClientRect();
    window.PawzaBG?.burst(r.left + r.width / 2, r.top + r.height / 2);
  };
  btn.addEventListener("click", () => {
    if (step === 2) { lines.forEach((l) => l.classList.remove("on")); step = 0; set(); voice("paw"); return; }
    voice("paw");
    reveal(step, true);
    step += 1;
    set();
  });
  // play the chant once automatically when the closing section comes into view
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting || step !== 0) return;
    io.disconnect();
    await wait(600); if (step !== 0) return;
    reveal(0, false); step = 1; set();
    await wait(1300); if (step !== 1) return;
    reveal(1, false); step = 2; set();
  }, { threshold: .55 });
  io.observe($("#chant"));
}

/* ---------- search autocomplete ---------- */
let searchTimeout = null;
let selectedIndex = -1;
let searchResults = [];

function highlightMatch(text, query) {
  if (!query) return esc(text);
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return esc(text).replace(regex, '<mark>$1</mark>');
}

function showSearchDropdown(query) {
  const dropdown = $("#search-dropdown");
  if (!query || query.length < 1) {
    dropdown.hidden = true;
    return;
  }

  const queryLower = query.toLowerCase();
  searchResults = PRODUCTS.filter(p =>
    p.name.toLowerCase().includes(queryLower) ||
    p.desc.toLowerCase().includes(queryLower)
  ).slice(0, 8);

  if (searchResults.length === 0) {
    dropdown.innerHTML = `<div class="search-empty"><span class="e-paw">${PAW_SVG}</span><p>No products found for "${esc(query)}"</p></div>`;
  } else {
    dropdown.innerHTML = searchResults.map((p, i) => `
      <div class="search-item" data-index="${i}" data-id="${p.id}">
        <div class="search-item-thumb">${photoFor(p)}</div>
        <div class="search-item-info">
          <div class="search-item-name">${highlightMatch(p.name, query)}</div>
          <div class="search-item-meta">
            <span class="search-item-cat ${p.pet}">${p.pet === 'cat' ? 'Cat Corner' : 'Dog Corner'}</span>
            <span class="search-item-price">${rupiah(p.price)}</span>
          </div>
        </div>
      </div>
    `).join('');
  }

  dropdown.hidden = false;
  selectedIndex = -1;
}

function hideSearchDropdown() {
  $("#search-dropdown").hidden = true;
  selectedIndex = -1;
}

function selectSearchItem(index) {
  if (index < 0 || index >= searchResults.length) return;
  const product = searchResults[index];
  hideSearchDropdown();
  $("#search-input").value = product.name;
  renderProducts(product.name);
  const sectionId = product.pet === 'cat' ? '#kucing' : '#anjing';
  const section = $(sectionId);
  if (section) {
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/* ---------- events ---------- */
function bind() {
  const searchInput = $("#search-input");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      clearTimeout(searchTimeout);
      const query = e.target.value.trim();
      searchTimeout = setTimeout(() => {
        showSearchDropdown(query);
        renderProducts(query);
      }, 250);
    });

    searchInput.addEventListener("keydown", (e) => {
      const dropdown = $("#search-dropdown");
      if (dropdown.hidden) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        selectedIndex = Math.min(selectedIndex + 1, searchResults.length - 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        selectedIndex = Math.max(selectedIndex - 1, 0);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (selectedIndex >= 0) {
          selectSearchItem(selectedIndex);
        } else if (searchResults.length > 0) {
          selectSearchItem(0);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        hideSearchDropdown();
      }

      // Update visual selection
      $$(".search-item").forEach((item, i) => {
        item.classList.toggle("selected", i === selectedIndex);
      });
    });

    searchInput.addEventListener("focus", () => {
      const query = searchInput.value.trim();
      if (query.length >= 1) showSearchDropdown(query);
    });
  }

  // Click outside to close dropdown
  document.addEventListener("click", (e) => {
    const searchContainer = $(".search-container");
    if (searchContainer && !searchContainer.contains(e.target)) {
      hideSearchDropdown();
    }
  });

  // Handle search item clicks
  document.addEventListener("click", (e) => {
    const item = e.target.closest(".search-item");
    if (item) {
      const index = parseInt(item.dataset.index);
      selectSearchItem(index);
    }
  });

  document.addEventListener("click", (e) => {
    const t = e.target;
    const add = t.closest("[data-add]"); if (add) return addToCart(add.dataset.add, add);
    const inc = t.closest("[data-inc]"); if (inc) { cart.find((i) => i.id === inc.dataset.inc).qty++; return saveCart(); }
    const dec = t.closest("[data-dec]"); if (dec) { const it = cart.find((i) => i.id === dec.dataset.dec); it.qty--; return saveCart(); }
    const rm = t.closest("[data-rm]"); if (rm) { cart = cart.filter((i) => i.id !== rm.dataset.rm); return saveCart(); }
    if (t.closest("#btn-cart")) return openDrawer();
    if (t.closest("[data-close-drawer]") || t.id === "scrim") return closeDrawer();
    if (t.closest("#btn-checkout")) return startCheckout();
    if (t.closest("#btn-login")) return openAuth("login");
    if (t.closest("#btn-account")) {
      const m = $("#acc-menu"); m.hidden = !m.hidden;
      $("#btn-account").setAttribute("aria-expanded", !m.hidden);
      return;
    }
    const act = t.closest("[data-act]");
    if (act) { $("#acc-menu").hidden = true; return act.dataset.act === "logout" ? logout() : openOrders(); }
    if (!t.closest("#account-area") && $("#acc-menu")) $("#acc-menu").hidden = true;
    const tab = t.closest("[data-tab]"); if (tab) return switchTab(tab.dataset.tab);
    if (t.closest("[data-close]")) { const m = t.closest(".modal"); if (m.id === "m-auth") afterLogin = null; return closeModal(m.id); }
    if (t.classList.contains("modal") && t.id !== "m-qris") { if (t.id === "m-auth") afterLogin = null; return closeModal(t.id); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const open = $$(".modal").filter((m) => !m.hidden).pop();
    if (open) { if (open.id === "m-auth") afterLogin = null; return closeModal(open.id); }
    if ($("#drawer").classList.contains("open")) closeDrawer();
  });
  $("#f-login").addEventListener("submit", onLogin);
  $("#f-register").addEventListener("submit", onRegister);
  $("#f-order").addEventListener("submit", onOrder);
  $("#btn-qris-done").addEventListener("click", submitQris);
  $$("form input, form textarea").forEach((i) => i.addEventListener("input", () => i.classList.remove("bad")));
  window.addEventListener("storage", (e) => { if (e.key === KEYS.cart) { cart = load(KEYS.cart, []); renderCart(); } if (e.key === KEYS.session) renderAccount(); });
}

/* ---------- init ---------- */
function init() {
  $$("[data-paw-logo]").forEach((el) => (el.innerHTML = PAW_SVG));
  $$("[data-mini-paw]").forEach((el) => (el.innerHTML = PAW_SVG));
  $$("[data-ill]").forEach((el) => {
    const bubble = el.querySelector(".bubble");
    el.insertAdjacentHTML("afterbegin", ILL[el.dataset.ill]);
    if (bubble) el.appendChild(bubble);
  });
  $("#year").textContent = new Date().getFullYear();
  renderProducts();
  renderCart();
  renderAccount();
  setupContact();
  setupChant();
  bind();
}
init();
