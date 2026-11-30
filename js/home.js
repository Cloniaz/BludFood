import { CONFIG } from './config.js';
import { fetchMenu } from './api.js';
import { formatRupiah, hitungHargaAkhir, buildWhatsAppMessage } from './format.js';
import { Cart } from './cart.js';

let allMenuItems = [];
let activeCategory = 'Semua';
let searchQuery = '';

// DOM Elements
const brandLogo = document.getElementById('brandLogo');
const brandName = document.getElementById('brandName');
const searchInput = document.getElementById('searchInput');
const categoryTabs = document.getElementById('categoryTabs');
const menuContainer = document.getElementById('menuContainer');
const cartList = document.getElementById('cartList');
const studentNameInput = document.getElementById('studentNameInput');
const nameErrorHint = document.getElementById('nameErrorHint');
const totalAmount = document.getElementById('totalAmount');
const btnOrder = document.getElementById('btnOrder');

// Initialize Brand Config
function initBrand() {
  document.title = `${CONFIG.brandName} - Pesan Makanan Kantin`;
  if (CONFIG.logoPath) {
    brandLogo.src = CONFIG.logoPath;
    brandLogo.alt = CONFIG.brandName;
    brandLogo.style.display = 'block';
    brandName.style.display = 'none'; // Sembunyikan teks nama brand karena logo sudah memuat teks BludFood
  } else {
    brandLogo.style.display = 'none';
    brandName.style.display = 'inline-block';
    brandName.textContent = CONFIG.brandName;
  }
}

