<?php
require_once __DIR__ . '/../config/cors.php';
setCors();
/**
 * POST /api/verify-otp.php
 * Step 2: Verify Google Authenticator TOTP code
 */







if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}


require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../lib/totp.php';

// ── Check step 1 was completed ────────────────────────────────
if (empty($_SESSION['pending_user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Session expired. Please log in again.']);
    exit;
}

$raw   = file_get_contents('php://input');
$body  = json_decode($raw, true);
$token = preg_replace('/\D/', '', $body['token'] ?? '');

if (strlen($token) !== 6) {
    echo json_encode(['success' => false, 'message' => 'Please enter a valid 6-digit code.']);
    exit;
}

// ── Fetch user ────────────────────────────────────────────────
try {
    $db   = getDB();
    $stmt = $db->prepare("SELECT id, name, role, totp_secret, totp_enabled FROM users WHERE id = ?");
    $stmt->execute([$_SESSION['pending_user_id']]);
    $user = $stmt->fetch();
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Database error. Please try again.']);
    exit;
}

if (!$user) {
    session_destroy();
    echo json_encode(['success' => false, 'message' => 'User not found. Please log in again.']);
    exit;
}

// ── Verify TOTP (only if 2FA is enabled) ─────────────────────
if ($user['totp_enabled']) {
    $totp  = new TOTP($user['totp_secret']);
    if (!$totp->verify($token)) {
        auditLog($db, $user['id'], 'OTP_FAILED', 'Incorrect OTP entered');
        echo json_encode(['success' => false, 'message' => 'Incorrect code. Please try again.']);
        exit;
    }
}

// ── Create full session ───────────────────────────────────────
session_regenerate_id(true);

$_SESSION['user_id']  = $user['id'];
$_SESSION['role']     = $user['role'];
$_SESSION['name']     = $user['name'];
$_SESSION['login_at'] = time();

unset($_SESSION['pending_user_id'], $_SESSION['pending_role'], $_SESSION['pending_name']);

auditLog($db, $user['id'], 'LOGIN_SUCCESS', "User logged in: {$user['name']} ({$user['role']})");

echo json_encode([
    'success'      => true,
    'totp_enabled' => (bool) $user['totp_enabled'],
    'user'         => [
        'id'   => $user['id'],
        'name' => $user['name'],
        'role' => $user['role'],
    ],
]);
