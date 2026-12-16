import { ClipboardList } from "lucide-react";

import PartnerServiceSection from "./PartnerServiceSection";

export default function PartnerAdministration({
    hasAccess = false,
}) {

    return (

        <PartnerServiceSection
            title="Адміністрування оголошень"
            description="Довірте створення та ведення ваших оголошень команді RBoard."
            icon={ClipboardList}
            color="emerald"
            hasAccess={hasAccess}
        >

            <p className="text-sm leading-6 text-secondary">

                Команда RBoard допоможе зі створенням,
                редагуванням, актуалізацією та повноцінним
                адмініструванням ваших партнерських
                оголошень.

            </p>

        </PartnerServiceSection>

    );
}