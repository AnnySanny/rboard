const {
    initializeApp,
    cert,
    getApps,
    getApp,
} = require("firebase-admin/app");

const { getAuth } = require("firebase-admin/auth");

const {
    getFirestore,
} = require("firebase-admin/firestore");

const {
    MetricServiceClient,
} = require("@google-cloud/monitoring");

const { DateTime } = require("luxon");


// ==========================================
// НАЛАШТУВАННЯ
// ==========================================

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID;

const DATABASE_ID =
    process.env.FIRESTORE_DATABASE_ID || "(default)";

const METRICS = {
    reads: "firestore.googleapis.com/document/read_ops_count",
    writes: "firestore.googleapis.com/document/write_ops_count",
    deletes: "firestore.googleapis.com/document/delete_ops_count",
};

const LIMITS = {
    reads: 50000,
    writes: 20000,
    deletes: 20000,
};

const TIME_ZONE = "America/Los_Angeles";

const CACHE_DURATION = 60 * 1000;

let cachedUsage = null;
let pendingRequest = null;
let monitoringClient = null;


// ==========================================
// ВІДПОВІДЬ API
// ==========================================

const jsonResponse = (statusCode, data) => ({
    statusCode,

    headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private, no-store",
    },

    body: JSON.stringify(data),
});


// ==========================================
// FIREBASE ADMIN
// ==========================================

const initializeFirebaseAdmin = () => {

    if (getApps().length > 0) {
        return getApp();
    }

    return initializeApp({

        credential: cert({
            projectId: PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(
                /\\n/g,
                "\n"
            ),
        }),

    });

};


// ==========================================
// GOOGLE CLOUD MONITORING
// ==========================================

const getMonitoringClient = () => {

    if (!monitoringClient) {

        monitoringClient = new MetricServiceClient({

            projectId: PROJECT_ID,

            credentials: {
                client_email: process.env.FIREBASE_CLIENT_EMAIL,

                private_key: process.env.FIREBASE_PRIVATE_KEY.replace(
                    /\\n/g,
                    "\n"
                ),
            },

        });

    }

    return monitoringClient;

};


// ==========================================
// ОТРИМАННЯ МЕТРИКИ
// ==========================================

const getMetricUsage = async ({
    metricType,
    startSeconds,
    endSeconds,
    dayStartSeconds,
    hourStartSeconds,
}) => {

    const client = getMonitoringClient();

    const [timeSeries] = await client.listTimeSeries({

        name: `projects/${PROJECT_ID}`,

        filter: [
            `metric.type = "${metricType}"`,
            `resource.type = "firestore.googleapis.com/Database"`,
            `resource.labels.project_id = "${PROJECT_ID}"`,
            `resource.labels.database_id = "${DATABASE_ID}"`,
        ].join(" AND "),

        interval: {
            startTime: {
                seconds: startSeconds,
            },

            endTime: {
                seconds: endSeconds,
            },
        },

        view: "FULL",

    }, {
        timeout: 15000,
    });


    let day = 0;
    let hour = 0;

    let hasDayData = false;
    let hasHourData = false;


    for (const series of timeSeries || []) {

        for (const point of series.points || []) {

            const timestamp = Number(
                point.interval?.endTime?.seconds
            );

            const value = Number(
                point.value?.int64Value ?? 0
            );

            if (
                !Number.isFinite(timestamp) ||
                !Number.isFinite(value) ||
                value < 0 ||
                timestamp > endSeconds
            ) {
                continue;
            }


            // Використання поточної квотної доби

            if (timestamp > dayStartSeconds) {
                day += value;
                hasDayData = true;
            }


            // Використання за останні 60 хвилин

            if (timestamp > hourStartSeconds) {
                hour += value;
                hasHourData = true;
            }

        }

    }


    return {
        day: hasDayData ? day : null,
        hour: hasHourData ? hour : null,
    };

};


// ==========================================
// ЗАВАНТАЖЕННЯ ВСІХ ПОКАЗНИКІВ
// ==========================================

