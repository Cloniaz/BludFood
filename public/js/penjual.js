import { fetchMenu, createMenu, updateMenu, toggleHabis, deleteMenu } from './api.js';
import { formatRupiah } from './format.js';

let menuList = [];
let sellerSearch = '';
let currentPin = sessionStorage.getItem('bludfood_admin_pin') || '';

// DOM Elements
const sellerSearchInput = document.getElementById('sellerSearchInput');
const sellerTableBody = document.getElementById('sellerTableBody');
const formTitle = document.getElementById('formTitle');
const menuForm = document.getElementById('menuForm');
const editMenuId = document.getElementById('editMenuId');
const inputNama = document.getElementById('inputNama');
const selectKategori = document.getElementById('selectKategori');
const inputHarga = document.getElementById('inputHarga');
const inputDiskon = document.getElementById('inputDiskon');
const checkLaris = document.getElementById('checkLaris');
const uploadDropzone = document.getElementById('uploadDropzone');
const fileFoto = document.getElementById('fileFoto');
const uploadPreview = document.getElementById('uploadPreview');
const uploadPlaceholder = document.getElementById('uploadPlaceholder');
const btnSubmitForm = document.getElementById('btnSubmitForm');
const btnCancelEdit = document.getElementById('btnCancelEdit');

// Pastikan PIN diminta jika diperlukan
function getAdminPin() {
  if (!currentPin) {
    const pin = window.prompt('Masukkan PIN Penjual (Admin PIN):');
    if (pin !== null && pin.trim() !== '') {
      currentPin = pin.trim();
      sessionStorage.setItem('bludfood_admin_pin', currentPin);
    }
  }
  return currentPin;
}

