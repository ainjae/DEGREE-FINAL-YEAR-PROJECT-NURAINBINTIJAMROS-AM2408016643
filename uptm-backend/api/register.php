<?php
require_once __DIR__ . '/../config/cors.php';
setCors();
require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']); exit;
}

$body   = json_decode(file_get_contents('php://input'), true) ?? [];
$name   = htmlspecialchars(trim($body['name']     ?? ''), ENT_QUOTES, 'UTF-8');
$email  = strtolower(trim($body['email']          ?? ''));
$pass   = $body['password']                       ?? '';
$matric = htmlspecialchars(trim($body['matric']   ?? ''), ENT_QUOTES, 'UTF-8');

// ── Validation ────────────────────────────────────────────────
if (empty($name))   { echo json_encode(['success' => false, 'message' => 'Full name is required.']);   exit; }
if (empty($email))  { echo json_encode(['success' => false, 'message' => 'Email is required.']);        exit; }
if (empty($pass))   { echo json_encode(['success' => false, 'message' => 'Password is required.']);    exit; }

// Students only
if (!str_ends_with($email, '@student.uptm.edu.my')) {
    echo json_encode(['success' => false, 'message' => 'Only @student.uptm.edu.my email addresses are allowed.']); exit;
}

// Password strength
if (strlen($pass) < 8 ||
    !preg_match('/[A-Z]/', $pass) ||
    !preg_match('/[0-9]/', $pass) ||
    !preg_match('/[^A-Za-z0-9]/', $pass)) {
    echo json_encode(['success' => false, 'message' => 'Password must be at least 8 characters with an uppercase letter, a number, and a special character.']); exit;
}

// ── Check duplicate email ─────────────────────────────────────
$db   = getDB();
$stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
$stmt->execute([$email]);
if ($stmt->fetch()) {
    echo json_encode(['success' => false, 'message' => 'An account with this email already exists.']); exit;
}

// ── Create account ────────────────────────────────────────────
$hash = password_hash($pass, PASSWORD_BCRYPT, ['cost' => 12]);
$stmt = $db->prepare("INSERT INTO users (name, email, password_hash, role, matric_number) VALUES (?, ?, ?, 'student', ?)");
$stmt->execute([$name, $email, $hash, $matric ?: null]);

echo json_encode(['success' => true, 'message' => 'Account created successfully. You can now log in.']);
