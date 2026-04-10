<?php
header('Access-Control-Allow-Origin: http://localhost');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

session_start();

echo json_encode([
    'success'        => true,
    'session_id'     => session_id(),
    'session_data'   => $_SESSION,
    'cookie_sent'    => isset($_COOKIE[session_name()]),
    'session_name'   => session_name(),
    'php_version'    => PHP_VERSION,
    'request_method' => $_SERVER['REQUEST_METHOD'],
]);
