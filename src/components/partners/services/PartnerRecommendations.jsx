import { Lightbulb } from "lucide-react";

import PartnerServiceSection from "./PartnerServiceSection";

export default function PartnerRecommendations({
    hasAccess = false,
}) {

    return (

        <PartnerServiceSection
            title="Персональні рекомендації"
            description="Покращуйте свої оголошення та залучайте більше потенційних клієнтів."
            icon={Lightbulb}
            color="amber"
            hasAccess={hasAccess}
        >

            <p className="text-sm leading-6 text-secondary">

                Тут відображатимуться персональні
                рекомендації від команди RBoard щодо
                покращення фотографій, описів, назв
                та ефективності ваших оголошень.

            </p>

        </PartnerServiceSection>

    );
}