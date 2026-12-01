<?php
/**
 * Afeliya — обработчик формы заявки.
 * ТОЛЬКО для будущего российского хостинга. НЕ использовать на GitHub Pages
 * (там исполняется только статика). На публикуемом сайте форма работает
 * без бэкенда: WhatsApp + mailto.
 *
 * Установка:
 *  1. Скопировать содержимое папки public/ + index.html в корень сайта хостинга.
 *  2. Поместить send.php рядом (или в /api/) и config.example.php переименовать
 *     в config.php, заполнить значения.
 *  3. Убрать noindex из HTML и раскомментировать Sitemap в robots.txt.
 *  4. В index.html поменять action-логику формы на POST к send.php
 *     (в app.js: вместо openWA() — form.submit() на этот адрес).
 *
 * Безопасность: без БД и конкатенации SQL, без секретов в коде,
 * заголовки безопасности заданы, лог ограничен по размеру.
 */

declare(strict_types=1);

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Frame-Options: DENY');

$configFile = __DIR__ . '/config.php';
if (!is_file($configFile)) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Ошибка конфигурации сервера. Создайте config.php по образцу config.example.php.');
}
$config = require $configFile;

/* --- Только POST, разумный объём --- */
$ok = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';
if ($ok) {
    $len = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($len <= 0 || $len > 16000) {
        $ok = false;
    }
}
if (!$ok) {
    header('Location: index.html');
    exit;
}

/* --- Поля --- */
$name    = trim((string)($_POST['name'] ?? ''));
$contact = trim((string)($_POST['contact'] ?? ''));
$service = trim((string)($_POST['service'] ?? ''));
$message = trim((string)($_POST['message'] ?? ''));
$consent = (($_POST['consent'] ?? '') === 'on');

$errors = [];
if (mb_strlen($name, 'UTF-8') < 2 || mb_strlen($name, 'UTF-8') > 100) {
    $errors[] = 'name';
}
if (mb_strlen($contact, 'UTF-8') < 5 || mb_strlen($contact, 'UTF-8') > 200) {
    $errors[] = 'contact';
}
if (mb_strlen($message, 'UTF-8') > 3000) {
    $message = mb_substr($message, 0, 3000, 'UTF-8');
}
if (!$consent) {
    $errors[] = 'consent';
}

if ($errors !== []) {
    header('Location: index.html#contacts');
    exit;
}

/* --- Лог (без бесконечного роста) --- */
if (!empty($config['log_enabled'])) {
    $logDir = __DIR__ . '/logs';
    $logFile = $logDir . '/applications.log';
    if (!is_dir($logDir)) {
        @mkdir($logDir, 0750, true);
    }
    if (is_file($logFile) && filesize($logFile) > 512 * 1024) {
        @rename($logFile, $logFile . '.old');
    }
    $line = sprintf(
        "[%s] name=%s | contact=%s | service=%s | msg=%s | ip=%s\n",
        date('d.m.Y H:i:s'),
        $name,
        $contact,
        mb_substr($service, 0, 80, 'UTF-8'),
        mb_substr($message, 0, 300, 'UTF-8'),
        (string)($_SERVER['REMOTE_ADDR'] ?? '')
    );
    @file_put_contents($logFile, $line, FILE_APPEND | LOCK_EX);
}

/* --- Письмо (plain text, без HTML-вставок пользователя) --- */
$subject = 'Заявка с сайта Afeliya' . ($service !== '' ? ': ' . mb_substr($service, 0, 60, 'UTF-8') : '');
$lines = [
    'Заявка с сайта Afeliya',
    '--------------------------------',
    'Имя: ' . $name,
    'Контакт: ' . $contact,
    'Что нужно: ' . ($service !== '' ? $service : '—'),
    'Пожелания: ' . ($message !== '' ? $message : '—'),
    '--------------------------------',
    'Дата: ' . date('d.m.Y H:i:s'),
];
$body = implode("\n", $lines);

$from = $config['from_email'] ?? 'no-reply@localhost';
$headers = 'From: ' . $from . "\r\n" . 'X-Mailer: PHP/' . PHP_VERSION . "\r\n";

$sent = @mail(
    $config['to_email'],
    $subject,
    $body,
    $headers
);

/* Переход на страницу спасибо; если письмо не ушло — та же страница,
   но заявка остаётся в логе, поэтому ничего не теряется. */
header('Location: ' . ($sent ? 'thanks.html' : 'thanks.html?sent=0'));
exit;
