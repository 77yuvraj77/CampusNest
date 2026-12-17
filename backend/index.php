<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/helpers.php';

header('Cache-Control: no-store');
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#^/api/?#', '', $uriPath);
$path = trim($path, '/');
$segments = $path === '' ? [] : explode('/', $path);
$body = in_array($method, ['POST', 'PUT', 'PATCH'], true) ? request_body() : [];

if ($method === 'GET' && $path === 'health') json_response(['ok' => true, 'app' => 'CampusNest API']);

// Public property catalogue and detail.
if (($segments[0] ?? '') === 'properties' && $method === 'GET') {
    if (isset($segments[1]) && ctype_digit($segments[1])) {
        $stmt = $pdo->prepare("SELECT * FROM properties WHERE id = ? AND status = 'published'");
        $stmt->execute([(int)$segments[1]]);
        $property = $stmt->fetch();
        if (!$property) json_response(['error' => 'Property not found.'], 404);
        json_response(['property' => public_property($property)]);
    }
    $where = ["status = 'published'"];
    $params = [];
    $q = clean_string($_GET['q'] ?? '', 100);
    $city = clean_string($_GET['city'] ?? '', 80);
    $type = clean_string($_GET['type'] ?? '', 30);
    $policy = clean_string($_GET['gender'] ?? '', 20);
    if ($q !== '') {
        $where[] = '(title LIKE ? OR city LIKE ? OR locality LIKE ? OR description LIKE ?)';
        $like = '%' . $q . '%'; array_push($params, $like, $like, $like, $like);
    }
    if ($city !== '') { $where[] = 'city LIKE ?'; $params[] = '%' . $city . '%'; }
    if (in_array($type, ['PG','Hostel','Shared Room'], true)) { $where[] = 'property_type = ?'; $params[] = $type; }
    if (in_array($policy, ['Any','Male','Female'], true)) { $where[] = '(gender_policy = ? OR gender_policy = ?)'; $params[] = $policy; $params[] = 'Any'; }
    if (isset($_GET['min_rent']) && is_numeric($_GET['min_rent'])) { $where[] = 'monthly_rent >= ?'; $params[] = max(0, (float)$_GET['min_rent']); }
    if (isset($_GET['max_rent']) && is_numeric($_GET['max_rent'])) { $where[] = 'monthly_rent <= ?'; $params[] = max(0, (float)$_GET['max_rent']); }
    $sort = clean_string($_GET['sort'] ?? 'recommended', 20);
    $order = match ($sort) { 'rent_low' => 'monthly_rent ASC', 'rent_high' => 'monthly_rent DESC', 'newest' => 'created_at DESC', default => 'featured DESC, created_at DESC' };
    $sql = 'SELECT * FROM properties WHERE ' . implode(' AND ', $where) . " ORDER BY {$order} LIMIT 100";
    $stmt = $pdo->prepare($sql); $stmt->execute($params);
    $properties = array_map('public_property', $stmt->fetchAll());
    json_response(['properties' => $properties, 'count' => count($properties)]);
}

// Authentication.
if ($path === 'auth/register' && $method === 'POST') {
    $name = clean_string($body['name'] ?? '', 100);
    $email = strtolower(clean_string($body['email'] ?? '', 190));
    $password = (string)($body['password'] ?? '');
    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
        json_response(['error' => 'Enter a name, valid email, and password with at least 8 characters.'], 422);
    }
    try {
        $stmt = $pdo->prepare("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'student')");
        $stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT)]);
        session_regenerate_id(true); $_SESSION['user_id'] = (int)$pdo->lastInsertId();
        json_response(['user' => current_user($pdo)], 201);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') json_response(['error' => 'An account with this email already exists.'], 409);
        throw $e;
    }
}
if ($path === 'auth/login' && $method === 'POST') {
    $email = strtolower(clean_string($body['email'] ?? '', 190));
    $password = (string)($body['password'] ?? '');
    $stmt = $pdo->prepare('SELECT id,password_hash FROM users WHERE email = ?'); $stmt->execute([$email]);
    $record = $stmt->fetch();
    if (!$record || !password_verify($password, $record['password_hash'])) json_response(['error' => 'Email or password is incorrect.'], 401);
    session_regenerate_id(true); $_SESSION['user_id'] = (int)$record['id'];
    json_response(['user' => current_user($pdo)]);
}
if ($path === 'auth/me' && $method === 'GET') json_response(['user' => current_user($pdo)]);
if ($path === 'auth/logout' && $method === 'POST') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', $params['secure'], $params['httponly']);
    }
    session_destroy(); json_response(['ok' => true]);
}

