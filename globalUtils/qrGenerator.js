const QRCode = require('qrcode');
const { createCanvas, loadImage } = require('canvas');

/**
 * Generates a QR code buffer with an optional centered logo.
 * @param {string} text - The data to encode in the QR code.
 * @param {string} [logoUrl] - The URL of the logo image to place in the center.
 * @param {number} [qrSize=512] - The size of the QR code in pixels.
 * @returns {Promise<Buffer>} - The generated QR code image buffer.
 */
async function generateQRCodeWithLogo(text, logoUrl, qrSize = 512) {
    // Generate the base QR code buffer
    const qrBuffer = await QRCode.toBuffer(text, {
        margin: 2,
        width: qrSize,
        errorCorrectionLevel: 'H' // High error correction to allow for logo overlay
    });

    if (!logoUrl) return qrBuffer;

    try {
        const canvas = createCanvas(qrSize, qrSize);
        const ctx = canvas.getContext('2d');

        // Load and draw the QR code
        const qrImage = await loadImage(qrBuffer);
        ctx.drawImage(qrImage, 0, 0, qrSize, qrSize);

        // Load and draw the logo
        const logo = await loadImage(logoUrl);
        const logoSize = qrSize / 4; // Logo takes up about 25% of the QR code
        const logoPos = (qrSize - logoSize) / 2;

        // Draw a white rounded background for the logo
        ctx.fillStyle = '#ffffff';
        const padding = 10;
        ctx.beginPath();
        ctx.roundRect(logoPos - padding, logoPos - padding, logoSize + (padding * 2), logoSize + (padding * 2), 15);
        ctx.fill();

        // Draw the logo itself
        ctx.drawImage(logo, logoPos, logoPos, logoSize, logoSize);

        return canvas.toBuffer('image/png');
    } catch (err) {
        console.error('[QR ERROR] Failed to add logo to QR code:', err.message);
        // Fallback to plain QR if logo fails
        return qrBuffer;
    }
}

module.exports = { generateQRCodeWithLogo };
