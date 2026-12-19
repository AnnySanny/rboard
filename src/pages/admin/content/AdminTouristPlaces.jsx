import { MapPinned } from "lucide-react";

const AdminTouristPlaces = () => {
    return (
        <div className="flex min-h-[65vh] flex-col
            items-center justify-center px-4 text-center">

            <div className="mb-5 flex h-20 w-20
                items-center justify-center rounded-3xl
                bg-accent-soft text-accent">

                <MapPinned size={40} strokeWidth={1.6} />

            </div>

            <h1 className="text-xl font-bold text-primary sm:text-2xl">
                Туристичні місця
            </h1>

            <p className="mt-2 text-sm text-secondary sm:text-base">
                Розділ у процесі розробки
            </p>

        </div>
    );
};

export default AdminTouristPlaces;