<?php
require_once __DIR__ . '/../config/cors.php';
setCors();
require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Unauthorised.']); exit;
}

$userId = (int) $_SESSION['user_id'];
$method = $_SERVER['REQUEST_METHOD'];
$db     = getDB();

// ── POST: Save transaction ────────────────────────────────────
if ($method === 'POST') {
    if (!in_array($_SESSION['role'], ['student','superadmin'])) {
        echo json_encode(['success' => false, 'message' => 'Student access required.']); exit;
    }

    $body      = json_decode(file_get_contents('php://input'), true) ?? [];
    $bookingId = (int)   ($body['booking_id'] ?? 0);
    $subtotal  = (float) ($body['subtotal']   ?? 0);
    $tax       = (float) ($body['tax']        ?? 0);
    $discount  = (float) ($body['discount']   ?? 0);
    $total     = (float) ($body['total']      ?? 0);
    $received  = (float) ($body['received']   ?? 0);
    $change    = (float) ($body['change']     ?? 0);
    $items     = $body['items']                ?? [];

    if (!$bookingId)   { echo json_encode(['success' => false, 'message' => 'Booking ID required.']); exit; }
    if (empty($items)) { echo json_encode(['success' => false, 'message' => 'No items in transaction.']); exit; }

    // Verify booking belongs to student and is approved
    $stmt = $db->prepare("SELECT id FROM bookings WHERE id = ? AND student_id = ? AND status = 'approved'");
    $stmt->execute([$bookingId, $userId]);
    if (!$stmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'Invalid or unapproved booking.']); exit;
    }

    $reference = 'TXN-' . strtoupper(substr(md5(uniqid()), 0, 8));

    $db->beginTransaction();
    try {
        $stmt = $db->prepare("
            INSERT INTO transactions
            (booking_id, student_id, reference, subtotal, tax_amount, discount, total, cash_received, change_amount)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$bookingId, $userId, $reference, $subtotal, $tax, $discount, $total, $received, $change]);
        $txnId = $db->lastInsertId();

        $itemStmt = $db->prepare("
            INSERT INTO transaction_items (transaction_id, product_id, product_name, quantity, unit_price)
            VALUES (?, ?, ?, ?, ?)
        ");
        foreach ($items as $item) {
            $itemStmt->execute([
                $txnId,
                !empty($item['id']) ? (int) $item['id'] : null,
                htmlspecialchars(trim($item['name'] ?? ''), ENT_QUOTES, 'UTF-8'),
                (int)   ($item['qty']   ?? 1),
                (float) ($item['price'] ?? 0),
            ]);
        }

        $db->commit();
        echo json_encode(['success' => true, 'reference' => $reference]);

    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(['success' => false, 'message' => 'Failed to save transaction.']);
    }
    exit;
}

echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
