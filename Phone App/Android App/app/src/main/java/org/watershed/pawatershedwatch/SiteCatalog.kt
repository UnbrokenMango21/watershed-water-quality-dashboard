package org.watershed.pawatershedwatch

/** Decode the private current catalog without inventing a name or accepting an invalid map pin. */
internal fun decodeCatalogSite(
    documentId: String,
    fields: Map<String, Any?>,
    fallbackLatitude: Double? = null,
    fallbackLongitude: Double? = null,
    allowFixtures: Boolean = false,
): Site? {
    fun text(key: String) = (fields[key] as? String)?.trim()?.takeIf(String::isNotEmpty)
    if (fields["active"] != true || fields["site_id"] != documentId) return null
    // Match the strong signals in scripts/audit_site_catalog.mjs, never a display-name guess.
    if (!allowFixtures && (documentId.startsWith("site-test-", ignoreCase = true) ||
            fixtureCode.containsMatchIn(text("site_code").orEmpty()) ||
            listOf("synthetic", "is_test", "fixture").any { fields[it] == true })) return null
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

private val fixtureCode = Regex("^TEST(?:[-_]|$)", RegexOption.IGNORE_CASE)

internal data class RankedSite(val site: Site, val meters: Float?, val nearest: Boolean = false)

internal fun rankSites(sites: List<Site>, query: String, here: android.location.Location?): List<RankedSite> {
    val search = query.trim()
    val matches = sites.filter { site ->
        listOf(site.name, site.id, site.county, site.watershed).any { it.contains(search, ignoreCase = true) }
    }
    if (here == null) return matches.map { RankedSite(it, null) }
    val distance = FloatArray(1)
    return matches.map { site ->
        android.location.Location.distanceBetween(here.latitude, here.longitude, site.latitude, site.longitude, distance)
        RankedSite(site, distance[0])
    }.sortedBy { it.meters }.mapIndexed { index, row -> row.copy(nearest = index == 0 && search.isEmpty()) }
}
