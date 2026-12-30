# onet-backend

Source code API, skema database/migrasi, serta dokumentasi API Contract untuk backend game Onet.

---

## API Contract

### Informasi Umum

- **Base URL**: `http://<HOST>:<PORT>` (contoh: `http://localhost:3000`)
- **Format Data**: `application/json`
- **Autentikasi**: Bearer Token pada header HTTP:
  ```http
  Authorization: Bearer <access_token>
  ```
- **Rate Limiting**: Endpoint `POST /auth/register`, `POST /auth/login`, dan `POST /auth/forgot-password` dibatasi maksimal **10 request per 15 menit** per IP (`429 Too Many Requests`).

### Error Umum

#### 1. Error Autentikasi (`requireAuth`)
Berlaku untuk seluruh endpoint yang membutuhkan Bearer Token:

| Status | Response Body | Keterangan |
| :--- | :--- | :--- |
| `401 Unauthorized` | `{ "error": "missing_token" }` | Header `Authorization` tidak ada atau kosong |
| `401 Unauthorized` | `{ "error": "invalid_or_expired_token" }` | Access token tidak valid atau sudah kedaluwarsa |

#### 2. Error Validasi Input (`400 Bad Request`)
- **Auth Service**:
  ```json
  {
    "error": "validation_error",
    "details": [
      {
        "field": "email",
        "message": "\"email\" must be a valid email"
      }
    ]
  }
  ```
- **Profiles & Leaderboard Service**:
  ```json
  {
    "status": "failed",
    "message": "\"nickname\" is required"
  }
  ```

---

### Ringkasan Endpoint

| Service | Method | Endpoint | Auth | Deskripsi |
| :--- | :--- | :--- | :---: | :--- |
| **Auth** | `POST` | `/auth/verify` | Tidak | Login menggunakan Google ID Token |
| **Auth** | `POST` | `/auth/register` | Tidak | Registrasi akun baru dengan email & password |
| **Auth** | `POST` | `/auth/login` | Tidak | Login dengan email atau nickname & password |
| **Auth** | `POST` | `/auth/forgot-password` | Tidak | Mengirim email reset password |
| **Auth** | `POST` | `/auth/refresh` | Tidak | Memperbarui sesi menggunakan refresh token |
| **Auth** | `POST` | `/auth/logout` | Ya | Logout (menghapus sesi lokal) |
| **Profiles** | `GET` | `/profiles/me` | Ya | Mengambil profil pengguna yang sedang login |
| **Profiles** | `PUT` | `/profiles/me` | Ya | Membuat atau memperbarui profil pengguna |
| **Profiles** | `GET` | `/profiles/nickname-available` | Ya | Mengecek ketersediaan nickname |
| **Profiles** | `DELETE` | `/profiles/me` | Ya | Menghapus akun, profil, dan data leaderboard |
| **Leaderboard** | `GET` | `/leaderboard` | Ya | Mengambil daftar peringkat teratas |
| **Leaderboard** | `GET` | `/leaderboard/me` | Ya | Mengambil skor dan peringkat pengguna sendiri |
| **Leaderboard** | `PUT` | `/leaderboard/me` | Ya | Mengirim/sinkronisasi skor dan level tertinggi |

---

## 1. Auth Service (`/auth`)

### 1.1. Login dengan Google ID Token
`POST /auth/verify`

Memverifikasi Google ID Token ke Supabase Auth dan mengembalikan sesi beserta profil pengguna (jika sudah ada).

- **Auth**: Tidak diperlukan
- **Request Body**:

| Field | Tipe | Wajib | Aturan |
| :--- | :--- | :---: | :--- |
| `provider` | `string` | Ya | Harus bernilai `"google"` |
| `id_token` | `string` | Ya | Minimal 20 karakter |

```json
{
  "provider": "google",
  "id_token": "eyJhbGciOiJSUzI1NiIsImtpZCI6..."
}
```

- **Response `200 OK`**:
```json
{
  "session": {
    "access_token": "eyJhbGciOi...",
    "refresh_token": "v1.MR...",
    "expires_at": 1735689600
  },
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com"
  },
  "has_profile": true,
  "profile": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "nickname": "player_one",
    "total_score": 1500
  }
}
```
> **Catatan**: Jika pengguna belum memiliki profil, `has_profile` bernilai `false` dan `profile` bernilai `null`.

