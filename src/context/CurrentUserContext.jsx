import { createContext, useContext } from "react";

export const CurrentUserContext = createContext(undefined);

export function useCurrentUser() {
    const session = useContext(CurrentUserContext);

    if (session === undefined) {
        throw new Error(
            "useCurrentUser потрібно використовувати всередині UserAccessWatcher."
        );
    }

    return session;
}