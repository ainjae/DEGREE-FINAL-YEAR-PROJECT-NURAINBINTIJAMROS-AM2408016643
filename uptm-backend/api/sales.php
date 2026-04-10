<?php
require_once __DIR__ . '/../config/cors.php';
setCors();
require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id']) || !in_array($_SESSION['role'], ['student','superadmin'])) {
    echo json_encode(['success' => false, 'message' => 'Student access required.']); exit;
}

$userId = (int) $_SESSION['user_id'];
$db     = getDB();

// GET: Fetch all transactions for this student with items
$stmt = $db->prepare("
    SELECT
        t.id, t.reference, t.subtotal, t.tax_amount, t.discount,
        t.total, t.cash_received, t.change_amount, t.created_at,
        b.date AS booking_date, b.time_slot,
        s.name AS space_name, s.location AS space_location
    FROM transactions t
    JOIN bookings b ON t.booking_id = b.id
    JOIN spaces   s ON b.space_id   = s.id
    WHERE t.student_id = ?
    ORDER BY t.created_at DESC
");
$stmt->execute([$userId]);
$transactions = $stmt->fetchAll();

// Get items for each transaction
$itemStmt = $db->prepare("
    SELECT product_name, quantity, unit_price,
           (quantity * unit_price) AS line_total
    FROM transaction_items
    WHERE transaction_id = ?
    ORDER BY id
");

foreach ($transactions as &$txn) {
    $itemStmt->execute([$txn['id']]);
    $txn['items'] = $itemStmt->fetchAll();
}

echo json_encode(['success' => true, 'transactions' => $transactions]);
