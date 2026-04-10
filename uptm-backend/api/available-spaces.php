<?php
require_once __DIR__ . '/../config/cors.php';
setCors();
require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Unauthorised.']); exit;
}

$db = getDB();

// Get all active spaces with their booking counts
$stmt = $db->query("
    SELECT
        s.id,
        s.name,
        s.type,
        s.location,
        s.capacity,
        COUNT(CASE WHEN b.status = 'approved' THEN 1 END) AS approved_count,
        COUNT(CASE WHEN b.status = 'pending'  THEN 1 END) AS pending_count
    FROM spaces s
    LEFT JOIN bookings b ON b.space_id = s.id
    WHERE s.is_active = 1
    GROUP BY s.id
    ORDER BY s.name
");

$spaces = $stmt->fetchAll();

// Calculate availability for each space
foreach ($spaces as &$space) {
    $capacity      = (int) ($space['capacity'] ?? 1);
    $approved      = (int) $space['approved_count'];
    $space['capacity']      = $capacity;
    $space['approved_count'] = $approved;
    $space['slots_left']    = max(0, $capacity - $approved);
    $space['is_full']       = $space['slots_left'] === 0;
}

echo json_encode(['success' => true, 'spaces' => $spaces]);
