<?php
require_once __DIR__ . '/../config/cors.php';
setCors();
require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id']) || $_SESSION['role'] !== 'student') {
    echo json_encode(['success' => false, 'message' => 'Student access required.']); exit;
}

$userId = (int) $_SESSION['user_id'];
$method = $_SERVER['REQUEST_METHOD'];
$db     = getDB();

// ── GET: Fetch current DuitNow QR image ───────────────────────
if ($method === 'GET') {
    $stmt = $db->prepare("SELECT duitnow_qr FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    echo json_encode([
        'success' => true,
        'has_qr'  => !empty($row['duitnow_qr']),
        'qr_url'  => !empty($row['duitnow_qr'])
            ? 'http://localhost/uptm-backend/uploads/' . $row['duitnow_qr']
            : null,
    ]);
    exit;
}

// ── POST: Upload DuitNow QR image ─────────────────────────────
if ($method === 'POST') {
    if (empty($_FILES['qr_image'])) {
        echo json_encode(['success' => false, 'message' => 'No image uploaded.']); exit;
    }

    $file     = $_FILES['qr_image'];
    $maxSize  = 5 * 1024 * 1024; // 5MB
    $allowed  = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];

    if ($file['error'] !== UPLOAD_ERR_OK) {
        echo json_encode(['success' => false, 'message' => 'Upload error. Please try again.']); exit;
    }
    if ($file['size'] > $maxSize) {
        echo json_encode(['success' => false, 'message' => 'Image too large. Max size is 5MB.']); exit;
    }
    if (!in_array($file['type'], $allowed)) {
        echo json_encode(['success' => false, 'message' => 'Only JPG, PNG or WebP images are allowed.']); exit;
    }

    // Delete old QR if exists
    $stmt = $db->prepare("SELECT duitnow_qr FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $old = $stmt->fetch();
    if (!empty($old['duitnow_qr'])) {
        $oldPath = __DIR__ . '/../uploads/' . $old['duitnow_qr'];
        if (file_exists($oldPath)) unlink($oldPath);
    }

    // Save new file
    $ext      = pathinfo($file['name'], PATHINFO_EXTENSION);
    $filename = 'duitnow_' . $userId . '_' . time() . '.' . strtolower($ext);
    $destPath = __DIR__ . '/../uploads/' . $filename;

    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        echo json_encode(['success' => false, 'message' => 'Failed to save image.']); exit;
    }

    // Save filename to DB
    $stmt = $db->prepare("UPDATE users SET duitnow_qr = ? WHERE id = ?");
    $stmt->execute([$filename, $userId]);

    echo json_encode([
        'success' => true,
        'qr_url'  => 'http://localhost/uptm-backend/uploads/' . $filename,
        'message' => 'DuitNow QR uploaded successfully.',
    ]);
    exit;
}

// ── DELETE: Remove QR image ───────────────────────────────────
if ($method === 'DELETE') {
    $stmt = $db->prepare("SELECT duitnow_qr FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    if (!empty($row['duitnow_qr'])) {
        $path = __DIR__ . '/../uploads/' . $row['duitnow_qr'];
        if (file_exists($path)) unlink($path);
        $stmt = $db->prepare("UPDATE users SET duitnow_qr = NULL WHERE id = ?");
        $stmt->execute([$userId]);
    }
    echo json_encode(['success' => true, 'message' => 'QR removed.']);
    exit;
}

echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
