<?php
require_once __DIR__ . '/../config/cors.php';
setCors();







require_once __DIR__ . '/../config/database.php';

// ── Auth check ────────────────────────────────────────────────
if (empty($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Unauthorised. Please log in.']); exit;
}

$userId = (int) $_SESSION['user_id'];
$role   = $_SESSION['role'];
$method = $_SERVER['REQUEST_METHOD'];
$db     = getDB();

// ── GET: List bookings ────────────────────────────────────────
if ($method === 'GET') {
    if (in_array($role, ['admin', 'superadmin'])) {
        $stmt = $db->query("
            SELECT b.*, u.name AS student_name, u.matric_number,
                   s.name AS space_name, s.type AS space_type, s.location AS space_location
            FROM bookings b
            JOIN users  u ON b.student_id = u.id
            JOIN spaces s ON b.space_id   = s.id
            ORDER BY b.created_at DESC
        ");
    } else {
        $stmt = $db->prepare("
            SELECT b.*, s.name AS space_name, s.type AS space_type,
                   s.location AS space_location, s.id AS space_id
            FROM bookings b
            LEFT JOIN spaces s ON b.space_id = s.id AND s.is_active = 1
            WHERE b.student_id = ?
            ORDER BY b.created_at DESC
        ");
        $stmt->execute([$userId]);
    }
    echo json_encode(['success' => true, 'bookings' => $stmt->fetchAll()]);
    exit;
}

// ── POST: Create booking ──────────────────────────────────────
if ($method === 'POST') {
    if (!in_array($role, ['student', 'superadmin'])) {
        echo json_encode(['success' => false, 'message' => 'Only students can submit booking requests.']); exit;
    }

    $body     = json_decode(file_get_contents('php://input'), true) ?? [];
    $spaceId  = (int) ($body['space_id']  ?? 0);
    $date     = trim($body['date']        ?? '');
    $timeSlot = trim($body['time_slot']   ?? '8:00 AM - 5:00 PM');
    $purpose  = htmlspecialchars(trim($body['purpose'] ?? ''), ENT_QUOTES, 'UTF-8');

    if (!$spaceId)       { echo json_encode(['success' => false, 'message' => 'Please select a space.']);        exit; }
    if (empty($date))    { echo json_encode(['success' => false, 'message' => 'Please select a date.']);         exit; }
    if (empty($purpose)) { echo json_encode(['success' => false, 'message' => 'Please describe your purpose.']); exit; }
    if (!DateTime::createFromFormat('Y-m-d', $date)) {
        echo json_encode(['success' => false, 'message' => 'Invalid date format.']); exit;
    }

    // ── Wrap everything in a transaction with a lock ──────────────
    // This prevents race conditions when multiple students submit at the same time.
    // FOR UPDATE locks the space row so no other transaction can read or modify it
    // until this one completes — only one booking can be processed at a time.
    try {
        $db->beginTransaction();

        // Lock the space row to prevent concurrent submissions
        $stmt = $db->prepare("SELECT id, capacity FROM spaces WHERE id = ? AND is_active = 1 FOR UPDATE");
        $stmt->execute([$spaceId]);
        $space = $stmt->fetch();

        if (!$space) {
            $db->rollBack();
            echo json_encode(['success' => false, 'message' => 'Selected space is unavailable.']); exit;
        }

        // ── Check 1: No double booking ────────────────────────────
        // Same student cannot book the same space on the same date
        $stmt = $db->prepare("
            SELECT id FROM bookings
            WHERE student_id = ? AND space_id = ? AND date = ?
            AND status IN ('pending', 'approved')
        ");
        $stmt->execute([$userId, $spaceId, $date]);
        if ($stmt->fetch()) {
            $db->rollBack();
            echo json_encode(['success' => false, 'message' => 'You already have a booking for this space on this date. Please choose a different space or date.']); exit;
        }

        // ── Check 2: No overbooking ───────────────────────────────
        // Count approved bookings for this space on this date
        $stmt = $db->prepare("
            SELECT COUNT(*) AS booked FROM bookings
            WHERE space_id = ? AND date = ? AND status = 'approved'
        ");
        $stmt->execute([$spaceId, $date]);
        $booked   = (int) $stmt->fetch()['booked'];
        $capacity = (int) $space['capacity'];

        if ($booked >= $capacity) {
            $db->rollBack();
            echo json_encode(['success' => false, 'message' => 'This space is fully booked on the selected date. Please choose a different date or space.']); exit;
        }

        // ── All checks passed — insert the booking ────────────────
        $stmt = $db->prepare("
            INSERT INTO bookings (student_id, space_id, date, time_slot, purpose)
            VALUES (?, ?, ?, ?, ?)
        ");
        $stmt->execute([$userId, $spaceId, $date, $timeSlot, $purpose]);

        $db->commit();
        auditLog($db, $userId, 'CREATE_BOOKING', "Booking submitted for space ID {$spaceId} on {$date}");
        echo json_encode(['success' => true, 'message' => 'Booking submitted successfully.']);
        exit;

    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(['success' => false, 'message' => 'Booking failed due to a server error. Please try again.']); exit;
    }
}

// ── PUT: Approve or reject ────────────────────────────────────
if ($method === 'PUT') {
    if (!in_array($role, ['admin', 'superadmin'])) {
        echo json_encode(['success' => false, 'message' => 'Admin access required.']); exit;
    }

    $id     = (int) ($_GET['id'] ?? 0);
    $body   = json_decode(file_get_contents('php://input'), true) ?? [];
    $status = trim($body['status'] ?? '');

    if (!$id) { echo json_encode(['success' => false, 'message' => 'Booking ID required.']); exit; }
    if (!in_array($status, ['approved', 'rejected'])) {
        echo json_encode(['success' => false, 'message' => 'Status must be approved or rejected.']); exit;
    }

    try {
        $db->beginTransaction();

        // Lock the booking row — prevents two admins approving simultaneously
        $stmt = $db->prepare("SELECT space_id, date, status FROM bookings WHERE id = ? FOR UPDATE");
        $stmt->execute([$id]);
        $booking = $stmt->fetch();

        if (!$booking) {
            $db->rollBack();
            echo json_encode(['success' => false, 'message' => 'Booking not found.']); exit;
        }

        if ($booking['status'] !== 'pending') {
            $db->rollBack();
            echo json_encode(['success' => false, 'message' => 'This booking has already been reviewed.']); exit;
        }

        // If approving — check capacity with a lock
        if ($status === 'approved') {
            $stmt2 = $db->prepare("SELECT capacity FROM spaces WHERE id = ? FOR UPDATE");
            $stmt2->execute([$booking['space_id']]);
            $space    = $stmt2->fetch();
            $capacity = (int) ($space['capacity'] ?? 1);

            $stmt3 = $db->prepare("
                SELECT COUNT(*) AS booked FROM bookings
                WHERE space_id = ? AND date = ? AND status = 'approved' AND id != ?
            ");
            $stmt3->execute([$booking['space_id'], $booking['date'], $id]);
            $booked = (int) $stmt3->fetch()['booked'];

            if ($booked >= $capacity) {
                $db->rollBack();
                echo json_encode(['success' => false, 'message' => "Cannot approve — this space is already fully booked on {$booking['date']} ({$booked}/{$capacity} slots filled)."]); exit;
            }
        }

        $stmt = $db->prepare("
            UPDATE bookings SET status = ?, reviewed_by = ?, reviewed_at = NOW()
            WHERE id = ?
        ");
        $stmt->execute([$status, $userId, $id]);

        $db->commit();
        auditLog($db, $userId, strtoupper($status) . '_BOOKING', "Booking ID {$id} {$status} by {$_SESSION['name']}");
        echo json_encode(['success' => true, 'message' => "Booking {$status} successfully."]);
        exit;

    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(['success' => false, 'message' => 'Server error. Please try again.']); exit;
    }
}

echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
