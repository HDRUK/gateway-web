import mockRouter from "next-router-mock";
import { MemoryRouterProvider } from "next-router-mock/MemoryRouterProvider";
import {
    SearchAggregationData,
    SearchCategory,
    SearchResultDataset,
} from "@/interfaces/Search";
import { fireEvent, render, screen, waitFor } from "@/utils/testUtils";
import { generateSearchV2Response } from "@/mocks/data/search";
import { postSearchV2Aggregation, SearchBody } from "@/mocks/handlers/search";
import { server } from "@/mocks/server";
import AbpiBiobanks from "./AbpiBiobanks";

jest.mock("@/providers/FeatureProvider", () => ({
    useFeatures: () => ({}),
}));
jest.mock("@/hooks/useCohortStatus", () => ({
    useCohortStatus: () => ({ requestStatus: null, hasAccess: false }),
}));

let requests: SearchBody[];
const lastBody = () => requests[requests.length - 1];

const withAggregations = (): SearchAggregationData => {
    const response = generateSearchV2Response(SearchCategory.DATASETS);
    const hdruk = response.results.HDRUK!;

    return {
        ...response,
        results: {
            HDRUK: {
                ...hdruk,
                total: 144,
                aggregations: {
                    abpiTherapeuticArea: {
                        buckets: [
                            { key: "Oncology", doc_count: 52 },
                            { key: "Neurology", doc_count: 29 },
                        ],
                    },
                    abpiIndustryAccess: {
                        buckets: [
                            { key: "Yes", doc_count: 60 },
                            { key: "Uncertain", doc_count: 30 },
                        ],
                    },
                } as unknown as typeof hdruk.aggregations,
            },
        },
    };
};

const renderPage = (url: string) => {
    mockRouter.setCurrentUrl(url);
    return render(
        <MemoryRouterProvider>
            <AbpiBiobanks />
        </MemoryRouterProvider>
    );
};

