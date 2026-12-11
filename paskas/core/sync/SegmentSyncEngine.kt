package id.paskas.core.sync

import id.paskas.core.crypto.BookCrypto
import id.paskas.core.eventlog.Event
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

@Serializable
data class SegmentFilePayload(
    @SerialName("book_id") val bookId: String,
    @SerialName("device_id") val deviceId: String,
    @SerialName("segment_index") val segmentIndex: Int,
    @SerialName("from_seq") val fromSeq: Long,
    @SerialName("to_seq") val toSeq: Long,
    val events: List<Event>,
)

/**
 * Bagian 5.5: Mesin Sinkronisasi Tanpa Server.
 * Setiap perangkat hanya menulis file segmen miliknya sendiri (`devices/<device_id>/segment-XXXXXX.enc`).
 * Penerapan segmen memeriksa urutan `device_seq` tanpa lompatan dan bersifat idempoten.
 */
class SegmentSyncEngine(
    private val json: Json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
) {
    fun relativeSegmentPath(bookId: String, deviceId: String, segmentIndex: Int): String =
        "PasKas/book-$bookId/devices/$deviceId/segment-%06d.enc".format(segmentIndex)

    fun exportEncryptedSegment(
        bookId: String,
        deviceId: String,
        segmentIndex: Int,
        events: List<Event>,
        bookKey: ByteArray,
    ): ByteArray {
        require(events.isNotEmpty()) { "Segmen tidak boleh kosong" }
        require(events.all { it.bookId == bookId && it.deviceId == deviceId }) {
            "Satu segmen hanya boleh berisi event dari satu perangkat dan satu buku kas"
        }
        val sorted = events.sortedBy { it.deviceSeq }
        for (i in 1 until sorted.size) {
            require(sorted[i].deviceSeq == sorted[i - 1].deviceSeq + 1) {
                "Urutan device_seq dalam segmen tidak boleh melompat"
            }
        }
        val payload = SegmentFilePayload(
            bookId = bookId,
            deviceId = deviceId,
            segmentIndex = segmentIndex,
            fromSeq = sorted.first().deviceSeq,
            toSeq = sorted.last().deviceSeq,
            events = sorted,
        )
        val rawJson = json.encodeToString(payload)
        return BookCrypto.encryptSegment(rawJson, bookKey, associatedData = "$bookId:$deviceId:$segmentIndex")
    }

    fun importAndMergeEncryptedSegment(
        encryptedBytes: ByteArray,
        bookId: String,
        deviceId: String,
        segmentIndex: Int,
        bookKey: ByteArray,
        syncStateByDevice: MutableMap<String, Long>,
        existingEventIds: MutableSet<String>,
    ): List<Event> {
        val rawJson = BookCrypto.decryptSegment(
            encryptedBytes = encryptedBytes,
            bookKey = bookKey,
            associatedData = "$bookId:$deviceId:$segmentIndex",
        )
        val segment = json.decodeFromString<SegmentFilePayload>(rawJson)
        require(segment.bookId == bookId && segment.deviceId == deviceId) {
            "Metadata segmen tidak cocok dengan jalur perangkat"
        }

        val lastApplied = syncStateByDevice[deviceId] ?: 0L
        if (segment.toSeq <= lastApplied) {
            return emptyList() // Sudah pernah diterapkan (idempoten)
        }
        require(segment.fromSeq <= lastApplied + 1) {
            "Terdeteksi lompatan device_seq pada perangkat $deviceId: terakhir=$lastApplied, segmen mulai=${segment.fromSeq}"
        }

        val newlyApplied = mutableListOf<Event>()
        var expectedSeq = lastApplied + 1
        for (ev in segment.events.sortedBy { it.deviceSeq }) {
            if (ev.deviceSeq <= lastApplied) continue
            require(ev.deviceSeq == expectedSeq) {
                "Urutan device_seq melompat: diharapkan $expectedSeq tetapi ditemukan ${ev.deviceSeq}"
            }
            if (existingEventIds.add(ev.id)) {
                newlyApplied.add(ev)
            }
            expectedSeq += 1
        }
        syncStateByDevice[deviceId] = segment.toSeq
        return newlyApplied
    }
}
