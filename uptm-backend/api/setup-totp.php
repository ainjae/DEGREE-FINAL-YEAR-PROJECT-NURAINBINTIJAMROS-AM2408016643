<?php
/**
 * POST /api/setup-totp.php
 * Generates a new TOTP secret for the logged-in user and returns a QR code URL.
 * The user scans this QR code once with Google Authenticator.
 *
 * After scanning, call POST /api/confirm-totp.php with the first code to activate.
 */
require_once __DIR__ . '/../lib/helpers.php';
require_once __DIR__ . '/../lib/totp.php';
setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') error('Method not allowed.', 405);

$user = requireAuth();
$db   = getDB();

// Generate a new secret
$secret = TOTP::generateSecret();
$totp   = new TOTP($secret);

// Get user email for QR label
$stmt = $db->prepare("SELECT email FROM users WHERE id = ?");
$stmt->execute([$user['id']]);
$row  = $stmt->fetch();

// Store secret temporarily (not yet activated — confirm-totp.php activates it)
$stmt = $db->prepare("UPDATE users SET totp_secret = ? WHERE id = ?");
$stmt->execute([$secret, $user['id']]);

$qrUri = $totp->getQRUri($row['email']);

// Return the otpauth URI — frontend can use a QR library to display it
// e.g. https://api.qrserver.com/v1/create-qr-code/?data=<encoded_uri>
success([
    'secret' => $secret,
    'qr_uri' => $qrUri,
    'qr_url' => 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' . rawurlencode($qrUri),
]);
