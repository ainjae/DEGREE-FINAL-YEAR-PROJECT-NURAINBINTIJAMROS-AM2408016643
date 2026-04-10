<?php
require_once __DIR__ . '/../config/database.php';

// ── Response helpers ──────────────────────────────────────────
function jsonResponse(array $data, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function success(array $data = []): void {
    jsonResponse(array_merge(['success' => true], $data));
}

function error(string $message, int $status = 400): void {
    jsonResponse(['success' => false, 'message' => $message], $status);
}

// ── CORS headers (allow frontend to call backend) ─────────────
function setCorsHeaders(): void {
    // In production, replace * with your actual frontend domain
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

// ── Get JSON request body ─────────────────────────────────────
function getBody(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

// ── Input sanitisation ────────────────────────────────────────
function clean(string $value): string {
    return htmlspecialchars(strip_tags(trim($value)), ENT_QUOTES, 'UTF-8');
}

// ── Session auth check ────────────────────────────────────────
function requireAuth(): array {
    session_start();
    if (empty($_SESSION['user_id'])) {
        error('Unauthorised. Please log in.', 401);
    }
    return [
        'id'   => $_SESSION['user_id'],
        'role' => $_SESSION['role'],
        'name' => $_SESSION['name'],
    ];
}

function requireAdmin(): array {
    $user = requireAuth();
    if ($user['role'] !== 'admin') {
        error('Forbidden. Admin access required.', 403);
    }
    return $user;
}

// ── Audit logging ─────────────────────────────────────────────
function auditLog(int $userId = null, string $action = '', string $description = ''): void {
    try {
        $db = getDB();
        $ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? null;
        $stmt = $db->prepare(
            "INSERT INTO audit_log (user_id, action, description, ip_address) VALUES (?, ?, ?, ?)"
        );
        $stmt->execute([$userId, $action, $description, $ip]);
    } catch (Exception $e) {
        // Non-fatal — don't break the request if logging fails
    }
}

// ── Rate limiting (login attempts stored in session) ──────────
function checkRateLimit(string $email): void {
    session_start();
    $key      = 'attempts_' . md5($email);
    $lockKey  = 'locked_until_' . md5($email);

    if (!empty($_SESSION[$lockKey]) && time() < $_SESSION[$lockKey]) {
        $wait = $_SESSION[$lockKey] - time();
        error("Too many failed attempts. Please wait {$wait} seconds.", 429);
    }
}

function recordFailedAttempt(string $email): void {
    $key     = 'attempts_' . md5($email);
    $lockKey = 'locked_until_' . md5($email);

    $_SESSION[$key] = ($_SESSION[$key] ?? 0) + 1;

    if ($_SESSION[$key] >= MAX_LOGIN_ATTEMPTS) {
        $_SESSION[$lockKey] = time() + LOCKOUT_DURATION;
        $_SESSION[$key]     = 0;
        error('Too many failed attempts. Account locked for ' . LOCKOUT_DURATION . ' seconds.', 429);
    }
}

function clearAttempts(string $email): void {
    $key     = 'attempts_' . md5($email);
    $lockKey = 'locked_until_' . md5($email);
    unset($_SESSION[$key], $_SESSION[$lockKey]);
}
