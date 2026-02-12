/**
 * JWT Utilities
 * Helper functions for decoding and parsing JWT tokens
 */

interface JWTPayload {
    sub: string;
    email: string;
    name: string;
    'custom:role': string;
    'custom:hospital_id'?: string;
    'custom:branch_id'?: string;
    'cognito:username': string;
    exp: number;
    iat: number;
}

/**
 * Decode JWT token (client-side only - does not verify signature)
 * @param token - JWT token string
 * @returns Decoded payload or null if invalid
 */
export function decodeJWT(token: string): JWTPayload | null {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) {
            return null;
        }

        // Decode base64url
        const payload = parts[1];
        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split('')
                .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );

        return JSON.parse(jsonPayload);
    } catch (error) {
        console.error('Failed to decode JWT:', error);
        return null;
    }
}

/**
 * Extract user information from JWT idToken
 * @param idToken - JWT ID token from Cognito
 * @returns User data or null if invalid
 */
export function extractUserFromToken(idToken: string) {
    const payload = decodeJWT(idToken);
    if (!payload) {
        return null;
    }

    return {
        user_id: payload.sub,
        email: payload.email,
        full_name: payload.name,
        role: payload['custom:role'].toLowerCase() as any, // Cast to 'any' to avoid type errors
        hospital_id: payload['custom:hospital_id'],
        hospital_name: undefined, // Not available in token
    };
}
