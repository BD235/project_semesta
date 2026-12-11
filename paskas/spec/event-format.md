# PasKas Language-Neutral Event Log & Sync Format Specification (`v1`)

Dokumen ini mendefinisikan format JSON netral bahasa untuk setiap event dan segmen sinkronisasi PasKas agar dapat dibaca oleh Android (Kotlin), Web Dashboard (JavaScript/TypeScript), maupun iOS di masa depan.

## 1. Envelope Event JSON

Setiap event direpresentasikan sebagai objek JSON dengan skema berikut:

```json
{
  "id": "01935d8a-7c10-7000-8000-010203040506",
  "book_id": "book-personal-default",
  "device_id": "dev-android-a1b2c3",
  "device_seq": 42,
  "hlc": "001764000000000-0001-dev-android-a1b2c3",
  "type": "TxnCreated",
  "entity_id": "txn-01935d8a-7c0f",
  "schema_version": 1,
  "created_at_ms": 1764000000000,
  "payload": {
    "kind": "EXPENSE",
    "occurred_at_ms": 1764000000000,
    "note": "Nasi Padang",
    "source": "AI_TEXT",
    "confidence": 0.98,
    "merchant_key": "nasi_padang",
    "postings": [
      { "account_id": "wallet-bca", "amount_minor": -35000 },
      { "account_id": "cat-makan", "amount_minor": 35000 }
    ]
  }
}
```

## 2. Format Hybrid Logical Clock (`hlc`)

Format string kanonik:
```
<physical_ms_15_zero_padded>-<logical_counter_4_hex_lowercase>-<device_id>
```
Contoh: `001764000000000-0000-dev-01`

Karena `physical_ms` dipad 15 digit dan `logical_counter` dipad 4 digit heksadesimal, pengurutan string biasa (`ASCII / UTF-8 byte order`) sama persis dengan urutan kausal waktu `(physical_ms, logical_counter, device_id)`.

## 3. Skema Payload per Jenis Event

### 3.1 `AccountCreated` / `AccountUpdated`
```json
{
  "kind": "WALLET",
  "wallet_type": "BANK",
  "name": "BCA Utama",
  "parent_id": null,
  "icon": "bank",
  "color": "#0F766E",
  "currency_code": "IDR",
  "opening_balance_minor": 2500000,
  "credit_limit_minor": null,
  "billing_day": null,
  "due_day": null,
  "archived": false
}
```

### 3.2 `TxnCreated` / `TxnEdited`
```json
{
  "kind": "TRANSFER",
  "occurred_at_ms": 1764003600000,
  "note": "Tarik tunai ATM BCA",
  "source": "MANUAL",
  "postings": [
    { "account_id": "wallet-bca", "amount_minor": -500000 },
    { "account_id": "wallet-cash", "amount_minor": 500000 }
  ]
}
```

### 3.3 `TxnVoided` & `TxnRestored`
```json
{
  "reason": "Salah input nominal"
}
```

### 3.4 `BudgetSet`
```json
{
  "account_id": "cat-makan",
  "period": "MONTH",
  "limit_minor": 1500000
}
```

### 3.5 `DebtCreated` & `DebtPaymentRecorded`
```json
{
  "direction": "OWED_TO_ME",
  "person_name": "Budi Santoso",
  "phone": "+6281234567890",
  "principal_minor": 300000,
  "due_at_ms": 1765000000000
}
```

### 3.6 `GoalSet` & `GoalContribution`
```json
{
  "name": "Dana Darurat",
  "target_minor": 30000000,
  "target_date_ms": 1795000000000
}
```

### 3.7 `ModuleToggled`
```json
{
  "module_key": "DEBTS",
  "enabled": true
}
```

## 4. Format File Segmen Terenkripsi (`segment-XXXXXX.enc`)

Setiap file segmen terenkripsi memiliki header biner/JSON sebagai berikut:
- **Magic Bytes (6 byte):** `PASKAS`
- **Version (1 byte):** `0x01`
- **Nonce (12 byte):** Nonce acak AES-256-GCM unik per file
- **Ciphertext + Auth Tag (16 byte):** Payload JSON `{ "book_id": "...", "device_id": "...", "from_seq": 1, "to_seq": 500, "events": [...] }` yang dienkripsi dengan kunci buku 256-bit.