// Render Table Menu
function renderSellerTable() {
  sellerTableBody.innerHTML = '';

  const query = sellerSearch.trim().toLowerCase();
  const filtered = menuList.filter(item => item.nama.toLowerCase().includes(query));

  if (filtered.length === 0) {
    sellerTableBody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; color: #64748b; padding: 30px;">
          Tidak ada data menu.
        </td>
      </tr>
    `;
    return;
  }

  filtered.forEach(item => {
    const tr = document.createElement('tr');

    let badgeInfo = '';
    if (item.laris) {
      badgeInfo += ' <span style="font-size: 11px; color: #2563eb; font-weight: bold;">(Laris)</span>';
    }
    if (item.diskon > 0) {
      badgeInfo += ` <span style="font-size: 11px; color: #e11d48; font-weight: bold;">(-${item.diskon}%)</span>`;
    }

    tr.innerHTML = `
      <td style="font-weight: 600;">${item.nama}${badgeInfo}</td>
      <td>${item.kategori}</td>
      <td>${formatRupiah(item.harga)}</td>
      <td>
        <label class="status-checkbox-label">
          <input type="checkbox" class="status-checkbox" data-id="${item.id}" ${item.habis ? 'checked' : ''}>
          <span>Habis</span>
        </label>
      </td>
      <td style="text-align: center;">
        <div class="table-actions" style="justify-content: center;">
          <button type="button" class="btn-action-edit" data-id="${item.id}">Edit</button>
          <button type="button" class="btn-action-delete" data-id="${item.id}">Hapus</button>
        </div>
      </td>
    `;

    // Toggle Habis Event (langsung tersimpan)
    const chkHabis = tr.querySelector('.status-checkbox');
    chkHabis.addEventListener('change', async (e) => {
      const isChecked = e.target.checked;
      const pin = getAdminPin();
      try {
        const updated = await toggleHabis(item.id, isChecked, pin);
        item.habis = updated.habis;
      } catch (err) {
        alert(err.message);
        e.target.checked = !isChecked; // Revert
        if (err.message.includes('PIN')) {
          sessionStorage.removeItem('bludfood_admin_pin');
          currentPin = '';
        }
      }
    });

    // Edit Button Event
    tr.querySelector('.btn-action-edit').addEventListener('click', () => {
      startEdit(item);
    });

    // Delete Button Event
    tr.querySelector('.btn-action-delete').addEventListener('click', async () => {
      if (confirm(`Yakin ingin menghapus menu "${item.nama}"?`)) {
        const pin = getAdminPin();
        try {
          await deleteMenu(item.id, pin);
          menuList = menuList.filter(m => m.id !== item.id);
          renderSellerTable();
          if (editMenuId.value == item.id) {
            resetForm();
          }
        } catch (err) {
          alert(err.message);
          if (err.message.includes('PIN')) {
            sessionStorage.removeItem('bludfood_admin_pin');
            currentPin = '';
          }
        }
      }
    });

    sellerTableBody.appendChild(tr);
  });
}

// Start Edit Mode
function startEdit(item) {
  editMenuId.value = item.id;
  inputNama.value = item.nama;
  selectKategori.value = item.kategori;
  inputHarga.value = item.harga;
  inputDiskon.value = item.diskon || 0;
  checkLaris.checked = !!item.laris;

  formTitle.textContent = 'Ubah Menu';
  btnSubmitForm.textContent = 'Simpan Perubahan';
  btnCancelEdit.style.display = 'block';

  if (item.foto && item.foto.trim() !== '') {
    uploadPreview.src = item.foto;
    uploadPreview.style.display = 'block';
    uploadPlaceholder.style.display = 'none';
  } else {
    uploadPreview.style.display = 'none';
    uploadPlaceholder.style.display = 'block';
  }

  // Scroll smoothly to form on mobile
  menuForm.scrollIntoView({ behavior: 'smooth' });
}

// Reset Form to Create Mode
function resetForm() {
  menuForm.reset();
  editMenuId.value = '';
  formTitle.textContent = 'Tambah Menu Baru';
  btnSubmitForm.textContent = 'Tambahkan';
  btnCancelEdit.style.display = 'none';
  uploadPreview.style.display = 'none';
  uploadPreview.src = '';
  uploadPlaceholder.style.display = 'block';
  fileFoto.value = '';
}

// Upload Image Dropzone Interaction
uploadDropzone.addEventListener('click', () => {
  fileFoto.click();
});

fileFoto.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    if (file.size > 2 * 1024 * 1024) {
      alert('Ukuran file maksimal 2 MB!');
      fileFoto.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      uploadPreview.src = event.target.result;
      uploadPreview.style.display = 'block';
      uploadPlaceholder.style.display = 'none';
    };
    reader.readAsDataURL(file);
  }
});

// Submit Form Handler (Create or Update)
menuForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const nama = inputNama.value.trim();
  const kategori = selectKategori.value;
  const harga = parseInt(inputHarga.value, 10);
  const diskon = parseInt(inputDiskon.value || '0', 10);
  const laris = checkLaris.checked ? 1 : 0;
  const isEditing = !!editMenuId.value;

  if (!nama) {
    alert('Nama menu wajib diisi.');
    return;
  }
  if (isNaN(harga) || harga <= 0) {
    alert('Harga harus berupa angka lebih dari 0.');
    return;
  }

  const formData = new FormData();
  formData.append('nama', nama);
  formData.append('kategori', kategori);
  formData.append('harga', harga);
  formData.append('diskon', diskon);
  formData.append('laris', laris);

  if (fileFoto.files[0]) {
    formData.append('foto', fileFoto.files[0]);
  }

  const pin = getAdminPin();
  btnSubmitForm.disabled = true;

  try {
    if (isEditing) {
      const updated = await updateMenu(editMenuId.value, formData, pin);
      const index = menuList.findIndex(m => m.id == updated.id);
      if (index !== -1) {
        menuList[index] = updated;
      }
      alert('Menu berhasil diperbarui!');
    } else {
      const created = await createMenu(formData, pin);
      menuList.push(created);
      alert('Menu baru berhasil ditambahkan!');
    }
    resetForm();
    renderSellerTable();
  } catch (err) {
    alert(err.message);
    if (err.message.includes('PIN')) {
      sessionStorage.removeItem('bludfood_admin_pin');
      currentPin = '';
    }
  } finally {
    btnSubmitForm.disabled = false;
  }
});

btnCancelEdit.addEventListener('click', resetForm);

sellerSearchInput.addEventListener('input', (e) => {
  sellerSearch = e.target.value;
  renderSellerTable();
});

// Init
async function init() {
  try {
    menuList = await fetchMenu();
    renderSellerTable();
  } catch (err) {
    console.error(err);
    alert('Gagal memuat data menu: ' + err.message);
  }
}

init();
