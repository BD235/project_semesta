package id.paskas.app.ui

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import id.paskas.core.eventlog.HybridLogicalClock
import id.paskas.core.model.AccountType
import id.paskas.core.model.ModuleKey

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val viewModel = PasKasViewModel(HybridLogicalClock("android-main"))
        setContent {
            PasKasTheme {
                PasKasRootScreen(viewModel = viewModel)
            }
        }
    }
}

private enum class PasKasTab(val title: String) {
    DASHBOARD("Beranda"),
    QUICK_ENTRY("Catat"),
    BUDGET("Anggaran"),
    MODULES("Modul")
}

@Composable
fun PasKasRootScreen(viewModel: PasKasViewModel) {
    val state by viewModel.uiState.collectAsState()
    var activeTab by remember { mutableStateOf(PasKasTab.DASHBOARD) }

    Scaffold(
        bottomBar = {
            NavigationBar(containerColor = Color.White) {
                PasKasTab.entries.forEach { tab ->
                    NavigationBarItem(
                        selected = activeTab == tab,
                        onClick = { activeTab = tab },
                        icon = { Text(tab.title.take(1), fontWeight = FontWeight.Bold) },
                        label = { Text(tab.title) }
                    )
                }
            }
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
                .padding(innerPadding)
                .padding(16.dp)
        ) {
            state.lastErrorMessage?.let { err ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color(0xFFFEE2E2)),
                    modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp).fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(err, color = ExpenseRed, modifier = Modifier.weight(1f))
                        TextButton(onClick = { viewModel.clearError() }) { Text("Tutup") }
                    }
                }
            }

            when (activeTab) {
                PasKasTab.DASHBOARD -> DashboardTab(state, viewModel)
                PasKasTab.QUICK_ENTRY -> QuickEntryTab(state, viewModel)
                PasKasTab.BUDGET -> BudgetTab(state)
                PasKasTab.MODULES -> ModulesTab(state, viewModel)
            }
        }
    }
}

