import { Navigate } from "react-router-dom";
import { useCurrentUser } from "../../context/CurrentUserContext";

export default function ProtectedUserRoute({ children }) {
    const { currentUser, status } = useCurrentUser();

    // Очікуємо підтвердження сесії
    if (status === "loading") {
        return (
            <div className="flex min-h-[70vh] w-full items-center justify-center bg-[#f5f8ff]">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
            </div>
        );
    }

    // Користувач не має підтвердженого доступу
    if (status !== "ready" || !currentUser) {
        return <Navigate to="/403" replace />;
    }

    return children;
}