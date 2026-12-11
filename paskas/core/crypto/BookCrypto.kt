package id.paskas.core.crypto

import java.nio.ByteBuffer
import java.nio.charset.StandardCharsets
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * Bagian 5.6: Enkripsi Segment & Snapshot menggunakan AEAD AES-256-GCM
 * dengan Kunci Buku 256-bit, Nonce unik 12-byte per file, dan Kode Pemulihan 12 kata.
 */
object BookCrypto {
    private val MAGIC = "PASKAS".toByteArray(StandardCharsets.US_ASCII)
    private const val VERSION: Byte = 0x01
    private const val NONCE_BYTES = 12
    private const val GCM_TAG_BITS = 128
    private val secureRandom = SecureRandom()

    private val WORDLIST = listOf(
        "aman", "arus", "aset", "awal", "baca", "bagi", "baku", "bank",
        "baru", "bata", "bayar", "bebas", "beli", "unai", "bina", "bunga",
        "cair", "catat", "cepat", "cicil", "cuan", "dana", "dari", "data",
        "daya", "depo", "desa", "dompet", "emas", "esok", "fakta", "fokus",
        "gaji", "ganti", "garis", "gerak", "giro", "guna", "harga", "hari",
        "hasil", "hemat", "hitung", "hukum", "ikut", "imbang", "inti", "izin",
        "jaga", "jalan", "jamin", "janji", "jasa", "jelas", "jujur", "jumlah",
        "kabar", "kunci", "kasir", "kaya", "kecil", "kelas", "kerja", "kirim"
    )

    fun generateBookKey(): ByteArray {
        val key = ByteArray(32)
        secureRandom.nextBytes(key)
        return key
    }

    fun encryptSegment(plaintextJson: String, bookKey: ByteArray, associatedData: String = ""): ByteArray {
        require(bookKey.size == 32) { "Kunci buku wajib 256-bit (32 byte)" }
        val nonce = ByteArray(NONCE_BYTES)
        secureRandom.nextBytes(nonce)

        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        val keySpec = SecretKeySpec(bookKey, "AES")
        cipher.init(Cipher.ENCRYPT_MODE, keySpec, GCMParameterSpec(GCM_TAG_BITS, nonce))
        if (associatedData.isNotEmpty()) {
            cipher.updateAAD(associatedData.toByteArray(StandardCharsets.UTF_8))
        }
        val ciphertext = cipher.doFinal(plaintextJson.toByteArray(StandardCharsets.UTF_8))

        val buffer = ByteBuffer.allocate(MAGIC.size + 1 + NONCE_BYTES + ciphertext.size)
        buffer.put(MAGIC)
        buffer.put(VERSION)
        buffer.put(nonce)
        buffer.put(ciphertext)
        return buffer.array()
    }

    fun decryptSegment(encryptedBytes: ByteArray, bookKey: ByteArray, associatedData: String = ""): String {
        require(bookKey.size == 32) { "Kunci buku wajib 256-bit (32 byte)" }
        val headerSize = MAGIC.size + 1 + NONCE_BYTES
        require(encryptedBytes.size > headerSize + 16) { "File segmen terenkripsi rusak atau terlalu pendek" }

        for (i in MAGIC.indices) {
            require(encryptedBytes[i] == MAGIC[i]) { "Header magic PASKAS tidak cocok" }
        }
        require(encryptedBytes[MAGIC.size] == VERSION) { "Versi enkripsi tidak didukung" }

        val nonce = encryptedBytes.copyOfRange(MAGIC.size + 1, headerSize)
        val ciphertext = encryptedBytes.copyOfRange(headerSize, encryptedBytes.size)

        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        val keySpec = SecretKeySpec(bookKey, "AES")
        cipher.init(Cipher.DECRYPT_MODE, keySpec, GCMParameterSpec(GCM_TAG_BITS, nonce))
        if (associatedData.isNotEmpty()) {
            cipher.updateAAD(associatedData.toByteArray(StandardCharsets.UTF_8))
        }
        val plainBytes = cipher.doFinal(ciphertext)
        return String(plainBytes, StandardCharsets.UTF_8)
    }

    fun generateRecoveryPhrase(wordCount: Int = 12): List<String> {
        require(wordCount in listOf(12, 24)) { "Kode pemulihan harus 12 atau 24 kata" }
        return List(wordCount) { WORDLIST[secureRandom.nextInt(WORDLIST.size)] }
    }

    fun deriveBookKeyFromRecoveryPhrase(words: List<String>, bookId: String): ByteArray {
        require(words.size in listOf(12, 24)) { "Kode pemulihan harus 12 atau 24 kata" }
        val normalized = words.joinToString(" ") { it.trim().lowercase() }
        val input = "paskas-recovery-v1:$bookId:$normalized"
        return MessageDigest.getInstance("SHA-256").digest(input.toByteArray(StandardCharsets.UTF_8))
    }
}
