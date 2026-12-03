import { notFound } from "next/navigation";
import metaData, { noFollowRobots } from "@/utils/metadata";
import { isAbpiBiobanksEnabled } from "@/flags";
import AbpiBiobanks from "./components/AbpiBiobanks";

export const metadata = metaData(
    {
        title: "ABPI cohorts and biobanks directory",
        description:
            "UK cohorts and biobanks from the ABPI Biobanks Survey 2026.",
    },
    noFollowRobots
);

// Not found until RenderSchemaABPI is on: the ABPI survey is embargoed until
// 2027-01-11, and the page must not exist before its data may be shown.
const AbpiBiobanksPage = async () => {
    if (!(await isAbpiBiobanksEnabled())) {
        notFound();
    }

    return <AbpiBiobanks />;
};

export default AbpiBiobanksPage;
