# GymBegin

GymBegin adalah aplikasi manajemen gym full-stack untuk melacak rutinitas latihan, mencatat nutrisi, dan menyusun custom workout planner secara mandiri (termasuk jadwal dari Personal Trainer).

## Tech Stack

### Frontend
- **Framework**: React (Vite)
- **Styling**: Tailwind CSS (Custom Dark Theme)
- **Routing**: React Router DOM
- **HTTP Client**: Axios
- **Icons**: Lucide React

### Backend
- **Framework**: Go (Fiber)
- **Authentication**: JWT (golang-jwt/jwt/v5)
- **Database**: PostgreSQL (pgx/v5)
- **Environment**: Godotenv
- **Utilities**: UUID (google/uuid)

### Database
- **System**: PostgreSQL
- **Migration**: Go 1.25.0

## Fitur Utama

- **Register/Login**: Autentikasi pengguna dengan JWT
- **Manajemen Profil**: Pengaturan profil pengguna
- **Workout Tracking**: Melacak rutinitas latihan harian
- **Log Nutrisi**: Mencatat asupan nutrisi
- **Custom Workout Routine Builder**: Membuat dan mengelola rencana latihan kustom

## Prasyarat Sistem

- **Go**: Go 1.25.0 atau yang lebih baru
- **Node.js**: Node.js 20.x atau yang lebih baru
- **PostgreSQL**: PostgreSQL 14.x atau yang lebih baru
- **Docker** (opsional): Untuk deployment yang lebih mudah

## Panduan Instalasi (Step-by-Step)

### 1. Clone Repository

```bash
cd /path/to/your/projects
git clone https://github.com/yourusername/gymbegin.git
cd gymbegin
```

### 2. Setup Backend

```bash
cd backend
# Buat .env dari contoh
create .env file based on .env.example
# Instal dependency
go mod tidy
# Jalankan server (default port 3000)
go run ./cmd/server
```

### 3. Setup Frontend

```bash
cd ../frontend
# Instal dependency
npm install
# Jalankan dev server (default port 5173)
npm run dev
```

### 4. Setup Database (Opsional - Menggunakan Docker)

```bash
# Jika menggunakan Docker (opsional), jalankan:
docker-compose up -d
```

## Struktur Direktori

```
gym-app/
├── backend/
│   ├── cmd/           # Aplikasi CLI server
│   │   └── server/     # Server utama
│   ├── db/            # Dukungan database
│   │   ├── migrations/ # Migrasi schema
│   │   └── queries/    # Query yang sudah dibuat sebelumnya
│   ├── internal/      # Implementasi handler
│   │   ├── auth/       # Handler autentikasi dan utilitas
│   │   ├── config/     # Konfigurasi aplikasi
│   │   ├── database/   # Repository database
│   │   └── http/       # Handler HTTP
│   ├── tmp/           # Direktori sementara
│   ├── .air.toml     # Air live reload
│   ├── .env          # File lingkungan (contoh)
│   ├── .env.example   # Contoh file lingkungan
│   ├── .golangci.yml  # Konfigurasi linter
│   ├── go.mod         # Dependensi Go
│   ├── go.sum         # Dependensi Go yang dikunci
│   ├── api-tests.http # Postman-style HTTP tests
│   └── test_api.ps1   # Skrip pengujian PowerShell
├── frontend/
│   ├── src/
│   │   ├── assets/      # Aset statis
│   │   ├── components/  # Komponen UI
│   │   │   └── shared/   # Komponen bersama
│   │   ├── context/     # Konteks React (Auth)
│   │   ├── features/    # Halaman utama
│   │   │   ├── auth/        # Halaman autentikasi
│   │   │   ├── dashboard/   # Halaman dashboard
│   │   │   ├── exercises/   # Halaman exercise
│   │   │   ├── nutrition/   # Halaman nutrisi
│   │   │   ├── profile/     # Halaman profil
│   │   │   ├── routines/    # Halaman dan detail routines
│   │   │   └── schedule/    # Halaman jadwal dan riwayat
│   │   ├── lib/         # Library utama
│   │   └── placeholders.tsx # Placeholder untuk fitur yang belum diimplementasikan
│   ├── dist/            # Hasil build
│   ├── node_modules/    # Node.js dependencies
│   ├── public/          # Aset publik
│   ├── .eslintrc.json   # Konfigurasi ESLint
│   ├── .env.example     # Contoh file lingkungan frontend
│   ├── .gitignore      # Aturan gitignore
│   ├── .oxlintrc.json   # Konfigurasi Oxlint
│   ├── .prettierrc     # Konfigurasi Prettier
│   ├── index.html      # Template HTML
│   ├── package.json    # Dependensi frontend
│   ├── package-lock.json # Dependensi frontend yang dikunci
│   ├── postcss.config.js # Konfigurasi PostCSS
│   ├── README.md       # README frontend (saat ini)
│   ├── tailwind.config.js # Konfigurasi Tailwind CSS
│   ├── tsconfig.app.json # Konfigurasi TypeScript aplikasi
│   ├── tsconfig.json    # Konfigurasi TypeScript utama
│   ├── tsconfig.node.json # Konfigurasi TypeScript untuk Node
│   └── vite.config.ts   # Konfigurasi Vite
├── .env.example         # Contoh file lingkungan root
├── .gitignore          # Aturan gitignore
├── docker-compose.yml  # Kontainer Docker Compose
├── docs/              # Dokumentasi produk dan arsitektur
├── package-lock.json   # Dependensi root (jika ada)
└── README.md          # README ini (untuk diperbarui)
```