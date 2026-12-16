import { abpiTitle } from "./abpiTitle";

describe("abpiTitle", () => {
    it("gives the full name with the acronym in brackets", () => {
        expect(
            abpiTitle("Pancreatic Cancer Research Fund Tissue Bank", "PCRFTB")
        ).toBe("Pancreatic Cancer Research Fund Tissue Bank (PCRFTB)");
    });

    it("gives the name alone when there is no acronym", () => {
        expect(abpiTitle("Example Tissue Bank", "")).toBe(
            "Example Tissue Bank"
        );
        expect(abpiTitle("Example Tissue Bank", undefined)).toBe(
            "Example Tissue Bank"
        );
    });

    it("gives the name alone when the acronym is the name", () => {
        expect(abpiTitle("UK Biobank", "uk biobank")).toBe("UK Biobank");
    });

    it("doesn't repeat an acronym the name already ends with", () => {
        expect(abpiTitle("Example Tissue Bank (ETB)", "ETB")).toBe(
            "Example Tissue Bank (ETB)"
        );
    });

    it("falls back to the acronym when there is no name", () => {
        expect(abpiTitle(undefined, "ETB")).toBe("ETB");
    });

    it("trims both parts", () => {
        expect(abpiTitle("  Example Tissue Bank ", " ETB ")).toBe(
            "Example Tissue Bank (ETB)"
        );
    });
});
