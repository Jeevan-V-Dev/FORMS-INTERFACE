<?php
declare(strict_types=1);

/**
 * Online Application & Registration Processor
 * Validates, formats, and returns submitted registration records as JSON (AJAX)
 * or renders a formatted HTML confirmation sheet for direct POST requests.
 */

function is_ajax_request(): bool
{
    $requestedWith = $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '';
    $accept = $_SERVER['HTTP_ACCEPT'] ?? '';

    return strcasecmp($requestedWith, 'XMLHttpRequest') === 0
        || stripos($accept, 'application/json') !== false;
}

function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function clean_text(string $value): string
{
    $trimmed = trim($value);
    return preg_replace('/\s+/u', ' ', $trimmed) ?? $trimmed;
}

function send_json(int $statusCode, array $payload): never
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    if (is_ajax_request()) {
        send_json(405, [
            'success' => false,
            'message' => 'Method not allowed. Please submit the form using POST.'
        ]);
    }
    header('Location: index.html');
    exit;
}

$data = [
    'full_name'     => clean_text((string) ($_POST['full_name'] ?? '')),
    'email'         => trim((string) ($_POST['email'] ?? '')),
    'phone'         => clean_text((string) ($_POST['phone'] ?? '')),
    'dob'           => trim((string) ($_POST['dob'] ?? '')),
    'nationality'   => clean_text((string) ($_POST['nationality'] ?? '')),
    'gender'        => clean_text((string) ($_POST['gender'] ?? '')),
    'program'       => clean_text((string) ($_POST['program'] ?? '')),
    'study_mode'    => clean_text((string) ($_POST['study_mode'] ?? '')),
    'qualification' => clean_text((string) ($_POST['qualification'] ?? '')),
    'grad_year'     => trim((string) ($_POST['grad_year'] ?? '')),
    'institution'   => clean_text((string) ($_POST['institution'] ?? '')),
    'score'         => clean_text((string) ($_POST['score'] ?? '')),
    'address'       => clean_text((string) ($_POST['address'] ?? '')),
    'city'          => clean_text((string) ($_POST['city'] ?? '')),
    'state'         => clean_text((string) ($_POST['state'] ?? '')),
    'postal_code'   => clean_text((string) ($_POST['postal_code'] ?? '')),
    'bio'           => trim((string) ($_POST['bio'] ?? '')),
];

$rawSkills = $_POST['skills'] ?? [];
$skills = [];
if (is_array($rawSkills)) {
    foreach ($rawSkills as $skill) {
        $cleaned = clean_text((string) $skill);
        if ($cleaned !== '') {
            $skills[] = $cleaned;
        }
    }
}
$skills = array_values(array_unique($skills));

if (mb_strlen($data['bio']) > 500) {
    $data['bio'] = mb_substr($data['bio'], 0, 500);
}

$errors = [];

$requiredMessages = [
    'full_name'     => 'Please enter your full legal name.',
    'email'         => 'Please enter your email address.',
    'phone'         => 'Please enter your phone number.',
    'dob'           => 'Please select your date of birth.',
    'nationality'   => 'Please enter your nationality.',
    'gender'        => 'Please select a gender option.',
    'program'       => 'Please select a program to apply for.',
    'study_mode'    => 'Please choose a preferred study mode.',
    'qualification' => 'Please select your highest qualification.',
    'grad_year'     => 'Please enter your passing year.',
    'institution'   => 'Please enter your institution or university name.',
    'score'         => 'Please enter your percentage or CGPA.',
    'address'       => 'Please enter your street address.',
    'city'          => 'Please enter your city.',
    'state'         => 'Please enter your state or province.',
    'postal_code'   => 'Please enter your postal / ZIP code.',
];

foreach ($requiredMessages as $field => $msg) {
    if ($data[$field] === '') {
        $errors[$field] = $msg;
    }
}

if (!isset($errors['full_name']) && mb_strlen($data['full_name']) < 2) {
    $errors['full_name'] = 'Name must be at least 2 characters.';
}

if (!isset($errors['email']) && filter_var($data['email'], FILTER_VALIDATE_EMAIL) === false) {
    $errors['email'] = 'Please enter a valid email address.';
}

if (!isset($errors['phone']) && !preg_match('/^[+\d\s\-()]{7,20}$/', $data['phone'])) {
    $errors['phone'] = 'Please enter a valid phone number (7–20 digits).';
}

$dobFormatted = $data['dob'];
if (!isset($errors['dob'])) {
    $dobObj = DateTime::createFromFormat('Y-m-d', $data['dob']);
    $dobErrors = DateTime::getLastErrors();
    $hasDateError = $dobObj === false || ($dobErrors !== false && ($dobErrors['warning_count'] > 0 || $dobErrors['error_count'] > 0));
    if ($hasDateError || $dobObj >= new DateTime('today')) {
        $errors['dob'] = 'Please provide a valid date of birth in the past.';
    } else {
        $dobFormatted = $dobObj->format('d F Y');
    }
}

if (!isset($errors['grad_year'])) {
    $yearInt = filter_var($data['grad_year'], FILTER_VALIDATE_INT);
    if ($yearInt === false || $yearInt < 1980 || $yearInt > 2030) {
        $errors['grad_year'] = 'Enter a valid year between 1980 and 2030.';
    }
}

if (!isset($errors['postal_code']) && !preg_match('/^[A-Za-z0-9\s\-]{3,12}$/', $data['postal_code'])) {
    $errors['postal_code'] = 'Please enter a valid postal code.';
}

if (empty($_POST['declaration'])) {
    $errors['declaration'] = 'You must confirm the declaration before submitting.';
}

