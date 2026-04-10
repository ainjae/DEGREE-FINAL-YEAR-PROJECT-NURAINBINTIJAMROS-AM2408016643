<?php
// ── Database Configuration ────────────────────────────────────
// Edit these values to match your local XAMPP / phpMyAdmin setup

define('DB_HOST', 'localhost');
define('DB_NAME', 'uptm_sbsms');
define('DB_USER', 'root');       // Change to your MySQL username
define('DB_PASS', '');           // Change to your MySQL password
define('DB_CHARSET', 'utf8mb4');

// ── Application Settings ─────────────────────────────────────
define('APP_NAME',    'UPTM SBSMS');
define('SESSION_LIFETIME', 900); // 15 minutes in seconds

// ── Security Settings ─────────────────────────────────────────
define('BCRYPT_COST',    12);
define('MAX_LOGIN_ATTEMPTS', 5);
define('LOCKOUT_DURATION',   30); // seconds

function getDB(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Database connection failed.']);
            exit;
        }
    }
    return $pdo;
}