const loadUsage = async () => {

    const now = DateTime.now()
        .setZone(TIME_ZONE)
        .startOf("minute");

    const startOfDay = now.startOf("day");

    const nextReset = startOfDay.plus({
        days: 1,
    });

    const hourStart = now.minus({
        minutes: 60,
    });

    const endSeconds = Math.floor(
        now.toSeconds()
    );

    const dayStartSeconds = Math.floor(
        startOfDay.toSeconds()
    );

    const hourStartSeconds = Math.floor(
        hourStart.toSeconds()
    );

    const startSeconds = Math.min(
        dayStartSeconds,
        hourStartSeconds
    );


    const results = await Promise.all(

        Object.entries(METRICS).map(
            async ([key, metricType]) => {

                const usage = await getMetricUsage({
                    metricType,
                    startSeconds,
                    endSeconds,
                    dayStartSeconds,
                    hourStartSeconds,
                });

                return [key, usage];

            }
        )

    );


    const metrics = Object.fromEntries(results);


    return {

        success: true,

        day: {
            reads: metrics.reads.day,
            writes: metrics.writes.day,
            deletes: metrics.deletes.day,
        },

        hour: {
            reads: metrics.reads.hour,
            writes: metrics.writes.hour,
            deletes: metrics.deletes.hour,
        },

        limits: LIMITS,

        updatedAt: new Date().toISOString(),

        dayStart: startOfDay.toUTC().toISO(),

        nextReset: nextReset.toUTC().toISO(),

        rangeEnd: now.toUTC().toISO(),

    };

};


// ==========================================
// КЕШ GOOGLE CLOUD
// ==========================================

const getUsage = async () => {

    if (
        cachedUsage &&
        Date.now() - cachedUsage.cachedAt <
            CACHE_DURATION &&
        Date.now() < Date.parse(
            cachedUsage.data.nextReset
        )
    ) {

        return cachedUsage.data;

    }


    if (pendingRequest) {
        return pendingRequest;
    }


    pendingRequest = loadUsage()

        .then((data) => {

            cachedUsage = {
                data,
                cachedAt: Date.now(),
            };

            return data;

        })

        .finally(() => {

            pendingRequest = null;

        });


    return pendingRequest;

};


// ==========================================
// ОСНОВНИЙ ОБРОБНИК
// ==========================================

exports.handler = async (event) => {

    if (event.httpMethod !== "GET") {

        return jsonResponse(405, {
            error: "Метод не підтримується.",
        });

    }


    const token = event.headers.authorization?.replace(
        /^Bearer\s+/i,
        ""
    );

    if (!token) {

        return jsonResponse(401, {
            error: "Потрібна авторизація.",
        });

    }


    const requiredVariables = [
        "FIREBASE_PROJECT_ID",
        "FIREBASE_CLIENT_EMAIL",
        "FIREBASE_PRIVATE_KEY",
    ];

    const missingVariables =
        requiredVariables.filter(
            (name) => !process.env[name]
        );

    if (missingVariables.length > 0) {

        console.error(
            "Відсутні змінні:",
            missingVariables
        );

        return jsonResponse(500, {
            error: "Сервер не налаштовано.",
        });

    }


    try {

        const app = initializeFirebaseAdmin();

        let decodedToken;

        try {

            decodedToken = await getAuth(app)
                .verifyIdToken(token);

        } catch {

            return jsonResponse(401, {
                error: "Недійсна авторизація.",
            });

        }


        // Перевірка прав адміністратора

        const userSnapshot = await getFirestore(app)
            .collection("users")
            .doc(decodedToken.uid)
            .get();

        const user = userSnapshot.data();

        if (
            !userSnapshot.exists ||
            user?.role !== "admin" ||
            user?.blocked === true
        ) {

            return jsonResponse(403, {
                error: "Доступ заборонено.",
            });

        }


        const usage = await getUsage();

        return jsonResponse(200, usage);

    } catch (error) {

        console.error(
            "Firestore Monitoring:",
            error
        );

        if (
            error.code === 7 ||
            error.code === 403
        ) {

            return jsonResponse(503, {
                error: "Перевірте доступ до Cloud Monitoring API та IAM.",
            });

        }

        return jsonResponse(500, {
            error: "Не вдалося отримати статистику Firestore.",
        });

    }

};