if ($errors !== []) {
    if (is_ajax_request()) {
        send_json(422, [
            'success' => false,
            'message' => 'Please review the highlighted fields and try again.',
            'errors'  => $errors,
        ]);
    }
}

try {
    $randomHex = strtoupper(bin2hex(random_bytes(3)));
} catch (Throwable $ex) {
    $randomHex = strtoupper(substr(md5((string) microtime(true)), 0, 6));
}

$application = array_merge($data, [
    'skills'        => $skills,
    'dob_formatted' => $dobFormatted,
    'reference_id'  => 'REG-' . date('Y') . '-' . $randomHex,
    'submitted_at'  => date('d M Y, h:i A'),
]);

if (is_ajax_request()) {
    send_json(200, [
        'success'     => true,
        'message'     => 'Application registered successfully.',
        'application' => $application,
    ]);
}

// Non-AJAX fallback: render full styled confirmation or validation error page
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $errors ? 'Validation Error' : 'Registration Confirmation Slip'; ?></title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Libre+Baskerville:wght@700&family=Public+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
    <header class="site-header no-print">
        <div class="container header-inner">
            <div class="brand-block">
                <span class="brand-code">REG-2026</span>
                <div>
                    <h1 class="brand-title">Online Application &amp; Registration</h1>
                    <p class="brand-subtitle">Admissions &amp; Program Enrollment Desk</p>
                </div>
            </div>
            <div class="header-meta">
                <span class="meta-label">Session</span>
                <span class="meta-value">2026&ndash;2027</span>
            </div>
        </div>
    </header>

    <main class="container page-main">
        <?php if ($errors !== []): ?>
            <section class="panel form-panel">
                <div class="alert-box">
                    <strong>Submission incomplete:</strong> Please fix the following errors and resubmit:
                    <ul>
                        <?php foreach ($errors as $error): ?>
                            <li><?php echo e($error); ?></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
                <a href="index.html" class="btn btn-primary">&larr; Return to Application Form</a>
            </section>
        <?php else: ?>
            <section class="panel receipt-panel">
                <div class="receipt-topbar">
                    <div>
                        <span class="receipt-status">Status: Submitted &amp; Recorded</span>
                        <h2>Registration Confirmation Slip</h2>
                    </div>
                    <div class="receipt-ref-box">
                        <span class="receipt-ref-label">Reference No.</span>
                        <strong class="mono-code"><?php echo e($application['reference_id']); ?></strong>
                    </div>
                </div>

                <div class="receipt-meta-strip">
                    <div><span>Applicant:</span> <strong><?php echo e($application['full_name']); ?></strong></div>
                    <div><span>Submitted On:</span> <strong><?php echo e($application['submitted_at']); ?></strong></div>
                </div>

                <div class="receipt-body">
                    <h3 class="table-heading">1. Personal Information</h3>
                    <table class="data-table">
                        <tbody>
                            <tr>
                                <th>Full Legal Name</th>
                                <td><?php echo e($application['full_name']); ?></td>
                                <th>Email Address</th>
                                <td><?php echo e($application['email']); ?></td>
                            </tr>
                            <tr>
                                <th>Phone Number</th>
                                <td><?php echo e($application['phone']); ?></td>
                                <th>Date of Birth</th>
                                <td><?php echo e($application['dob_formatted']); ?></td>
                            </tr>
                            <tr>
                                <th>Gender</th>
                                <td><?php echo e($application['gender']); ?></td>
                                <th>Nationality</th>
                                <td><?php echo e($application['nationality']); ?></td>
                            </tr>
                        </tbody>
                    </table>

                    <h3 class="table-heading">2. Academic &amp; Program Details</h3>
                    <table class="data-table">
                        <tbody>
                            <tr>
                                <th>Selected Program</th>
                                <td><?php echo e($application['program']); ?></td>
                                <th>Study Mode</th>
                                <td><?php echo e($application['study_mode']); ?></td>
                            </tr>
                            <tr>
                                <th>Highest Qualification</th>
                                <td><?php echo e($application['qualification']); ?></td>
                                <th>Passing Year</th>
                                <td><?php echo e($application['grad_year']); ?></td>
                            </tr>
                            <tr>
                                <th>Institution / University</th>
                                <td><?php echo e($application['institution']); ?></td>
                                <th>Percentage / CGPA</th>
                                <td><?php echo e($application['score']); ?></td>
                            </tr>
                        </tbody>
                    </table>

                    <h3 class="table-heading">3. Correspondence &amp; Additional Details</h3>
                    <table class="data-table">
                        <tbody>
                            <tr>
                                <th>Mailing Address</th>
                                <td colspan="3">
                                    <?php echo e($application['address'] . ', ' . $application['city'] . ', ' . $application['state'] . ' - ' . $application['postal_code']); ?>
                                </td>
                            </tr>
                            <tr>
                                <th>Interests / Skills</th>
                                <td colspan="3">
                                    <?php if ($application['skills'] !== []): ?>
                                        <?php foreach ($application['skills'] as $skill): ?>
                                            <span class="skill-tag"><?php echo e($skill); ?></span>
                                        <?php endforeach; ?>
                                    <?php else: ?>
                                        None selected
                                    <?php endif; ?>
                                </td>
                            </tr>
                            <tr>
                                <th>Statement of Purpose</th>
                                <td colspan="3" class="bio-cell">
                                    <?php echo $application['bio'] !== '' ? e($application['bio']) : 'None provided'; ?>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div class="receipt-actions no-print">
                    <button type="button" onclick="window.print()" class="btn btn-primary">Print Confirmation Slip</button>
                    <a href="index.html" class="btn btn-outline">Submit New Application</a>
                </div>
            </section>
        <?php endif; ?>
    </main>
</body>
</html>
