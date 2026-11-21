package org.watershed.pawatershedwatch

import android.content.Context

/** Release builds always use the configured Firebase project; there is no emulator switch. */
@Suppress("UNUSED_PARAMETER")
fun configureFirebaseEmulatorsIfRequested(context: Context): Boolean = false
