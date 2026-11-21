package org.watershed.pawatershedwatch

import android.content.Context
import android.util.Log
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.functions.FirebaseFunctions
import java.io.File

/**
 * Debug-only switch that points the app at the local Firebase Emulator Suite, so a physical device can
 * run the full collector workflow without touching live accounts or data. It is off unless the flag file
 * exists in the app's private storage:
 *
 *   adb shell run-as org.watershed.pawatershedwatch touch files/pww-use-firebase-emulators
 *   adb reverse tcp:9099 tcp:9099; adb reverse tcp:8080 tcp:8080; adb reverse tcp:5001 tcp:5001
 *
 * Release builds compile a stub that always returns false.
 */
fun configureFirebaseEmulatorsIfRequested(context: Context): Boolean {
    if (!File(context.filesDir, EMULATOR_FLAG_FILE).exists()) return false
    FirebaseAuth.getInstance().useEmulator(EMULATOR_HOST, 9099)
    FirebaseFirestore.getInstance().useEmulator(EMULATOR_HOST, 8080)
    FirebaseFunctions.getInstance(FUNCTIONS_REGION).useEmulator(EMULATOR_HOST, 5001)
    Log.w("PAWatershedWatch", "Using local Firebase emulators at $EMULATOR_HOST (debug flag file present)")
    return true
}

private const val EMULATOR_FLAG_FILE = "pww-use-firebase-emulators"
private const val EMULATOR_HOST = "127.0.0.1"
