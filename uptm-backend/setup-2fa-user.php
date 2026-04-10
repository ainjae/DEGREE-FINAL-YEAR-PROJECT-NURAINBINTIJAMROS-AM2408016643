<?php
session_start();
require_once __DIR__ . '/config/database.php';

// ── Must be logged in ─────────────────────────────────────────
if (empty($_SESSION['user_id'])) {
    header('Location: http://localhost/uptm-html/index.html');
    exit;
}

$userId = $_SESSION['user_id'];
$name   = $_SESSION['name'];
$role   = $_SESSION['role'];

// ── Inline TOTP (self-contained) ──────────────────────────────
class TOTPUser {
    private string $secret;
    private int    $window = 2;

    public function __construct(string $secret) {
        $this->secret = strtoupper(trim($secret));
    }

    public function verify(string $token): bool {
        $token = str_pad(preg_replace('/\D/', '', $token), 6, '0', STR_PAD_LEFT);
        $time  = time();
        for ($i = -$this->window; $i <= $this->window; $i++) {
            $counter = (int) floor($time / 30) + $i;
            if (hash_equals($this->otp($counter), $token)) return true;
        }
        return false;
    }

    public function now(): string {
        return $this->otp((int) floor(time() / 30));
    }

    private function otp(int $counter): string {
        $key    = $this->base32Decode($this->secret);
        $msg    = pack('N*', 0) . pack('N*', $counter);
        $hmac   = hash_hmac('sha1', $msg, $key, true);
        $offset = ord($hmac[19]) & 0x0F;
        $code   = (
            ((ord($hmac[$offset])   & 0x7F) << 24) |
            ((ord($hmac[$offset+1]) & 0xFF) << 16) |
            ((ord($hmac[$offset+2]) & 0xFF) <<  8) |
            (ord($hmac[$offset+3])  & 0xFF)
        ) % 1000000;
        return str_pad((string)$code, 6, '0', STR_PAD_LEFT);
    }

    public static function newSecret(): string {
        $chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $out   = '';
        for ($i = 0; $i < 32; $i++) $out .= $chars[random_int(0, 31)];
        return $out;
    }

    public function qrUrl(string $email, string $issuer = 'UPTM SBSMS'): string {
        $uri = "otpauth://totp/" . rawurlencode("{$issuer}:{$email}")
             . "?secret={$this->secret}&issuer=" . rawurlencode($issuer)
             . "&algorithm=SHA1&digits=6&period=30";
        return 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=' . rawurlencode($uri);
    }

    private function base32Decode(string $b32): string {
        $map  = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $b32  = strtoupper(preg_replace('/[^A-Z2-7]/', '', $b32));
        $buf  = 0; $bits = 0; $out = '';
        foreach (str_split($b32) as $c) {
            $pos = strpos($map, $c);
            if ($pos === false) continue;
            $buf   = ($buf << 5) | $pos;
            $bits += 5;
            if ($bits >= 8) { $bits -= 8; $out .= chr(($buf >> $bits) & 0xFF); }
        }
        return $out;
    }
}

// ── Get user details ──────────────────────────────────────────
$db   = getDB();
$stmt = $db->prepare("SELECT email, totp_enabled FROM users WHERE id = ?");
$stmt->execute([$userId]);
$user = $stmt->fetch();

if (!$user) {
    session_destroy();
    header('Location: http://localhost/uptm-html/index.html');
    exit;
}

$email       = $user['email'];
$totpEnabled = (bool) $user['totp_enabled'];
$result      = null;
$secret      = null;

// ── Handle actions ────────────────────────────────────────────
$action = $_POST['action'] ?? $_GET['action'] ?? '';

// Generate new secret (start fresh setup)
if ($action === 'generate' || ($_SERVER['REQUEST_METHOD'] === 'GET' && !$totpEnabled)) {
    $secret = TOTPUser::newSecret();
    $stmt   = $db->prepare("UPDATE users SET totp_secret = ?, totp_enabled = 0 WHERE id = ?");
    $stmt->execute([$secret, $userId]);
} elseif ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Already enabled — just load existing secret for display
    $stmt   = $db->prepare("SELECT totp_secret FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $row    = $stmt->fetch();
    $secret = $row['totp_secret'] ?? null;
}