// Render Category Tabs
function renderTabs() {
  categoryTabs.innerHTML = '';
  CONFIG.categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tab-btn ${cat === activeCategory ? 'active' : ''}`;
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      activeCategory = cat;
      renderTabs();
      renderMenu();
    });
    categoryTabs.appendChild(btn);
  });
}

// Cart Instance & Render
const cart = new Cart((cartInstance) => {
  renderCart(cartInstance);
});

function renderCart(cartInstance) {
  if (cartInstance.items.length === 0) {
    cartList.innerHTML = '<div class="cart-empty-state">Keranjang masih kosong</div>';
    totalAmount.textContent = formatRupiah(0);
    return;
  }

  cartList.innerHTML = '';
  cartInstance.items.forEach(item => {
    const itemEl = document.createElement('div');
    itemEl.className = 'cart-item';

    // Format kalkulasi: "Rp. 12.000 x 2 = Rp. 24.000"
    const subtotal = item.subtotal;
    const calcText = `${formatRupiah(item.hargaFinal)} x ${item.jumlah} = ${formatRupiah(subtotal)}`;

    itemEl.innerHTML = `
      <div class="cart-item-info">
        <span class="cart-item-name" title="${item.nama}">${item.nama}</span>
        <span class="cart-item-calc">${calcText}</span>
      </div>
      <div class="cart-qty-ctrl">
        <button type="button" class="qty-btn btn-minus" data-id="${item.id}">-</button>
        <span class="qty-number" id="qty-${item.id}">${item.jumlah}</span>
        <button type="button" class="qty-btn btn-plus" data-id="${item.id}">+</button>
      </div>
    `;

    // Event listeners
    itemEl.querySelector('.btn-minus').addEventListener('click', () => {
      cartInstance.updateQty(item.id, -1);
    });

    itemEl.querySelector('.btn-plus').addEventListener('click', () => {
      cartInstance.updateQty(item.id, 1);
    });

    cartList.appendChild(itemEl);
  });

  const total = cartInstance.getTotal();
  totalAmount.textContent = formatRupiah(total);
  totalAmount.classList.remove('bump');
  void totalAmount.offsetWidth; // Trigger reflow for animation
  totalAmount.classList.add('bump');
}

// Render Menu Cards
function renderMenu() {
  menuContainer.innerHTML = '';

  // Filter based on search query
  const query = searchQuery.trim().toLowerCase();
  let filtered = allMenuItems.filter(item => {
    return item.nama.toLowerCase().includes(query);
  });

  if (activeCategory === 'Semua') {
    // Tampilkan dikelompokkan per kategori (Makanan, Minuman, Camilan)
    const subCategories = ['Makanan', 'Minuman', 'Camilan'];
    let hasAny = false;

    subCategories.forEach(cat => {
      const catItems = filtered.filter(item => item.kategori === cat);
      if (catItems.length > 0) {
        hasAny = true;
        const sectionTitle = document.createElement('h2');
        sectionTitle.className = 'section-title';
        sectionTitle.textContent = cat;
        menuContainer.appendChild(sectionTitle);

        const grid = document.createElement('div');
        grid.className = 'menu-grid';
        catItems.forEach(item => {
          grid.appendChild(createMenuCard(item));
        });
        menuContainer.appendChild(grid);
      }
    });

    if (!hasAny) {
      menuContainer.innerHTML = '<div class="cart-empty-state" style="padding: 40px 0;">Tidak ada menu yang sesuai pencarian.</div>';
    }
  } else {
    // Satu kategori terpilih
    const catItems = filtered.filter(item => item.kategori === activeCategory);
    const sectionTitle = document.createElement('h2');
    sectionTitle.className = 'section-title';
    sectionTitle.textContent = activeCategory;
    menuContainer.appendChild(sectionTitle);

    if (catItems.length === 0) {
      const emptyNotice = document.createElement('div');
      emptyNotice.className = 'cart-empty-state';
      emptyNotice.textContent = 'Tidak ada menu di kategori ini.';
      menuContainer.appendChild(emptyNotice);
    } else {
      const grid = document.createElement('div');
      grid.className = 'menu-grid';
      catItems.forEach(item => {
        grid.appendChild(createMenuCard(item));
      });
      menuContainer.appendChild(grid);
    }
  }
}

function createMenuCard(item) {
  const card = document.createElement('div');
  card.className = `menu-card ${item.habis ? 'is-habis' : ''}`;

  const finalPrice = hitungHargaAkhir(item.harga, item.diskon);

  // Badge logic
  let badgeHtml = '';
  if (item.diskon > 0) {
    badgeHtml += `<span class="badge-discount">${item.diskon}% Off</span>`;
  }
  if (item.laris) {
    badgeHtml += `<span class="badge-laris">Paling Laris!</span>`;
  }

  // Media logic
  let mediaHtml = '';
  if (item.foto && item.foto.trim() !== '') {
    mediaHtml = `<img src="${item.foto}" alt="${item.nama}" onerror="this.onerror=null; this.src='${CONFIG.placeholderPath}'">`;
  } else {
    mediaHtml = `<img src="${CONFIG.placeholderPath}" alt="Placeholder" class="card-placeholder-svg">`;
  }

  // Price formatting
  let priceHtml = `<span class="card-price">${formatRupiah(finalPrice)}</span>`;
  if (item.diskon > 0) {
    priceHtml += `<span class="card-price-original">${formatRupiah(item.harga)}</span>`;
  }

  card.innerHTML = `
    ${badgeHtml}
    <div class="card-media">
      ${mediaHtml}
    </div>
    <div class="card-body">
      <h3 class="card-nama" title="${item.nama}">${item.nama}</h3>
      <div class="card-price-row">
        ${priceHtml}
      </div>
      <button type="button" class="btn-primary btn-add-cart" ${item.habis ? 'disabled' : ''}>
        + Tambah
      </button>
    </div>
  `;

  const btnAdd = card.querySelector('.btn-add-cart');
  if (!item.habis) {
    btnAdd.addEventListener('click', () => {
      cart.addItem(item);
    });
  }

  return card;
}

// Order via WhatsApp
function handleOrder() {
  const studentName = studentNameInput.value.trim();
  if (!studentName) {
    nameErrorHint.style.display = 'block';
    studentNameInput.focus();
    return;
  }
  nameErrorHint.style.display = 'none';

  if (cart.items.length === 0) {
    alert('Keranjang belanja Anda masih kosong!');
    return;
  }

  const message = buildWhatsAppMessage(studentName, cart.items, cart.getTotal());
  const encoded = encodeURIComponent(message);
  const waUrl = `https://wa.me/${CONFIG.waNumber}?text=${encoded}`;

  window.open(waUrl, '_blank');
}

// Event Listeners
searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderMenu();
});

studentNameInput.addEventListener('input', () => {
  if (studentNameInput.value.trim()) {
    nameErrorHint.style.display = 'none';
  }
});

btnOrder.addEventListener('click', handleOrder);

// Load Data
async function init() {
  initBrand();
  renderTabs();
  try {
    allMenuItems = await fetchMenu();
    cart.syncWithMenu(allMenuItems);
    renderCart(cart);
    renderMenu();
  } catch (err) {
    console.error(err);
    menuContainer.innerHTML = `<div class="cart-empty-state" style="color: #dc2626;">Gagal memuat menu: ${err.message}</div>`;
  }
}

init();
