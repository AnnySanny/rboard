import { ChartNoAxesCombined } from "lucide-react";

import PartnerServiceSection from "./PartnerServiceSection";

export default function PartnerAnalytics({
    hasAccess = false,
}) {

    return (

        <PartnerServiceSection
            title="Розширена аналітика"
            description="Детальна статистика та ефективність ваших оголошень на RBoard."
            icon={ChartNoAxesCombined}
            color="blue"
            hasAccess={hasAccess}
        >

            <p className="text-sm leading-6 text-secondary">

                Тут відображатиметься розширена статистика
                ваших оголошень, відвідуваність профілю,
                активність користувачів та динаміка
                за обраний період.

            </p>

        </PartnerServiceSection>

    );
}