# M2M RUNBOOK: Nexus Core FinOps & Repairer

## Arsitektur Alur
1. **Pemicu (m2m-finops):** Mengevaluasi `payloadSize`. Jika melanggar aturan margin, `m2m-finops` mencatat insiden ke tabel `cookie_jar_incidents`.
2. **Otomatisasi Repair (m2m-repairer):** Saat ini `m2m-repairer` dipanggil oleh sistem orkestrasi internal menggunakan HMAC signature.
3. **Pencatatan:** `m2m-repairer` melakukan `UPDATE` status pada baris insiden di `cookie_jar_incidents`.

## Secrets Wajib (Supabase Functions)
Pastikan environment variables berikut diset di Supabase:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `INTERNAL_SIGNING_SECRET`
- `NEXUS_GATEWAY2` (untuk LLM Engine)

## Verifikasi Kesehatan
- **Status Insiden:**
    - `REPAIRED`: Berhasil diperbaiki.
    - `FAILED_REPAIR`: Gagal setelah 3x percobaan (MAX_ATTEMPTS).
    - `ALREADY_REPAIRED`: Idempotency check berhasil.
- **Monitoring:** Pantau `cookie_jar_incidents` via Supabase Dashboard. Baris dengan `status` yang terupdate menandakan `m2m-repairer` telah bekerja.
- **Troubleshooting:** Jika terjadi error, periksa log di Supabase Functions untuk memastikan HMAC signature tidak ditolak (403).
