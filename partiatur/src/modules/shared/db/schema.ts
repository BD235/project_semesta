import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/**
 * 1. TABEL PARTITUR (scores)
 * Menyimpan metadata partitur katalog, status terbit, dan kunci objek R2.
 */
export const scores = sqliteTable('scores', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull(),
  title: text('title').notNull(),
  titleNormalized: text('title_normalized').notNull(),
  composer: text('composer').notNull(),
  composerNormalized: text('composer_normalized').notNull(),
  arranger: text('arranger'),
  liturgicalSeason: text('liturgical_season').notNull(), // adven, natal, prapaskah, pekan_suci, paskah, biasa
  songCategory: text('song_category').notNull(),         // pembuka, mazmur, bait_pengantar, persembahan, komuni, penutup
  notationFormat: text('notation_format').notNull(),     // not_angka, not_balok, satb, unisono
  keySignature: text('key_signature').notNull(),         // C, G, F, Bes, dll
  pageCount: integer('page_count').notNull().default(1),
  description: text('description'),
  price: integer('price').notNull().default(0),          // 0 = gratis; nominal IDR bulat
  isFree: integer('is_free', { mode: 'boolean' }).notNull().default(false),
  status: text('status').notNull().default('draft'),     // draft, published, archived
  
  // Referensi Objek R2
  coverImagePath: text('cover_image_path'),               // R2 publik: cover / halaman 1 jernih
  previewLockedImagePath: text('preview_locked_image_path'), // R2 publik: teaser destruktif di-blur
  masterPdfPath: text('master_pdf_path').notNull(),       // R2 privat: master PDF asli
  
  // Kepatuhan Hak Cipta & Lisensi
  copyrightNotice: text('copyright_notice').notNull(),
  licenseTerms: text('license_terms').notNull(),
  
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex('scores_slug_idx').on(table.slug),
  index('scores_filter_idx').on(table.status, table.liturgicalSeason, table.songCategory, table.notationFormat),
  index('scores_search_title_idx').on(table.titleNormalized),
  index('scores_search_composer_idx').on(table.composerNormalized),
]);

/**
 * 2. TABEL PESANAN (orders)
 * Transaksi pembelian partitur via QRIS tanpa akun.
 */
export const orders = sqliteTable('orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderCode: text('order_code').notNull(),               // Format: LN-AAMMDD-XXXX
  scoreId: integer('score_id').notNull().references(() => scores.id),
  customerEmail: text('customer_email').notNull(),
  customerWhatsapp: text('customer_whatsapp'),
  grossAmount: integer('gross_amount').notNull(),        // Server-determined
  paymentStatus: text('payment_status').notNull().default('pending'), // pending, paid, expired, failed, refunded
  paymentMethod: text('payment_method').default('qris'),
  paymentProvider: text('payment_provider').default('midtrans'),
  
  providerTransactionId: text('provider_transaction_id'),
  qrisPayload: text('qris_payload'),                     // QR string / URL
  expiresAt: text('expires_at').notNull(),               // 15 menit
  paidAt: text('paid_at'),
  refundedAt: text('refunded_at'),
  
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex('orders_code_idx').on(table.orderCode),
  index('orders_status_lookup_idx').on(table.customerEmail, table.scoreId, table.paymentStatus),
  index('orders_created_time_idx').on(table.createdAt),
]);

/**
 * 3. TABEL HAK UNDUH (download_entitlements)
 * Token berumur panjang (hash SHA-256) pembeli terverifikasi.
 */
export const downloadEntitlements = sqliteTable('download_entitlements', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderId: integer('order_id').notNull().references(() => orders.id),
  tokenHash: text('token_hash').notNull(),               // SHA-256 dari token acak 128-bit
  maxDownloads: integer('max_downloads').notNull().default(5),
  downloadCount: integer('download_count').notNull().default(0),
  expiresAt: text('expires_at').notNull(),               // 7 hari sejak terbit
  isRevoked: integer('is_revoked', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex('entitlements_token_hash_idx').on(table.tokenHash),
  index('entitlements_order_lookup_idx').on(table.orderId),
]);

/**
 * 4. TABEL LOG UNDUHAN (download_logs)
 * Mencatat akses master PDF untuk audit dan penegakan kuota.
 */
export const downloadLogs = sqliteTable('download_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  entitlementId: integer('entitlement_id').notNull().references(() => downloadEntitlements.id),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  downloadedAt: text('downloaded_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index('download_logs_entitlement_idx').on(table.entitlementId),
]);

/**
 * 5. TABEL IDEMPOTENSI WEBHOOK (webhook_events)
 * Mencegah duplikasi pemrosesan webhook dari vendor pembayaran.
 */
