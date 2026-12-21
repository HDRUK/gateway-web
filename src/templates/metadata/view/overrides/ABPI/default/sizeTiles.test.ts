import { sizeTiles } from "./components";

// Fictional answers, shaped like the survey's free text.
describe("sizeTiles", () => {
    it("pulls the leading count out of each part", () => {
        expect(
            sizeTiles(
                "5,120 pupils recruited at baseline (2001–2002); 3,900 at follow-up (2004–2005); 410 in adult pilot"
            )
        ).toEqual([
            {
                number: "5,120",
                caption: "pupils recruited at baseline (2001–2002)",
                inferred: [],
            },
            {
                number: "3,900",
                caption: "at follow-up (2004–2005)",
                inferred: [],
            },
            { number: "410", caption: "in adult pilot", inferred: [] },
        ]);
    });

    it("keeps approximations and units with the count", () => {
        const numbers = sizeTiles(
            "~12,000 participants; over 2 million samples; c. 500 donors; 1.5m records"
        )?.map(tile => tile.number);
        expect(numbers).toEqual([
            "~12,000",
            "over 2 million",
            "c. 500",
            "1.5m",
        ]);
    });

    it("does not mistake a unit-like word for a unit", () => {
        expect(sizeTiles("300 male volunteers")?.[0]).toEqual({
            number: "300",
            caption: "male volunteers",
            inferred: [],
        });
    });

    it("does not read a year range as a count", () => {
        const tiles = sizeTiles("2010–2020 recruitment; 800 participants");
        expect(tiles?.[0]).toEqual({
            caption: "2010–2020 recruitment",
            inferred: [],
        });
        expect(tiles?.[1].number).toBe("800");
    });

    it("lifts inferred tags out of the caption", () => {
        expect(
            sizeTiles("4,000 participants [Inferred: from cohort profile]")
        ).toEqual([
            {
                number: "4,000",
                caption: "participants",
                inferred: ["from cohort profile"],
            },
        ]);
    });

    it("gives up when nothing starts with a count, so the text shows as is", () => {
        expect(sizeTiles("Several thousand participants")).toBeNull();
    });

    // The survey uses ";" as ordinary punctuation too: a part with no count
    // of its own qualifies the count before it rather than standing alone.
    // About a third of tiled answers had one, each shown as an empty-looking
    // tile.
    it("keeps a part without a count with the count before it", () => {
        expect(
            sizeTiles(
                "~300 patients randomised; genome sequencing available for 150 patients"
            )
        ).toEqual([
            {
                number: "~300",
                caption:
                    "patients randomised; genome sequencing available for 150 patients",
                inferred: [],
            },
        ]);
    });

    it("still starts a new tile at each part with a count", () => {
        expect(
            sizeTiles(
                "~90,000 genomes from NHS patients; recruitment closed 2019; 4,000 relatives"
            )
        ).toEqual([
            {
                number: "~90,000",
                caption: "genomes from NHS patients; recruitment closed 2019",
                inferred: [],
            },
            { number: "4,000", caption: "relatives", inferred: [] },
        ]);
    });

    it("gives a count with no caption the part that follows it", () => {
        expect(sizeTiles("1,200; mostly adults")).toEqual([
            { number: "1,200", caption: "mostly adults", inferred: [] },
        ]);
    });

    it("keeps an inferred tag from a joined part", () => {
        expect(
            sizeTiles("2,000 donors; recruitment ongoing [Inferred: from site]")
        ).toEqual([
            {
                number: "2,000",
                caption: "donors; recruitment ongoing",
                inferred: ["from site"],
            },
        ]);
    });

    it("doesn't split at a semicolon inside brackets", () => {
        expect(
            sizeTiles(
                "30,000+ participants (latest report; recruitment ongoing)"
            )
        ).toEqual([
            {
                number: "30,000+",
                caption: "participants (latest report; recruitment ongoing)",
                inferred: [],
            },
        ]);
    });
});
