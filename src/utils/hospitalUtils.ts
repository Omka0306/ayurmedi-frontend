/**
 * Hospital Utilities
 */

/**
 * Generate hospital code based on city and year
 * Format: HOSP-{CITY_PREFIX}-{YEAR}-{RANDOM_SUFFIX}
 * Example: HOSP-MUM-2026-0001
 */
export const generateHospitalCode = (city: string): string => {
    // Get current year
    const year = new Date().getFullYear();

    // Generate city prefix (first 3 letters uppercase)
    const cityPrefix = city
        .replace(/[^a-zA-Z]/g, '') // Remove non-alphabetic characters
        .substring(0, 3)
        .toUpperCase() || 'XXX';

    // Generate random 4-digit suffix
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);

    return `HOSP-${cityPrefix}-${year}-${randomSuffix}`;
};

/**
 * Validate hospital code format
 */
export const validateHospitalCode = (code: string): boolean => {
    const hospitalCodePattern = /^HOSP-[A-Z]{3}-\d{4}-\d{4}$/;
    return hospitalCodePattern.test(code);
};
