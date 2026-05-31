# HireSense AI — Web Frontend

A modern, 3D-enabled web interface for HireSense AI interview practice. Features a dark theme, Grok-style metallic logo, and Three.js 3D graphics inspired by ChatGPT, Grok, and DeepSeek.

## Quick Start

### 1. Install Python Dependencies
```bash
pip install -r requirements.txt
```

### 2. Start the Backend API
```bash
cd "c:\Users\Zaid\OneDrive\Desktop\HireSense AI"
python -m uvicorn api.app:app --reload --host 0.0.0.0 --port 8000
```

### 3. Install Frontend Dependencies & Run
```bash
cd frontend
npm install
npm run dev
```

### 4. Open the App
Visit **http://localhost:5173** in your browser.

## Features

- **3D Background**: Floating orbs, particle field, and ambient lighting
- **Grok-style Logo**: Metallic gradient "HireSense" wordmark
- **Dark Theme**: Modern dark UI with teal accents
- **Chat Interface**: ChatGPT-like conversation flow
- **Onboarding**: Name, role, and difficulty selection
- **Live Feedback**: Depth, relevance, clarity, confidence scores per answer
- **Summary Screen**: Average score and improvement tips

## Tech Stack

- **Backend**: FastAPI (Python)
- **Frontend**: React 18, TypeScript, Vite
- **3D**: Three.js, @react-three/fiber, @react-three/drei
- **Styling**: Tailwind CSS