- **Error Responses**:
  - `400 Bad Request` — `{ "error": "validation_error", "details": [...] }`
  - `401 Unauthorized` — `{ "error": "invalid_token" }`

---

### 1.2. Registrasi Akun
`POST /auth/register`

Mendaftarkan akun baru menggunakan email dan password.

- **Auth**: Tidak diperlukan
- **Rate Limit**: 10 request / 15 menit
- **Request Body**:

| Field | Tipe | Wajib | Aturan |
| :--- | :--- | :---: | :--- |
| `email` | `string` | Ya | Format email valid, maksimal 254 karakter |
| `password` | `string` | Ya | Minimal 8 karakter, maksimal 72 karakter |

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

- **Response `201 Created`**:
```json
{
  "needs_email_confirmation": true,
  "session": null,
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com"
  }
}
```
> **Catatan**: Apabila konfirmasi email tidak diaktifkan, `needs_email_confirmation` bernilai `false` dan `session` berisi objek `{ access_token, refresh_token, expires_at }`.

- **Error Responses**:
  - `400 Bad Request` — `{ "error": "validation_error", "details": [...] }`
  - `400 Bad Request` — `{ "error": "weak_password" }`
  - `400 Bad Request` — `{ "error": "register_failed" }`
  - `429 Too Many Requests` — `{ "error": "register_failed" }` atau rate limit terlampaui

---

### 1.3. Login (Email atau Nickname)
`POST /auth/login`

Login menggunakan email atau nickname (case-insensitive) beserta password.

- **Auth**: Tidak diperlukan
- **Rate Limit**: 10 request / 15 menit
- **Request Body**:

| Field | Tipe | Wajib | Aturan |
| :--- | :--- | :---: | :--- |
| `identifier` | `string` | Ya | Email atau nickname (di-trim, 3–254 karakter) |
| `password` | `string` | Ya | Maksimal 72 karakter |

```json
{
  "identifier": "player_one",
  "password": "password123"
}
```

- **Response `200 OK`**:
```json
{
  "session": {
    "access_token": "eyJhbGciOi...",
    "refresh_token": "v1.MR...",
    "expires_at": 1735689600
  },
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com"
  },
  "has_profile": true,
  "profile": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "nickname": "player_one",
    "total_score": 1500
  }
}
```
> **Catatan**: Jika pengguna belum memiliki profil, `has_profile` bernilai `false` dan `profile` bernilai `null`.

- **Error Responses**:
  - `400 Bad Request` — `{ "error": "validation_error", "details": [...] }`
  - `401 Unauthorized` — `{ "error": "invalid_credentials" }`
  - `403 Forbidden` — `{ "error": "email_not_confirmed" }`
  - `429 Too Many Requests` — Rate limit terlampaui

---

### 1.4. Lupa Password
`POST /auth/forgot-password`

Mengirim tautan reset password ke alamat email yang diminta.

- **Auth**: Tidak diperlukan
- **Rate Limit**: 10 request / 15 menit
- **Request Body**:

| Field | Tipe | Wajib | Aturan |
| :--- | :--- | :---: | :--- |
| `email` | `string` | Ya | Format email valid |

```json
{
  "email": "user@example.com"
}
```

- **Response `202 Accepted`**:
```json
{
  "ok": true
}
```
> **Catatan**: Endpoint ini selalu mengembalikan `202 Accepted` baik email terdaftar maupun tidak, untuk mencegah enumerasi akun.

- **Error Responses**:
  - `400 Bad Request` — `{ "error": "validation_error", "details": [...] }`
  - `429 Too Many Requests` — Rate limit terlampaui

---

### 1.5. Refresh Token
`POST /auth/refresh`

Memperbarui access token dan refresh token menggunakan refresh token yang masih valid.

- **Auth**: Tidak diperlukan
- **Request Body**:

| Field | Tipe | Wajib | Aturan |
| :--- | :--- | :---: | :--- |
| `refresh_token` | `string` | Ya | Minimal 10 karakter |

```json
{
  "refresh_token": "v1.MR..."
}
```

- **Response `200 OK`**:
```json
{
  "session": {
    "access_token": "eyJhbGciOi...",
    "refresh_token": "v1.MR...",
    "expires_at": 1735689600
  }
}
```

