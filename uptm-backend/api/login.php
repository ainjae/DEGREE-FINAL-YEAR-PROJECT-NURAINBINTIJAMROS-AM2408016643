<?php
require_once __DIR__ . '/../config/cors.php';
setCors();
require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']); exit;
}

$raw  = file_get_contents('php://input');
$body = json_decode($raw, true);
if (!is_array($body)) { echo json_encode(['success' => false, 'message' => 'Invalid request.']); exit; }

$email    = strtolower(trim(htmlspecialchars($body['email']    ?? '', ENT_QUOTES, 'UTF-8')));
$password = $body['password'] ?? '';
$role     = htmlspecialchars($body['role'] ?? '', ENT_QUOTES, 'UTF-8');

if (empty($email) || empty($password) || empty($role)) {
    echo json_encode(['success' => false, 'message' => 'Email, password and role are required.']); exit;
}

if (!in_array($role, ['admin', 'student'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid role.']); exit;
}

// Domain enforcement
if ($role === 'admin' && !str_ends_with($email, '@uptm.edu.my')) {
    echo json_encode(['success' => false, 'message' => 'Admin accounts must use an @uptm.edu.my email address.']); exit;
}
if ($role === 'student' && !str_ends_with($email, '@student.uptm.edu.my')) {
    echo json_encode(['success' => false, 'message' => 'Student accounts must use an @student.uptm.edu.my email address.']); exit;
}

// Rate limiting
$attemptKey = 'attempts_' . md5($email);
$lockKey    = 'locked_until_' . md5($email);

if (!empty($_SESSION[$lockKey]) && time() < $_SESSION[$lockKey]) {
    $wait = $_SESSION[$lockKey] - time();
    echo json_encode(['success' => false, 'message' => "Too many failed attempts. Please wait {$wait} seconds."]); exit;
}

$db = getDB();

// For admin tab — match both admin and superadmin roles
if ($role === 'admin') {
    $stmt = $db->prepare("SELECT * FROM users WHERE email = ? AND role IN ('admin','superadmin') AND is_active = 1");
    $stmt->execute([$email]);
} else {
    $stmt = $db->prepare("SELECT * FROM users WHERE email = ? AND role = 'student' AND is_active = 1");
    $stmt->execute([$email]);
}
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    $_SESSION[$attemptKey] = ($_SESSION[$attemptKey] ?? 0) + 1;
    if ($_SESSION[$attemptKey] >= 5) {
        $_SESSION[$lockKey]    = time() + 30;
        $_SESSION[$attemptKey] = 0;
        auditLog($db, null, 'LOGIN_LOCKED', "Account locked after failed attempts: {$email}");
        echo json_encode(['success' => false, 'message' => 'Too many failed attempts. Account locked for 30 seconds.']); exit;
    }
    auditLog($db, null, 'LOGIN_FAILED', "Failed login attempt: {$email}");
    echo json_encode(['success' => false, 'message' => 'Invalid email or password.']); exit;
}

unset($_SESSION[$attemptKey], $_SESSION[$lockKey]);
$_SESSION['pending_user_id'] = $user['id'];
$_SESSION['pending_role']    = $user['role'];
$_SESSION['pending_name']    = $user['name'];

echo json_encode([
    'success'      => true,
    'requires_otp' => (bool) $user['totp_enabled'],
    'name'         => $user['name'],
]);
