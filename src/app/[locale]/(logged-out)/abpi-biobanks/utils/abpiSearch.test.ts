import {
    ABPI_FILTERS,
    getAbpiExportBody,
    getAbpiSearchBody,
    parseAbpiParams,
    withFilterToggled,
} from "./abpiSearch";

describe("abpiSearch", () => {
    it("parses the query, page, sort and pipe-separated filter params", () => {
        const params = new URLSearchParams(
            "query=diabetes&page=2&sort=title:asc&abpiIndustryAccess=Yes|Uncertain&unknown=x"
        );

        expect(parseAbpiParams(params)).toEqual({
            query: "diabetes",
            page: 2,
            sort: "title:asc",
            filters: { abpiIndustryAccess: ["Yes", "Uncertain"] },
        });
    });

    it("defaults to the first page, most relevant, no filters", () => {
        expect(parseAbpiParams(new URLSearchParams())).toEqual({
            query: "",
            page: 1,
            sort: "score:desc",
            filters: {},
        });
    });

    it("always scopes the search to ABPI records, whatever the filters", () => {
        const body = getAbpiSearchBody({
            query: "",
            page: 1,
            sort: "score:desc",
            filters: { abpiTherapeuticArea: ["Oncology"] },
        });

        expect(body).toEqual({
            query: undefined,
            type: "datasets",
            sort: "score:desc",
            per_page: 25,
            page: 1,
            dataSource: "HDRUK",
            view_type: "mini",
            filters: {
                dataset: {
                    abpiTherapeuticArea: ["Oncology"],
                    partnerContext: ["ABPI"],
                },
            },
        });
    });

    it("cannot be widened by a partnerContext param in the URL", () => {
        const parsed = parseAbpiParams(
            new URLSearchParams("partnerContext=HDRUK")
        );

        expect(
            getAbpiSearchBody(parsed).filters.dataset.partnerContext
        ).toEqual(["ABPI"]);
    });

    it("exports the same scoped search", () => {
        expect(
            getAbpiExportBody({
                query: "lung",
                page: 3,
                sort: "score:desc",
                filters: {},
            })
        ).toEqual({
            query: "lung",
            download_type: "list",
            filters: { dataset: { partnerContext: ["ABPI"] } },
        });
    });

    it("toggles a filter value on and off and resets to the first page", () => {
        const on = withFilterToggled(
            new URLSearchParams("page=3&abpiDataLinkage=No"),
            "abpiDataLinkage",
            "Yes"
        );
        expect(on.get("abpiDataLinkage")).toBe("No|Yes");
        expect(on.get("page")).toBeNull();

        const off = withFilterToggled(on, "abpiDataLinkage", "No");
        expect(off.get("abpiDataLinkage")).toBe("Yes");

        const none = withFilterToggled(off, "abpiDataLinkage", "Yes");
        expect(none.has("abpiDataLinkage")).toBe(false);
    });

    it("offers the filters the ABPI contract asks for, in its order", () => {
        expect(ABPI_FILTERS).toEqual([
            "abpiTherapeuticArea",
            "abpiSampleType",
            "abpiDataHeld",
            "abpiDataLinkage",
            "abpiIndustryAccess",
        ]);
    });
});
