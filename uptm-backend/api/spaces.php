<?php
require_once __DIR__ . '/../config/cors.php';
setCors();








require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Unauthorised.']); exit;
}

$userId = (int) $_SESSION['user_id'];
$role   = $_SESSION['role'];
$method = $_SERVER['REQUEST_METHOD'];
$db     = getDB();

// ── GET: List all active spaces ───────────────────────────────
if ($method === 'GET') {
    $stmt = $db->query("SELECT id, name, type, location FROM spaces WHERE is_active = 1 ORDER BY name");
    echo json_encode(['success' => true, 'spaces' => $stmt->fetchAll()]);
    exit;
}

// ── POST: Create space (admin only) ───────────────────────────
if ($method === 'POST') {
    if ($role !== 'admin') { echo json_encode(['success' => false, 'message' => 'Admin access required.']); exit; }

    $body     = json_decode(file_get_contents('php://input'), true) ?? [];
    $name     = htmlspecialchars(trim($body['name']     ?? ''), ENT_QUOTES, 'UTF-8');
    $type     = htmlspecialchars(trim($body['type']     ?? 'Food & Beverage'), ENT_QUOTES, 'UTF-8');
    $location = htmlspecialchars(trim($body['location'] ?? ''), ENT_QUOTES, 'UTF-8');
    $capacity = max(1, (int) ($body['capacity'] ?? 1));

    if (empty($name)) { echo json_encode(['success' => false, 'message' => 'Space name is required.']); exit; }

    $validTypes = ['Food & Beverage', 'Retail', 'Services', 'Other'];
    if (!in_array($type, $validTypes)) $type = 'Food & Beverage';

    $stmt = $db->prepare("INSERT INTO spaces (name, type, location, capacity) VALUES (?, ?, ?, ?)");
    $stmt->execute([$name, $type, $location ?: 'Not specified', $capacity]);
    auditLog($db, $userId, 'CREATE_SPACE', "Created space: {$name}");
    echo json_encode(['success' => true, 'id' => $db->lastInsertId(), 'message' => 'Space created.']);
    exit;
}

// ── PUT: Update space (admin only) ────────────────────────────
if ($method === 'PUT') {
    if ($role !== 'admin') { echo json_encode(['success' => false, 'message' => 'Admin access required.']); exit; }

    $id       = (int) ($_GET['id'] ?? 0);
    $body     = json_decode(file_get_contents('php://input'), true) ?? [];
    $name     = htmlspecialchars(trim($body['name']     ?? ''), ENT_QUOTES, 'UTF-8');
    $type     = htmlspecialchars(trim($body['type']     ?? 'Food & Beverage'), ENT_QUOTES, 'UTF-8');
    $location = htmlspecialchars(trim($body['location'] ?? ''), ENT_QUOTES, 'UTF-8');
    $capacity = max(1, (int) ($body['capacity'] ?? 1));

    if (!$id)         { echo json_encode(['success' => false, 'message' => 'Space ID required.']); exit; }
    if (empty($name)) { echo json_encode(['success' => false, 'message' => 'Space name is required.']); exit; }

    $validTypes = ['Food & Beverage', 'Retail', 'Services', 'Other'];
    if (!in_array($type, $validTypes)) $type = 'Food & Beverage';

    $stmt = $db->prepare("UPDATE spaces SET name = ?, type = ?, location = ?, capacity = ? WHERE id = ? AND is_active = 1");
    $stmt->execute([$name, $type, $location ?: 'Not specified', $capacity, $id]);
    echo json_encode(['success' => true, 'message' => 'Space updated.']);
    exit;
}

// ── DELETE: Soft-delete space (admin only) ────────────────────
if ($method === 'DELETE') {
    if ($role !== 'admin') { echo json_encode(['success' => false, 'message' => 'Admin access required.']); exit; }

    $id = (int) ($_GET['id'] ?? 0);
    if (!$id) { echo json_encode(['success' => false, 'message' => 'Space ID required.']); exit; }

    $stmt = $db->prepare("UPDATE spaces SET is_active = 0 WHERE id = ?");
    $stmt->execute([$id]);
    auditLog($db, $userId, 'DELETE_SPACE', "Deleted space ID: {$id}");
    echo json_encode(['success' => true, 'message' => 'Space deleted.']);
    exit;
}

echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
