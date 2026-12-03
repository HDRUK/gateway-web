import { SearchResultDataset } from "@/interfaces/Search";
import { abpiCardFacts } from "./abpiCardFacts";

const hitWith = (additional: unknown) =>
    ({ metadata: { additional } } as unknown as SearchResultDataset);

describe("abpiCardFacts", () => {
    it("reads the facts the API's ABPI extension sends", () => {
        const facts = { size: "~500 participants", alsoOnGateway: [] };

        expect(
            abpiCardFacts(hitWith({ partner: { context: "ABPI", facts } }))
        ).toEqual(facts);
    });

    it("ignores another partner's facts", () => {
        expect(
            abpiCardFacts(
                hitWith({
                    partner: { context: "EXAMPLE", facts: { size: "~1" } },
                })
            )
        ).toBeNull();
    });

    it("is null for a hit without partner facts", () => {
        expect(abpiCardFacts(hitWith({ partner: null }))).toBeNull();
        expect(abpiCardFacts(hitWith(undefined))).toBeNull();
    });
});
