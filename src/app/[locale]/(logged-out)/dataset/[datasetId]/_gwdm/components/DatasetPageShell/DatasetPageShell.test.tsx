import { JSONSchemaDocument, sectionHasContent } from "@hdruk/gwdm-view";
import { cookies } from "next/headers";
import { useRouter } from "next/navigation";
import { Dataset } from "@/interfaces/Dataset";
import { RouteName } from "@/consts/routeName";
import { fireEvent, render, screen, within } from "@/utils/testUtils";
import {
    crocodGwdm23Metadata,
    generateAbpiGwdmDataset,
    generateCrocodGwdmDataset,
    generateCrukGwdmDataset,
    generateGwdmDataset,
    generateHdrukGwdmDataset,
    generatePrukGwdmDataset,
} from "@/mocks/data/dataset";
import gwdm20 from "@/mocks/data/dataset/gwdm/schemas/GWDM-2.0.json";
import gwdm21 from "@/mocks/data/dataset/gwdm/schemas/GWDM-2.1.json";
import gwdm23 from "@/mocks/data/dataset/gwdm/schemas/GWDM-2.3.json";
import { buildProductionSections } from "@/templates/metadata/view/production/productionLayout";
import {
    GatewayTemplateMeta,
    listMetadataTemplates,
} from "@/templates/metadata/view/registry";
import DatasetPageShell from "./DatasetPageShell";

jest.mock("next/navigation", () => ({
    notFound: jest.fn(),
    useSearchParams: jest.fn(),
    usePathname: jest.fn(),
    useRouter: jest.fn(),
}));

jest.mock("next/headers", () => ({ cookies: jest.fn() }));

const fixtures: {
    name: string;
    build: () => Dataset;
    schema: JSONSchemaDocument;
    /** A clinical trial case study, which has no dataset-only chrome. */
    isCaseStudy?: boolean;
    /** An ABPI survey entry: nothing to request, but it can be saved. */
    isCohortBiobank?: boolean;
}[] = [
    {
        name: "HDRUK on GWDM 2.0",
        build: generateHdrukGwdmDataset,
        schema: gwdm20 as JSONSchemaDocument,
    },
    {
        name: "CRUK on GWDM 2.1",
        build: generateCrukGwdmDataset,
        schema: gwdm21 as JSONSchemaDocument,
    },
    {
        name: "PRUK on GWDM 2.3",
        build: generatePrukGwdmDataset,
        schema: gwdm23 as JSONSchemaDocument,
    },
    {
        name: "CROCOD case study on GWDM 2.3",
        build: generateCrocodGwdmDataset,
        schema: gwdm23 as JSONSchemaDocument,
        isCaseStudy: true,
    },
    {
        name: "ABPI cohort/biobank on GWDM 2.3",
        build: generateAbpiGwdmDataset,
        schema: gwdm23 as JSONSchemaDocument,
        isCohortBiobank: true,
    },
];

const templateFor = (source: string) =>
    templates.find(template => template.source === source);

const templates = listMetadataTemplates();

const cases = templates.flatMap(template =>
    fixtures.map(fixture => ({
        label: `${template.source} with ${fixture.name}`,
        template,
        fixture,
    }))
);