describe("AbpiBiobanks", () => {
    beforeEach(() => {
        requests = [];
        server.use(postSearchV2Aggregation(withAggregations, requests));
        window.scrollTo = jest.fn();
    });

    it("requests the ABPI-scoped search described by the url", async () => {
        renderPage(
            "/abpi-biobanks?query=diabetes&page=2&abpiIndustryAccess=Yes"
        );

        await waitFor(() => expect(requests).toHaveLength(1));
        expect(requests[0]).toMatchObject({
            type: "datasets",
            query: "diabetes",
            page: 2,
            view_type: "mini",
            filters: {
                dataset: {
                    abpiIndustryAccess: ["Yes"],
                    partnerContext: ["ABPI"],
                },
            },
        });
    });

    it("shows the fixed-value filters with their counts", async () => {
        renderPage("/abpi-biobanks");

        // The result count is an ICU plural, which the next-intl Jest mock
        // doesn't format; it is checked on the dev server instead.
        expect(await screen.findByText("Therapeutic area")).toBeInTheDocument();
        expect(
            screen.getByRole("checkbox", { name: "Oncology (52)" })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("checkbox", { name: "Uncertain (30)" })
        ).toBeInTheDocument();
        expect(screen.getByText("Commercial eligibility")).toBeInTheDocument();
    });

    it("filters when a checkbox is ticked", async () => {
        renderPage("/abpi-biobanks");

        fireEvent.click(
            await screen.findByRole("checkbox", { name: "Neurology (29)" })
        );

        await waitFor(() =>
            expect(lastBody()).toMatchObject({
                filters: {
                    dataset: {
                        abpiTherapeuticArea: ["Neurology"],
                        partnerContext: ["ABPI"],
                    },
                },
            })
        );
    });

    it("searches for the submitted query from the first page", async () => {
        renderPage("/abpi-biobanks?page=3");

        fireEvent.change(await screen.findByRole("searchbox"), {
            target: { value: "oncology" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Search" }));

        await waitFor(() =>
            expect(lastBody()).toMatchObject({ query: "oncology", page: 1 })
        );
    });

    it("lists entries with the survey's facts and no request actions or quick view", async () => {
        const [hit] = generateSearchV2Response(SearchCategory.DATASETS).results
            .HDRUK!.hits as SearchResultDataset[];
        server.use(
            postSearchV2Aggregation(
                () =>
                    generateSearchV2Response(SearchCategory.DATASETS, [
                        {
                            ...hit,
                            metadata: {
                                ...hit.metadata,
                                summary: {
                                    ...hit.metadata.summary,
                                    title: "Example Tissue Bank",
                                    shortTitle: "ETB",
                                },
                                additional: {
                                    partner: {
                                        context: "ABPI",
                                        facts: {
                                            size: "~2,000 participants",
                                            sampleTypes: "Saliva",
                                            alsoOnGateway: [
                                                {
                                                    id: 23,
                                                    title: "Example Linked Dataset",
                                                },
                                            ],
                                        },
                                    },
                                },
                            },
                        },
                    ]),
                requests
            )
        );

        const { container } = renderPage("/abpi-biobanks");

        expect(
            await screen.findByText("Population size: ~2,000 participants")
        ).toBeInTheDocument();
        expect(screen.getByText("BioSamples: Saliva")).toBeInTheDocument();
        // Full name first, then the acronym in brackets.
        expect(
            screen.getByRole("link", { name: "Example Tissue Bank (ETB)" })
        ).toHaveAttribute("href", `/dataset/${hit._id}`);
        expect(
            screen.queryByRole("button", { name: /^Actions/ })
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole("button", { name: "Quick view" })
        ).not.toBeInTheDocument();
        // The link to the Gateway dataset sits beside the entry's title.
        const chip = screen.getByRole("link", {
            name: "Also on the Gateway: Example Linked Dataset",
        });
        expect(chip).toHaveAttribute("href", "/dataset/23");
        expect(chip.parentElement?.querySelector("h3")).not.toBeNull();
        // The team that hosts the entries isn't advertised on them.
        expect(
            container.querySelector('a[href^="/data-custodian/"]')
        ).toBeNull();
    });

    it("is titled the ABPI cohorts and biobanks directory", async () => {
        renderPage("/abpi-biobanks");

        expect(
            await screen.findByRole("heading", {
                name: "ABPI cohorts and biobanks directory",
            })
        ).toBeInTheDocument();
        expect(
            screen.getByLabelText("Search ABPI cohorts and biobanks directory")
        ).toBeInTheDocument();
    });

    it("credits the survey", async () => {
        renderPage("/abpi-biobanks");

        expect(
            await screen.findByText(/RAND Europe/, { exact: false })
        ).toBeInTheDocument();
    });

    it("introduces the directory and explains its scope and limits", async () => {
        renderPage("/abpi-biobanks");

        expect(
            await screen.findByRole("heading", {
                level: 2,
                name: "Introduction",
            })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("heading", {
                level: 2,
                name: "About this directory",
            })
        ).toBeInTheDocument();
        expect(
            screen.getByText(/The invisible infrastructure/)
        ).toBeInTheDocument();
        expect(
            screen.getByText(/The directory is not intended to be exhaustive/)
        ).toBeInTheDocument();
        // ABPI's wording: dated to publication, January 2027.
        expect(
            screen.getByText(
                /correct as of January 2027, when the directory was published\./
            )
        ).toBeInTheDocument();
        expect(
            screen.getByText(/Details may change after this date,/)
        ).toBeInTheDocument();
        expect(
            screen.queryByText("Survey carried out by RAND Europe for ABPI.")
        ).not.toBeInTheDocument();
    });

    it("shows the ABPI logo alongside the introduction", async () => {
        renderPage("/abpi-biobanks");

        expect(
            await screen.findByRole("img", {
                name: "Association of the British Pharmaceutical Industry (ABPI) logo",
            })
        ).toBeInTheDocument();
    });
});
