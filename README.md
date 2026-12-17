# CivicEye — AI-Powered Civic Issue Reporting & Emergency SOS Platform

CivicEye connects citizens, municipal departments, and emergency responders in one platform. Citizens submit geo-tagged issue photos that are automatically classified by an on-device/local MobileNetV2 CNN model and routed to the responsible department, while SOS alerts route directly to Police, Fire, Ambulance, or Disaster teams.

---

## Features

- **Citizen Portal**
  - JWT-authenticated login and registration (`POST /api/auth/login/`, `/api/auth/register/`).
  - Live dashboard with report statistics and donut chart overview.
  - **AI Photo Reporting**: Upload an issue photo -> MobileNetV2 CNN (`trained_model/civic_cnn.h5`) classifies into `electricity`, `water`, `garbage`, `roads`, `vandalism`, or `other` (with text-rule fallback and optional manual category override) and auto-assigns the matching department.
  - **Real-Time Tracking**: Filter reports (`All`, `Pending`, `In Progress`, `Resolved`), view timeline progress, and read department staff updates.
  - **One-Tap SOS Alerts**: Send GPS-tagged emergency alerts directly to **Police (`100`)**, **Fire (`101`)**, **Ambulance (`102`)**, or **Disaster Management (`1149`)**.
- **Department Staff Portal**
  - Isolated per-department view (`Electricity`, `Water`, `Garbage`, `Roads`, `Vandalism`, `Other`).
  - Status management (`Pending` -> `In Progress` -> `Resolved`), search/filtering, location map links, and citizen-visible comments.
- **SOS Responder Dashboard**
  - Dedicated emergency alert dashboard for `police`, `fire`, `ambulance`, and `disaster` staff with live polling, pending alert banner/siren, and one-tap navigation.

---

## Project Structure

```text
CivicEye/
├── civiceye_backend/          # Django 5.2 + DRF + TensorFlow/Keras backend
│   ├── accounts/              # Auth, JWT, StaffProfile
│   ├── civiceye/              # Django settings & root URLs
│   ├── reports/               # Reports, Departments, SOS, AI detection, seed_demo command
│   ├── trained_model/         # Pre-trained MobileNetV2 model (civic_cnn.h5)
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── MyNewApp/                  # Expo (SDK 57) + React Native / Expo Router frontend
│   ├── app/                   # Welcome, Auth, Citizen, Staff & SOS screens
│   ├── components/            # Cross-platform map & UI components
│   ├── context/               # AuthContext (role-based routing)
│   ├── services/              # API client with auto host resolution
│   ├── utils/                 # Cross-platform alert/confirm helpers
│   ├── package.json
│   └── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

Make sure the following are installed before starting:

- **Python 3.10, 3.11, or 3.12** (Python 3.12 recommended; TensorFlow does not support Python 3.13+ on all platforms)
- **Node.js 18+** and **npm**
- *(Optional for mobile testing)* **Expo Go** app on iOS/Android (on the same Wi-Fi network as your computer)

---

## Local Setup Guide (Step-by-Step)

### 1. Clone the Repository

```bash
git clone https://github.com/shisamstha/CivicEye.git
cd CivicEye
```

---

### 2. Backend Setup (`civiceye_backend`)

#### Windows (PowerShell)
```powershell
cd civiceye_backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 0.0.0.0:8000
```

> **Windows PowerShell Note**: If `Activate.ps1` or `npx` is blocked by execution policy, run:
> ```powershell
> .\venv\Scripts\python.exe manage.py migrate
> .\venv\Scripts\python.exe manage.py seed_demo
> .\venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000
> ```
> And use `npm.cmd` / `npx.cmd` instead of `npm` / `npx`.

#### macOS / Linux
```bash
cd civiceye_backend
python3 -m venv venv
source venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 0.0.0.0:8000
```

Verify the backend is running by visiting **`http://localhost:8000/`** — you should see `CivicEye API is Running✓`.

---

### 3. Frontend Setup (`MyNewApp`)

Open a **second terminal** from the `CivicEye` root folder:

```bash
cd MyNewApp
npm install
npx expo start --port 8081
```

*(On Windows PowerShell with restricted script policy, use `npm.cmd install` and `npx.cmd expo start --port 8081`.)*

