<?php
function setCors() {
    // Start session BEFORE sending any headers
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }

    $allowed = ['http://localhost', 'http://127.0.0.1'];
    $origin  = $_SERVER['HTTP_ORIGIN'] ?? '';

    if (in_array($origin, $allowed) || empty($origin)) {
        $corsOrigin = empty($origin) ? 'http://localhost' : $origin;
    } else {
        $corsOrigin = 'http://localhost';
    }

    header("Access-Control-Allow-Origin: {$corsOrigin}");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Cookie');
    header('Content-Type: application/json');

    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function auditLog($db, ?int $userId, string $action, string $description = ''): void {
    try {
        $ip   = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? null;
        $stmt = $db->prepare(
            "INSERT INTO audit_log (user_id, action, description, ip_address) VALUES (?, ?, ?, ?)"
        );
        $stmt->execute([$userId, $action, $description, $ip]);
    } catch (Exception $e) {
        // Non-fatal — don't break request if logging fails
    }
}
