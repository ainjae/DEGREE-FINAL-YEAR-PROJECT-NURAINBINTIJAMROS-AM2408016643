<?php
require_once __DIR__ . '/../config/cors.php';
setCors();
require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id']) || !in_array($_SESSION['role'], ['student','superadmin'])) {
    echo json_encode(['success' => false, 'message' => 'Student access required.']); exit;
}

$userId = (int) $_SESSION['user_id'];
$method = $_SERVER['REQUEST_METHOD'];
$db     = getDB();

// ── GET: List own products ────────────────────────────────────
if ($method === 'GET') {
    $stmt = $db->prepare("SELECT * FROM products WHERE student_id = ? AND is_active = 1 ORDER BY category, name");
    $stmt->execute([$userId]);
    echo json_encode(['success' => true, 'products' => $stmt->fetchAll()]);
    exit;
}

// ── POST: Add product ─────────────────────────────────────────
if ($method === 'POST') {
    $body     = json_decode(file_get_contents('php://input'), true) ?? [];
    $name     = htmlspecialchars(trim($body['name']     ?? ''), ENT_QUOTES, 'UTF-8');
    $price    = (float) ($body['price']                 ?? 0);
    $category = htmlspecialchars(trim($body['category'] ?? 'Food'), ENT_QUOTES, 'UTF-8');

    if (empty($name))  { echo json_encode(['success' => false, 'message' => 'Product name is required.']); exit; }
    if ($price <= 0)   { echo json_encode(['success' => false, 'message' => 'Price must be greater than 0.']); exit; }

    $validCats = ['Food', 'Drinks', 'Snacks', 'Others'];
    if (!in_array($category, $validCats)) $category = 'Food';

    $stmt = $db->prepare("INSERT INTO products (student_id, name, price, category) VALUES (?, ?, ?, ?)");
    $stmt->execute([$userId, $name, $price, $category]);
    echo json_encode(['success' => true, 'id' => $db->lastInsertId(), 'message' => 'Product added.']);
    exit;
}

// ── PUT: Edit product ─────────────────────────────────────────
if ($method === 'PUT') {
    $id       = (int) ($_GET['id']                      ?? 0);
    $body     = json_decode(file_get_contents('php://input'), true) ?? [];
    $name     = htmlspecialchars(trim($body['name']     ?? ''), ENT_QUOTES, 'UTF-8');
    $price    = (float) ($body['price']                 ?? 0);
    $category = htmlspecialchars(trim($body['category'] ?? 'Food'), ENT_QUOTES, 'UTF-8');

    if (!$id)         { echo json_encode(['success' => false, 'message' => 'Product ID required.']); exit; }
    if (empty($name)) { echo json_encode(['success' => false, 'message' => 'Product name is required.']); exit; }
    if ($price <= 0)  { echo json_encode(['success' => false, 'message' => 'Price must be greater than 0.']); exit; }

    $validCats = ['Food', 'Drinks', 'Snacks', 'Others'];
    if (!in_array($category, $validCats)) $category = 'Food';

    $stmt = $db->prepare("UPDATE products SET name = ?, price = ?, category = ? WHERE id = ? AND student_id = ? AND is_active = 1");
    $stmt->execute([$name, $price, $category, $id, $userId]);
    if ($stmt->rowCount() === 0) { echo json_encode(['success' => false, 'message' => 'Product not found.']); exit; }
    echo json_encode(['success' => true, 'message' => 'Product updated.']);
    exit;
}

// ── DELETE: Remove product ────────────────────────────────────
if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    if (!$id) { echo json_encode(['success' => false, 'message' => 'Product ID required.']); exit; }

    $stmt = $db->prepare("UPDATE products SET is_active = 0 WHERE id = ? AND student_id = ?");
    $stmt->execute([$id, $userId]);
    echo json_encode(['success' => true, 'message' => 'Product deleted.']);
    exit;
}

echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
