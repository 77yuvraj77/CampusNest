<?php
declare(strict_types=1);

function json_response(array $data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function request_body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') return [];
    $data = json_decode($raw, true);
    if (!is_array($data)) json_response(['error' => 'Invalid JSON request body.'], 400);
    return $data;
}

function current_user(PDO $pdo): ?array {
    if (empty($_SESSION['user_id'])) return null;
    $stmt = $pdo->prepare('SELECT id, name, email, role FROM users WHERE id = ?');
    $stmt->execute([(int) $_SESSION['user_id']]);
    $user = $stmt->fetch();
    if (!$user) unset($_SESSION['user_id']);
    return $user ?: null;
}

function require_user(PDO $pdo): array {
    $user = current_user($pdo);
    if (!$user) json_response(['error' => 'Please sign in to continue.'], 401);
    return $user;
}

function require_admin(PDO $pdo): array {
    $user = require_user($pdo);
    if ($user['role'] !== 'admin') json_response(['error' => 'Administrator access required.'], 403);
    return $user;
}

function clean_string(mixed $value, int $max = 255): string {
    if (!is_string($value) && !is_numeric($value)) return '';
    $text = trim((string) $value);
    return function_exists('mb_substr') ? mb_substr($text, 0, $max) : substr($text, 0, $max);
}

function property_payload(array $data): array {
    $types = ['PG', 'Hostel', 'Shared Room'];
    $policies = ['Any', 'Male', 'Female'];
    $title = clean_string($data['title'] ?? '', 160);
    $city = clean_string($data['city'] ?? '', 80);
    $locality = clean_string($data['locality'] ?? '', 120);
    $address = clean_string($data['address'] ?? '', 255);
    $type = clean_string($data['property_type'] ?? 'PG', 30);
    $policy = clean_string($data['gender_policy'] ?? 'Any', 20);
    $rent = filter_var($data['monthly_rent'] ?? null, FILTER_VALIDATE_FLOAT);
    $deposit = filter_var($data['deposit'] ?? 0, FILTER_VALIDATE_FLOAT);
    $beds = filter_var($data['available_beds'] ?? 1, FILTER_VALIDATE_INT);
    $description = clean_string($data['description'] ?? '', 4000);
    $amenities = $data['amenities'] ?? [];
    if (is_string($amenities)) $amenities = array_map('trim', explode(',', $amenities));
    if (!is_array($amenities)) $amenities = [];
    $amenities = array_values(array_unique(array_filter(array_map(fn($x) => clean_string($x, 40), $amenities))));
    $image = clean_string($data['image_url'] ?? '', 500);
    $contactName = clean_string($data['contact_name'] ?? '', 100);
    $contactPhone = clean_string($data['contact_phone'] ?? '', 25);
    $featured = !empty($data['featured']) ? 1 : 0;

    $errors = [];
    if ($title === '') $errors[] = 'Title is required.';
    if ($city === '') $errors[] = 'City is required.';
    if ($locality === '') $errors[] = 'Locality is required.';
    if ($address === '') $errors[] = 'Address is required.';
    if (!in_array($type, $types, true)) $errors[] = 'Choose a valid property type.';
    if (!in_array($policy, $policies, true)) $errors[] = 'Choose a valid occupancy policy.';
    if ($rent === false || $rent < 0 || $rent > 1000000) $errors[] = 'Enter a valid monthly rent.';
    if ($deposit === false || $deposit < 0 || $deposit > 1000000) $errors[] = 'Enter a valid deposit.';
    if ($beds === false || $beds < 0 || $beds > 500) $errors[] = 'Enter a valid available bed count.';
    if ($description === '') $errors[] = 'Description is required.';
    if ($contactName === '') $errors[] = 'Contact name is required.';
    if ($contactPhone === '') $errors[] = 'Contact phone is required.';
    if ($image !== '' && !filter_var($image, FILTER_VALIDATE_URL)) $errors[] = 'Image URL must be a valid URL.';
    if ($errors) json_response(['error' => implode(' ', $errors)], 422);

    return [
        'title' => $title, 'city' => $city, 'locality' => $locality, 'address' => $address,
        'property_type' => $type, 'gender_policy' => $policy, 'monthly_rent' => $rent,
        'deposit' => $deposit, 'available_beds' => $beds, 'description' => $description,
        'amenities' => json_encode($amenities, JSON_UNESCAPED_UNICODE), 'image_url' => $image ?: null,
        'contact_name' => $contactName, 'contact_phone' => $contactPhone, 'featured' => $featured,
    ];
}

function public_property(array $row): array {
    $row['amenities'] = is_array($row['amenities'] ?? null) ? $row['amenities'] : (json_decode((string)($row['amenities'] ?? '[]'), true) ?: []);
    $row['monthly_rent'] = (float) $row['monthly_rent'];
    $row['deposit'] = (float) $row['deposit'];
    $row['available_beds'] = (int) $row['available_beds'];
    $row['featured'] = (bool) $row['featured'];
    return $row;
}
