<?php
require_once __DIR__ . '/../config/cors.php';
setCors();








require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id']) || !in_array($_SESSION['role'], ['admin','superadmin'])) {
    echo json_encode(['success' => false, 'message' => 'Admin access required.']); exit;
}

$body     = json_decode(file_get_contents('php://input'), true);
$userId   = (int) ($body['user_id']   ?? 0);
$isActive = (int) ($body['is_active'] ?? 0);

if (!$userId) { echo json_encode(['success' => false, 'message' => 'User ID required.']); exit; }

if ($userId === (int) $_SESSION['user_id']) {
    echo json_encode(['success' => false, 'message' => 'You cannot deactivate your own account.']); exit;
}

$db   = getDB();
$stmt = $db->prepare("UPDATE users SET is_active = ? WHERE id = ?");
$stmt->execute([$isActive ? 1 : 0, $userId]);

echo json_encode(['success' => true, 'message' => 'User status updated.']);
