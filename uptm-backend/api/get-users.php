<?php
require_once __DIR__ . '/../config/cors.php';
setCors();








require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id']) || !in_array($_SESSION['role'], ['admin','superadmin'])) {
    echo json_encode(['success' => false, 'message' => 'Admin access required.']); exit;
}

$db   = getDB();
$stmt = $db->query("SELECT id, name, email, role, matric_number, totp_enabled, is_active, created_at FROM users ORDER BY role, name");
echo json_encode(['success' => true, 'users' => $stmt->fetchAll()]);
