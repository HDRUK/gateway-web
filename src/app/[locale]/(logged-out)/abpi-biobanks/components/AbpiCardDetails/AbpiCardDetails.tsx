import { tokens } from "@hdruk/ui/theme";
import { useTranslations } from "next-intl";
import { Metadata } from "@/interfaces/Dataset";
import Typography from "@/components/Typography";

type AbpiCardFacts = NonNullable<NonNullable<Metadata["additional"]>["abpi"]>;

interface AbpiCardDetailsProps {
    abpi?: AbpiCardFacts | null;
}

const TRANSLATION_PATH = "pages.abpiBiobanks.card";

/**
 * The survey's own size and sample types, shown on an ABPI result card in
 * place of the population size and date range a dataset has.
 */
const AbpiCardDetails = ({ abpi }: AbpiCardDetailsProps) => {
    const t = useTranslations(TRANSLATION_PATH);

    if (!abpi) {
        return null;
    }

    return (
        <>
            {abpi.size && (
                <Typography
                    color={tokens.brand.secondary}
                    sx={{ fontSize: 16 }}>
                    {`${t("size")}: ${abpi.size}`}
                </Typography>
            )}
            {abpi.sampleTypes && (
                <Typography
                    color={tokens.brand.secondary}
                    sx={{ fontSize: 16 }}>
                    {`${t("sampleTypes")}: ${abpi.sampleTypes}`}
                </Typography>
            )}
        </>
    );
};

export default AbpiCardDetails;
