// 1. Konfigurasi Koneksi Supabase
const SUPABASE_URL = 'https://dcttlnthkrmgpfnzqnmq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_sLBTJOico3Oxf-H63ig63Q_UR-TPahz';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Variabel global untuk menyimpan data sementara
let daftarProduk = [];
let daftarPelanggan = [];

// 2. Fungsi Navigasi Tab Menu
function bukaTab(namaTab) {
    document.querySelectorAll('.tab-content').forEach(el => el.style.display = 'none');
    document.getElementById(namaTab).style.display = 'block';
}

// 3. Fungsi Logout
function logout() {
    window.location.href = 'index.html';
}

// ==========================================
// FITUR 1: KELOLA PRODUK (CRUD)
// ==========================================
async function muatProduk() {
    const { data, error } = await db.from('produk').select('*').order('id', { ascending: false });
    if (error) return console.error(error);
    
    daftarProduk = data;
    const tbody = document.getElementById('tabel-produk');
    const selectProduk = document.getElementById('trx-produk');
    
    tbody.innerHTML = '';
    selectProduk.innerHTML = '<option value="">-- Pilih Produk --</option>';

    data.forEach(item => {
        tbody.innerHTML += `
            <tr>
                <td>${item.nama_produk}</td>
                <td>${item.kategori || '-'}</td>
                <td>Rp ${Number(item.harga).toLocaleString('id-ID')}</td>
                <td>${item.stok}</td>
                <td>
                    <button class="btn-edit" onclick="editProduk(${item.id}, '${item.nama_produk}', '${item.kategori}', ${item.harga}, ${item.stok})">Edit</button>
                    <button class="btn-hapus" onclick="hapusProduk(${item.id})">Hapus</button>
                </td>
            </tr>
        `;
        if (item.stok > 0) {
            selectProduk.innerHTML += `<option value="${item.id}" data-harga="${item.harga}" data-nama="${item.nama_produk}" data-stok="${item.stok}">${item.nama_produk} (Stok: ${item.stok})</option>`;
        }
    });
    document.getElementById('total-produk-dash').innerText = data.length;
}

async function simpanProduk(e) {
    e.preventDefault();
    const id = document.getElementById('produk-id').value;
    const nama_produk = document.getElementById('produk-nama').value;
    const kategori = document.getElementById('produk-kategori').value;
    const harga = document.getElementById('produk-harga').value;
    const stok = document.getElementById('produk-stok').value;

    if (id) {
        await db.from('produk').update({ nama_produk, kategori, harga, stok }).eq('id', id);
    } else {
        await db.from('produk').insert([{ nama_produk, kategori, harga, stok }]);
    }

    document.getElementById('form-produk').reset();
    document.getElementById('produk-id').value = '';
    muatProduk();
    alert('Data produk berhasil disimpan!');
}

function editProduk(id, nama, kategori, harga, stok) {
    document.getElementById('produk-id').value = id;
    document.getElementById('produk-nama').value = nama;
    document.getElementById('produk-kategori').value = kategori;
    document.getElementById('produk-harga').value = harga;
    document.getElementById('produk-stok').value = stok;
}

async function hapusProduk(id) {
    if (confirm('Yakin ingin menghapus produk ini?')) {
        await db.from('produk').delete().eq('id', id);
        muatProduk();
    }
}

// ==========================================
// FITUR 2: KELOLA PELANGGAN (CRUD)
// ==========================================
async function muatPelanggan() {
    const { data, error } = await db.from('pelanggan').select('*').order('id', { ascending: false });
    if (error) return console.error(error);

    daftarPelanggan = data;
    const tbody = document.getElementById('tabel-pelanggan');
    const selectPelanggan = document.getElementById('trx-pelanggan');

    tbody.innerHTML = '';
    selectPelanggan.innerHTML = '<option value="">-- Pilih Pelanggan --</option>';

    data.forEach(item => {
        tbody.innerHTML += `
            <tr>
                <td>${item.nama_pelanggan}</td>
                <td>${item.no_hp || '-'}</td>
                <td>${item.alamat || '-'}</td>
                <td>
                    <button class="btn-hapus" onclick="hapusPelanggan(${item.id})">Hapus</button>
                </td>
            </tr>
        `;
        selectPelanggan.innerHTML += `<option value="${item.nama_pelanggan}">${item.nama_pelanggan}</option>`;
    });
    document.getElementById('total-pelanggan-dash').innerText = data.length;
}