- **Error Responses**:
  - `400 Bad Request` — `{ "error": "validation_error", "details": [...] }`
  - `401 Unauthorized` — `{ "error": "invalid_refresh_token" }`

---

### 1.6. Logout
`POST /auth/logout`

Menghapus sesi lokal pengguna yang sedang aktif.

- **Auth**: Bearer Token (`Authorization: Bearer <access_token>`)
- **Request Body**: Tidak ada
- **Response `204 No Content`**: Tidak ada response body.
- **Error Responses**:
  - `401 Unauthorized` — `{ "error": "missing_token" }` / `{ "error": "invalid_or_expired_token" }`

---

## 2. Profiles Service (`/profiles`)

Seluruh endpoint di bawah `/profiles` membutuhkan header `Authorization: Bearer <access_token>`.

### 2.1. Ambil Profil Sendiri
`GET /profiles/me`

Mengambil data profil milik pengguna yang sedang login.

- **Auth**: Bearer Token
- **Response `200 OK`**:
```json
{
  "profile": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "nickname": "player_one",
    "avatar_key": "avatar_01"
  }
}
```

- **Error Responses**:
  - `401 Unauthorized` — `{ "error": "missing_token" }` / `{ "error": "invalid_or_expired_token" }`
  - `404 Not Found` — `{ "error": "profile_not_found" }`

---

### 2.2. Buat atau Perbarui Profil (Upsert)
`PUT /profiles/me`

Membuat profil baru jika belum ada, atau memperbarui profil milik pengguna yang sedang login.

- **Auth**: Bearer Token
- **Request Body**:

| Field | Tipe | Wajib | Aturan |
| :--- | :--- | :---: | :--- |
| `nickname` | `string` | Ya | 3–16 karakter, hanya huruf, angka, dan underscore (`^[A-Za-z0-9_]{3,16}$`), unik |
| `avatar_key` | `string \| null` | Tidak | Maksimal 50 karakter, boleh `null` (default: `null`) |

```json
{
  "nickname": "player_one",
  "avatar_key": "avatar_01"
}
```

- **Response `200 OK`**:
```json
{
  "profile": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "nickname": "player_one",
    "avatar_key": "avatar_01"
  }
}
```

- **Error Responses**:
  - `400 Bad Request` — `{ "status": "failed", "message": "..." }`
  - `401 Unauthorized` — `{ "error": "missing_token" }` / `{ "error": "invalid_or_expired_token" }`
  - `409 Conflict` — `{ "error": "nickname_taken" }`

---

### 2.3. Cek Ketersediaan Nickname
`GET /profiles/nickname-available`

Mengecek apakah suatu nickname valid secara format dan belum digunakan oleh pengguna lain (case-insensitive; nickname milik pengguna sendiri dianggap tersedia).

- **Auth**: Bearer Token
- **Query Parameters**:

| Parameter | Tipe | Wajib | Keterangan |
| :--- | :--- | :---: | :--- |
| `name` | `string` | Ya | Nickname yang ingin dicek (`^[A-Za-z0-9_]{3,16}$`) |

Contoh: `GET /profiles/nickname-available?name=player_one`

- **Response `200 OK`**:
  - Jika tersedia:
    ```json
    {
      "available": true
    }
    ```
  - Jika sudah digunakan pengguna lain:
    ```json
    {
      "available": false
    }
    ```
  - Jika format tidak valid:
    ```json
    {
      "available": false,
      "reason": "invalid_format"
    }
    ```

- **Error Responses**:
  - `401 Unauthorized` — `{ "error": "missing_token" }` / `{ "error": "invalid_or_expired_token" }`

---

### 2.4. Hapus Akun & Profil
`DELETE /profiles/me`

Menghapus akun pengguna secara permanen dari Supabase Auth (termasuk penghapusan cascade pada data `profiles` dan `leaderboard`).

- **Auth**: Bearer Token
- **Response `204 No Content`**: Tidak ada response body.
- **Error Responses**:
  - `401 Unauthorized` — `{ "error": "missing_token" }` / `{ "error": "invalid_or_expired_token" }`

---

## 3. Leaderboard Service (`/leaderboard`)

Seluruh endpoint di bawah `/leaderboard` membutuhkan header `Authorization: Bearer <access_token>`.

### 3.1. Daftar Peringkat Teratas
`GET /leaderboard`

