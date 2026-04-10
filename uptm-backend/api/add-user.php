<?php
require_once __DIR__ . '/../config/cors.php';
setCors();








require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id']) || !in_array($_SESSION['role'], ['admin','superadmin'])) {
    echo json_encode(['success' => false, 'message' => 'Admin access required.']); exit;
}

$body   = json_decode(file_get_contents('php://input'), true);
$name   = trim(htmlspecialchars($body['name']     ?? '', ENT_QUOTES, 'UTF-8'));
$email  = strtolower(trim($body['email']          ?? ''));
$pass   = $body['password']                       ?? '';
$role   = $body['role']                           ?? 'student';
$matric = trim(htmlspecialchars($body['matric']   ?? '', ENT_QUOTES, 'UTF-8'));

if (empty($name))  { echo json_encode(['success' => false, 'message' => 'Name is required.']);     exit; }
if (empty($email)) { echo json_encode(['success' => false, 'message' => 'Email is required.']);    exit; }
if (empty($pass))  { echo json_encode(['success' => false, 'message' => 'Password is required.']); exit; }

if (!in_array($role, ['admin', 'student'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid role.']); exit;
}

$domain = $role === 'admin' ? '@uptm.edu.my' : '@student.uptm.edu.my';
if (!str_ends_with($email, $domain)) {
    echo json_encode(['success' => false, 'message' => "Email must end with {$domain}"]); exit;
}

if (strlen($pass) < 8 ||
    !preg_match('/[A-Z]/', $pass) ||
    !preg_match('/[0-9]/', $pass) ||
    !preg_match('/[^A-Za-z0-9]/', $pass)) {
    echo json_encode(['success' => false, 'message' => 'Password must be at least 8 characters with an uppercase letter, number, and special character.']); exit;
}

$db   = getDB();
$stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
$stmt->execute([$email]);
if ($stmt->fetch()) {
    echo json_encode(['success' => false, 'message' => 'An account with this email already exists.']); exit;
}

$hash = password_hash($pass, PASSWORD_BCRYPT, ['cost' => 12]);
$stmt = $db->prepare("INSERT INTO users (name, email, password_hash, role, matric_number) VALUES (?, ?, ?, ?, ?)");
$stmt->execute([$name, $email, $hash, $role, $matric ?: null]);

echo json_encode(['success' => true, 'message' => "Account created for {$name}."]);