async function simpanPelanggan(e) {
    e.preventDefault();
    const nama_pelanggan = document.getElementById('pelanggan-nama').value;
    const no_hp = document.getElementById('pelanggan-hp').value;
    const alamat = document.getElementById('pelanggan-alamat').value;

    await db.from('pelanggan').insert([{ nama_pelanggan, no_hp, alamat }]);
    document.getElementById('form-pelanggan').reset();
    muatPelanggan();
    alert('Data pelanggan berhasil ditambahkan!');
}

async function hapusPelanggan(id) {
    if (confirm('Hapus data pelanggan ini?')) {
        await db.from('pelanggan').delete().eq('id', id);
        muatPelanggan();
    }
}

// ==========================================
// FITUR 3: TRANSAKSI & POTONG STOK OTOMATIS
// ==========================================
function hitungTotal() {
    const select = document.getElementById('trx-produk');
    const selectedOption = select.options[select.selectedIndex];
    const harga = selectedOption ? Number(selectedOption.getAttribute('data-harga')) : 0;
    const jumlah = Number(document.getElementById('trx-jumlah').value) || 0;
    
    document.getElementById('trx-total').value = harga * jumlah;
}

async function simpanTransaksi(e) {
    e.preventDefault();
    const nama_pelanggan = document.getElementById('trx-pelanggan').value;
    const select = document.getElementById('trx-produk');
    const selectedOption = select.options[select.selectedIndex];
    
    const idProduk = selectedOption.value;
    const nama_produk = selectedOption.getAttribute('data-nama');
    const stokSekarang = Number(selectedOption.getAttribute('data-stok'));
    const jumlah = Number(document.getElementById('trx-jumlah').value);
    const total_harga = Number(document.getElementById('trx-total').value);

    if (jumlah > stokSekarang) {
        return alert('Stok tidak mencukupi! Sisa stok: ' + stokSekarang);
    }

    // 1. Simpan ke tabel transaksi
    const { error } = await db.from('transaksi').insert([{
        nama_pelanggan,
        nama_produk,
        jumlah,
        total_harga
    }]);

    if (error) return alert('Gagal menyimpan transaksi!');

    // 2. Kurangi stok di tabel produk
    const sisaStok = stokSekarang - jumlah;
    await db.from('produk').update({ stok: sisaStok }).eq('id', idProduk);

    document.getElementById('form-transaksi').reset();
    alert('Transaksi berhasil! Stok produk otomatis berkurang.');
    
    // Muat ulang semua data
    muatProduk();
    muatLaporan();
}

// ==========================================
// FITUR 4: LAPORAN PENJUALAN
// ==========================================
async function muatLaporan() {
    const { data, error } = await db.from('transaksi').select('*').order('id', { ascending: false });
    if (error) return console.error(error);

    const tbody = document.getElementById('tabel-laporan');
    tbody.innerHTML = '';
    let totalPendapatan = 0;

    data.forEach(item => {
        totalPendapatan += Number(item.total_harga);
        tbody.innerHTML += `
            <tr>
                <td>${item.tanggal}</td>
                <td>${item.nama_pelanggan}</td>
                <td>${item.nama_produk}</td>
                <td>${item.jumlah}</td>
                <td>Rp ${Number(item.total_harga).toLocaleString('id-ID')}</td>
            </tr>
        `;
    });

    document.getElementById('total-omzet').innerText = 'Rp ' + totalPendapatan.toLocaleString('id-ID');
    document.getElementById('total-omzet-dash').innerText = 'Rp ' + totalPendapatan.toLocaleString('id-ID');
    document.getElementById('total-trx-dash').innerText = data.length;
}

// Jalankan otomatis saat halaman dashboard dibuka
window.onload = function() {
    if (document.getElementById('tabel-produk')) {
        muatProduk();
        muatPelanggan();
        muatLaporan();
    }
};