export const webhookEvents = sqliteTable('webhook_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  provider: text('provider').notNull(),                  // midtrans
  eventId: text('event_id').notNull(),                   // transaction_id vendor
  orderCode: text('order_code').notNull(),
  eventType: text('event_type').notNull(),
  rawPayload: text('raw_payload').notNull(),
  isProcessed: integer('is_processed', { mode: 'boolean' }).notNull().default(true),
  processedAt: text('processed_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex('webhook_events_provider_event_idx').on(table.provider, table.eventId),
  index('webhook_events_order_idx').on(table.orderCode),
]);

/**
 * 6. TABEL PERMINTAAN JASA NOTASI (transcription_requests)
 * Permohonan jasa transkripsi, aransemen, dan iringan.
 */
export const transcriptionRequests = sqliteTable('transcription_requests', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  requestCode: text('request_code').notNull(),           // SRV-AAMMDD-XXXX
  serviceType: text('service_type').notNull(),           // transkripsi, aransemen_satb, iringan_organ
  clientName: text('client_name').notNull(),
  clientWhatsapp: text('client_whatsapp').notNull(),
  notes: text('notes'),
  attachmentPaths: text('attachment_paths'),             // JSON array string kunci berkas R2 permanen
  status: text('status').notNull().default('review'),    // review, quoted, dp_paid, in_progress, paid_full, completed, cancelled
  
  quotedAmount: integer('quoted_amount'),
  estimatedDays: integer('estimated_days'),
  adminNotes: text('admin_notes'),
  resultFilePath: text('result_file_path'),              // R2 privat untuk hasil jadi
  resultTokenHash: text('result_token_hash'),            // Hash token unduh hasil jasa
  
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex('services_code_idx').on(table.requestCode),
  index('services_status_idx').on(table.status),
]);

/**
 * 7. TABEL OUTBOX EMAIL (email_outbox)
 * Antrean email transaksional untuk memastikan resiliensi pengiriman.
 */
export const emailOutbox = sqliteTable('email_outbox', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  recipientEmail: text('recipient_email').notNull(),
  subject: text('subject').notNull(),
  htmlBody: text('html_body').notNull(),
  status: text('status').notNull().default('pending'),   // pending, sent, failed
  retryCount: integer('retry_count').notNull().default(0),
  lastError: text('last_error'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  sentAt: text('sent_at'),
}, (table) => [
  index('email_outbox_status_idx').on(table.status),
]);

/**
 * 8. TABEL AUDIT LOG ADMIN (admin_audit_logs)
 * Rekam jejak seluruh aksi sensitif di panel admin.
 */
export const adminAuditLogs = sqliteTable('admin_audit_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  adminEmail: text('admin_email').notNull(),
  action: text('action').notNull(),
  targetResource: text('target_resource').notNull(),
  details: text('details'),
  ipAddress: text('ip_address'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index('audit_logs_action_idx').on(table.action),
  index('audit_logs_created_idx').on(table.createdAt),
]);

/**
 * 9. TABEL PENGGUNA (users)
 * Menyimpan akun pengguna untuk login, profil koor/paroki, dan relasi riwayat transaksi.
 * Sinkron dengan skema Supabase (public.users).
 */
export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  supabaseUid: text('supabase_uid'),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  fullName: text('full_name').notNull(),
  roleTitle: text('role_title').notNull().default('Pencari Partitur'),
  parishName: text('parish_name'),
  whatsapp: text('whatsapp'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex('users_email_idx').on(table.email),
]);

/**
 * 10. TABEL NOTIFIKASI PENGGUNA (user_notifications)
 * Menyimpan notifikasi masuk spesifik berdasarkan pengguna yang login.
 * Sinkron dengan skema Supabase (public.user_notifications).
 */
export const userNotifications = sqliteTable('user_notifications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userEmail: text('user_email').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  linkUrl: text('link_url').notNull().default('/pesanan/pulihkan'),
  isRead: integer('is_read', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index('user_notifications_email_idx').on(table.userEmail, table.isRead),
]);

// Tipe inferensi TypeScript
export type Score = typeof scores.$inferSelect;
export type NewScore = typeof scores.$inferInsert;
export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type DownloadEntitlement = typeof downloadEntitlements.$inferSelect;
export type NewDownloadEntitlement = typeof downloadEntitlements.$inferInsert;
export type TranscriptionRequest = typeof transcriptionRequests.$inferSelect;
export type NewTranscriptionRequest = typeof transcriptionRequests.$inferInsert;
export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type EmailOutboxItem = typeof emailOutbox.$inferSelect;
export type AdminAuditLog = typeof adminAuditLogs.$inferSelect;
export type UserAccount = typeof users.$inferSelect;
export type NewUserAccount = typeof users.$inferInsert;
export type UserNotificationItem = typeof userNotifications.$inferSelect;