// Student favourites.
if ($path === 'favorites' && $method === 'GET') {
    $user = require_user($pdo);
    $stmt = $pdo->prepare('SELECT p.* FROM favorites f JOIN properties p ON p.id=f.property_id WHERE f.user_id=? AND p.status="published" ORDER BY f.created_at DESC');
    $stmt->execute([$user['id']]);
    json_response(['properties' => array_map('public_property', $stmt->fetchAll())]);
}
if ($path === 'favorites' && $method === 'POST') {
    $user = require_user($pdo); $propertyId = filter_var($body['property_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$propertyId) json_response(['error' => 'A valid property is required.'], 422);
    $stmt = $pdo->prepare("SELECT id FROM properties WHERE id=? AND status='published'"); $stmt->execute([$propertyId]);
    if (!$stmt->fetch()) json_response(['error' => 'Property not found.'], 404);
    $stmt = $pdo->prepare('INSERT IGNORE INTO favorites (user_id,property_id) VALUES (?,?)'); $stmt->execute([$user['id'], $propertyId]);
    json_response(['saved' => true]);
}
if (($segments[0] ?? '') === 'favorites' && isset($segments[1]) && ctype_digit($segments[1]) && $method === 'DELETE') {
    $user = require_user($pdo); $stmt = $pdo->prepare('DELETE FROM favorites WHERE user_id=? AND property_id=?'); $stmt->execute([$user['id'], (int)$segments[1]]);
    json_response(['saved' => false]);
}

// Student inquiries.
if ($path === 'inquiries' && $method === 'POST') {
    $user = require_user($pdo);
    $propertyId = filter_var($body['property_id'] ?? null, FILTER_VALIDATE_INT);
    $message = clean_string($body['message'] ?? '', 1200);
    if (!$propertyId || strlen($message) < 10) json_response(['error' => 'Choose a property and enter a message of at least 10 characters.'], 422);
    $stmt = $pdo->prepare("SELECT id FROM properties WHERE id=? AND status='published'"); $stmt->execute([$propertyId]);
    if (!$stmt->fetch()) json_response(['error' => 'Property not found.'], 404);
    $stmt = $pdo->prepare('INSERT INTO inquiries (user_id,property_id,message) VALUES (?,?,?)'); $stmt->execute([$user['id'],$propertyId,$message]);
    json_response(['ok' => true, 'inquiry_id' => (int)$pdo->lastInsertId()], 201);
}

// Admin dashboard.
if (($segments[0] ?? '') === 'admin') {
    require_admin($pdo);
    if ($path === 'admin/summary' && $method === 'GET') {
        $properties = (int)$pdo->query("SELECT COUNT(*) FROM properties WHERE status='published'")->fetchColumn();
        $students = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role='student'")->fetchColumn();
        $newInquiries = (int)$pdo->query("SELECT COUNT(*) FROM inquiries WHERE status='new'")->fetchColumn();
        $allInquiries = (int)$pdo->query('SELECT COUNT(*) FROM inquiries')->fetchColumn();
        json_response(['summary' => ['properties'=>$properties,'students'=>$students,'new_inquiries'=>$newInquiries,'all_inquiries'=>$allInquiries]]);
    }
    if ($path === 'admin/properties' && $method === 'GET') {
        $stmt = $pdo->query('SELECT * FROM properties ORDER BY created_at DESC');
        json_response(['properties'=>array_map('public_property',$stmt->fetchAll())]);
    }
    if ($path === 'admin/properties' && $method === 'POST') {
        $p = property_payload($body);
        $columns = implode(',', array_keys($p)); $marks = implode(',', array_fill(0, count($p), '?'));
        $stmt = $pdo->prepare("INSERT INTO properties ({$columns}) VALUES ({$marks})"); $stmt->execute(array_values($p));
        json_response(['property_id'=>(int)$pdo->lastInsertId()], 201);
    }
    if (($segments[1] ?? '') === 'properties' && isset($segments[2]) && ctype_digit($segments[2])) {
        $id = (int)$segments[2];
        if ($method === 'PUT') {
            $p = property_payload($body); $assignments = implode(',', array_map(fn($key)=>"{$key}=?", array_keys($p)));
            $stmt = $pdo->prepare("UPDATE properties SET {$assignments} WHERE id=?"); $stmt->execute([...array_values($p),$id]);
            if ($stmt->rowCount() === 0) { $check=$pdo->prepare('SELECT id FROM properties WHERE id=?'); $check->execute([$id]); if (!$check->fetch()) json_response(['error'=>'Property not found.'],404); }
            json_response(['ok'=>true]);
        }
        if ($method === 'DELETE') {
            $stmt=$pdo->prepare("UPDATE properties SET status='archived' WHERE id=?"); $stmt->execute([$id]);
            json_response(['ok'=>true]);
        }
    }
    if ($path === 'admin/inquiries' && $method === 'GET') {
        $stmt = $pdo->query('SELECT i.id,i.message,i.status,i.created_at,u.name AS student_name,u.email AS student_email,p.title AS property_title,p.city AS property_city FROM inquiries i JOIN users u ON u.id=i.user_id JOIN properties p ON p.id=i.property_id ORDER BY i.created_at DESC');
        json_response(['inquiries'=>$stmt->fetchAll()]);
    }
    if (($segments[1] ?? '') === 'inquiries' && isset($segments[2]) && ctype_digit($segments[2]) && $method === 'PATCH') {
        $status = clean_string($body['status'] ?? '', 20);
        if (!in_array($status, ['new','contacted','closed'], true)) json_response(['error'=>'Invalid inquiry status.'],422);
        $stmt=$pdo->prepare('UPDATE inquiries SET status=? WHERE id=?'); $stmt->execute([$status,(int)$segments[2]]);
        json_response(['ok'=>true]);
    }
}

json_response(['error' => 'Endpoint not found.'], 404);
