// Jalankan di PowerShell:
// node --env-file=.env test-api.js
// (Opsional) Untuk ikut menguji DELETE /users/me:
// $env:RUN_DELETE_TEST="true"; node --env-file=.env test-api.js

import jwt from "jsonwebtoken";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const TEST_USER_ID = process.env.TEST_USER_ID || "";
const JWT_SECRET =
  process.env.ACCESS_TOKEN_KEY || process.env.JWT_ACCESS_SECRET;

const getToken = () => {
  if (process.env.ACCESS_TOKEN) return process.env.ACCESS_TOKEN;

  if (!JWT_SECRET || !TEST_USER_ID) {
    console.error(
      "Set ACCESS_TOKEN, atau set ACCESS_TOKEN_KEY + TEST_USER_ID di .env",
    );
    process.exit(1);
  }

  return jwt.sign(
    { sub: TEST_USER_ID, google_id: "test-google-id-001" },
    JWT_SECRET,
    { expiresIn: "15m" },
  );
};

const request = async (name, path, options = {}, expectedStatus = 200) => {
  const start = performance.now();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const durationMs = Math.round(performance.now() - start);

  const text = await res.text();
  let body;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }

  const ok = res.status === expectedStatus;
  console.log(
    `${ok ? "✅" : "❌"} ${name} — status ${res.status} (expected ${expectedStatus}) [${durationMs}ms]`,
  );
  if (!ok) {
    console.log("   Response:", body);
  }
  return { status: res.status, body, durationMs };
};

const main = async () => {
  const token = getToken();
  const authHeader = { Authorization: `Bearer ${token}` };

  console.log(`Testing API di ${BASE_URL}\n`);

  // --- 1. Auth Guard ---
  await request("GET /progress/me tanpa token", "/progress/me", {}, 401);
  await request(
    "GET /progress/me token invalid",
    "/progress/me",
    { headers: { Authorization: "Bearer token-palsu" } },
    401,
  );

  // --- 2. Users: Check Nickname & Filter ---
  const uniqueNick = `Adit${Date.now().toString().slice(-6)}`;
  await request(
    "GET /users/check-nickname tersedia",
    `/users/check-nickname?nickname=${uniqueNick}`,
    {},
    200,
  );
  await request(
    "GET /users/check-nickname terlalu pendek",
    "/users/check-nickname?nickname=ab",
    {},
    400,
  );
  await request(
    "GET /users/check-nickname kata terlarang",
    "/users/check-nickname?nickname=admin123",
    {},
    400,
  );

  // --- 3. Users: Update Profile ---
  await request(
    "PATCH /users/me tanpa token",
    "/users/me",
    {
      method: "PATCH",
      body: JSON.stringify({ nickname: uniqueNick }),
    },
    401,
  );
  await request(
    "PATCH /users/me kata terlarang",
    "/users/me",
    {
      method: "PATCH",
      headers: authHeader,
      body: JSON.stringify({ nickname: "anjing123" }),
    },
    400,
  );
  await request(
    "PATCH /users/me valid",
    "/users/me",
    {
      method: "PATCH",
      headers: authHeader,
      body: JSON.stringify({ nickname: uniqueNick }),
    },
    200,
  );

  // --- 4. Progress ---
  await request(
    "GET /progress/me dengan token valid",
    "/progress/me",
    { headers: authHeader },
    200,
  );
  await request(
    "POST /progress/submit valid",
    "/progress/submit",
    {
      method: "POST",
      headers: authHeader,
      body: JSON.stringify({
        level: 1,
        score: 1280,
        hammer_matched: 1,
        time_remaining: 180,
      }),
    },
    201,
  );
  await request(
    "POST /progress/submit skor invalid",
    "/progress/submit",
    {
      method: "POST",
      headers: authHeader,
      body: JSON.stringify({
        level: 1,
        score: 9999,
        hammer_matched: 1,
        time_remaining: 180,
      }),
    },
    400,
  );

  const mergeRes = await request(
    "POST /progress/merge",
    "/progress/merge",
    {
      method: "POST",
      headers: authHeader,
      body: JSON.stringify({
        levels: [
          {
            level: 1,
            best_score: 1200,
            hammer_matched: 1,
            time_remaining: 150,
          },
          {
            level: 2,
            best_score: 1300,
            hammer_matched: 1,
            time_remaining: 160,
          },
        ],
      }),
    },
    200,
  );
  console.log("   Summary setelah merge:", mergeRes.body?.summary);

  // --- 5. Leaderboard Global (OK-24) ---
  await request(
    "GET /leaderboard/global tanpa token",
    "/leaderboard/global",
    {},
    401,
  );

  const lbRes = await request(
    "GET /leaderboard/global dengan token valid",
    "/leaderboard/global",
    { headers: authHeader },
    200,
  );

  if (lbRes.status === 200 && Array.isArray(lbRes.body?.leaderboard)) {
    const list = lbRes.body.leaderboard;
    const isDesc = list.every(
      (row, i) => i === 0 || list[i - 1].total_score >= row.total_score,
    );
    const under300ms = lbRes.durationMs < 300;

    console.log(
      `${isDesc ? "✅" : "❌"} Urutan leaderboard DESC — ${list.length} entri`,
    );
    console.log(
      `${under300ms ? "✅" : "⚠️"} Response time < 300ms — aktual ${lbRes.durationMs}ms`,
    );
    console.log(
      `${lbRes.body.my_rank ? "✅" : "❌"} Pinned my_rank tersedia:`,
      lbRes.body.my_rank,
    );
  }

  // --- 6. Auth Logout ---
  await request(
    "POST /auth/logout",
    "/auth/logout",
    { method: "POST", headers: authHeader },
    204,
  );

  // --- 7. Users: Delete Account (Opsional agar user dummy tidak hilang) ---
  if (process.env.RUN_DELETE_TEST === "true") {
    await request(
      "DELETE /users/me",
      "/users/me",
      { method: "DELETE", headers: authHeader },
      204,
    );
  } else {
    console.log(
      "\nℹ️  Test DELETE /users/me dilewati (set RUN_DELETE_TEST=true untuk mengujinya).",
    );
  }
};

main().catch((err) => {
  console.error("Test runner error:", err);
  process.exit(1);
});
