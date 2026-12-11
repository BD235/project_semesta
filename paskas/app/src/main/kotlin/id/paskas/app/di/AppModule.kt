package id.paskas.app.di

import id.paskas.app.ui.PasKasViewModel
import id.paskas.core.eventlog.HybridLogicalClock
import org.koin.dsl.module
import java.util.UUID

/**
 * Koin Dependency Injection module wiring the deterministic core engines and ViewModel.
 */
val pasKasAppModule = module {
    single {
        val deviceId = "and-${UUID.randomUUID().toString().take(8)}"
        HybridLogicalClock(deviceId = deviceId)
    }

    factory {
        PasKasViewModel(hlc = get())
    }
}