- **Run on Web**: Open **`http://localhost:8081`** in your browser.
- **Run on Mobile (Expo Go)**: Scan the QR code in the terminal using Expo Go on your phone (must be on the same Wi-Fi network).
- **Run on Android Emulator**: Press `a` in the Expo terminal (connects automatically to `http://10.0.2.2:8000/api`).

> **API URL Auto-Detection**: `MyNewApp/services/api.ts` automatically detects `localhost` on Web, your PC's LAN IP from Expo `hostUri` on physical devices, and `10.0.2.2` on Android emulators. To override manually, copy `MyNewApp/.env.example` to `MyNewApp/.env` and set `EXPO_PUBLIC_API_URL`.

---

## Demo Accounts (Created by `python manage.py seed_demo`)

All seeded demo accounts use password: **`CivicEye@2024`**

### Citizen Portal (`Citizen Login`)
| Email | Password | Notes |
|---|---|---|
| `demo@civiceye.np` | `CivicEye@2024` | Pre-seeded with 3 sample reports & 1 SOS alert |

*(You can also create new citizen accounts directly from the **Create Account** tab.)*

### Department Staff Portal (`Staff Login`)
| Department | Username / Email | Password | Portal |
|---|---|---|---|
| Electricity | `electricity@civiceye.np` | `CivicEye@2024` | Staff Dashboard |
| Water | `water@civiceye.np` | `CivicEye@2024` | Staff Dashboard |
| Garbage | `garbage@civiceye.np` | `CivicEye@2024` | Staff Dashboard |
| Roads | `roads@civiceye.np` | `CivicEye@2024` | Staff Dashboard |
| Vandalism | `vandalism@civiceye.np` | `CivicEye@2024` | Staff Dashboard |
| General / Other | `other@civiceye.np` | `CivicEye@2024` | Staff Dashboard |

### Emergency SOS Portal (`Staff Login`)
| Department | Username / Email | Password | Portal |
|---|---|---|---|
| Police (`100`) | `police@civiceye.np` | `CivicEye@2024` | SOS Dashboard |
| Fire (`101`) | `fire@civiceye.np` | `CivicEye@2024` | SOS Dashboard |
| Ambulance (`102`) | `ambulance@civiceye.np` | `CivicEye@2024` | SOS Dashboard |
| Disaster (`1149`) | `disaster@civiceye.np` | `CivicEye@2024` | SOS Dashboard |

### Django Admin (`http://localhost:8000/admin/`)
| Username | Password |
|---|---|
| `admin` | `CivicEye@2024` |

---

## Demo Walkthrough

1. **Citizen Dashboard & Tracking**: Log in as `demo@civiceye.np` to view live stats, donut chart, and the **Track** timeline with staff comments.
2. **AI Issue Classification**: Open **Report**, upload a test image (e.g. `MyNewApp/assets/images/testimage1.jpg`), leave **"I will choose the category myself"** off, and submit. The CNN classifies the photo and routes it automatically.
3. **Staff Resolution**: Log out, open **Staff Login**, and sign in as `roads@civiceye.np` (or the department your report routed to). Update the report status and post a comment, then verify the citizen sees it in **Track**.
4. **SOS Flow**: From Citizen **SOS**, tap **Police (100)** to send an alert, then sign in as `police@civiceye.np` on **Staff Login** to view and respond on the SOS Alert Dashboard.

---

## Verification & Utility Commands

```bash
# Verify Django setup & CNN inference on the latest report
python manage.py check
python test_ai.py

# Type-check frontend
cd MyNewApp && npx expo lint
```

---

## Troubleshooting

- **Mobile device cannot reach backend**: Ensure your PC and phone are on the same Wi-Fi, allow port `8000` through Windows Firewall (`New-NetFirewallRule -DisplayName "CivicEye Django 8000" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow`), and start Django with `0.0.0.0:8000` (not `127.0.0.1:8000`).
- **TensorFlow / Keras install errors**: Ensure you are using **Python 3.10–3.12** (64-bit).
- **PowerShell script policy error on Windows**: Use `npm.cmd` and `npx.cmd` instead of `npm` and `npx`.
