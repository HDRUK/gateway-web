import { VersionItem } from "@/interfaces/Dataset";
import { scrollToSection } from "@/utils/dataset";
import { fireEvent, render, screen } from "@/utils/testUtils";
import DatasetStats from "./DatasetStats";

jest.mock("@/utils/dataset", () => ({
    ...jest.requireActual("@/utils/dataset"),
    scrollToSection: jest.fn(),
}));

const data = {
    metadata: {
        metadata: { summary: { populationSize: 1200 } },
    },
} as unknown as Partial<VersionItem>;

const populationCard = () => screen.getAllByRole("button")[0];

describe("DatasetStats", () => {
    beforeEach(() => jest.clearAllMocks());

    it("scrolls to the production page's anchor by default", () => {
        render(<DatasetStats data={data} />);

        fireEvent.click(populationCard());

        expect(scrollToSection).toHaveBeenCalledWith("anchor-Documentation");
    });

    it("scrolls to the anchor scrollTargets maps it to", () => {
        render(
            <DatasetStats
                data={data}
                scrollTargets={{
                    "anchor-Documentation": "mapped-anchor-Documentation",
                }}
            />
        );

        fireEvent.click(populationCard());

        expect(scrollToSection).toHaveBeenCalledWith(
            "mapped-anchor-Documentation"
        );
    });

    // TRASER fills a missing GWDM 2.3 populationSize with 0, and the
    // Gateway's own "not reported" value is -1. Neither is a real size.
    it.each([0, -1, undefined])(
        "shows Not reported for a population size of %p",
        populationSize => {
            render(
                <DatasetStats
                    data={
                        {
                            metadata: {
                                metadata: { summary: { populationSize } },
                            },
                        } as unknown as Partial<VersionItem>
                    }
                />
            );

            expect(screen.queryByText("People")).not.toBeInTheDocument();
            expect(screen.getAllByText("Not reported")[0]).toBeInTheDocument();
        }
    );

    it("shows a reported population size with its unit", () => {
        render(<DatasetStats data={data} />);

        expect(screen.getByText("1,200")).toBeInTheDocument();
        expect(screen.getByText("People")).toBeInTheDocument();
    });
});