// Confirm code to activate
if ($action === 'confirm') {
    $stmt   = $db->prepare("SELECT totp_secret FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $row    = $stmt->fetch();
    $secret = $row['totp_secret'];
    $token  = preg_replace('/\D/', '', $_POST['token'] ?? '');
    $totp   = new TOTPUser($secret);

    if ($totp->verify($token)) {
        $stmt = $db->prepare("UPDATE users SET totp_enabled = 1 WHERE id = ?");
        $stmt->execute([$userId]);
        $totpEnabled = true;
        $result      = 'success';
    } else {
        $result   = 'fail';
        $expected = $totp->now();
    }
}

// Disable 2FA
if ($action === 'disable') {
    $stmt = $db->prepare("UPDATE users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?");
    $stmt->execute([$userId]);
    $totpEnabled = false;
    $secret      = null;
    $result      = 'disabled';
}

// Load QR if secret exists
$qrUrl = null;
if ($secret) {
    $totp  = new TOTPUser($secret);
    $qrUrl = $totp->qrUrl($email);
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
    <title>2FA Setup — UPTM SBSMS</title>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet"/>
    <style>
        *  { margin:0; padding:0; box-sizing:border-box; }
        body { font-family:'Plus Jakarta Sans',sans-serif; background:#f0f4f8; color:#1a2744; min-height:100vh; }
        .navbar { background:#1a3a6b; padding:0 2rem; height:64px; display:flex; align-items:center; justify-content:space-between; }
        .navbar-title { font-family:'Playfair Display',serif; color:#fff; font-size:1.1rem; }
        .navbar-sub   { font-size:0.65rem; color:rgba(255,255,255,0.55); }
        .nav-user { color:rgba(255,255,255,0.8); font-size:0.82rem; display:flex; align-items:center; gap:1rem; }
        .btn-back { background:transparent; color:#fff; border:1.5px solid rgba(255,255,255,0.35); padding:0.4rem 1rem; border-radius:7px; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; font-size:0.78rem; font-weight:600; text-decoration:none; }
        .btn-back:hover { background:rgba(255,255,255,0.12); }
        .wrap  { max-width:520px; margin:2.5rem auto; padding:0 1rem; }
        .card  { background:#fff; border:1px solid #e2e8f2; border-radius:16px; padding:2rem; box-shadow:0 2px 12px rgba(26,58,107,0.08); }
        .card-title { font-family:'Playfair Display',serif; font-size:1.25rem; color:#1a3a6b; margin-bottom:0.35rem; }
        .card-sub   { font-size:0.82rem; color:#64748b; margin-bottom:1.5rem; }
        .status-on  { display:inline-flex; align-items:center; gap:0.4rem; background:#dcfce7; color:#166534; border:1px solid #bbf7d0; padding:0.3rem 0.8rem; border-radius:99px; font-size:0.75rem; font-weight:700; margin-bottom:1.25rem; }
        .status-off { display:inline-flex; align-items:center; gap:0.4rem; background:#fee2e2; color:#991b1b; border:1px solid #fecaca; padding:0.3rem 0.8rem; border-radius:99px; font-size:0.75rem; font-weight:700; margin-bottom:1.25rem; }
        img.qr { border:2px solid #e2e8f2; border-radius:12px; padding:8px; display:block; margin:1rem auto; }
        .secret { background:#f0f4f8; padding:0.7rem 1rem; border-radius:8px; font-family:monospace; font-size:0.85rem; word-break:break-all; letter-spacing:2px; margin:0.5rem 0 1.25rem; text-align:center; }
        .steps { background:#f0f9ff; border:1px solid #bae6fd; border-radius:10px; padding:1rem 1.25rem; margin:1rem 0 1.5rem; }
        .steps li { font-size:0.82rem; color:#0369a1; margin-bottom:0.5rem; line-height:1.5; }
        label  { font-size:0.72rem; font-weight:700; color:#64748b; text-transform:uppercase; letter-spacing:0.06em; display:block; margin-bottom:0.35rem; }
        input[type=text] { width:100%; padding:0.65rem 0.9rem; border:1.5px solid #e2e8f2; border-radius:8px; font-size:1rem; letter-spacing:6px; text-align:center; font-family:'Plus Jakarta Sans',sans-serif; outline:none; }
        input[type=text]:focus { border-color:#1a3a6b; }
        .btn-primary { width:100%; background:#1a3a6b; color:#fff; border:none; padding:0.75rem; border-radius:8px; font-size:0.9rem; font-weight:700; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; margin-top:0.75rem; }
        .btn-primary:hover { background:#2a5298; }
        .btn-danger  { width:100%; background:#fee2e2; color:#991b1b; border:1px solid #fecaca; padding:0.7rem; border-radius:8px; font-size:0.85rem; font-weight:700; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; margin-top:0.5rem; }
        .btn-danger:hover { background:#dc2626; color:#fff; }
        .btn-outline { width:100%; background:transparent; color:#1a3a6b; border:1.5px solid #e2e8f2; padding:0.7rem; border-radius:8px; font-size:0.85rem; font-weight:700; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; margin-top:0.5rem; }
        .btn-outline:hover { border-color:#1a3a6b; background:#f0f4f8; }
        .alert-success { background:#dcfce7; color:#166534; border:1px solid #bbf7d0; padding:0.85rem 1rem; border-radius:8px; font-weight:600; margin-bottom:1rem; }
        .alert-error   { background:#fee2e2; color:#991b1b; border:1px solid #fecaca; padding:0.85rem 1rem; border-radius:8px; font-weight:600; margin-bottom:1rem; }
        .alert-info    { background:#dbeafe; color:#1e40af; border:1px solid #bfdbfe; padding:0.85rem 1rem; border-radius:8px; font-weight:600; margin-bottom:1rem; }
        .divider { border:none; border-top:1px solid #e2e8f2; margin:1.25rem 0; }
        .debug  { font-size:0.75rem; color:#64748b; margin-top:0.4rem; }
    </style>
</head>
<body>

<nav class="navbar">
    <div>
        <div class="navbar-title">UPTM SBSMS</div>
        <div class="navbar-sub">Two-Factor Authentication Setup</div>
    </div>
    <div class="nav-user">
        <span><?= htmlspecialchars($name) ?> (<?= htmlspecialchars($role) ?>)</span>
        <a href="http://localhost/uptm-html/index.html" class="btn-back">← Back to App</a>
    </div>
</nav>

<div class="wrap">
    <div class="card">
        <div class="card-title">Google Authenticator Setup</div>
        <div class="card-sub">Manage two-factor authentication for your account</div>

        <?php if ($result === 'success'): ?>
            <div class="alert-success">✅ 2FA activated successfully! Your account is now protected.</div>
            <div class="status-on">● 2FA Enabled</div>
            <p style="font-size:0.85rem;color:#64748b;margin-bottom:1.25rem">From now on, every login will require your Google Authenticator code.</p>
            <a href="http://localhost/uptm-html/index.html" class="btn-primary" style="display:block;text-align:center;text-decoration:none;padding:0.75rem">Go to Login</a>

        <?php elseif ($result === 'disabled'): ?>
            <div class="alert-info">ℹ️ 2FA has been disabled for your account.</div>
            <div class="status-off">● 2FA Disabled</div>
            <form method="POST">
                <input type="hidden" name="action" value="generate"/>
                <button class="btn-primary" type="submit">Set Up 2FA Again</button>
            </form>

        <?php elseif ($totpEnabled && $result !== 'fail'): ?>
            <!-- Already enabled -->
            <div class="status-on">● 2FA Enabled</div>
            <p style="font-size:0.85rem;color:#64748b;margin-bottom:1.25rem">Your account is protected with Google Authenticator.</p>

            <hr class="divider"/>
            <p style="font-size:0.85rem;font-weight:700;margin-bottom:0.5rem">Re-setup (scan new QR code)</p>
            <p style="font-size:0.82rem;color:#64748b;margin-bottom:1rem">Use this if you lost your phone or got a new device.</p>
            <form method="POST">
                <input type="hidden" name="action" value="generate"/>
                <button class="btn-outline" type="submit">Generate New QR Code</button>
            </form>

            <hr class="divider"/>
            <p style="font-size:0.85rem;font-weight:700;margin-bottom:0.5rem;color:#991b1b">Disable 2FA</p>
            <p style="font-size:0.82rem;color:#64748b;margin-bottom:1rem">This makes your account less secure. Only do this if necessary.</p>
            <form method="POST" onsubmit="return confirm('Are you sure you want to disable 2FA? This reduces your account security.')">
                <input type="hidden" name="action" value="disable"/>
                <button class="btn-danger" type="submit">Disable 2FA</button>
            </form>

        <?php else: ?>
            <!-- Setup flow -->
            <div class="status-off">● 2FA Not Enabled</div>

            <?php if ($result === 'fail'): ?>
                <div class="alert-error">
                    ❌ Incorrect code. Please try again.<br/>
                    <div class="debug">PHP expected: <strong><?= $expected ?></strong> — You entered: <strong><?= htmlspecialchars($_POST['token'] ?? '') ?></strong></div>
                </div>
            <?php endif; ?>

            <p style="font-size:0.85rem;color:#64748b;margin-bottom:1rem">Scan this QR code with Google Authenticator on your phone.</p>

            <?php if ($qrUrl): ?>
                <img src="<?= $qrUrl ?>" width="220" height="220" alt="QR Code" class="qr"/>
                <p style="font-size:0.78rem;color:#64748b;text-align:center;margin-bottom:0.5rem">Or enter this key manually in the app:</p>
                <div class="secret"><?= $secret ?></div>
            <?php endif; ?>

            <div class="steps">
                <ol>
                    <li>Open <strong>Google Authenticator</strong> on your phone</li>
                    <li>Tap <strong>+</strong> → <strong>Scan a QR code</strong></li>
                    <li>Scan the QR code above — <strong>UPTM SBSMS</strong> will appear</li>
                    <li>Enter the 6-digit code shown and click Confirm</li>
                </ol>
            </div>

            <form method="POST">
                <input type="hidden" name="action" value="confirm"/>
                <label>6-digit code from Google Authenticator</label>
                <input type="text" name="token" maxlength="6" placeholder="000000"
                       inputmode="numeric" autocomplete="one-time-code" required/>
                <button class="btn-primary" type="submit">Confirm & Activate 2FA</button>
            </form>

            <form method="POST" style="margin-top:0.5rem">
                <input type="hidden" name="action" value="generate"/>
                <button class="btn-outline" type="submit">Generate New QR Code</button>
            </form>
        <?php endif; ?>
    </div>
</div>

</body>
</html>
