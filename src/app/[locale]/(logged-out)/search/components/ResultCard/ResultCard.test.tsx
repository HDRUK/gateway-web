import { formatDate } from "@/utils/date";
import { render, screen } from "@/utils/testUtils";
import {
    generateDatasetHighlightsV1,
    generateDatasetMetadataMiniV1,
} from "@/mocks/data/dataset";
import ResultCard from "./ResultCard";

describe("ResultCard", () => {
    const mockResult = generateDatasetMetadataMiniV1();
    const mockHighlight = generateDatasetHighlightsV1();
    it("should render with all data", async () => {
        render(
            <ResultCard
                result={{
                    highlight: mockHighlight,
                    metadata: mockResult,
                    _id: "1",
                    team: {
                        id: 1,
                        member_of: "",
                        name: "Example Custodian Ltd",
                        is_question_bank: false,
                        is_dar: false,
                        dar_modal_header: null,
                        dar_modal_content: null,
                        dar_modal_footer: null,
                    },
                }}
            />
        );

        const populationSize = `Dataset population size: ${mockResult.summary.populationSize?.toLocaleString()}`;
        const formattedDate = `Date range: ${formatDate(
            mockResult.provenance.temporal.startDate || "",
            "YYYY"
        )}-${formatDate(mockResult.provenance.temporal.endDate || "", "YYYY")}`;

        expect(
            screen.getByText(mockHighlight.abstract![0])
        ).toBeInTheDocument();
        expect(screen.getByText("Example Custodian Ltd")).toBeInTheDocument();
        expect(
            screen.getByText(mockResult.summary.shortTitle)
        ).toBeInTheDocument();
        expect(
            screen.getByText(populationSize, { exact: false })
        ).toBeInTheDocument();
        expect(
            screen.getByText(formattedDate, { exact: false })
        ).toBeInTheDocument();
    });
    it("should label the data custodian with the owning team, not the metadata publisher", async () => {
        const mockResult = generateDatasetMetadataMiniV1();
        render(
            <ResultCard
                result={{
                    highlight: mockHighlight,
                    metadata: {
                        ...mockResult,
                        summary: {
                            ...mockResult.summary,
                            publisher: {
                                gatewayId: 42,
                                name: "Example Publisher Ltd",
                                publisherName: "Example Publisher Ltd",
                            },
                        },
                    },
                    _id: "1",
                    team: {
                        id: 42,
                        member_of: "",
                        name: "Example Custodian Ltd",
                        is_question_bank: false,
                        has_published_dar_template: false,
                        is_dar: false,
                        dar_modal_header: null,
                        dar_modal_content: null,
                        dar_modal_footer: null,
                    },
                }}
            />
        );

        expect(
            screen.getByRole("link", { name: "Example Custodian Ltd" })
        ).toHaveAttribute("href", "/data-custodian/42");
        expect(
            screen.queryByText("Example Publisher Ltd")
        ).not.toBeInTheDocument();
    });
    const renderCardFromPartner = (partnerName?: string) => {
        const mockResult = generateDatasetMetadataMiniV1();

        return render(
            <ResultCard
                result={{
                    highlight: mockHighlight,
                    metadata: mockResult,
                    _id: "1",
                    partner_name: partnerName,
                    team: {
                        id: 42,
                        member_of: "",
                        name: "Example Custodian Ltd",
                        is_question_bank: false,
                        has_published_dar_template: false,
                        is_dar: false,
                        dar_modal_header: null,
                        dar_modal_content: null,
                        dar_modal_footer: null,
                    },
                }}
                isCohortDiscoveryDisabled={false}
            />
        );
    };

    it("marks a result that came from another partner context", async () => {
        renderCardFromPartner("Cancer Research UK");

        expect(screen.getByText("Cancer Research UK")).toBeInTheDocument();
    });

    it("leaves our own results unmarked", async () => {
        renderCardFromPartner();

        expect(screen.queryByText(/^via/)).not.toBeInTheDocument();
    });

    it("should render n/a when no date", async () => {
        const mockResult = generateDatasetMetadataMiniV1();
        const mockWithoutData = {
            ...mockResult,
            provenance: {
                temporal: {
                    endDate: undefined,
                    startDate: undefined,
                },
            },
        };
        render(
            <ResultCard
                result={{
                    highlight: {
                        abstract: ["string"],
                        description: ["string"],
                    },
                    metadata: mockWithoutData,
                    _id: "1",
                    team: {
                        id: 1,
                        member_of: "",
                        name: "",
                        is_question_bank: false,
                        is_dar: false,
                        dar_modal_header: null,
                        dar_modal_content: null,
                        dar_modal_footer: null,
                    },
                }}
            />
        );
        expect(screen.getByText(`Date range: n/a`)).toBeInTheDocument();
    });
    it("should render `not reported` when no population", async () => {
        const mockResult = generateDatasetMetadataMiniV1();
        const mockWithoutData = {
            ...mockResult,
            summary: {
                ...mockResult.summary,
                populationSize: null,
            },
        };
        render(
            <ResultCard
                result={{
                    highlight: {
                        abstract: ["string"],
                        description: ["string"],
                    },
                    metadata: mockWithoutData,
                    _id: "1",
                    team: {
                        id: 1,
                        member_of: "",
                        name: "",
                        is_question_bank: false,
                        is_dar: false,
                        dar_modal_header: null,
                        dar_modal_content: null,
                        dar_modal_footer: null,
                    },
                }}
            />
        );
        expect(
            screen.getByText(`Dataset population size: not reported`)
        ).toBeInTheDocument();
    });
    it("should strip dangerous markup from a highlighted abstract before rendering", async () => {
        const mockResult = generateDatasetMetadataMiniV1();
        const { container } = render(
            <ResultCard
                result={{
                    highlight: {
                        abstract: [
                            "<img src=x onerror=alert(1)>Safe<em>highlighted</em> text",
                        ],
                        description: ["string"],
                    },
                    metadata: mockResult,
                    _id: "1",
                    team: {
                        id: 1,
                        member_of: "",
                        name: "",
                        is_question_bank: false,
                        is_dar: false,
                        dar_modal_header: null,
                        dar_modal_content: null,
                        dar_modal_footer: null,
                    },
                }}
            />
        );

        expect(container.innerHTML).not.toContain("onerror");
        expect(container.querySelector("img[onerror]")).not.toBeInTheDocument();
        expect(container.innerHTML).toContain("<em>highlighted</em>");
        expect(screen.getByText("Safe", { exact: false })).toBeInTheDocument();
    });

    it("renders nothing for a hit without metadata", () => {
        const { container } = render(
            <ResultCard
                result={{
                    highlight: mockHighlight,
                    // The type says metadata is always there; search hits
                    // without it do arrive, and are skipped rather than thrown.
                    metadata: undefined as never,
                    _id: "1",
                    team: {
                        id: 1,
                        member_of: "",
                        name: "",
                        is_question_bank: false,
                        is_dar: false,
                        dar_modal_header: null,
                        dar_modal_content: null,
                        dar_modal_footer: null,
                    },
                }}
            />
        );

        expect(container.querySelector("li")).toBeNull();
    });

    describe("ABPI survey records", () => {
        const renderAbpiCard = () => {
            const mockResult = generateDatasetMetadataMiniV1();

            return render(
                <ResultCard
                    result={{
                        highlight: mockHighlight,
                        metadata: {
                            ...mockResult,
                            additional: {
                                abpi: {
                                    size: "~12,000 participants",
                                    sampleTypes: "Serum; plasma",
                                },
                            },
                        },
                        _id: "1",
                        partner_context: "ABPI",
                        partner_name:
                            "Association of the British Pharmaceutical Industry",
                        team: {
                            id: 42,
                            member_of: "",
                            name: "ABPI",
                            is_question_bank: false,
                            has_published_dar_template: false,
                            is_dar: false,
                            dar_modal_header: null,
                            dar_modal_content: null,
                            dar_modal_footer: null,
                        },
                    }}
                    isCohortDiscoveryDisabled={false}
                />
            );
        };

        it("shows the survey's size and sample types instead of population and dates", () => {
            renderAbpiCard();

            expect(
                screen.getByText("Population size: ~12,000 participants")
            ).toBeInTheDocument();
            expect(
                screen.getByText("BioSamples: Serum; plasma")
            ).toBeInTheDocument();
            expect(screen.queryByText(/Date range/)).not.toBeInTheDocument();
        });

        it("hides Quick view and Actions but keeps Add to library", () => {
            renderAbpiCard();

            expect(
                screen.queryByRole("button", { name: "Quick view" })
            ).not.toBeInTheDocument();
            expect(
                screen.queryByRole("button", { name: /^Actions/ })
            ).not.toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: /Add to library/ })
            ).toBeInTheDocument();
        });
    });
});
