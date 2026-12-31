/** Country ISO code → regional indicator flag emoji (no Leaflet / map deps). */
export const getFlagEmoji = (countryCode) => {
    return countryCode
        ? countryCode
            .toUpperCase()
            .split('')
            .map(char => String.fromCodePoint(0x1F1E6 - 65 + char.charCodeAt(0)))
            .join('')
        : '❌';
};