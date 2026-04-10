<?php
header('Access-Control-Allow-Origin: http://localhost');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');
session_start();
require_once __DIR__ . '/../config/database.php';

$db   = getDB();
$stmt = $db->query("SELECT id, name, email, role, is_active FROM users");
$users = $stmt->fetchAll();

$stmt2 = $db->query("SELECT id, name, type, location, is_active FROM spaces");
$spaces = $stmt2->fetchAll();

$stmt3 = $db->query("SELECT id, student_id, space_id, date, status FROM bookings");
$bookings = $stmt3->fetchAll();

echo json_encode([
    'session'  => $_SESSION,
    'db_users' => $users,
    'db_spaces' => $spaces,
    'db_bookings' => $bookings,
]);
