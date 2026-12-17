import { ExperimentEvent } from "@/consts/experiments";
import { getDatasetFormSectionsAction } from "@/app/actions/getDatasetFormSectionsAction";
import {
    experimentDefaultValues,
    experimentEvents,
    experimentToPayload,
} from "./experiment";

jest.mock("@/app/actions/getDatasetFormSectionsAction", () => ({
    getDatasetFormSectionsAction: jest.fn(),
}));

const sectionsFor = (event: ExperimentEvent, paths: string[]) => {
    const { sections } = experimentEvents.find(({ value }) => value === event)!;
    return sections!(paths);
};

describe("experimentToPayload", () => {
    it("sends start and end dates as calendar dates", () => {
        const payload = experimentToPayload({
            ...experimentDefaultValues,
            starts_at: new Date(2026, 10, 12) as unknown as string,
            ends_at: "2026-11-15T00:00:00.000Z",
        });

        expect(payload.starts_at).toBe("2026-11-12");
        expect(payload.ends_at).toBe("2026-11-15");
    });

    it("sends an event trigger's event, and its target only when set", () => {
        const values = {
            ...experimentDefaultValues,
            trigger_on: "event" as const,
            trigger_event: "section.enter",
        };

        expect(
            experimentToPayload({ ...values, trigger_target: "coverage" })
                .trigger
        ).toEqual({
            on: "event",
            event: "section.enter",
            target: "coverage",
            frequency: "untilAnswered",
        });
        expect(experimentToPayload(values).trigger).toEqual({
            on: "event",
            event: "section.enter",
            frequency: "untilAnswered",
        });
    });
});

describe("experimentEvents", () => {
    it("loads the form sections again after a failed load", async () => {
        const summary = { value: "summary", label: "Summary" };
        jest.mocked(getDatasetFormSectionsAction)
            .mockRejectedValueOnce(new Error("Failed to fetch"))
            .mockResolvedValueOnce([summary]);

        await expect(
            sectionsFor(ExperimentEvent.SECTION_ENTER, [])
        ).resolves.toEqual([]);
        await expect(
            sectionsFor(ExperimentEvent.SECTION_ENTER, [])
        ).resolves.toEqual([summary]);
    });

    it("offers the dataset page's sections only when every page is a dataset page", () => {
        expect(
            sectionsFor(ExperimentEvent.SECTION_VIEW, ["/en/dataset/*"])
        ).not.toHaveLength(0);
        expect(
            sectionsFor(ExperimentEvent.SECTION_VIEW, [
                "/en/dataset/*",
                "/en/tool/*",
            ])
        ).toEqual([]);
    });
});
