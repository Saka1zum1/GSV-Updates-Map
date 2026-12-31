/**
 * Discord OAuth redirect URI — must match an entry in the Discord Developer Portal exactly.
 * In the browser we use the current origin (e.g. localhost:5173 or a LAN IP on :5173).
 * Set VITE_DISCORD_REDIRECT_URI only when the built app must use a fixed URL (optional).
 */
const normalizeRedirectUri = (value) => {
    if (!value || typeof value !== 'string') return null;
    try {
        const url = new URL(value.trim());
        return `${url.protocol}//${url.host}${url.pathname === '/' ? '' : url.pathname}`;
    } catch {
        return value.trim().replace(/\/$/, '');
    }
};

const getRedirectUri = () => {
    const fromEnv = normalizeRedirectUri(import.meta.env.VITE_DISCORD_REDIRECT_URI);

    if (typeof window !== 'undefined' && window.location?.origin) {
        if (import.meta.env.PROD && fromEnv) {
            return fromEnv;
        }
        return window.location.origin;
    }

    return fromEnv || 'http://localhost:5173';
};

export const DISCORD_CONFIG = {
    // Discord OAuth2 Client ID - Must be set via environment variable
    CLIENT_ID: import.meta.env.VITE_DISCORD_CLIENT_ID || (() => {
        console.error(
            '❌ Discord Client ID is not configured!\n' +
            'Please set VITE_DISCORD_CLIENT_ID in your .env.local file.\n' +
            'Get your Client ID from: https://discord.com/developers/applications'
        );
        return 'YOUR_DISCORD_CLIENT_ID';
    })(),

    get REDIRECT_URI() {
        return getRedirectUri();
    },

    // OAuth2 Scopes - "identify" is sufficient to get user ID and username
    SCOPES: ['identify'],

    // Discord API endpoints
    API_ENDPOINTS: {
        AUTHORIZE: 'https://discord.com/api/oauth2/authorize',
        USER_INFO: 'https://discord.com/api/users/@me'
    },

    // Response type for Implicit Grant Flow
    RESPONSE_TYPE: 'token',

    get AUTH_URL() {
        const params = new URLSearchParams({
            client_id: this.CLIENT_ID,
            redirect_uri: this.REDIRECT_URI,
            response_type: this.RESPONSE_TYPE,
            scope: this.SCOPES.join(' ')
        });
        return `${this.API_ENDPOINTS.AUTHORIZE}?${params.toString()}`;
    }
};

/**
 * Generate Discord OAuth2 authorization URL
 * @returns {string} Authorization URL
 */
export function getAuthorizationUrl() {
    const params = new URLSearchParams({
        client_id: DISCORD_CONFIG.CLIENT_ID,
        redirect_uri: DISCORD_CONFIG.REDIRECT_URI,
        response_type: DISCORD_CONFIG.RESPONSE_TYPE,
        scope: DISCORD_CONFIG.SCOPES.join(' ')
    });

    return `${DISCORD_CONFIG.API_ENDPOINTS.AUTHORIZE}?${params.toString()}`;
}

export default DISCORD_CONFIG;