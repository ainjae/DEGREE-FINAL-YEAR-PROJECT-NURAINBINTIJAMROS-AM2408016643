<?php
/**
 * Standalone TOTP (Time-based One-Time Password) implementation
 * Compatible with Google Authenticator — no Composer required
 */
class TOTP {
    private string $secret;
    private int    $digits    = 6;
    private int    $period    = 30;
    private string $algorithm = 'sha1';
    private int    $window    = 2; // Allow 2 periods either side for clock drift

    public function __construct(string $base32Secret) {
        $this->secret = strtoupper(trim($base32Secret));
    }

    /** Verify a token */
    public function verify(string $token, int $timestamp = null): bool {
        $timestamp = $timestamp ?? time();
        $token     = str_pad(preg_replace('/\D/', '', $token), $this->digits, '0', STR_PAD_LEFT);

        for ($i = -$this->window; $i <= $this->window; $i++) {
            $counter = (int) floor($timestamp / $this->period) + $i;
            if (hash_equals($this->generateOTP($counter), $token)) {
                return true;
            }
        }
        return false;
    }

    /** Get current code (for debugging) */
    public function now(): string {
        return $this->generateOTP((int) floor(time() / $this->period));
    }

    /** Get code for a specific timestamp (for debugging) */
    public function codeAt(int $timestamp): string {
        return $this->generateOTP((int) floor($timestamp / $this->period));
    }

    /** Generate OTP for a counter value */
    private function generateOTP(int $counter): string {
        $secretBytes  = $this->base32Decode($this->secret);
        $counterBytes = pack('N*', 0) . pack('N*', $counter);
        $hmac         = hash_hmac($this->algorithm, $counterBytes, $secretBytes, true);
        $offset       = ord($hmac[strlen($hmac) - 1]) & 0x0F;
        $code         = (
            ((ord($hmac[$offset])     & 0x7F) << 24) |
            ((ord($hmac[$offset + 1]) & 0xFF) << 16) |
            ((ord($hmac[$offset + 2]) & 0xFF) << 8)  |
            (ord($hmac[$offset + 3])  & 0xFF)
        ) % (10 ** $this->digits);
        return str_pad((string) $code, $this->digits, '0', STR_PAD_LEFT);
    }

    /** Generate a new random Base32 secret */
    public static function generateSecret(): string {
        $chars  = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $secret = '';
        for ($i = 0; $i < 32; $i++) {
            $secret .= $chars[random_int(0, 31)];
        }
        return $secret;
    }

    /** Get the otpauth:// URI for QR code generation */
    public function getQRUri(string $email, string $issuer = 'UPTM SBSMS'): string {
        $label = rawurlencode("{$issuer}:{$email}");
        return "otpauth://totp/{$label}?secret={$this->secret}&issuer=" . rawurlencode($issuer) . "&algorithm=SHA1&digits={$this->digits}&period={$this->period}";
    }

    /** Decode Base32 string to bytes */
    private function base32Decode(string $base32): string {
        $base32  = strtoupper(preg_replace('/[^A-Z2-7]/', '', $base32));
        $chars   = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $buffer  = 0;
        $bits    = 0;
        $output  = '';
        foreach (str_split($base32) as $char) {
            $pos = strpos($chars, $char);
            if ($pos === false) continue;
            $buffer = ($buffer << 5) | $pos;
            $bits  += 5;
            if ($bits >= 8) {
                $bits   -= 8;
                $output .= chr(($buffer >> $bits) & 0xFF);
            }
        }
        return $output;
    }
}