@Composable
private fun DashboardTab(state: PasKasUiState, viewModel: PasKasViewModel) {
    val totalCashMinor = state.accounts.values
        .filter { it.type == AccountType.WALLET }
        .sumOf { state.walletBalances[it.accountId] ?: 0L }

    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = EmeraldPrimary),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Total Saldo Dompet (${state.activeBookName})", color = Color.White.copy(alpha = 0.85f))
                        TextButton(onClick = { viewModel.togglePrivacyMask() }) {
                            Text(if (state.isBalanceMasked) "Tampilkan" else "Sembunyikan", color = Color.White)
                        }
                    }
                    Text(
                        text = CurrencyFormatter.formatIdr(totalCashMinor, state.isBalanceMasked),
                        style = MaterialTheme.typography.headlineLarge,
                        color = Color.White
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Column {
                            Text("Pemasukan", color = Color.White.copy(alpha = 0.75f))
                            Text(
                                CurrencyFormatter.formatIdr(state.totalIncomeMinor, state.isBalanceMasked),
                                color = Color.White,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text("Pengeluaran", color = Color.White.copy(alpha = 0.75f))
                            Text(
                                CurrencyFormatter.formatIdr(state.totalExpenseMinor, state.isBalanceMasked),
                                color = Color.White,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }
            }
        }

        item {
            Text("Dompet & Akun", style = MaterialTheme.typography.titleMedium)
        }

        items(state.accounts.values.filter { it.type == AccountType.WALLET || it.type == AccountType.CREDIT_CARD }) { acc ->
            val bal = state.walletBalances[acc.accountId] ?: 0L
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(16.dp).fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(acc.name, fontWeight = FontWeight.Medium)
                    Text(
                        CurrencyFormatter.formatIdr(bal, state.isBalanceMasked),
                        fontWeight = FontWeight.SemiBold,
                        color = if (bal < 0L) ExpenseRed else SlateTextPrimary
                    )
                }
            }
        }

        item {
            Spacer(modifier = Modifier.height(4.dp))
            Text("Riwayat Transaksi (Double-Entry Ledger)", style = MaterialTheme.typography.titleMedium)
        }

        items(state.projection.transactions.values.sortedByDescending { it.occurredAtMs }) { txn ->
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(14.dp).fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (txn.isVoided) "[VOID] ${txn.note.ifBlank { txn.txnId }}" else txn.note.ifBlank { txn.txnId },
                            fontWeight = FontWeight.SemiBold,
                            color = if (txn.isVoided) SlateTextSecondary else SlateTextPrimary
                        )
                        Text("HLC: ${txn.updatedHlc.take(15)}", color = SlateTextSecondary)
                    }
                    if (txn.isVoided) {
                        OutlinedButton(onClick = { viewModel.restoreTransaction(txn.txnId) }) {
                            Text("Pulihkan")
                        }
                    } else {
                        TextButton(onClick = { viewModel.voidTransaction(txn.txnId) }) {
                            Text("Void", color = ExpenseRed)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun QuickEntryTab(state: PasKasUiState, viewModel: PasKasViewModel) {
    var amountInput by remember { mutableStateOf("") }
    var noteInput by remember { mutableStateOf("") }
    var aiTextInput by remember { mutableStateOf("kopi 25rb, parkir 5rb, nasi padang 35rb pakai QRIS BCA") }

    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Text("Catat Cepat (3 Ketukan)", style = MaterialTheme.typography.titleMedium)
            Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = amountInput,
                        onValueChange = { amountInput = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Nominal (Rp)") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = noteInput,
                        onValueChange = { noteInput = it },
                        label = { Text("Catatan (mis. Makan Siang)") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = {
                                val amount = amountInput.toLongOrNull() ?: 0L
                                viewModel.recordExpense("acc-bca", "cat-makan", amount, noteInput.ifBlank { "Pengeluaran" })
                                amountInput = ""
                                noteInput = ""
                            },
                            modifier = Modifier.weight(1f)
                        ) { Text("Simpan Pengeluaran") }

                        OutlinedButton(
                            onClick = {
                                val amount = amountInput.toLongOrNull() ?: 0L
                                viewModel.recordTransfer("acc-bca", "acc-cash", amount, note = noteInput.ifBlank { "Tarik Tunai ATM" })
                                amountInput = ""
                                noteInput = ""
                            },
                            modifier = Modifier.weight(1f)
                        ) { Text("Transfer BCA → Tunai") }
                    }
                }
            }
        }

        item {
            Text("Input Teks AI (Konfirmasi Dulu Sebelum Simpan)", style = MaterialTheme.typography.titleMedium)
            Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = aiTextInput,
                        onValueChange = { aiTextInput = it },
                        label = { Text("Ketik multi-transaksi bahasa sehari-hari") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Button(
                        onClick = { viewModel.parseAiDraftsFromText(aiTextInput) },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Urai Jadi Draf Transaksi") }
                }
            }
        }

        items(state.pendingDrafts) { draft ->
            Card(
                colors = CardDefaults.cardColors(containerColor = EmeraldSurface),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(14.dp).fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("[DRAF AI] ${draft.note}", fontWeight = FontWeight.SemiBold)
                        Text(CurrencyFormatter.formatIdr(draft.amountMinor), color = EmeraldDark)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        TextButton(onClick = { viewModel.discardDraft(draft.draftId) }) { Text("Batal") }
                        Button(onClick = { viewModel.confirmDraft(draft.draftId) }) { Text("Konfirmasi") }
                    }
                }
            }
        }
    }
}

@Composable
private fun BudgetTab(state: PasKasUiState) {
    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Text("Anggaran Kategori Bulanan", style = MaterialTheme.typography.titleMedium)
        }
        items(state.budgetStatuses) { status ->
            val catName = state.accounts[status.budget.categoryAccountId]?.name ?: status.budget.categoryAccountId
            Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(catName, fontWeight = FontWeight.SemiBold)
                        Text("${status.percentageUsed}% (${status.alertLevel.name})")
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        "Terpakai: ${CurrencyFormatter.formatIdr(status.spentMinor)} / ${CurrencyFormatter.formatIdr(status.budget.limitMinor)}",
                        color = SlateTextSecondary
                    )
                }
            }
        }
    }
}

@Composable
private fun ModulesTab(state: PasKasUiState, viewModel: PasKasViewModel) {
    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        item {
            Text("Pengaturan > Modul (Aktif/Nonaktif Tanpa Hapus Data)", style = MaterialTheme.typography.titleMedium)
        }
        items(ModuleKey.entries) { moduleKey ->
            val enabled = state.enabledModules[moduleKey] ?: moduleKey.enabledByDefault
            Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp).fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(moduleKey.displayNameId, fontWeight = FontWeight.Medium)
                        Text(moduleKey.name, color = SlateTextSecondary)
                    }
                    Switch(
                        checked = enabled,
                        onCheckedChange = { viewModel.toggleModule(moduleKey, it) }
                    )
                }
            }
        }
    }
}