describe("DatasetPageShell", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (cookies as jest.Mock).mockReturnValue({});
        (useRouter as jest.Mock).mockReturnValue({ push: jest.fn() });
    });

    it("lays the HDRUK default out exactly as the existing page", () => {
        const hdruk = templates.find(
            template => template.source === "overrides/HDRUK/default/index.mdx"
        );

        expect(hdruk?.meta.layout).toBe("production");
    });

    it("has at least an HDRUK default and a CRUK template registered", () => {
        const sources = templates.map(template => template.source);

        expect(sources).toContain("overrides/HDRUK/default/index.mdx");
        expect(sources).toContain("overrides/CRUK/default/index.mdx");
        expect(sources).toContain("overrides/PRUK/default/index.mdx");
        expect(sources).toContain("overrides/CROCOD/default/index.mdx");
        expect(sources).toContain("overrides/ABPI/default/index.mdx");
    });

    describe.each(cases)("$label", ({ template, fixture }) => {
        const setup = async () => {
            const dataset = fixture.build();
            const view = render(
                <DatasetPageShell
                    dataset={dataset}
                    schema={fixture.schema}
                    template={template}
                />
            );
            return { dataset, ...view };
        };

        it("keeps the Gateway chrome whatever the template renders", async () => {
            const { dataset } = await setup();
            const title = dataset.versions[0].metadata.metadata.summary
                .title as string;

            expect(
                screen.getByText("Back to search results")
            ).toBeInTheDocument();
            // A case study has nothing to request, so no action bar; an ABPI
            // entry has nothing to request either, but can be saved - said
            // by the record or by a `libraryOnly` template.
            const libraryOnly =
                fixture.isCohortBiobank ||
                !!(template.meta as GatewayTemplateMeta).libraryOnly;
            const requests = [
                "Start a Data Access Request",
                "Make a general enquiry",
            ].map(label => screen.queryByText(label));
            requests.forEach(action =>
                fixture.isCaseStudy || libraryOnly
                    ? expect(action).not.toBeInTheDocument()
                    : expect(action).toBeInTheDocument()
            );
            const library = screen.queryByText("Add to library");
            if (fixture.isCaseStudy) {
                expect(library).not.toBeInTheDocument();
            } else {
                expect(library).toBeInTheDocument();
            }
            expect(screen.getAllByText(title).length).toBeGreaterThan(0);
            // The custodian link stays unless the template opts out of it.
            const custodian = screen.queryByRole("link", {
                name: dataset.versions[0].metadata.metadata.summary.publisher
                    ?.name as unknown as string,
            });
            if ((template.meta as GatewayTemplateMeta).hideCustodian) {
                expect(custodian).not.toBeInTheDocument();
            } else {
                expect(custodian).toHaveAttribute(
                    "href",
                    `/${RouteName.DATA_CUSTODIANS_ITEM}/${dataset.team.id}`
                );
            }
            // GWDM is the internal storage model, so its version is never
            // shown as a schema version - only the submitted schema's is.
            const versions = screen
                .queryAllByText(/Schema version:/i)
                .map(label => label.closest("p")?.textContent ?? "");
            expect(versions).toEqual([
                `Schema version: ${dataset.source_schema?.version}`,
            ]);
        });

        it("links every nav entry to a section that rendered", async () => {
            const { dataset, container } = await setup();
            const data = dataset.versions[0].metadata
                .metadata as unknown as Record<string, unknown>;
            const nav = screen.getByTestId("section-nav");
            const entries = within(nav)
                .queryAllByRole("button")
                .map(button => button.textContent);

            if (template.meta.layout === "production") {
                // Production's own sections, labels and positional anchors.
                const expected = buildProductionSections(data).map(
                    section => section.title
                );
                expect(entries).toEqual(expected);
                expected.forEach((_, index) =>
                    expect(
                        container.querySelector(`#anchor${index + 1}`)
                    ).not.toBeNull()
                );
                return;
            }

            const expected = template.meta.sections.filter(name =>
                sectionHasContent(fixture.schema, data, name)
            );

            const missing = expected.filter(
                name => !container.querySelector(`#section-${name}`)
            );
            expect(missing).toEqual([]);
            expect(entries).toHaveLength(expected.length);
        });

        it("scrolls every nav entry to a section that rendered", async () => {
            await setup();
            const scrolledTo: string[] = [];
            const original = HTMLElement.prototype.scrollIntoView;
            HTMLElement.prototype.scrollIntoView = function scroll(
                this: HTMLElement
            ) {
                scrolledTo.push(this.id);
            };

            const nav = screen.getByTestId("section-nav");
            // A case-study template has no sections in a dataset's GWDM.
            const entries = within(nav).queryAllByRole("button");
            entries.forEach(entry => fireEvent.click(entry));
            HTMLElement.prototype.scrollIntoView = original;

            // One scroll per entry, each to an element that exists.
            expect(scrolledTo).toHaveLength(entries.length);
            scrolledTo.forEach(id =>
                expect(document.getElementById(id)).not.toBeNull()
            );
        });

        it("renders keywords as Gateway search buttons, like production", async () => {
            const { dataset } = await setup();
            const keywords = String(
                dataset.versions[0].metadata.metadata.summary.keywords ?? ""
            )
                .split(/;,;|,/)
                .map(keyword => keyword.trim())
                .filter(Boolean);
            const rendersSummary =
                template.meta.layout === "production" ||
                template.meta.sections.includes("summary");

            // A case study has no keywords, and the case-study template
            // does not render the summary they sit in.
            if (fixture.isCaseStudy || !rendersSummary) {
                expect(keywords).toEqual(fixture.isCaseStudy ? [] : keywords);
                return;
            }

            expect(keywords.length).toBeGreaterThan(0);
            keywords.forEach(keyword => {
                expect(
                    screen.getByRole("button", { name: keyword })
                ).toBeInTheDocument();
            });
        });

        it("renders all metadata sections on one card, like production", async () => {
            const { container } = await setup();
            const content = container.querySelector(
                `[data-template-source='${template.source}']`
            ) as HTMLElement;

            expect(
                content.querySelectorAll(":scope > .MuiPaper-root")
            ).toHaveLength(1);
            // No section draws its own card inside it.
            const card = content.querySelector(":scope > .MuiPaper-root");
            expect(
                card?.querySelectorAll(
                    "[id^='section-'] .MuiPaper-root, [id^='section-'].MuiPaper-root"
                ).length
            ).toBe(0);
        });

        it("shows the metadata format panel beneath the download button", async () => {
            const { dataset } = await setup();

            const heading = screen.getByRole("heading", {
                name: "Metadata format",
            });
            const download = screen.queryByRole("button", {
                name: /Download data/,
            });

            // Neither a case study nor an ABPI entry has data to download.
            if (
                fixture.isCaseStudy ||
                fixture.isCohortBiobank ||
                (template.meta as GatewayTemplateMeta).libraryOnly
            ) {
                expect(download).not.toBeInTheDocument();
            } else {
                expect(
                    (download as HTMLElement).compareDocumentPosition(heading) &
                        Node.DOCUMENT_POSITION_FOLLOWING
                ).toBeTruthy();
            }
            // The submitted (ingestion) schema, never GWDM.
            const panel = heading.parentElement as HTMLElement;
            const submitted = dataset.source_schema;
            expect(submitted).toBeTruthy();
            expect(
                within(panel).getByText("Schema:").closest("p")
            ).toHaveTextContent(submitted?.model as string);
            expect(within(panel).queryByText(/GWDM/)).not.toBeInTheDocument();
            expect(
                within(panel).getByText("Partner:").closest("p")
            ).toHaveTextContent(dataset.partner_context as string);
        });

        it("marks which template rendered the content", async () => {
            const { container } = await setup();

            expect(
                container.querySelector(
                    `[data-template-source='${template.source}']`
                )
            ).not.toBeNull();
        });
    });

    describe("a clinical trial case study", () => {
        const crocod = templateFor("overrides/CROCOD/default/index.mdx");

        it("drops the dataset-only chrome", () => {
            render(
                <DatasetPageShell
                    dataset={generateCrocodGwdmDataset()}
                    schema={gwdm23 as JSONSchemaDocument}
                    template={crocod}
                />
            );

            expect(
                screen.queryByText("Start a Data Access Request")
            ).not.toBeInTheDocument();
            expect(
                screen.queryByText("Make a general enquiry")
            ).not.toBeInTheDocument();
            // DatasetStats' tile.
            expect(
                screen.queryByText("Population Size")
            ).not.toBeInTheDocument();
            expect(
                screen.queryByLabelText("Explore this dataset")
            ).not.toBeInTheDocument();
            expect(
                screen.getByRole("heading", { name: "Metadata format" })
            ).toBeInTheDocument();
        });

        it("is shown as a dataset when it has no case study content", () => {
            render(
                <DatasetPageShell
                    dataset={generateGwdmDataset({
                        partner: "CROCOD",
                        gwdmVersion: "2.3",
                        metadata: { ...crocodGwdm23Metadata, crocod: null },
                    })}
                    schema={gwdm23 as JSONSchemaDocument}
                    template={crocod}
                />
            );

            expect(
                screen.getByText("Start a Data Access Request")
            ).toBeInTheDocument();
            expect(screen.getByText("Population Size")).toBeInTheDocument();
        });

        it("lays out the trial's facts, design, governance and learnings", () => {
            const { container } = render(
                <DatasetPageShell
                    dataset={generateCrocodGwdmDataset()}
                    schema={gwdm23 as JSONSchemaDocument}
                    template={crocod}
                />
            );

            // Years, not dates, from provenance.temporal.
            expect(screen.getByText("Start Date")).toBeInTheDocument();
            expect(screen.queryByText("01/01/2016")).not.toBeInTheDocument();
            // The start year, and the year data was first applied for.
            expect(screen.getAllByText("2016")).toHaveLength(2);
            expect(screen.getByText("1151")).toBeInTheDocument();
            expect(screen.getByText("Completed")).toBeInTheDocument();
            [
                "Trial design",
                "Governance",
                "Health systems data",
                "Learnings",
            ].forEach(name =>
                expect(
                    screen.getByRole("heading", { name })
                ).toBeInTheDocument()
            );
            expect(screen.getByText("Professor Jane Doe")).toBeInTheDocument();

            // Only the learnings areas that have content.
            expect(
                screen.getByRole("heading", { name: "Recruitment learnings" })
            ).toBeInTheDocument();
            expect(
                screen.queryByRole("heading", {
                    name: "Pharmacovigilance learnings",
                })
            ).not.toBeInTheDocument();
            expect(
                screen.getByRole("heading", {
                    name: "Example recruitment summary",
                })
            ).toBeInTheDocument();
            expect(
                screen.getByText("Example recruitment tag 1")
            ).toBeInTheDocument();
            expect(
                container.querySelector("#section-learnings blockquote")
            ).toHaveTextContent("Example quote.");
            expect(
                screen.getByText("Example additional insights.")
            ).toBeInTheDocument();
            expect(screen.getByText("LENS protocol")).toBeInTheDocument();
        });
    });

    it("names the data custodian unless the template hides it", () => {
        const dataset = generatePrukGwdmDataset();
        const { container } = render(
            <DatasetPageShell
                dataset={dataset}
                schema={gwdm23 as JSONSchemaDocument}
                template={templateFor("overrides/PRUK/default/index.mdx")}
            />
        );

        expect(
            container.querySelector(
                `a[href="/data-custodian/${dataset.team?.id}"]`
            )
        ).not.toBeNull();
        expect(screen.getAllByText(/^Data Custodian:/).length).toBeGreaterThan(
            0
        );
    });

    describe("an ABPI survey entry", () => {
        const renderAbpi = () =>
            render(
                <DatasetPageShell
                    dataset={generateAbpiGwdmDataset()}
                    schema={gwdm23 as JSONSchemaDocument}
                    template={templateFor("overrides/ABPI/default/index.mdx")}
                />
            );

        it("leads with the survey's key facts", () => {
            renderAbpi();

            expect(
                screen.getAllByText(
                    "~12,000 participants; ~40,000 serum and plasma aliquots"
                ).length
            ).toBeGreaterThan(0);
            expect(
                screen.getAllByText("Serum; plasma; whole blood (DNA)").length
            ).toBeGreaterThan(0);
            expect(
                screen.getAllByText("North West England").length
            ).toBeGreaterThan(0);
        });

        // The team that publishes the entries is not advertised on them.
        it("doesn't name the publishing team in the title or sources", () => {
            const { container } = renderAbpi();

            expect(
                container.querySelector('a[href^="/data-custodian/"]')
            ).toBeNull();
            expect(screen.queryAllByText(/^Data Custodian:/)).toHaveLength(0);
        });

        it("leaves the publishing organisation out of the summary", () => {
            const { container } = renderAbpi();

            const summary = container.querySelector(
                "#section-summary"
            ) as HTMLElement;
            expect(summary).not.toBeNull();
            expect(
                within(summary).queryByText(/^Organisation/)
            ).not.toBeInTheDocument();
        });

        describe("key facts panel", () => {
            const panel = () =>
                screen.getByRole("region", { name: "Key facts" });

            it("tags the record and credits the review", () => {
                renderAbpi();

                // Follow-up answered Yes; North West England is in England.
                expect(
                    within(panel()).getByText("Longitudinal")
                ).toBeInTheDocument();
                expect(
                    within(panel()).getByText("England · North West England")
                ).toBeInTheDocument();
                expect(
                    within(panel()).getByText(
                        "Source: ABPI cohorts and biobanks directory 2026"
                    )
                ).toBeInTheDocument();
            });

            it("shows each count in the size answer as a number with its caption", () => {
                const { container } = renderAbpi();

                const tiles = Array.from(
                    container.querySelectorAll("[data-size-tile]")
                ).map(tile => [
                    tile.querySelector("[data-size-number]")?.textContent,
                    tile.querySelector("[data-size-caption]")?.textContent,
                ]);
                expect(tiles).toEqual([
                    ["~12,000", "participants"],
                    ["~40,000", "serum and plasma aliquots"],
                ]);
            });

            it("shows the filter categories as links to the filtered search", () => {
                renderAbpi();

                expect(
                    within(panel())
                        .getByRole("link", { name: "Cardiovascular" })
                        .getAttribute("href")
                ).toContain(
                    "/abpi-biobanks?abpiTherapeuticArea=Cardiovascular"
                );
                expect(
                    within(panel())
                        .getByRole("link", { name: "DNA / RNA" })
                        .getAttribute("href")
                ).toContain("abpiSampleType=DNA%20%2F%20RNA");
            });

            it("shows the four access answers, styled by answer", () => {
                const { container } = renderAbpi();

                const answers = Array.from(
                    container.querySelectorAll("[data-answer]")
                ).map(el => [
                    el
                        .closest("[data-fact]")
                        ?.querySelector("[data-fact-label]")?.textContent,
                    el.getAttribute("data-answer"),
                ]);
                expect(answers).toEqual([
                    ["Industry access", "yes"],
                    ["EHR link", "uncertain"],
                    ["Data linkage", "no"],
                    ["Recall / follow-up", "yes"],
                ]);
            });

            it("says when an answer was not provided", () => {
                const dataset = generateAbpiGwdmDataset();
                const metadata = dataset.versions[0].metadata
                    .metadata as unknown as {
                    abpi: { consentAndAccess: Record<string, unknown> };
                };
                delete metadata.abpi.consentAndAccess.dataLinkage;
                const { container } = render(
                    <DatasetPageShell
                        dataset={dataset}
                        schema={gwdm23 as JSONSchemaDocument}
                        template={templateFor(
                            "overrides/ABPI/default/index.mdx"
                        )}
                    />
                );

                const missing = container.querySelector(
                    '[data-answer="not-provided"]'
                );
                expect(missing?.textContent).toBe("Not provided");
            });

            it("links to the full survey wording below", () => {
                renderAbpi();

                expect(
                    within(panel())
                        .getByRole("link", { name: "Show full survey wording" })
                        .getAttribute("href")
                ).toBe("#section-abpi");
            });

            // Feedback: the weblink belongs at the top for easy access.
            it("leads with the resource's links", () => {
                renderAbpi();

                expect(
                    within(panel()).getByRole("link", {
                        name: "Biobank website",
                    })
                ).toHaveAttribute("href", "https://biobank.example.com/");
                expect(
                    within(panel()).getByRole("link", {
                        name: "https://directory.example.org/biobank/ercb",
                    })
                ).toBeInTheDocument();
            });
        });

        // Feedback: "(ABPI)" read as a tag on every entry. The schema keeps
        // it to tell the section apart in its docs; the page drops it.
        it("heads the survey section without the (ABPI) tag, in the nav too", () => {
            const { container } = renderAbpi();
            const abpi = container.querySelector(
                "#section-abpi"
            ) as HTMLElement;
            const nav = screen.getByTestId("section-nav");

            expect(
                within(abpi).getByRole("heading", {
                    level: 2,
                    name: "Cohort or biobank",
                })
            ).toBeInTheDocument();
            expect(
                within(nav).getByRole("button", { name: "Cohort or biobank" })
            ).toBeInTheDocument();
            expect(screen.queryByText(/\(ABPI\)/)).not.toBeInTheDocument();
        });

        it("shows the survey answers under their schema labels", () => {
            const { container } = renderAbpi();

            const abpi = container.querySelector(
                "#section-abpi"
            ) as HTMLElement;
            expect(abpi).not.toBeNull();
            expect(
                within(abpi).getByText("Lead organisation / host institution")
            ).toBeInTheDocument();
            expect(
                within(abpi).getByText(
                    "Application to the access committee; cost-recovery charges apply."
                )
            ).toBeInTheDocument();
        });

        it("shows an inferred value as a label, not raw brackets", () => {
            const { container } = renderAbpi();

            expect(
                screen.getByText("Inferred: from participant information sheet")
            ).toBeInTheDocument();
            expect(container.textContent).not.toContain("[Inferred:");
            expect(
                screen.getByText("Broad consent for future health research.", {
                    exact: false,
                })
            ).toBeInTheDocument();
        });

        it("has nothing to request, but can be saved", () => {
            renderAbpi();

            expect(
                screen.queryByText("Start a Data Access Request")
            ).not.toBeInTheDocument();
            expect(
                screen.queryByText("Make a general enquiry")
            ).not.toBeInTheDocument();
            // DatasetStats' tile and the mind map are dataset-only.
            expect(
                screen.queryByText("Population Size")
            ).not.toBeInTheDocument();
            expect(
                screen.queryByLabelText("Explore this dataset")
            ).not.toBeInTheDocument();
            expect(screen.getByText("Add to library")).toBeInTheDocument();
        });

        // Regression: ABPI entries ingested from the v3 spreadsheet arrive
        // without `required.recordType`, so the record alone can't say it
        // is a cohort or biobank. The ABPI template says so instead.
        it("drops the dataset-only chrome even without a recordType", () => {
            const dataset = generateAbpiGwdmDataset();
            const metadata = dataset.versions[0].metadata
                .metadata as unknown as { required: Record<string, unknown> };
            delete metadata.required.recordType;

            render(
                <DatasetPageShell
                    dataset={dataset}
                    schema={gwdm23 as JSONSchemaDocument}
                    template={templateFor("overrides/ABPI/default/index.mdx")}
                />
            );

            expect(
                screen.queryByText("Start a Data Access Request")
            ).not.toBeInTheDocument();
            expect(
                screen.queryByText("Population Size")
            ).not.toBeInTheDocument();
            expect(
                screen.queryByLabelText("Explore this dataset")
            ).not.toBeInTheDocument();
            expect(screen.getByText("Add to library")).toBeInTheDocument();
        });

        it("labels each yes/no answer with its question", () => {
            const { container } = renderAbpi();
            const abpi = container.querySelector(
                "#section-abpi"
            ) as HTMLElement;

            expect(within(abpi).queryByText("Answer")).not.toBeInTheDocument();
            expect(within(abpi).queryByText("Detail")).not.toBeInTheDocument();
            expect(within(abpi).getByText("EHR link")).toBeInTheDocument();
            expect(
                within(abpi).getByText(
                    "Uncertain – public sources mention linkage to hospital records but do not confirm it."
                )
            ).toBeInTheDocument();
        });

        it("lists each link once, under its title, at the top only", () => {
            const { container } = renderAbpi();
            const abpi = container.querySelector(
                "#section-abpi"
            ) as HTMLElement;

            expect(
                screen.getAllByRole("link", { name: "Biobank website" })
            ).toHaveLength(1);
            expect(
                screen.getAllByRole("link", {
                    name: "https://directory.example.org/biobank/ercb",
                })
            ).toHaveLength(1);
            // Moved to the key facts, not repeated in the survey section.
            expect(
                within(abpi).queryByRole("link", { name: "Biobank website" })
            ).not.toBeInTheDocument();
            expect(within(abpi).queryByRole("table")).not.toBeInTheDocument();
        });

        it("does not show a population size the survey never gave", () => {
            const { container } = renderAbpi();
            const summary = container.querySelector(
                "#section-summary"
            ) as HTMLElement;

            expect(
                within(summary).queryByText("Population size")
            ).not.toBeInTheDocument();
        });

        it("lists the fields the survey left out, and why", () => {
            const { container } = renderAbpi();

            const missing = container.querySelector(
                "#section-missingValues"
            ) as HTMLElement;
            expect(missing).not.toBeNull();
            expect(
                within(missing).getByText("Other (samples and data)")
            ).toBeInTheDocument();
            expect(
                within(missing).getByText("Not provided")
            ).toBeInTheDocument();
            expect(within(missing).getAllByText("Not applicable").length).toBe(
                2
            );
        });

        it("shows clinical and supplementary data as one field", () => {
            const { container } = renderAbpi();
            const abpi = container.querySelector(
                "#section-abpi"
            ) as HTMLElement;

            expect(
                within(abpi).getByText("Clinical and supplementary data")
            ).toBeInTheDocument();
            expect(
                within(abpi).getByText(
                    "Baseline questionnaire; anthropometry; blood biochemistry"
                )
            ).toBeInTheDocument();
            expect(
                within(container).queryByText("Type(s) of clinical data")
            ).not.toBeInTheDocument();
            expect(
                within(container).queryByText("Supplementary data available")
            ).not.toBeInTheDocument();
        });
    });

    it("shows a PRUK dataset's population and wave linkage", () => {
        const { container } = render(
            <DatasetPageShell
                dataset={generatePrukGwdmDataset()}
                schema={gwdm23 as JSONSchemaDocument}
                template={templateFor("overrides/PRUK/default/index.mdx")}
            />
        );

        const population = container.querySelector(
            "#section-population"
        ) as HTMLElement;
        expect(population).not.toBeNull();
        expect(
            within(population).getByText("2015 genotyping")
        ).toBeInTheDocument();
        // summary, then population.
        const summary = container.querySelector(
            "#section-summary"
        ) as HTMLElement;
        expect(
            summary.compareDocumentPosition(population) &
                Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();
        expect(
            within(
                container.querySelector("#section-linkage") as HTMLElement
            ).getByText("Generation Scotland (Scottish Family Health Study)")
        ).toBeInTheDocument();
    });

    it("still renders the chrome when TRASER returned no schema", async () => {
        render(
            <DatasetPageShell
                dataset={generateHdrukGwdmDataset()}
                schema={undefined}
                // A schema-driven template that keeps the access buttons.
                template={templateFor("overrides/CRUK/default/index.mdx")}
            />
        );

        expect(
            screen.getByText("Start a Data Access Request")
        ).toBeInTheDocument();
        expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    it("still renders a production-layout template's sections without the GWDM schema", () => {
        // Production layout labels come from the existing page's config, so a
        // TRASER outage does not hide the metadata.
        const production = templates.find(
            template => template.meta.layout === "production"
        );
        render(
            <DatasetPageShell
                dataset={generateHdrukGwdmDataset()}
                schema={undefined}
                template={production}
            />
        );

        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        expect(
            screen.getByRole("heading", { name: "Summary" })
        ).toBeInTheDocument();
    });
});
