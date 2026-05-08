// backend/utils/bedAllocator.js
// Finds the first available bed across any ward.
// Returns the Bed document or null if none available.
// FIX: Removed hardcoded 'A'/'B'/'C'/'D' ward_number filter — DB stores
// ward_number as 'WARD-001', 'WARD-002', etc. The old code always returned
// null causing admission to never be created after payment.

const { getDatabase } = require('../config/database');

/**
 * Assigns the first available bed across all wards (ward-format agnostic).
 * @returns {Promise<null|object>} The bed document, or null if none available.
 */
async function assignFirstAvailableBed() {
    const db = getDatabase();

    // Find ANY available bed — sorted by ward_number then bed_number for determinism
    const bed = await db.collection('beds').findOne(
        { status: 'available' },
        { sort: { ward_number: 1, bed_number: 1 } }
    );

    return bed || null;
}

module.exports = { assignFirstAvailableBed };
