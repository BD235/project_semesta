# project_semesta

Monorepo berisi kumpulan project lokal yang dikonsolidasikan ke dalam satu repository GitHub.

## Daftar Project

| Folder | Sumber Asli (Lokal) | Deskripsi Singkat |
| :--- | :--- | :--- |
| [`sakuguard/`](./sakuguard) | `~/projects/sakuguard` | Aplikasi web & konfigurasi Supabase |
| [`project_pentesting/`](./project_pentesting) | `~/project_pentesting` | Platform pentesting / Sipindai |
| [`pentesting-v1/`](./pentesting-v1) | `~/projects/pentesting-v1` | Scanner MVP berbasis Celery, Nuclei, dan ZAP |
| [`pulseai/`](./pulseai) | `~/pulseai` | Aplikasi SvelteKit + Drizzle ORM |
| [`todo-api/`](./todo-api) | `~/projects1/todo-api` | REST API Todo berbasis Python |
| [`kopi-nusantara-roastery/`](./kopi-nusantara-roastery) | `~/kopi-nusantara-roastery` | Website Astro + Svelte untuk roastery |
| [`folioblox/`](./folioblox) | `~/projects_semesta/folioblox` | Website portofolio berbasis Astro |
| [`sidebar-studio/`](./sidebar-studio) | `~/projects_semesta/sidebar-studio` | Aplikasi web berbasis Vite |
| [`wellora/`](./wellora) | `~/projects_semesta/wellora` | Landing page / aplikasi web berbasis Vite |

## Catatan Keamanan & Konfigurasi

- Seluruh file rahasia (`.env`, `.env.local`, `.dev.vars`, `*.pem`, `*.key`, dan `supabase/.temp/`) dikecualikan dari repository ini.
- Gunakan file template seperti `.env.example` atau `.dev.vars.example` di masing-masing subfolder jika tersedia.
- Dependency (`node_modules/`, `.venv/`), hasil build (`dist/`, `build/`), cache, dan database lokal (`*.db`) tidak disertakan.
