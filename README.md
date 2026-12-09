# Online Application & Registration Web Application

A classic, interactive multi-step online registration portal built with **HTML5**, **CSS3**, **JavaScript**, **jQuery**, and **PHP**.

## Features

- **3-Step Smooth Interactive Wizard**:
  - **Step 1**: Personal Information (Name, Email, Phone, Date of Birth, Nationality, Gender)
  - **Step 2**: Academic & Program Details (Program, Study Mode, Qualification, Passing Year, Institution, Score/CGPA)
  - **Step 3**: Residential Address, Technical Interests/Skills, Statement of Purpose (with live character counter), and Declaration
- **jQuery Transitions & Validation**:
  - Smooth `fadeOut` / `fadeIn` transitions between form steps and from the form to the formatted application summary.
  - Client-side field validation with inline errors and automatic focus on invalid fields.
  - Asynchronous submission (`$.ajax`) to `process.php` with loading spinner feedback.
- **PHP Server-Side Processing (`process.php`)**:
  - Validates and sanitizes all fields on the server, generates a unique Reference ID (`REG-YYYY-XXXXXX`), formats dates, and returns JSON for AJAX requests (or renders a complete styled HTML confirmation page for non-AJAX POST requests).
- **Classic Styled & Printable Summary View**:
  - Displays the submitted details in an official formatted card with `@media print` support (`Print / Save PDF`).

## Project Structure

```text
wtl2/
├── index.html      # Main registration form & formatted result container
├── process.php     # PHP validation, formatting, and JSON / HTML response handler
├── css/
│   └── style.css   # Classic editorial styling, smooth animations, and print styles
├── js/
│   └── app.js      # jQuery multi-step transitions, validation, and AJAX submission
└── README.md
```

## How to Run Locally

Because `process.php` executes on a PHP server, serve the project through PHP (rather than opening `index.html` via `file://`):

### Option 1: PHP Built-in Server
```bash
php -S localhost:8000
```
Then open `http://localhost:8000` in your browser.

### Option 2: XAMPP / WAMP / Laragon
1. Copy or link the `wtl2` folder into your web root (e.g., `C:\xampp\htdocs\wtl2`).
2. Start **Apache** from your control panel.
3. Visit `http://localhost/wtl2/`.
