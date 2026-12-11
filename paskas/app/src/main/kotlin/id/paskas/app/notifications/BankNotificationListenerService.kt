package id.paskas.app.notifications

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import id.paskas.feature.notifications.BankNotificationParser

/**
 * Android NotificationListenerService that intercepts Indonesian banking & e-wallet notifications
 * on-device and converts them into unconfirmed DraftTransaction items (never auto-saves).
 */
class BankNotificationListenerService : NotificationListenerService() {

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        val notification = sbn?.notification ?: return
        val extras = notification.extras ?: return
        val packageName = sbn.packageName ?: return
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()

        if (title.isBlank() && text.isBlank()) return

        val draft = BankNotificationParser.parseNotification(
            packageName = packageName,
            title = title,
            body = text,
            bookId = "book-personal",
            walletLookupByName = mapOf("BCA" to "acc-bca", "GoPay" to "acc-gopay"),
            defaultWalletId = "acc-bca",
            defaultExpenseCatId = "cat-makan",
            defaultIncomeCatId = "cat-gaji"
        )
        if (draft != null) {
            PendingNotificationDraftStore.enqueue(draft)
        }
    }
}

object PendingNotificationDraftStore {
    private val queue = mutableListOf<id.paskas.core.aicontract.DraftTransaction>()

    @Synchronized
    fun enqueue(draft: id.paskas.core.aicontract.DraftTransaction) {
        queue.add(draft)
    }

    @Synchronized
    fun drainAll(): List<id.paskas.core.aicontract.DraftTransaction> {
        val copy = queue.toList()
        queue.clear()
        return copy
    }
}
