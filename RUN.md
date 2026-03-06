# How to Run GreenCharge Scout

Your project lives in: **`greencharge-scout`** (not in your home folder).

---

## Option A: From the project folder (recommended)

Open a terminal and go into the project, then into the right subfolder:

### 1. Backend (needs Java 17)

The project requires **Java 17**. If you see `release version 17 not supported`, Maven is using an older Java. Use one of these:

**Option 1 – Use the run script (sets Java 17 for you):**
```bash
cd ~/greencharge-scout
chmod +x run-backend.sh
./run-backend.sh
```

**Option 2 – Run from backend folder and set Java 17 in this terminal:**
```bash
cd ~/greencharge-scout/backend
# Use Homebrew's Java 17 (you installed it with: brew install openjdk@17)
export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
chmod +x mvnw
./mvnw spring-boot:run
```

*(On Intel Mac use:* `/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home` *instead.)*

Leave this terminal open. When you see `Started GreenChargeScoutApplication`, the API is at **http://localhost:8080**.

### 2. Frontend (new terminal)

```bash
cd ~/greencharge-scout/frontend
npm install
npm run dev
```

Then open **http://localhost:5173** in your browser.

---

## Option B: Using the run scripts (from project root)

From the **greencharge-scout** folder only:

```bash
cd ~/greencharge-scout
chmod +x run-backend.sh run-frontend.sh
./run-backend.sh
```

In a **second terminal**:

```bash
cd ~/greencharge-scout
./run-frontend.sh
```

---

## If you're not in the right place

- `cd backend` from your **home** (`~`) goes to `~/backend`, which is not this project.
- You must go to **`greencharge-scout/backend`**:

  ```bash
  cd ~/greencharge-scout/backend
  ```

  or, with the full path:

  ```bash
  cd /Users/arhanaraychaudhuri/greencharge-scout/backend
  ```

---

## Frontend only (no backend)

You can use the app with demo data without starting the backend:

```bash
cd ~/greencharge-scout/frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The app will show “Backend offline — using demo data” and still work.
