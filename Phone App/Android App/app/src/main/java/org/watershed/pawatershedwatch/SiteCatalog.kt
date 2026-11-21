package org.watershed.pawatershedwatch

/** Decode the private current catalog without inventing a name or accepting an invalid map pin. */
internal fun decodeCatalogSite(
    documentId: String,
    fields: Map<String, Any?>,
    fallbackLatitude: Double? = null,
    fallbackLongitude: Double? = null,
): Site? {
    fun text(key: String) = (fields[key] as? String)?.trim()?.takeIf(String::isNotEmpty)
    if (fields["active"] != true || fields["site_id"] != documentId) return null
    val name = text("site_name_display") ?: return null
    val latitude = (fields["latitude"] as? Number)?.toDouble() ?: fallbackLatitude ?: return null
    val longitude = (fields["longitude"] as? Number)?.toDouble() ?: fallbackLongitude ?: return null
    if (!latitude.isFinite() || !longitude.isFinite() || latitude !in -90.0..90.0 || longitude !in -180.0..180.0 || (latitude == 0.0 && longitude == 0.0)) return null
    return Site(
        documentId, name, text("county") ?: text("county_display").orEmpty(),
        text("watershed_name") ?: text("watershed_display").orEmpty(),
        latitude, longitude, false, "",
    )
}
