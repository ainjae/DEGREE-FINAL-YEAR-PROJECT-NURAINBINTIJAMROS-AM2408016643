<?php
require_once __DIR__ . '/../config/cors.php';
setCors();
require_once __DIR__ . '/../config/database.php';

// Public endpoint — no auth required (shown on login page)
$db = getDB();

// Get active spaces with availability
$stmt = $db->query("
    SELECT
        s.id, s.name, s.type, s.location, s.capacity,
        COUNT(CASE WHEN b.status = 'approved' THEN 1 END) AS approved_count
    FROM spaces s
    LEFT JOIN bookings b ON b.space_id = s.id
    WHERE s.is_active = 1
    GROUP BY s.id
    ORDER BY s.name
");
$spaces = $stmt->fetchAll();

$available = [];
foreach ($spaces as $s) {
    $slotsLeft = max(0, (int)$s['capacity'] - (int)$s['approved_count']);
    $available[] = [
        'name'       => $s['name'],
        'type'       => $s['type'],
        'location'   => $s['location'],
        'capacity'   => (int) $s['capacity'],
        'slots_left' => $slotsLeft,
        'is_full'    => $slotsLeft === 0,
    ];
}

echo json_encode([
    'success'         => true,
    'spaces'          => $available,
    'total_spaces'    => count($available),
    'available_count' => count(array_filter($available, fn($s) => !$s['is_full'])),
]);
