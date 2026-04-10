<?php
require_once __DIR__ . '/../config/cors.php';
setCors();

// Prevent any caching of this endpoint
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: Thu, 01 Jan 1970 00:00:00 GMT');

if (empty($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Not logged in.']);
    exit;
}

echo json_encode([
    'success' => true,
    'user'    => [
        'id'   => (int) $_SESSION['user_id'],
        'name' => $_SESSION['name'],
        'role' => $_SESSION['role'],
    ],
]);
