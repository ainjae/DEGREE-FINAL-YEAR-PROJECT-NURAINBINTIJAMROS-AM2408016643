<?php
/**
 * POST /api/confirm-totp.php
 * After the user scans the QR code, they enter the first code to confirm setup.
 * This activates 2FA on their account.
 */
require_once __DIR__ . '/../lib/helpers.php';
require_once __DIR__ . '/../lib/totp.php';
setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') error('Method not allowed.', 405);

$user  = requireAuth();
$body  = getBody();
$token = preg_replace('/\D/', '', $body['token'] ?? '');

if (strlen($token) !== 6) error('Enter the 6-digit code from Google Authenticator.');

$db   = getDB();
$stmt = $db->prepare("SELECT totp_secret FROM users WHERE id = ?");
$stmt->execute([$user['id']]);
$row  = $stmt->fetch();

if (empty($row['totp_secret'])) error('No secret found. Please start setup again.');

$totp = new TOTP($row['totp_secret']);
if (!$totp->verify($token)) {
    error('Code is incorrect. Make sure your phone clock is accurate and try again.');
}

// Activate 2FA
$stmt = $db->prepare("UPDATE users SET totp_enabled = 1 WHERE id = ?");
$stmt->execute([$user['id']]);

auditLog($user['id'], '2FA_ENABLED', '2FA successfully activated for user');

success(['message' => 'Google Authenticator 2FA has been activated on your account.']);
