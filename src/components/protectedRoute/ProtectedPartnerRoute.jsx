import { Navigate } from "react-router-dom";
import { useCurrentUser } from "../../context/CurrentUserContext";

export default function ProtectedPartnerRoute({
    children,
    requiredType,
}) {
    const { currentUser, profile, status } = useCurrentUser();

    if (status === "loading") {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#f5f8ff]">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

                    <p className="text-sm font-medium text-slate-500">
                        Перевірка доступу...
                    </p>
                </div>
            </div>
        );
    }

    // Гість
    if (status === "guest") {
        return <Navigate to="/" replace />;
    }

    const partnerType = profile?.partnerType;

    const isAllowed =
        status === "ready" &&
        Boolean(currentUser) &&
        profile?.role === "user" &&
        profile?.blocked !== true &&
        profile?.partner === true &&
        typeof partnerType === "string" &&
        (
            !requiredType ||
            partnerType === requiredType
        );

    // Користувач без необхідних прав
    if (!isAllowed) {
        return <Navigate to="/403" replace />;
    }

    return typeof children === "function"
        ? children(partnerType)
        : children;
}