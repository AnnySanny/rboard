import { Navigate } from "react-router-dom";
import { useCurrentUser } from "../../context/CurrentUserContext";

export default function ProtectedAdminRoute({ children }) {
    const { currentUser, profile, status } = useCurrentUser();

    if (status === "loading") {
        return (
            <div className="flex min-h-screen items-center justify-center">
                Завантаження...
            </div>
        );
    }

    const isAdmin =
        status === "ready" &&
        Boolean(currentUser) &&
        profile?.role === "admin" &&
        profile?.blocked !== true;

    if (!isAdmin) {
        return <Navigate to="/403" replace />;
    }

    return children;
}