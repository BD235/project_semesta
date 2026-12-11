# Todo API

REST API todo sederhana dengan **FastAPI**, **SQLAlchemy 2.0**, dan **SQLite**.

## Fitur

- CRUD todo (`create`, `read`, `update`, `delete`)
- Filter berdasarkan status selesai
- Pencarian teks pada judul/deskripsi
- Pagination (`limit` & `offset`)
- Validasi input dengan Pydantic
- Dokumentasi interaktif otomatis (Swagger UI & ReDoc)
- Test suite dengan pytest

## Struktur project

```text
todo-api/
├── app/
│   ├── main.py            # instance FastAPI, lifespan, /health
│   ├── database.py        # engine, session, dependency get_db
│   ├── models.py          # model ORM Todo
│   ├── schemas.py         # schema Pydantic
│   ├── crud.py            # operasi database
│   └── routers/todos.py   # endpoint /todos
├── tests/
│   ├── conftest.py
│   └── test_todos.py
├── requirements.txt
└── README.md
```

## Setup

```bash
cd ~/projects1/todo-api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Menjalankan

```bash
uvicorn app.main:app --reload
```

- API: <http://127.0.0.1:8000>
- Swagger UI: <http://127.0.0.1:8000/docs>
- ReDoc: <http://127.0.0.1:8000/redoc>

Database `todo.db` dibuat otomatis saat aplikasi pertama kali dijalankan.

Secara default aplikasi memakai `sqlite:///./todo.db`. Untuk mengganti lokasi database:

```bash
DATABASE_URL="sqlite:////path/ke/todo.db" uvicorn app.main:app --reload
```

## Endpoint

| Method | Path | Keterangan |
|---|---|---|
| GET | `/health` | Cek status service |
| GET | `/todos` | List todo (filter, search, pagination) |
| GET | `/todos/{id}` | Detail todo |
| POST | `/todos` | Buat todo baru |
| PATCH | `/todos/{id}` | Update sebagian |
| DELETE | `/todos/{id}` | Hapus todo |

### Query parameter `GET /todos`

| Parameter | Default | Keterangan |
|---|---|---|
| `completed` | – | `true` / `false` |
| `search` | – | Cari di judul & deskripsi (case-insensitive) |
| `limit` | `20` | 1–100 |
| `offset` | `0` | Mulai dari 0 |

## Contoh penggunaan

```bash
# Buat todo
curl -X POST http://127.0.0.1:8000/todos \
  -H 'Content-Type: application/json' \
  -d '{"title": "Belajar FastAPI", "description": "Buat CRUD"}'

# List todo yang belum selesai
curl "http://127.0.0.1:8000/todos?completed=false&limit=10"

# Tandai selesai
curl -X PATCH http://127.0.0.1:8000/todos/1 \
  -H 'Content-Type: application/json' \
  -d '{"completed": true}'

# Hapus
curl -X DELETE http://127.0.0.1:8000/todos/1
```

Contoh response `GET /todos`:

```json
{
  "items": [
    {
      "title": "Belajar FastAPI",
      "description": "Buat CRUD",
      "completed": false,
      "id": 1,
      "created_at": "2026-11-06T04:43:07.846559+00:00",
      "updated_at": "2026-11-06T04:43:07.846567+00:00"
    }
  ],
  "total": 1,
  "limit": 20,
  "offset": 0
}
```

## Menjalankan test

```bash
.venv/bin/python -m pytest -q
```

## Catatan

- Waktu disimpan dalam UTC.
- Belum ada autentikasi dan user; API ini untuk kebutuhan sederhana/latihan.
- Tabel dibuat via `Base.metadata.create_all`. Untuk perubahan skema jangka panjang, pertimbangkan migrasi Alembic.
- SQLite cocok untuk single instance; ganti `DATABASE_URL` ke PostgreSQL bila butuh konkurensi lebih tinggi.
