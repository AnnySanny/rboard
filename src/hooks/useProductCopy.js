import {
    useEffect,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import Swal from "sweetalert2";

import { auth } from "../firebase";

import {
    getSavedCopyFields,
    saveCopyFields,
    buildProductCopy,
    showProductCopyModal,
    PRODUCT_COPY_EVENT,
} from "../components/partners/retail/utils/productCopyUtils";


const useProductCopy = ({
    listing,
    deleting = false,
}) => {

    const navigate = useNavigate();

    const copyUid = auth.currentUser?.uid || "";

    const [savedCopyFields, setSavedCopyFields] =
        useState(() => getSavedCopyFields(copyUid));


    // =====================================
    // СИНХРОНІЗАЦІЯ НАЛАШТУВАНЬ
    // =====================================

    useEffect(() => {

        const syncCopyFields = () => {

            setSavedCopyFields(
                getSavedCopyFields(copyUid)
            );
        };

        syncCopyFields();

        window.addEventListener(
            PRODUCT_COPY_EVENT,
            syncCopyFields
        );

        window.addEventListener(
            "storage",
            syncCopyFields
        );

        return () => {

            window.removeEventListener(
                PRODUCT_COPY_EVENT,
                syncCopyFields
            );

            window.removeEventListener(
                "storage",
                syncCopyFields
            );
        };

    }, [copyUid]);


    // =====================================
    // ВІДКРИТТЯ ФОРМИ СТВОРЕННЯ ТОВАРУ
    // =====================================

    const openCopiedProduct = (fields) => {

        if (
            !listing ||
            !copyUid ||
            !fields?.length ||
            auth.currentUser?.uid !== copyUid
        ) {
            return;
        }

        navigate("/user/partner/create/retail", {

            state: {

                productCopy: {

                    uid: copyUid,

                    data: buildProductCopy(
                        listing,
                        fields
                    ),

                },

            },

        });
    };


    // =====================================
    // КОПІЮВАННЯ ДАНИХ ТОВАРУ
    // =====================================

    const handleCopyProduct = async () => {

        if (
            !listing ||
            !copyUid ||
            deleting ||
            auth.currentUser?.uid !== copyUid
        ) {
            return;
        }

        const saved = getSavedCopyFields(copyUid);


        // Швидке копіювання, якщо налаштування
        // вже були збережені

        if (saved?.length > 0) {

            openCopiedProduct(saved);

            return;
        }


        // Показуємо модалку вибору полів

        const result = await showProductCopyModal();

        if (
            !result ||
            auth.currentUser?.uid !== copyUid
        ) {
            return;
        }

        const savedSuccessfully = saveCopyFields(
            copyUid,
            result.fields,
            result.remember
        );

        if (result.remember && !savedSuccessfully) {

            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",

                icon: "warning",

                title: "Не вдалося запам'ятати вибір",

                text: "Дані товару все одно буде скопійовано.",

                confirmButtonColor: "#2563eb",

            });
        }

        openCopiedProduct(result.fields);
    };


    // =====================================
    // НАЛАШТУВАННЯ КОПІЮВАННЯ
    // =====================================

    const handleCopySettings = async () => {

        if (
            !copyUid ||
            deleting ||
            auth.currentUser?.uid !== copyUid
        ) {
            return;
        }

        const result = await showProductCopyModal({

            savedFields: getSavedCopyFields(copyUid),

            settingsMode: true,

        });

        if (
            !result ||
            auth.currentUser?.uid !== copyUid
        ) {
            return;
        }

        const savedSuccessfully = saveCopyFields(
            copyUid,
            result.fields,
            result.remember
        );

        if (!savedSuccessfully) {

            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",

                icon: "warning",

                title: "Не вдалося зберегти налаштування",

                confirmButtonColor: "#2563eb",

            });

            return;
        }

        Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",

            toast: true,

            position: "top-end",

            icon: "success",

            title: result.remember

                ? "Налаштування копіювання збережено"

                : "Швидке копіювання вимкнено",

            showConfirmButton: false,

            timer: 2000,

        });
    };


    return {

        copyUid,

        savedCopyFields,

        hasSavedCopyFields: Boolean(
            savedCopyFields?.length
        ),

        handleCopyProduct,

        handleCopySettings,

    };
};

export default useProductCopy;