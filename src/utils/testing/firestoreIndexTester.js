import {
    doc,
    getDocFromServer,
    getDocsFromServer,
} from "firebase/firestore";

import { auth, db } from "../../firebase";

import {
    buildUserListingsQuery,
} from "../listings/userListingsQuery";
import {
    buildHomeListingsQuery,
} from "../listings/homeListingsQuery";

const REQUEST_DELAY = 200;


const delay = (milliseconds) =>
    new Promise((resolve) =>
        setTimeout(resolve, milliseconds)
    );


// ПЕРЕВІРКА ПРАВ АДМІНІСТРАТОРА

const checkAdminAccess = async () => {

    const uid = auth.currentUser?.uid;

    if (!uid) {
        throw new Error("Необхідна авторизація.");
    }

    const snapshot = await getDocFromServer(
        doc(db, "users", uid)
    );

    const data = snapshot.data();

    if (
        auth.currentUser?.uid !== uid ||
        data?.role !== "admin" ||
        data?.blocked === true
    ) {

        throw new Error(
            "Перевірка доступна лише адміністратору."
        );
    }

    return uid;
};


// ОТРИМАННЯ ПОСИЛАННЯ НА ІНДЕКС

const getIndexUrl = (message = "") => {

    const urls = message.match(
        /https:\/\/[^\s<>"']+/g
    ) || [];

    for (const candidate of urls) {

        try {

            const url = new URL(
                candidate.replace(/[.,;)]+$/, "")
            );

            if (
                url.hostname === "console.firebase.google.com" ||
                url.hostname === "console.cloud.google.com"
            ) {
                return url.href;
            }

        } catch {
            // Пропускаємо некоректні посилання
        }
    }

    return null;
};


// ПЕРЕВІРКА ОДНІЄЇ КОМБІНАЦІЇ

export const testFilterCombination = async (
    combination
) => {

    const startedAt = performance.now();

    try {

        const queryBuilder =
            combination.mode === "home"
                ? buildHomeListingsQuery
                : buildUserListingsQuery;

        const testQuery = queryBuilder(
            combination.config,
            null,
            1
        );

        if (!testQuery) {
            throw new Error(
                "Не вдалося сформувати тестовий запит."
            );
        }

        const snapshot =
            await getDocsFromServer(testQuery);


        return {

            id: combination.id,

            status: "success",

            empty: snapshot.empty,

            message: snapshot.empty
                ? "Не знайдено"
                : "Є результат",

            duration: Math.round(
                performance.now() - startedAt
            ),

            indexUrl: null,

        };


    } catch (error) {

        const code = error.code || "unknown";

        const message =
            error.message || "Невідома помилка";

        const indexUrl = getIndexUrl(message);


        return {

            id: combination.id,

            status: "error",

            code,

            message,

            indexUrl,

            duration: Math.round(
                performance.now() - startedAt
            ),

        };
    }
};


// ПОСЛІДОВНА ПЕРЕВІРКА КОМБІНАЦІЙ

export const runIndexTests = async ({

    combinations,

    shouldStop = () => false,

    onResult,

    onProgress,

}) => {

    const adminUid = await checkAdminAccess();

    let completed = 0;


    for (const combination of combinations) {

        if (shouldStop()) {
            break;
        }

        if (
            auth.currentUser?.uid !== adminUid
        ) {

            throw new Error(
                "Сесія адміністратора змінилася."
            );
        }


        const result =
            await testFilterCombination(
                combination
            );


        completed++;


        onResult?.(result);


        onProgress?.({

            completed,

            total: combinations.length,

        });


        if (
            completed < combinations.length &&
            !shouldStop()
        ) {

            await delay(REQUEST_DELAY);
        }
    }


    return {

        completed,

        total: combinations.length,

        stopped: shouldStop(),

    };
};