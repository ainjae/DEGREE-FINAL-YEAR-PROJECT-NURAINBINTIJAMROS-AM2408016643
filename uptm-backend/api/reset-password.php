<?php
require_once __DIR__ . '/../config/cors.php';
setCors();








require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id']) || !in_array($_SESSION['role'], ['admin','superadmin'])) {
    echo json_encode(['success' => false, 'message' => 'Admin access required.']); exit;
}

$body   = json_decode(file_get_contents('php://input'), true);
$userId = (int) ($body['user_id']  ?? 0);
$pass   = $body['password']        ?? '';

if (!$userId) { echo json_encode(['success' => false, 'message' => 'User ID required.']); exit; }

if (strlen($pass) < 8 ||
    !preg_match('/[A-Z]/', $pass) ||
    !preg_match('/[0-9]/', $pass) ||
    !preg_match('/[^A-Za-z0-9]/', $pass)) {
    echo json_encode(['success' => false, 'message' => 'Password must be at least 8 characters with an uppercase letter, number, and special character.']); exit;
}

$hash = password_hash($pass, PASSWORD_BCRYPT, ['cost' => 12]);
$db   = getDB();
$stmt = $db->prepare("UPDATE users SET password_hash = ? WHERE id = ?");
$stmt->execute([$hash, $userId]);

echo json_encode(['success' => true, 'message' => 'Password reset successfully.']);