Mengambil daftar peringkat pemain dengan skor tertinggi. Diurutkan berdasarkan `total_score` menurun, lalu `updated_at` menaik. Pemain dengan skor yang sama akan memperoleh nilai `rank` yang sama.

- **Auth**: Bearer Token
- **Query Parameters**:

| Parameter | Tipe | Wajib | Keterangan |
| :--- | :--- | :---: | :--- |
| `limit` | `integer` | Tidak | Jumlah maksimum entri yang dikembalikan (`1`–`100`, default: `100`) |

Contoh: `GET /leaderboard?limit=20`

- **Response `200 OK`**:
```json
{
  "items": [
    {
      "rank": 1,
      "nickname": "pro_gamer",
      "score": 4500,
      "is_me": false
    },
    {
      "rank": 2,
      "nickname": "player_one",
      "score": 3200,
      "is_me": true
    }
  ]
}
```
> **Catatan**: Jika suatu entri tidak memiliki `nickname`, nilainya akan diisi `"-"` secara default.

- **Error Responses**:
  - `401 Unauthorized` — `{ "error": "missing_token" }` / `{ "error": "invalid_or_expired_token" }`

---

### 3.2. Peringkat & Skor Sendiri
`GET /leaderboard/me`

Mengambil peringkat, nickname, skor total, dan level tertinggi milik pengguna yang sedang login.

- **Auth**: Bearer Token
- **Response `200 OK`**:
  - Jika pengguna sudah memiliki catatan di leaderboard:
    ```json
    {
      "rank": 2,
      "nickname": "player_one",
      "score": 3200,
      "highest_level": 7
    }
    ```
  - Jika pengguna belum pernah mengirim skor:
    ```json
    {
      "rank": null,
      "nickname": "player_one",
      "score": 0,
      "highest_level": null
    }
    ```

- **Error Responses**:
  - `401 Unauthorized` — `{ "error": "missing_token" }` / `{ "error": "invalid_or_expired_token" }`

---

### 3.3. Kirim / Sinkronisasi Skor Terbaik
`PUT /leaderboard/me`

Menyimpan atau memperbarui skor dan level tertinggi pengguna. Menerapkan aturan merge **ambil nilai tertinggi** (`total_score` dan `highest_level` tidak dapat turun dari nilai yang sudah tersimpan sebelumnya). Pengguna wajib sudah memiliki profil terlebih dahulu.

- **Auth**: Bearer Token
- **Request Body**:

| Field | Tipe | Wajib | Aturan |
| :--- | :--- | :---: | :--- |
| `total_score` | `integer` | Ya | Bilangan bulat, minimal `0` |
| `highest_level` | `integer` | Ya | Bilangan bulat, minimal `1`, maksimal `10` |

```json
{
  "total_score": 3200,
  "highest_level": 7
}
```

- **Response `200 OK`**:
```json
{
  "rank": 2,
  "nickname": "player_one",
  "score": 3200,
  "highest_level": 7
}
```

- **Error Responses**:
  - `400 Bad Request` — `{ "status": "failed", "message": "..." }`
  - `401 Unauthorized` — `{ "error": "missing_token" }` / `{ "error": "invalid_or_expired_token" }`
  - `409 Conflict` — `{ "error": "profile_required" }` (pengguna belum memiliki profil)

Source code API, skema database/migrasi, serta folder /docs untuk menyimpan API Contract (dokumen spesifikasi endpoint) dan ERD (diagram relasi database).

### Format Nama Branch: `<tipe>/<nomor-issue>-<deskripsi-singkat>`
Contoh: `feat/12-match-algorithm, fix/24-timer-freeze, docs/3-api-contract`

### Format Pesan Commit (Conventional Commits): `<tipe>(<area>): <ringkasan perubahan>`
- `feat(gameplay): implement 3-turn pathfinding validation`
- `fix(leaderboard): sort null country codes at bottom`
- `docs(api): add submit score request schema`
- `chore(setup): initialize retrofit client`

### Aturan Pull Request (PR):
- Setiap PR wajib menyertakan kata kunci `Closes #<nomor-issue>` (contoh: `Closes #12`) di kolom deskripsi agar Issue otomatis pindah ke **Done** saat di-merge.
- PR dari Frontend di-review oleh Frontend lainnya; PR dari Backend di-review oleh Backend lainnya.
