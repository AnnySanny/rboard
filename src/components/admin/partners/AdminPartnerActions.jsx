import {
    Info,
    Settings,
    PauseCircle,
    PlayCircle,
    Unlink,
    RotateCcw,
    Trash2,
} from "lucide-react";


const ActionButton = ({
    Icon,
    title,
    onClick,
    disabled = false,
    color,
    mobile,
}) => (

    <button
        type="button"
        title={title}
        aria-label={title}
        onClick={onClick}
        disabled={disabled}
        className={`flex h-9 shrink-0 items-center justify-center
            rounded-lg border transition
            disabled:cursor-not-allowed disabled:opacity-40
            ${mobile ? "w-full" : "w-9"}
            ${color}`}
    >
        <Icon size={17} strokeWidth={1.8} />
    </button>

);


const AdminPartnerActions = ({
    partner,
    onDetails,
    mobile = false,
    onChangePartnership,
    onPausePartnership,
    onSettings,
    onDeletePartner,
}) => {

    const isPaused =
        partner.statusKey === "paused";

    const isTerminated =
        partner.statusKey === "terminated";

    return (

        <div className={
            mobile
                ? "grid grid-cols-5 gap-2"
                : "flex items-center justify-end gap-1.5"
        }>

            {/* Деталі */}

            <ActionButton
                Icon={Info}
                title="Деталі партнерства"
                onClick={() => onDetails(partner)}
                mobile={mobile}
                color="border-blue-100 bg-blue-50 text-blue-600 hover:bg-blue-100"
            />


            {/* Налаштування */}

            <ActionButton
                Icon={Settings}
                title="Налаштування партнерства"
                mobile={mobile}
                disabled={!onSettings}
                onClick={() => onSettings(partner)}
                color="border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-[#2861ed]"
            />

            {/* Пауза */}

            <ActionButton
                Icon={isPaused ? PlayCircle : PauseCircle}
                title={
                    isPaused
                        ? "Зняти паузу партнерства"
                        : "Призупинити партнерство"
                }
                mobile={mobile}
                disabled={
                    !onPausePartnership ||
                    !["active", "paused"].includes(
                        partner.statusKey
                    )
                }
                onClick={() => onPausePartnership(partner)}
                color={
                    isPaused
                        ? "border-emerald-100 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                        : "border-amber-100 bg-amber-50 text-amber-600 hover:bg-amber-100"
                }
            />


            {/* Розрив або відновлення */}

            <ActionButton
                Icon={
                    isTerminated
                        ? RotateCcw
                        : Unlink
                }
                title={
                    isTerminated
                        ? "Відновити партнерство "
                        : "Розірвати партнерство "
                }
                mobile={mobile}
                disabled={
                    !onChangePartnership ||
                    !["active", "paused", "terminated"].includes(
                        partner.statusKey
                    )
                }
                onClick={() => onChangePartnership(partner)}
                color={
                    isTerminated
                        ? "border-emerald-100 bg-emerald-50 text-emerald-600"
                        : "border-red-100 bg-red-50 text-red-600"
                }
            />
            {/* Видалення зі списку партнерів */}

            <ActionButton
                Icon={Trash2}
                title={
                    isTerminated
                        ? "Видалити зі списку партнерів"
                        : "Спочатку розірвіть партнерство"
                }
                mobile={mobile}
                disabled={
                    !onDeletePartner ||
                    !isTerminated
                }
                onClick={() => onDeletePartner(partner)}
                color="border-red-200 bg-red-50 text-red-600 hover:border-red-300 hover:bg-red-100"
            />
        </div>

    );
};

export default AdminPartnerActions;