<?php
require_once __DIR__ . '/../config/cors.php';
setCors();
require_once __DIR__ . '/../config/database.php';

// Prevent caching
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

$userId = $_SESSION['user_id'] ?? null;
$name   = $_SESSION['name']    ?? 'Unknown';

if ($userId) {
    try {
        $db = getDB();
        auditLog($db, (int)$userId, 'LOGOUT', "User logged out: {$name}");
    } catch (Exception $e) {}
}

session_unset();
session_destroy();

echo json_encode(['success' => true, 'message' => 'Logged out successfully.']);
