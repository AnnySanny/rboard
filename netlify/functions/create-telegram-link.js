
const { randomBytes } = require("node:crypto");

const {
  initializeApp,
  cert,
  getApps,
} = require("firebase-admin/app");

const {
  getAuth,
} = require("firebase-admin/auth");

const {
  getFirestore,
  Timestamp,
} = require("firebase-admin/firestore");

// Firebase Admin
if (getApps().length === 0) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(
        /\\n/g,
        "\n"
      ),
    }),
  });
}

const db = getFirestore();
const adminAuth = getAuth();

const BOT_USERNAME = "RBoard_Rakhiv_Bot";
const TOKEN_LIFETIME_MS = 10 * 60 * 1000;

const jsonResponse = (statusCode, data) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  },
  body: JSON.stringify(data),
});

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, {
      success: false,
      error: "Method not allowed",
    });
  }

  try {
    // Отримуємо Firebase ID token
    const authorization =
      event.headers.authorization ||
      event.headers.Authorization ||
      "";

    if (!authorization.startsWith("Bearer ")) {
      return jsonResponse(401, {
        success: false,
        error: "Необхідна авторизація.",
      });
    }

    const idToken = authorization.slice(7).trim();

    // Перевіряємо справжність токена Firebase
    const decoded = await adminAuth.verifyIdToken(
      idToken,
      true
    );

    const uid = decoded.uid;

    const userRef = db.collection("users").doc(uid);

    const subscribers = db.collection("telegramSubscribers");

    return await db.runTransaction(async (transaction) => {

      // Перевіряємо користувача RBoard
      const userSnapshot = await transaction.get(userRef);

      if (!userSnapshot.exists) {
        return jsonResponse(404, {
          success: false,
          error: "Профіль користувача не знайдено.",
        });
      }

      const userData = userSnapshot.data();

      // Перевіряємо блокування
      if (userData.blocked === true) {
        return jsonResponse(403, {
          success: false,
          error: "Акаунт заблоковано.",
        });
      }

      // Перевіряємо, чи Telegram уже підключено
      if (userData.telegramChatId) {
        return jsonResponse(409, {
          success: false,
          error: "Telegram уже підключено.",
        });
      }

      // Шукаємо попередні запити цього користувача
      const requestsSnapshot = await transaction.get(
        subscribers.where("uid", "==", uid)
      );

      const now = Date.now();

      // Вибираємо виключно документи прив'язки
      const requests = requestsSnapshot.docs.filter(
        (document) =>
          document.get("type") === "linkRequest" &&
          /^link_[A-Za-z0-9_-]{32}$/.test(document.id)
      );

      // Отримуємо термін дії документа
      const getExpiry = (document) =>
        document.get("expiresAt")?.toMillis?.() || 0;

      // Шукаємо найновіше чинне посилання
      const activeRequest = requests
        .filter(
          (document) => getExpiry(document) > now + 5000
        )
        .sort(
          (a, b) => getExpiry(b) - getExpiry(a)
        )[0];

      // Видаляємо прострочені запити та дублікати
      requests
        .filter((document) => document !== activeRequest)
        .slice(0, 400)
        .forEach((document) => {
          transaction.delete(document.ref);
        });

      // Якщо є чинне посилання — повертаємо його
      if (activeRequest) {
        return jsonResponse(200, {
          success: true,
          telegramUrl:
            `https://t.me/${BOT_USERNAME}?start=${activeRequest.id}`,
          expiresAt: getExpiry(activeRequest),
          serverTime: now,
        });
      }

      // Генеруємо новий токен
      const token = randomBytes(24).toString("base64url");

      const documentId = `link_${token}`;

      const expiresAt = now + TOKEN_LIFETIME_MS;

      // Захист від одночасного створення токенів
      transaction.update(userRef, {
        telegramLinkRequestedAt: Timestamp.fromMillis(now),
      });

      // Створюємо новий документ
      transaction.create(
        subscribers.doc(documentId),
        {
          type: "linkRequest",
          uid,
          active: false,
          createdAt: Timestamp.fromMillis(now),
          expiresAt: Timestamp.fromMillis(expiresAt),
        }
      );

      // Повертаємо посилання на сайт
      return jsonResponse(200, {
        success: true,
        telegramUrl:
          `https://t.me/${BOT_USERNAME}?start=${documentId}`,
        expiresAt,
        serverTime: now,
      });

    });
  } catch (error) {
    console.error(
      "Telegram link generation error:",
      error
    );

    if (
      error.code?.startsWith("auth/") ||
      error.code === "auth/id-token-revoked"
    ) {
      return jsonResponse(401, {
        success: false,
        error: "Сесія завершилася. Увійдіть повторно.",
      });
    }

    return jsonResponse(500, {
      success: false,
      error: "Не вдалося створити посилання.",
    });
  }
};
